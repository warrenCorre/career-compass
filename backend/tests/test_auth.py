from concurrent.futures import ThreadPoolExecutor, wait
from datetime import timedelta
from threading import Event

import pytest
from argon2 import PasswordHasher
from sqlalchemy import select, update

from app import limits, security
from app.models import PasswordReset, RefreshToken, User, now
from app.routers import auth
from tests.conftest import STUDENT, bearer


def login(client, identifier="ana@example.com", password="rainy-mango1"):
    return client.post("/api/auth/login", json={"identifier": identifier, "password": password})


def refresh(client, token):
    return client.post("/api/auth/refresh", json={"refresh_token": token})


def test_signup_signs_you_in(client, student):
    me = client.get("/api/me", headers=bearer(student)).json()
    assert me["email"] == "ana@example.com"
    assert me["username"] == "ana.cruz"
    assert "password_hash" not in me


@pytest.mark.parametrize("identifier", ["ANA@example.com", "ana.CRUZ"])
def test_login_with_email_or_username(client, student, identifier):
    assert login(client, identifier).status_code == 200


@pytest.mark.parametrize(
    "change",
    [
        {"age": 16},
        {"password": "short1"},
        {"password": "nonumbers"},
        {"password": "Password123!"},
        {"password": "12345678"},
        {"email": "nope"},
        {"username": "has space"},
        {"first_name": "   "},
    ],
)
def test_signup_rejects_bad_details(client, change):
    assert client.post("/api/auth/signup", json=STUDENT | change).status_code == 422


@pytest.mark.parametrize("change", [{"email": "new@example.com"}, {"username": "someone"}])
def test_signup_rejects_duplicates(client, student, change):
    assert client.post("/api/auth/signup", json=STUDENT | change).status_code == 409


def test_unknown_account_and_wrong_password_look_the_same(client, student):
    wrong, unknown = login(client, password="wrong"), login(client, "nobody@example.com")
    assert wrong.status_code == unknown.status_code == 401
    assert wrong.json() == unknown.json()


def test_login_is_limited(client, student):
    assert [login(client, password="wrong").status_code for _ in range(6)] == [401] * 5 + [429]
    blocked = login(client)
    assert blocked.status_code == 429
    assert int(blocked.headers["retry-after"]) > 0
    assert blocked.json()["detail"] == "Too many tries. Try again in 15 minutes."


def test_successful_login_resets_the_limit(client, student):
    for _ in range(3):
        for _ in range(4):
            assert login(client, password="wrong").status_code == 401
        assert login(client).status_code == 200


def test_one_address_cannot_lock_someone_out_everywhere(client, student, db):
    for _ in range(60):
        login(client, password="wrong")
    limits.clear(db, "login", "ana@example.com", "testclient")  # as if from another address
    db.commit()
    assert login(client).status_code == 200


def test_one_address_can_only_be_wrong_so_often(client, student, monkeypatch):
    monkeypatch.setattr(auth, "WRONG_LOGINS_PER_ADDRESS", 3)
    assert [login(client).status_code for _ in range(5)] == [200] * 5
    assert [login(client, f"student{i}").status_code for i in range(4)] == [401] * 3 + [429]


def test_deactivated_student_is_locked_out(client, student, db):
    db.execute(update(User).values(is_active=False))
    db.commit()
    assert login(client).status_code == 401
    assert client.get("/api/me", headers=bearer(student)).status_code == 401
    assert refresh(client, student["refresh_token"]).status_code == 401


def test_expired_access_token(client, student, monkeypatch):
    monkeypatch.setattr(security, "ACCESS_TOKEN_LIFETIME", timedelta(seconds=-1))
    tokens = refresh(client, student["refresh_token"]).json()
    assert client.get("/api/me", headers=bearer(tokens)).status_code == 401


def time_passes(db, **time):
    """Make every refresh so far look older."""
    db.execute(update(RefreshToken).values(rotated_at=RefreshToken.rotated_at - timedelta(**time)))
    db.commit()


@pytest.mark.parametrize("seconds", [0, 31])
def test_refresh_can_be_retried_after_a_lost_reply(client, student, db, seconds):
    old = student["refresh_token"]
    for _ in range(3):  # the first reply and two retries, of which only the last one arrives
        reply = refresh(client, old)
        assert reply.status_code == 200
        time_passes(db, seconds=seconds)
    assert client.get("/api/me", headers=bearer(reply.json())).status_code == 200
    assert refresh(client, reply.json()["refresh_token"]).status_code == 200


@pytest.mark.parametrize("arrives", [0, 1])
def test_retries_that_cross_both_give_a_working_login(client, student, db, arrives):
    refresh(client, student["refresh_token"])
    time_passes(db, seconds=31)
    with ThreadPoolExecutor(2) as pool:
        replies = list(pool.map(lambda _: refresh(client, student["refresh_token"]), range(2)))
    assert [reply.status_code for reply in replies] == [200, 200]
    assert refresh(client, replies[arrives].json()["refresh_token"]).status_code == 200


@pytest.mark.parametrize("seconds", [0, 31])
def test_reusing_an_old_refresh_token_ends_the_login(client, student, db, seconds):
    first = refresh(client, student["refresh_token"]).json()
    current = refresh(client, first["refresh_token"]).json()
    time_passes(db, seconds=seconds)
    assert refresh(client, student["refresh_token"]).status_code == 401
    assert refresh(client, current["refresh_token"]).status_code == 401
    assert client.get("/api/me", headers=bearer(current)).status_code == 401


@pytest.mark.parametrize("seconds", [0, 31])
def test_a_copied_token_is_noticed_when_both_phones_use_the_login(client, student, db, seconds):
    mine = refresh(client, student["refresh_token"]).json()
    time_passes(db, seconds=seconds)
    theirs = refresh(client, student["refresh_token"]).json()
    theirs = refresh(client, theirs["refresh_token"]).json()
    assert refresh(client, mine["refresh_token"]).status_code == 401
    assert refresh(client, theirs["refresh_token"]).status_code == 401


def test_an_old_password_cannot_undo_a_reset(client, student, codes, monkeypatch):
    """Someone who knows the old password changes it at the moment the student resets it."""
    client.post("/api/auth/forgot-password", json={"email": "ana@example.com"})
    started, go_on = Event(), Event()
    hit = limits.hit

    def slow_hit(db, *parts, **rules):
        hit(db, *parts, **rules)
        if parts[0] == "change-password":
            started.set()
            go_on.wait(10)

    monkeypatch.setattr(limits, "hit", slow_hit)
    with ThreadPoolExecutor(1) as pool:
        change = {"password": "rainy-mango1", "new_password": "stolen-mango1"}
        changed = pool.submit(client.post, "/api/me/password", json=change, headers=bearer(student))
        assert started.wait(10)
        reset = {"email": "ana@example.com", "code": codes[0], "new_password": "new-mango2"}
        assert client.post("/api/auth/reset-password", json=reset).status_code == 200
        go_on.set()
        assert changed.result().status_code == 403
    assert login(client, password="new-mango2").status_code == 200


def test_password_reset_also_ends_a_refresh_on_its_way(client, student, codes, monkeypatch):
    client.post("/api/auth/forgot-password", json={"email": "ana@example.com"})
    started, go_on = Event(), Event()
    issue_tokens = auth.issue_tokens

    def slow_issue_tokens(*args):
        started.set()
        go_on.wait(10)
        return issue_tokens(*args)

    monkeypatch.setattr(auth, "issue_tokens", slow_issue_tokens)
    with ThreadPoolExecutor(2) as pool:
        refreshed = pool.submit(refresh, client, student["refresh_token"])
        assert started.wait(10)
        changed = pool.submit(reset, client, codes[0])
        wait([changed], timeout=0.5)
        go_on.set()
        assert changed.result().status_code == 200
        tokens = refreshed.result().json()
    assert client.get("/api/me", headers=bearer(tokens)).status_code == 401
    assert refresh(client, tokens["refresh_token"]).status_code == 401


def test_login_updates_old_password_hashes_and_clears_expired_logins(client, student, db):
    old = PasswordHasher(time_cost=1, memory_cost=65536, parallelism=4).hash("rainy-mango1")
    db.execute(update(User).values(password_hash=old))
    db.execute(update(RefreshToken).values(expires_at=now() - timedelta(seconds=1)))
    db.commit()
    assert login(client).status_code == 200
    assert db.scalar(select(User.password_hash)).startswith("$argon2id$v=19$m=19456,t=2,p=1$")
    assert db.query(RefreshToken).count() == 1
    assert login(client).status_code == 200


def test_logout_only_ends_this_login(client, student):
    other_phone = login(client).json()
    client.post("/api/auth/logout", json={"refresh_token": student["refresh_token"]})
    assert client.get("/api/me", headers=bearer(student)).status_code == 401
    assert client.get("/api/me", headers=bearer(other_phone)).status_code == 200


def reset(client, code, password="new-mango2"):
    data = {"email": "ana@example.com", "code": code, "new_password": password}
    return client.post("/api/auth/reset-password", json=data)


def test_password_reset(client, student, codes):
    client.post("/api/auth/forgot-password", json={"email": "ana@example.com"})
    assert reset(client, codes[0]).status_code == 200
    assert login(client).status_code == 401
    assert login(client, password="new-mango2").status_code == 200
    assert client.get("/api/me", headers=bearer(student)).status_code == 401
    assert reset(client, codes[0]).status_code == 400


@pytest.mark.parametrize("identifier", ["ana@example.com", "ana.cruz"])
def test_password_reset_lets_a_blocked_student_back_in(client, student, codes, identifier):
    other = {**STUDENT, "username": "ben.reyes", "email": "ben@example.com"}
    client.post("/api/auth/signup", json=other)
    for blocked in (identifier, "ben@example.com"):
        for _ in range(6):
            login(client, blocked, "wrong")
        assert login(client, blocked).status_code == 429

    client.post("/api/auth/forgot-password", json={"email": "ana@example.com"})
    wrong = "000000" if codes[0] != "000000" else "111111"
    assert reset(client, wrong).status_code == 400
    assert login(client, identifier).status_code == 429
    assert reset(client, codes[0]).status_code == 200
    assert login(client, identifier, "new-mango2").status_code == 200
    assert login(client, "ben@example.com").status_code == 429


def test_change_password_logs_out_every_other_phone(client, student, codes):
    def change(password, new_password="new-mango2"):
        data = {"password": password, "new_password": new_password}
        return client.post("/api/me/password", headers=bearer(student), json=data).status_code

    other_phone = login(client).json()
    client.post("/api/auth/forgot-password", json={"email": "ana@example.com"})
    assert change("wrong") == 403
    assert change("rainy-mango1", "short1") == 422
    assert change("rainy-mango1", "rainy-mango1") == 400
    assert client.get("/api/me", headers=bearer(other_phone)).status_code == 200

    assert change("rainy-mango1") == 204
    assert client.get("/api/me", headers=bearer(student)).status_code == 200
    assert client.get("/api/me", headers=bearer(other_phone)).status_code == 401
    assert refresh(client, other_phone["refresh_token"]).status_code == 401
    assert login(client).status_code == 401
    assert login(client, password="new-mango2").status_code == 200
    # A code asked for before the change can't undo it.
    assert reset(client, codes[0]).status_code == 400


def test_guessing_the_current_password_is_limited(client, student):
    data = {"password": "wrong", "new_password": "new-mango2"}
    tries = [
        client.post("/api/me/password", headers=bearer(student), json=data).status_code
        for _ in range(6)
    ]
    assert tries == [403] * 5 + [429]


@pytest.mark.parametrize(("username", "available"), [("ANA.cruz", False), ("ana.cruz2", True)])
def test_check_username(client, student, username, available):
    answer = client.post("/api/auth/check-username", json={"username": username})
    assert answer.json() == {"available": available}


def test_forgot_password_never_says_who_has_an_account(client, student, codes):
    known = client.post("/api/auth/forgot-password", json={"email": "ana@example.com"})
    unknown = client.post("/api/auth/forgot-password", json={"email": "nobody@example.com"})
    assert (known.status_code, known.json()) == (unknown.status_code, unknown.json())
    assert len(codes) == 1


def test_reset_code_stops_working_after_five_wrong_tries(client, student, codes):
    client.post("/api/auth/forgot-password", json={"email": "ana@example.com"})
    wrong = "000000" if codes[0] != "000000" else "111111"
    for _ in range(5):
        assert reset(client, wrong).status_code == 400
    assert reset(client, codes[0]).status_code == 400


def test_reset_code_expires(client, student, codes, db):
    client.post("/api/auth/forgot-password", json={"email": "ana@example.com"})
    db.execute(update(PasswordReset).values(expires_at=now() - timedelta(seconds=1)))
    db.commit()
    assert reset(client, codes[0]).status_code == 400


def test_reset_emails_are_limited(client, codes):
    data = {"email": "ana@example.com"}
    statuses = [client.post("/api/auth/forgot-password", json=data).status_code for _ in range(4)]
    assert statuses == [202, 202, 202, 429]


def test_profile_update_cannot_change_protected_fields(client, student):
    data = {"first_name": "Bea", "email": "x@example.com", "is_active": False}
    me = client.patch("/api/me", headers=bearer(student), json=data).json()
    assert (me["first_name"], me["email"]) == ("Bea", "ana@example.com")


def test_delete_account(client, student, db):
    def delete(password):
        return client.post("/api/me/delete", headers=bearer(student), json={"password": password})

    assert delete("wrong").status_code == 403
    assert delete("rainy-mango1").status_code == 204
    assert db.query(User).count() == db.query(RefreshToken).count() == 0


def test_api_docs_are_hidden_in_production(client):
    assert client.get("/docs").status_code == client.get("/openapi.json").status_code == 404

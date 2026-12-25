"""Sends made-up students through sign up, the assessment and their results, all at once.

Run it with the backend's Python, against a server with its own throwaway database:

    backend\\.venv\\Scripts\\python.exe scripts\\load.py http://127.0.0.1:8010 --students 200
"""

import argparse
import sys
import time
import uuid
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from statistics import median, quantiles
from urllib.parse import urlsplit

import httpx

times: dict[str, list[float]] = defaultdict(list)
errors: Counter[str] = Counter()


def send(client: httpx.Client, step: str, method: str, path: str, **options) -> dict | list:
    started = time.perf_counter()
    try:
        response = client.request(method, f"/api{path}", **options)
        response.raise_for_status()
        return response.json()
    except httpx.HTTPStatusError as error:
        errors[f"{step}: {error.response.status_code}"] += 1
        raise
    except httpx.HTTPError as error:
        errors[f"{step}: {type(error).__name__}"] += 1
        raise
    finally:
        times[step].append(time.perf_counter() - started)


def be_a_student(client: httpx.Client, number: int) -> bool:
    name = f"load_{uuid.uuid4().hex[:12]}"
    details = {
        "first_name": "Load",
        "last_name": "Test",
        "age": 17,
        "username": name,
        "email": f"{name}@example.com",
        "password": "made-up-password-1",
    }
    try:
        token = send(client, "sign up", "POST", "/auth/signup", json=details)["access_token"]
        me = {"Authorization": f"Bearer {token}"}
        first = send(client, "questions 1", "GET", "/assessment/questions", headers=me)["questions"]
        answers = {q["id"]: (i * 7 + number) % 5 + 1 for i, q in enumerate(first)}
        body = {"answers": answers, "picks": []}
        second = send(client, "questions 2", "POST", "/assessment/questions", headers=me, json=body)
        if second["pick"]:
            body["picks"] = [field["key"] for field in second["choices"][: second["pick"]]]
            path = "/assessment/questions"
            second = send(client, "questions 2", "POST", path, headers=me, json=body)
        for i, question in enumerate(second["questions"]):
            answers[question["id"]] = (i * 3 + number) % 5 + 1
        send(client, "submit", "POST", "/assessment", headers=me, json=body)
        return len(send(client, "results", "GET", "/assessment", headers=me)) == 1
    except httpx.HTTPError:
        return False


def main() -> None:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument("address")
    parser.add_argument("--students", type=int, default=200)
    args = parser.parse_args()
    address = urlsplit(args.address)
    if address.scheme != "http" or address.hostname not in ("localhost", "127.0.0.1", "::1"):
        sys.exit("This only runs against a server on this PC.")
    if address.port in (None, 8000):
        sys.exit("Use another port than 8000, so no made-up students end up in the dev database.")

    started = time.perf_counter()
    # trust_env=False, so a proxy on this PC can't send the requests anywhere else.
    limits = httpx.Limits(max_connections=None, max_keepalive_connections=0)
    with (
        httpx.Client(base_url=args.address, timeout=60, trust_env=False, limits=limits) as client,
        ThreadPoolExecutor(args.students) as pool,
    ):
        done = list(pool.map(lambda n: be_a_student(client, n), range(args.students)))
    took = time.perf_counter() - started

    print(f"{sum(done)} of {args.students} students got their results, in {took:.1f} s.\n")
    print(f"{'':12}{'requests':>9}{'median':>9}{'95%':>9}{'slowest':>9}")
    for step, taken in times.items():
        p95 = quantiles(taken, n=20)[-1] if len(taken) > 1 else taken[0]
        print(f"{step:12}{len(taken):9}{median(taken):8.2f}s{p95:8.2f}s{max(taken):8.2f}s")
    for error, count in errors.most_common():
        print(f"{count} x {error}")
    sys.exit(0 if all(done) else 1)


if __name__ == "__main__":
    main()

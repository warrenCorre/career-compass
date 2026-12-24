"""Setup commands: python -m app.cli seed | create-admin EMAIL | reset-admin EMAIL"""

import argparse
import getpass
import json
import sys
from pathlib import Path

import pyotp
from pydantic import TypeAdapter
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.db import SessionLocal
from app.models import Admin, AdminSession, Category, Course
from app.schemas import Email
from app.security import encrypt_totp_secret, hash_password

COURSES_FILE = Path(__file__).parent / "data" / "courses.json"
MIN_ADMIN_PASSWORD = 12


def seed(db: Session) -> int:
    """Add missing categories and courses. Existing ones are left as the admin edited them."""
    added = 0
    for position, item in enumerate(json.loads(COURSES_FILE.read_text("utf-8")), start=1):
        courses = item.pop("courses")
        category = db.scalar(select(Category).where(Category.name == item["name"]))
        if not category:
            category = Category(**item, position=position)
            db.add(category)
        for course in courses:
            if not db.scalar(select(Course.id).where(Course.code == course["code"])):
                db.add(Course(**course, category=category))
                added += 1
    db.commit()
    return added


def save_admin(db: Session, email: str, password: str, *, reset: bool = False) -> str:
    """Create an admin, or give one a new password and 2FA key. Returns the 2FA key."""
    admin = db.scalar(select(Admin).where(Admin.email == email))
    if reset and not admin:
        raise ValueError("No admin has that email.")
    if admin and not reset:
        raise ValueError("That admin already exists. Use reset-admin instead.")
    if len(password) < MIN_ADMIN_PASSWORD:
        raise ValueError(f"Use at least {MIN_ADMIN_PASSWORD} characters.")

    secret = pyotp.random_base32()
    admin = admin or Admin(email=email)
    admin.password_hash = hash_password(password)
    admin.totp_secret = encrypt_totp_secret(secret)
    admin.totp_last_step = 0
    db.add(admin)
    db.flush()
    db.execute(delete(AdminSession).where(AdminSession.admin_id == admin.id))
    db.commit()
    return secret


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("seed")
    for name in ("create-admin", "reset-admin"):
        commands.add_parser(name).add_argument("email")
    args = parser.parse_args()

    with SessionLocal() as db:
        if args.command == "seed":
            print(f"Added {seed(db)} courses.")
            return
        try:
            email = TypeAdapter(Email).validate_python(args.email)
            password = getpass.getpass("Password: ")
            if password != getpass.getpass("Same password again: "):
                raise ValueError("The passwords don't match.")
            secret = save_admin(db, email, password, reset=args.command == "reset-admin")
        except ValueError as error:
            sys.exit(str(error))
        print("\nSaved. Add this key to your authenticator app. It is only shown once:\n")
        print(f"  Account: CareerCompass ({email})\n  Key:     {secret}\n  Type:    Time based\n")


if __name__ == "__main__":
    main()

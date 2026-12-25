"""Commands: python -m app.cli COMMAND

seed                   add missing courses
create-admin EMAIL     reset-admin EMAIL
draft-guides CODE...   have Gemini draft course guides (--all for every course without one)
publish-guide CODE     read a draft, then show it to students
"""

import argparse
import getpass
import json
import sys
from pathlib import Path

import pyotp
from pydantic import TypeAdapter
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app import facts, guides
from app.config import settings
from app.db import SessionLocal
from app.models import Admin, AdminSession, Category, Course, CourseGuide
from app.schemas import MIN_ADMIN_PASSWORD, Email, GuideContent
from app.security import encrypt_totp_secret, hash_password

COURSES_FILE = Path(__file__).parent / "data" / "courses.json"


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
    admin = admin or Admin(email=email, role="admin")
    admin.password_hash = hash_password(password)
    admin.totp_secret = encrypt_totp_secret(secret)
    admin.totp_last_step = 0
    admin.invite_hash = admin.invite_expires_at = None
    db.add(admin)
    db.flush()
    db.execute(delete(AdminSession).where(AdminSession.admin_id == admin.id))
    db.commit()
    return secret


def print_guide(course: Course, content: GuideContent) -> None:
    titles = {job["code"]: job["title"] for job in facts.jobs_for(course.code)}
    print(f"\n== {course.code}: {course.name}\n\n{content.summary}\n")
    for job in content.jobs:
        print(f"  {titles[job.code]}: {job.text}")
    for heading, lines in (("Good fit", content.good_fit), ("Think about", content.think_about)):
        print(f"\n  {heading}", *(f"  - {line}" for line in lines), sep="\n")


def draft_guides(db: Session, codes: list[str], every: bool) -> None:
    if not settings.gemini_api_key.get_secret_value():
        raise ValueError("Add your Gemini key to GEMINI_API_KEY in backend/.env first.")
    query = select(Course).order_by(Course.id)
    if every:
        query = query.where(Course.id.not_in(select(CourseGuide.course_id)))
    else:
        query = query.where(Course.code.in_(codes))
    courses = db.scalars(query).all()
    if unknown := set(codes) - {course.code for course in courses}:
        raise ValueError(f"No course has the code {', '.join(sorted(unknown))}.")
    for course in courses:
        try:
            draft = guides.write_draft(db, course)
        except guides.RefusedDraft as error:
            print(f"\n== {course.code}: {error}")
            continue
        print_guide(course, GuideContent.model_validate(draft.content))


def publish_guide(db: Session, code: str) -> None:
    course = db.scalar(select(Course).where(Course.code == code))
    draft = db.get(CourseGuide, (course.id, "draft")) if course else None
    if not draft:
        raise ValueError(f"{code} has no draft.")
    content = GuideContent.model_validate(draft.content)
    print_guide(course, content)
    if input("\nIs all of this true, and ready for students? (yes/no) ").strip().lower() != "yes":
        print("Not published. The draft is still there.")
        return
    guides.publish(db, course, content, None)
    print("Published.")


def main() -> None:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("seed")
    for name in ("create-admin", "reset-admin"):
        commands.add_parser(name).add_argument("email")
    draft = commands.add_parser("draft-guides")
    draft.add_argument("codes", nargs="*")
    draft.add_argument("--all", action="store_true")
    commands.add_parser("publish-guide").add_argument("code")
    args = parser.parse_args()

    with SessionLocal() as db:
        if args.command == "seed":
            print(f"Added {seed(db)} courses.")
            return
        if args.command in ("draft-guides", "publish-guide"):
            sys.stdout.reconfigure(encoding="utf-8")
            try:
                if args.command == "draft-guides":
                    draft_guides(db, args.codes, args.all)
                else:
                    publish_guide(db, args.code)
            except (ValueError, guides.GuideError) as error:
                sys.exit(str(error))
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

import uuid
from datetime import date, datetime
from typing import Annotated, Literal

from pydantic import (
    AfterValidator,
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    StringConstraints,
)

# What people try first when they guess passwords, often with numbers after it.
_EASY_WORDS = {
    *("password", "passw0rd", "p@ssw0rd", "p@ssword", "qwerty", "qwertyuiop", "asdfghjkl"),
    *("iloveyou", "mahalkita", "mahalko", "pilipinas", "philippines", "letmein", "welcome"),
    *("abc", "abcd", "abcde", "abcdef", "abcdefg", "student", "admin", "administrator"),
    *("careercompass", "sunshine", "princess", "football", "basketball", "monkey", "dragon"),
    *("superman", "batman", "pokemon", "blackpink", "changeme", "secret", "q1w2e3r4", "1q2w3e4r"),
}


def _new_password(value: str) -> str:
    if not any(c.isdigit() for c in value):
        raise ValueError("Password must contain at least one number")
    plain = value.lower()
    word = plain.strip("0123456789!@#$%^&*._- ")
    if not word or word in _EASY_WORDS or plain in _EASY_WORDS:
        raise ValueError("That password is easy to guess. Add a few words that only you would use.")
    return value


Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=50)]
Username = Annotated[
    str, StringConstraints(strip_whitespace=True, to_lower=True, pattern=r"^[A-Za-z0-9_.]{3,30}$")
]
Email = Annotated[EmailStr, AfterValidator(str.lower)]
Age = Annotated[int, Field(ge=17, le=100)]
NewPassword = Annotated[str, Field(min_length=8, max_length=128), AfterValidator(_new_password)]
Password = Annotated[str, Field(min_length=1, max_length=128)]
MIN_ADMIN_PASSWORD = 12
InviteToken = Annotated[str, Field(min_length=20, max_length=100)]
SixDigits = Annotated[str, StringConstraints(pattern=r"^[0-9]{6}$")]


class FromDb(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class Message(BaseModel):
    message: str


class SignupIn(BaseModel):
    first_name: Name
    last_name: Name
    age: Age
    username: Username
    email: Email
    password: NewPassword


class UsernameIn(BaseModel):
    username: Username


class UsernameOut(BaseModel):
    available: bool


class LoginIn(BaseModel):
    identifier: Annotated[
        str,
        StringConstraints(strip_whitespace=True, to_lower=True, min_length=1, max_length=254),
    ]
    password: Password


class RefreshIn(BaseModel):
    refresh_token: Annotated[str, Field(max_length=100)]


class ForgotPasswordIn(BaseModel):
    email: Email


class ResetPasswordIn(BaseModel):
    email: Email
    code: SixDigits
    new_password: NewPassword


class UserOut(FromDb):
    id: uuid.UUID
    first_name: str
    last_name: str
    age: int
    username: str
    email: str
    created_at: datetime


class TokensOut(BaseModel):
    access_token: str
    refresh_token: str


class SessionOut(TokensOut):
    user: UserOut


class ProfileIn(BaseModel):
    first_name: Name | None = None
    last_name: Name | None = None
    age: Age | None = None


class ChangePasswordIn(BaseModel):
    password: Password
    new_password: NewPassword


class DeleteAccountIn(BaseModel):
    password: Password


class CourseOut(FromDb):
    id: int
    code: str
    name: str
    icon: str
    color: str


class CategoryOut(FromDb):
    id: int
    name: str
    description: str
    icon: str
    color: str
    courses: list[CourseOut]


class QuestionOut(FromDb):
    id: str
    text: str


class FirstPartOut(BaseModel):
    version: int
    questions: list[QuestionOut]


class FieldOut(BaseModel):
    key: str
    name: str


class SecondPartOut(BaseModel):
    """When fields tie, `choices` lists them and the student picks `pick` of them.

    `questions` is empty until they have.
    """

    fields: list[FieldOut]
    choices: list[FieldOut]
    pick: int
    questions: list[QuestionOut]


class AnswersIn(BaseModel):
    """Question ids, each with an answer from 1 (not like me) to 5 (very much like me)."""

    answers: Annotated[
        dict[Annotated[str, Field(max_length=50)], Annotated[int, Field(ge=1, le=5, strict=True)]],
        Field(max_length=100),
    ]
    picks: Annotated[list[Annotated[str, Field(max_length=50)]], Field(max_length=8)] = []


class ReasonOut(BaseModel):
    kind: Literal["strength", "enjoy", "able", "watch"]
    text: str


class CourseMatchOut(BaseModel):
    code: str
    name: str
    field: str
    score: int
    level: Literal["strong", "good", "possible"]
    reasons: list[ReasonOut]


class SkillOut(FromDb):
    kind: Literal["strength", "enjoy", "able"]
    label: str


class AssessmentOut(BaseModel):
    id: uuid.UUID
    created_at: datetime
    fields: list[str]
    close_call: bool
    matches: list[CourseMatchOut]
    skills: list[SkillOut]


Sentence = Annotated[str, Field(min_length=10, max_length=300)]


class GuideJob(BaseModel):
    code: str
    text: Annotated[str, Field(min_length=20, max_length=500)]


class GuideContent(BaseModel):
    summary: Annotated[str, Field(min_length=40, max_length=700)]
    jobs: Annotated[list[GuideJob], Field(min_length=1, max_length=6)]
    good_fit: Annotated[list[Sentence], Field(min_length=2, max_length=5)]
    think_about: Annotated[list[Sentence], Field(min_length=2, max_length=4)]


class JobOut(BaseModel):
    code: str
    title: str
    description: str
    tasks: list[str]


class PayOut(BaseModel):
    """Average monthly pay in pesos, over everyone working in the industry."""

    year: int
    industry: str | None
    monthly: int
    monthly_all: int


class SourceOut(BaseModel):
    name: str
    publisher: str
    url: str


class ExamOut(BaseModel):
    name: str
    url: str


class AidProgramOut(BaseModel):
    id: str
    name: str
    provider: str
    gives: str
    who: list[str]
    note: str | None
    timing: str
    url: str


class AidOut(BaseModel):
    checked: date
    programs: list[AidProgramOut]


class SchoolOut(BaseModel):
    name: str
    type: Literal["state", "local", "private"] | None
    address: str
    region: str
    website: str | None
    free_tuition: bool


class SchoolsOut(BaseModel):
    total: int
    schools: list[SchoolOut]
    regions: list[str]
    retrieved: date
    source: SourceOut


class CourseDetailOut(BaseModel):
    code: str
    name: str
    field: str
    jobs: list[JobOut]
    pay: PayOut | None
    exam: ExamOut | None
    guide: GuideContent | None
    sources: list[SourceOut]


class AdminGuideOut(BaseModel):
    code: str
    name: str
    draft: GuideContent | None
    published: GuideContent | None
    version: str  # sent back when publishing


class PublishIn(BaseModel):
    content: GuideContent
    version: str  # what the reviewer had opened


class AdminLoginIn(BaseModel):
    email: Email
    password: Password
    code: SixDigits


class AdminOut(FromDb):
    id: uuid.UUID
    email: str
    role: Literal["admin", "staff"]


class StaffIn(BaseModel):
    email: Email


class StaffOut(BaseModel):
    id: uuid.UUID
    email: str
    ready: bool  # they accepted their invite


class InviteOut(BaseModel):
    token: str  # only ever shown here
    expires_at: datetime


class InviteTokenIn(BaseModel):
    token: InviteToken


class InviteDetailsOut(BaseModel):
    email: str
    totp_key: str
    totp_url: str


class AcceptInviteIn(InviteTokenIn):
    password: Annotated[str, Field(min_length=MIN_ADMIN_PASSWORD, max_length=128)]
    code: SixDigits


class AdminUserOut(UserOut):
    is_active: bool
    last_login_at: datetime | None


class AdminUserIn(BaseModel):
    is_active: bool


class CourseCountOut(BaseModel):
    code: str
    name: str
    students: int


class OverviewOut(BaseModel):
    students: int
    new_students: int  # in the last 7 days
    students_with_results: int
    top_courses: list[CourseCountOut]  # by how many students have it as their latest best match
    drafts: int
    published: int
    courses: int


class AdminUsersOut(BaseModel):
    total: int
    users: list[AdminUserOut]

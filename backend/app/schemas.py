import uuid
from datetime import datetime
from typing import Annotated

from pydantic import (
    AfterValidator,
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    StringConstraints,
)


def _has_number(value: str) -> str:
    if not any(c.isdigit() for c in value):
        raise ValueError("Password must contain at least one number")
    return value


Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=50)]
Username = Annotated[
    str, StringConstraints(strip_whitespace=True, to_lower=True, pattern=r"^[A-Za-z0-9_.]{3,30}$")
]
Email = Annotated[EmailStr, AfterValidator(str.lower)]
Age = Annotated[int, Field(ge=17, le=100)]
NewPassword = Annotated[str, Field(min_length=8, max_length=128), AfterValidator(_has_number)]
Password = Annotated[str, Field(min_length=1, max_length=128)]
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


class AdminLoginIn(BaseModel):
    email: Email
    password: Password
    code: SixDigits


class AdminOut(FromDb):
    id: uuid.UUID
    email: str


class AdminUserOut(UserOut):
    is_active: bool
    last_login_at: datetime | None


class AdminUsersOut(BaseModel):
    total: int
    users: list[AdminUserOut]

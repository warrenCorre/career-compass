from pathlib import Path
from typing import Literal

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    # .env.local, because an old v1 .env may still be on disk.
    model_config = SettingsConfigDict(env_file=BACKEND_DIR / ".env.local", extra="ignore")

    environment: Literal["development", "production"] = "production"
    database_url: str
    secret_key: SecretStr = Field(min_length=32)
    web_origins: str = ""
    brevo_api_key: SecretStr = SecretStr("")
    mail_from: str = ""
    gemini_api_key: SecretStr = SecretStr("")
    gemini_model: str = "gemini-3.8-flash"

    @property
    def sqlalchemy_url(self) -> str:
        # Hosts hand out postgres:// or postgresql://, SQLAlchemy needs the driver named.
        _, _, rest = self.database_url.partition("://")
        return f"postgresql+psycopg://{rest}"

    @property
    def allowed_origins(self) -> list[str]:
        return [o.strip().rstrip("/") for o in self.web_origins.split(",") if o.strip()]


settings = Settings()

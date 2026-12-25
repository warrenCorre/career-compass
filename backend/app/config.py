from pathlib import Path
from typing import Literal

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=BACKEND_DIR / ".env", extra="ignore")

    environment: Literal["development", "production"] = "production"
    database_url: str
    secret_key: SecretStr = Field(min_length=32)
    web_origins: str = ""
    brevo_api_key: SecretStr = SecretStr("")
    mail_from: str = ""
    gemini_api_key: SecretStr = SecretStr("")
    # In order of preference. All of them have a free tier.
    gemini_models: list[str] = ["gemini-helium", "gemini-3.6-flash", "gemini-3.5-flash-lite"]

    @property
    def sqlalchemy_url(self) -> str:
        # Hosts hand out postgres:// or postgresql://, SQLAlchemy needs the driver named.
        _, _, rest = self.database_url.partition("://")
        return f"postgresql+psycopg://{rest}"

    @property
    def allowed_origins(self) -> list[str]:
        return [o.strip().rstrip("/") for o in self.web_origins.split(",") if o.strip()]

    def check(self) -> None:
        """Refuse to start in production without what it needs."""
        needed = {
            "BREVO_API_KEY": self.brevo_api_key.get_secret_value(),
            "MAIL_FROM": self.mail_from,
            "WEB_ORIGINS": self.allowed_origins,
        }
        missing = [name for name, value in needed.items() if not value]
        if self.environment == "production" and missing:
            raise RuntimeError(f"Set these before starting in production: {', '.join(missing)}")


settings = Settings()

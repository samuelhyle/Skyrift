from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=None, extra="ignore")

    database_url: str = Field(..., alias="DATABASE_URL")
    jwt_secret: str = Field(..., alias="JWT_SECRET")
    access_token_expire_minutes: int = Field(60 * 24 * 7, alias="ACCESS_TOKEN_EXPIRE_MINUTES")
    cors_origins: str = Field("", alias="CORS_ORIGINS")
    forecast_mode: str = Field("stub", alias="FORECAST_MODE")
    media_dir: str = Field("/data/uploads", alias="MEDIA_DIR")


settings = Settings()

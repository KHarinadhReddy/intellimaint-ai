from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    APP_NAME: str = "IntelliMaint AI"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = True

    HOST: str = "0.0.0.0"
    PORT: int = 8000

    DATABASE_URL: str = "sqlite:///./intellimaint.db"

    SECRET_KEY: str = "dev-secret-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

    SIMULATION_MODE: bool = True
    SIMULATION_INTERVAL_SECONDS: int = 3
    SEED_HISTORICAL_DAYS: int = 30

    # CORS (comma-separated origins; "*" allows any origin for public read-only demos)
    CORS_ORIGINS: str = "*"

    MQTT_BROKER_HOST: str = "localhost"
    MQTT_BROKER_PORT: int = 1883
    MQTT_USERNAME: str = ""
    MQTT_PASSWORD: str = ""

    ML_MODEL_PATH: str = "./ml_models"
    RETRAIN_THRESHOLD_DRIFT: float = 0.3

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


settings = Settings()

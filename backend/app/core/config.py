"""
Application configuration settings
"""
from pydantic_settings import BaseSettings
from functools import lru_cache

class Settings(BaseSettings):
    # App settings
    APP_NAME: str = "WalkWithMe API"
    DEBUG: bool = True
    
    # Database
    DATABASE_URL: str = "sqlite:///./walkwithme.db"
    
    # Gemini API
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-1.5-flash"
    
    # Image Quest Settings
    QUEST_RADIUS_METERS: float = 50.0
    MIN_CONFIDENCE_SCORE: float = 0.75  # Minimum similarity score to award points
    
    # Points system
    QUEST_COMPLETION_POINTS: int = 100
    
    class Config:
        env_file = ".env"
        case_sensitive = True

@lru_cache()
def get_settings():
    return Settings()

settings = get_settings()

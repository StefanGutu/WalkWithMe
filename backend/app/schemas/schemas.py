"""
Pydantic schemas for request/response validation
"""
from pydantic import BaseModel, EmailStr, Field
from datetime import datetime
from typing import Optional

# User Schemas
class UserBase(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: EmailStr

class UserCreate(UserBase):
    pass

class UserResponse(UserBase):
    id: int
    total_points: int
    created_at: datetime
    
    class Config:
        from_attributes = True

# ImageQuest Schemas
class ImageQuestBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
    radius_meters: float = Field(default=50.0, gt=0)
    reference_image_url: str
    points_reward: int = Field(default=100, gt=0)
    difficulty_level: str = Field(default="medium", pattern="^(easy|medium|hard)$")

class ImageQuestCreate(ImageQuestBase):
    pass

class ImageQuestResponse(ImageQuestBase):
    id: int
    historical_fact: Optional[str] = None
    is_active: bool
    created_at: datetime
    
    class Config:
        from_attributes = True

# Quest Submission Schemas
class QuestSubmissionCreate(BaseModel):
    quest_id: int
    submitted_image_url: str
    submission_latitude: float = Field(..., ge=-90, le=90)
    submission_longitude: float = Field(..., ge=-180, le=180)

class QuestSubmissionResponse(BaseModel):
    id: int
    user_id: int
    quest_id: int
    submitted_image_url: str
    submission_latitude: float
    submission_longitude: float
    distance_from_target: Optional[float]
    is_location_valid: bool
    confidence_score: Optional[float]
    is_approved: bool
    points_awarded: int
    submitted_at: datetime
    validated_at: Optional[datetime]
    
    class Config:
        from_attributes = True

# Validation Result Schema
class ValidationResult(BaseModel):
    is_approved: bool
    confidence_score: float
    is_location_valid: bool
    distance_from_target: float
    points_awarded: int
    message: str

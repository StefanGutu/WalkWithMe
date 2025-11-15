"""
ImageQuest endpoints for quest management and submission validation
"""
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime

from app.db.database import get_db
from app.models.models import ImageQuest, QuestSubmission, User
from app.schemas.schemas import (
    ImageQuestCreate, 
    ImageQuestResponse,
    QuestSubmissionCreate,
    QuestSubmissionResponse,
    ValidationResult
)
from app.services.gemini_service import gemini_service
from app.services.geo_service import calculate_distance, is_within_radius
from app.core.config import settings

router = APIRouter()

@router.post("/", response_model=ImageQuestResponse)
async def create_quest(
    quest: ImageQuestCreate, 
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    """
    Create a new ImageQuest with AI-generated historical fact
    """
    # Create quest without historical fact first
    db_quest = ImageQuest(
        name=quest.name,
        description=quest.description,
        latitude=quest.latitude,
        longitude=quest.longitude,
        radius_meters=quest.radius_meters,
        reference_image_url=quest.reference_image_url,
        points_reward=quest.points_reward,
        difficulty_level=quest.difficulty_level
    )
    
    db.add(db_quest)
    db.commit()
    db.refresh(db_quest)
    
    # Generate historical fact in background
    background_tasks.add_task(
        generate_and_update_fact,
        db_quest.id,
        quest.name,
        quest.reference_image_url,
        quest.latitude,
        quest.longitude
    )
    
    return db_quest

async def generate_and_update_fact(
    quest_id: int,
    location_name: str,
    image_url: str,
    latitude: float,
    longitude: float
):
    """Background task to generate and update historical fact"""
    from app.db.database import SessionLocal
    
    try:
        fact = await gemini_service.generate_historical_fact(
            location_name=location_name,
            image_path=image_url,
            latitude=latitude,
            longitude=longitude
        )
        
        # Update quest with generated fact
        db = SessionLocal()
        quest = db.query(ImageQuest).filter(ImageQuest.id == quest_id).first()
        if quest:
            quest.historical_fact = fact
            db.commit()
        db.close()
    except Exception as e:
        print(f"Error generating fact for quest {quest_id}: {str(e)}")

@router.get("/", response_model=List[ImageQuestResponse])
async def list_quests(
    skip: int = 0, 
    limit: int = 100, 
    active_only: bool = True,
    db: Session = Depends(get_db)
):
    """List all image quests"""
    query = db.query(ImageQuest)
    if active_only:
        query = query.filter(ImageQuest.is_active == True)
    
    quests = query.offset(skip).limit(limit).all()
    return quests

@router.get("/{quest_id}", response_model=ImageQuestResponse)
async def get_quest(quest_id: int, db: Session = Depends(get_db)):
    """Get quest by ID"""
    quest = db.query(ImageQuest).filter(ImageQuest.id == quest_id).first()
    if not quest:
        raise HTTPException(status_code=404, detail="Quest not found")
    return quest

@router.post("/submit/{user_id}", response_model=ValidationResult)
async def submit_quest_attempt(
    user_id: int,
    submission: QuestSubmissionCreate,
    db: Session = Depends(get_db)
):
    """
    Submit a quest attempt with photo and location validation
    
    Process:
    1. Validate user exists
    2. Validate quest exists
    3. Check if user is within 50m radius
    4. Use Gemini to compare images
    5. Award points if validation passes
    """
    # Validate user
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Validate quest
    quest = db.query(ImageQuest).filter(ImageQuest.id == submission.quest_id).first()
    if not quest:
        raise HTTPException(status_code=404, detail="Quest not found")
    
    if not quest.is_active:
        raise HTTPException(status_code=400, detail="Quest is not active")
    
    # Check if user already completed this quest
    existing_submission = db.query(QuestSubmission).filter(
        QuestSubmission.user_id == user_id,
        QuestSubmission.quest_id == submission.quest_id,
        QuestSubmission.is_approved == True
    ).first()
    
    if existing_submission:
        raise HTTPException(status_code=400, detail="Quest already completed")
    
    # Calculate distance from target
    distance = calculate_distance(
        quest.latitude,
        quest.longitude,
        submission.submission_latitude,
        submission.submission_longitude
    )
    
    # Check if within radius
    is_location_valid = is_within_radius(
        quest.latitude,
        quest.longitude,
        submission.submission_latitude,
        submission.submission_longitude,
        quest.radius_meters
    )
    
    # Initialize validation variables
    confidence_score = 0.0
    is_approved = False
    points_awarded = 0
    message = ""
    
    if not is_location_valid:
        message = f"You are {distance:.1f}m from the target location. Must be within {quest.radius_meters}m."
    else:
        # Compare images using Gemini
        try:
            confidence_score, explanation = await gemini_service.compare_images(
                reference_image_path=quest.reference_image_url,
                submitted_image_path=submission.submitted_image_url
            )
            
            # Check if confidence meets threshold
            if confidence_score >= settings.MIN_CONFIDENCE_SCORE:
                is_approved = True
                points_awarded = quest.points_reward
                
                # Update user points
                user.total_points += points_awarded
                
                message = f"Quest completed! You earned {points_awarded} points. {explanation}"
            else:
                message = f"The photos don't match well enough (confidence: {confidence_score:.2%}). Try taking a photo from a different angle or closer to the reference image."
        
        except Exception as e:
            message = f"Error validating images: {str(e)}"
    
    # Create submission record
    db_submission = QuestSubmission(
        user_id=user_id,
        quest_id=submission.quest_id,
        submitted_image_url=submission.submitted_image_url,
        submission_latitude=submission.submission_latitude,
        submission_longitude=submission.submission_longitude,
        distance_from_target=distance,
        is_location_valid=is_location_valid,
        confidence_score=confidence_score,
        is_approved=is_approved,
        points_awarded=points_awarded,
        validated_at=datetime.utcnow() if is_location_valid else None
    )
    
    db.add(db_submission)
    db.commit()
    
    return ValidationResult(
        is_approved=is_approved,
        confidence_score=confidence_score,
        is_location_valid=is_location_valid,
        distance_from_target=distance,
        points_awarded=points_awarded,
        message=message
    )

@router.get("/submissions/{user_id}", response_model=List[QuestSubmissionResponse])
async def get_user_submissions(
    user_id: int,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db)
):
    """Get all submissions for a user"""
    submissions = db.query(QuestSubmission).filter(
        QuestSubmission.user_id == user_id
    ).offset(skip).limit(limit).all()
    
    return submissions

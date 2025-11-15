"""
FastAPI Backend for WalkWithMe - ImageQuest Feature
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from app.api.routes import image_quest, users, health
from app.db.database import engine, Base

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Create database tables
    Base.metadata.create_all(bind=engine)
    yield
    # Shutdown: cleanup if needed

app = FastAPI(
    title="WalkWithMe API",
    description="Backend API for ImageQuest location-based photo challenges",
    version="1.0.0",
    lifespan=lifespan
)

# CORS middleware for React Native app
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Update with specific origins in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(health.router, prefix="/api/v1", tags=["Health"])
app.include_router(users.router, prefix="/api/v1/users", tags=["Users"])
app.include_router(image_quest.router, prefix="/api/v1/quests", tags=["ImageQuests"])

@app.get("/")
async def root():
    return {
        "message": "WalkWithMe API",
        "version": "1.0.0",
        "docs": "/docs"
    }

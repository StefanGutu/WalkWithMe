# WalkWithMe Backend

FastAPI backend for the WalkWithMe mobile app, featuring ImageQuest location-based photo challenges with AI-powered image comparison using Google's Gemini API.

## Features

- 🎯 **ImageQuest System**: Location-based photo challenges
- 🤖 **AI Image Comparison**: Uses Gemini API to validate submitted photos against reference images
- 📍 **Geolocation Validation**: 50-meter radius check for quest locations
- 🎓 **Auto-Generated Facts**: AI-generated historical and fun facts about locations
- 🏆 **Points System**: Reward users for successful quest completion
- 📊 **User Management**: Track user progress and submissions

## Why Gemini API?

Gemini API is essential for:

1. **Image Comparison**: Compare user-submitted photos with reference images to verify they're at the correct location
2. **Confidence Scoring**: Provides similarity scores to determine if photos match (highly identical location)
3. **Historical Facts**: Automatically generates interesting historical or fun facts about quest locations
4. **Multi-modal AI**: Analyzes both images and generates contextual text about locations

## Tech Stack

- **FastAPI**: Modern, fast web framework
- **SQLAlchemy**: SQL toolkit and ORM
- **Pydantic**: Data validation
- **Google Gemini API**: AI-powered image comparison and content generation
- **SQLite**: Database (easily switchable to PostgreSQL/MySQL)

## Setup Instructions

### 1. Prerequisites

- Python 3.8+
- Google Gemini API key (get it from [Google AI Studio](https://makersuite.google.com/app/apikey))

### 2. Installation

```bash
# Navigate to backend directory
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# On Windows:
venv\Scripts\activate
# On macOS/Linux:
# source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

### 3. Configuration

```bash
# Copy environment template
copy .env.example .env

# Edit .env and add your Gemini API key
# GEMINI_API_KEY=your_actual_api_key_here
```

### 4. Run the Server

```bash
# Start the development server
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at:
- API: http://localhost:8000
- Interactive docs: http://localhost:8000/docs
- Alternative docs: http://localhost:8000/redoc

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health

### Users
- `POST /api/v1/users/` - Create a new user
- `GET /api/v1/users/{user_id}` - Get user details
- `GET /api/v1/users/` - List all users

### ImageQuests
- `POST /api/v1/quests/` - Create a new quest (auto-generates historical fact)
- `GET /api/v1/quests/` - List all quests
- `GET /api/v1/quests/{quest_id}` - Get quest details
- `POST /api/v1/quests/submit/{user_id}` - Submit a quest attempt
- `GET /api/v1/quests/submissions/{user_id}` - Get user's submissions

## Database Schema

### User
- `id`: Primary key
- `username`: Unique username
- `email`: Unique email
- `total_points`: Accumulated points
- `created_at`: Registration timestamp

### ImageQuest
- `id`: Primary key
- `name`: Quest name
- `description`: Quest description
- `historical_fact`: AI-generated fact
- `latitude`, `longitude`: Quest location
- `radius_meters`: Allowed radius (default: 50m)
- `reference_image_url`: Reference photo URL
- `points_reward`: Points awarded on completion
- `difficulty_level`: easy/medium/hard
- `is_active`: Active status

### QuestSubmission
- `id`: Primary key
- `user_id`: Foreign key to User
- `quest_id`: Foreign key to ImageQuest
- `submitted_image_url`: User's photo
- `submission_latitude`, `submission_longitude`: Submission location
- `distance_from_target`: Distance in meters
- `is_location_valid`: Within radius check
- `confidence_score`: Gemini's similarity score
- `is_approved`: Quest completion status
- `points_awarded`: Points earned
- `submitted_at`, `validated_at`: Timestamps

## Quest Validation Process

1. **User Submission**: User submits photo + GPS coordinates
2. **Location Check**: Verify user is within 50m radius of target
3. **Image Comparison**: Gemini compares submitted photo with reference image
4. **Confidence Scoring**: Gemini provides similarity score (0.0-1.0)
5. **Validation**: If score ≥ 0.75 (configurable), quest is approved
6. **Points Award**: User receives points, total score updated

## Example Usage

### Create a User
```bash
curl -X POST "http://localhost:8000/api/v1/users/" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "explorer123",
    "email": "explorer@example.com"
  }'
```

### Create a Quest
```bash
curl -X POST "http://localhost:8000/api/v1/quests/" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Eiffel Tower",
    "description": "Find and photograph the iconic Eiffel Tower",
    "latitude": 48.8584,
    "longitude": 2.2945,
    "reference_image_url": "https://example.com/eiffel.jpg",
    "points_reward": 100,
    "difficulty_level": "medium"
  }'
```

### Submit Quest Attempt
```bash
curl -X POST "http://localhost:8000/api/v1/quests/submit/1" \
  -H "Content-Type: application/json" \
  -d '{
    "quest_id": 1,
    "submitted_image_url": "https://example.com/my-photo.jpg",
    "submission_latitude": 48.8586,
    "submission_longitude": 2.2946
  }'
```

## Configuration Options

Edit `.env` to customize:

- `QUEST_RADIUS_METERS`: Allowed distance from target (default: 50m)
- `MIN_CONFIDENCE_SCORE`: Minimum similarity score to pass (default: 0.75)
- `QUEST_COMPLETION_POINTS`: Default points per quest (default: 100)
- `GEMINI_MODEL`: AI model to use (default: gemini-1.5-flash)

## Integration with React Native App

Your React Native app should:

1. Request location permissions
2. Get user's GPS coordinates
3. Allow camera access for photo capture
4. Upload photos to cloud storage (Firebase, AWS S3, etc.)
5. Send API requests with image URLs and coordinates

Example integration:
```typescript
// In your React Native app
const submitQuest = async (questId: number, photoUri: string, coords: {lat: number, lon: number}) => {
  // 1. Upload photo to storage and get URL
  const imageUrl = await uploadPhoto(photoUri);
  
  // 2. Submit to backend
  const response = await fetch(`${API_URL}/api/v1/quests/submit/${userId}`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
      quest_id: questId,
      submitted_image_url: imageUrl,
      submission_latitude: coords.lat,
      submission_longitude: coords.lon
    })
  });
  
  const result = await response.json();
  // Handle validation result
};
```

## Development Notes

- Database auto-creates on first run
- Historical facts generated asynchronously in background
- Images can be stored locally or on cloud storage
- Confidence threshold and radius are configurable
- Supports multiple quests per location

## Production Deployment

For production:

1. Use PostgreSQL instead of SQLite
2. Set up proper CORS origins
3. Add authentication (JWT tokens)
4. Use environment variables for secrets
5. Deploy on cloud platform (AWS, GCP, Heroku, Railway)
6. Set up image storage (S3, Cloud Storage)
7. Add rate limiting and caching

## License

MIT License

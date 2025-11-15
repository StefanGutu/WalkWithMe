"""
Gemini API Service for image comparison and content generation
"""
import google.generativeai as genai
from typing import Tuple, Optional
import base64
from PIL import Image
import io
import requests
from app.core.config import settings

class GeminiService:
    def __init__(self):
        """Initialize Gemini API with API key"""
        genai.configure(api_key=settings.GEMINI_API_KEY)
        self.model = genai.GenerativeModel(settings.GEMINI_MODEL)
    
    async def compare_images(
        self, 
        reference_image_path: str, 
        submitted_image_path: str
    ) -> Tuple[float, str]:
        """
        Compare two images to determine if they show the same location
        
        Args:
            reference_image_path: Path or URL to the reference image
            submitted_image_path: Path or URL to the submitted image
            
        Returns:
            Tuple of (confidence_score, explanation)
        """
        try:
            # Load images
            ref_image = self._load_image(reference_image_path)
            sub_image = self._load_image(submitted_image_path)
            
            prompt = """
            Compare these two images and determine if they show the same location or landmark.
            Consider architectural features, distinctive elements, viewing angles, and overall scene composition.
            
            Provide:
            1. A confidence score from 0.0 to 1.0 indicating how similar the locations are
            2. A brief explanation of your assessment
            
            Format your response as:
            CONFIDENCE: <score>
            EXPLANATION: <your explanation>
            """
            
            response = self.model.generate_content([
                prompt,
                ref_image,
                sub_image
            ])
            
            # Parse response
            confidence_score, explanation = self._parse_comparison_response(response.text)
            
            return confidence_score, explanation
            
        except Exception as e:
            print(f"Error comparing images: {str(e)}")
            return 0.0, f"Error during comparison: {str(e)}"
    
    async def generate_historical_fact(
        self, 
        location_name: str, 
        image_path: str,
        latitude: float,
        longitude: float
    ) -> str:
        """
        Generate a historical or fun fact about a location
        
        Args:
            location_name: Name of the location/quest
            image_path: Path or URL to the location image
            latitude: Location latitude
            longitude: Location longitude
            
        Returns:
            Generated historical or fun fact
        """
        try:
            image = self._load_image(image_path)
            
            prompt = f"""
            This is an image of {location_name} located at coordinates ({latitude}, {longitude}).
            
            Generate an interesting historical fact or fun trivia about this location.
            The fact should be:
            - Engaging and memorable
            - 2-3 sentences long
            - Historically accurate or culturally relevant
            - Suitable for a location-based mobile game
            
            Do not include any preamble, just provide the fact directly.
            """
            
            response = self.model.generate_content([prompt, image])
            
            return response.text.strip()
            
        except Exception as e:
            print(f"Error generating historical fact: {str(e)}")
            return f"An interesting location to explore in {location_name}!"
    
    def _load_image(self, image_source: str) -> Image.Image:
        """
        Load image from file path or URL
        
        Args:
            image_source: File path or URL to image
            
        Returns:
            PIL Image object
        """
        if image_source.startswith(('http://', 'https://')):
            # Load from URL
            response = requests.get(image_source)
            image = Image.open(io.BytesIO(response.content))
        else:
            # Load from file
            image = Image.open(image_source)
        
        return image
    
    def _parse_comparison_response(self, response_text: str) -> Tuple[float, str]:
        """
        Parse Gemini's comparison response to extract confidence score and explanation
        
        Args:
            response_text: Raw response from Gemini
            
        Returns:
            Tuple of (confidence_score, explanation)
        """
        try:
            lines = response_text.strip().split('\n')
            confidence_score = 0.0
            explanation = ""
            
            for line in lines:
                if line.startswith('CONFIDENCE:'):
                    score_str = line.replace('CONFIDENCE:', '').strip()
                    confidence_score = float(score_str)
                elif line.startswith('EXPLANATION:'):
                    explanation = line.replace('EXPLANATION:', '').strip()
            
            # If parsing fails, try to extract a score from the text
            if confidence_score == 0.0:
                import re
                score_match = re.search(r'(\d+\.?\d*)', response_text)
                if score_match:
                    confidence_score = float(score_match.group(1))
                    if confidence_score > 1.0:
                        confidence_score = confidence_score / 100.0
                explanation = response_text
            
            return confidence_score, explanation
            
        except Exception as e:
            print(f"Error parsing response: {str(e)}")
            return 0.0, response_text

# Global instance
gemini_service = GeminiService()

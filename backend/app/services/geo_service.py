"""
Geolocation utilities for distance calculation
"""
from math import radians, cos, sin, asin, sqrt

def calculate_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """
    Calculate the great circle distance between two points on earth (in meters)
    Uses the Haversine formula
    
    Args:
        lat1: Latitude of point 1
        lon1: Longitude of point 1
        lat2: Latitude of point 2
        lon2: Longitude of point 2
        
    Returns:
        Distance in meters
    """
    # Convert decimal degrees to radians
    lat1, lon1, lat2, lon2 = map(radians, [lat1, lon1, lat2, lon2])
    
    # Haversine formula
    dlat = lat2 - lat1
    dlon = lon2 - lon1
    a = sin(dlat/2)**2 + cos(lat1) * cos(lat2) * sin(dlon/2)**2
    c = 2 * asin(sqrt(a))
    
    # Radius of earth in meters
    r = 6371000
    
    return c * r

def is_within_radius(
    target_lat: float, 
    target_lon: float, 
    current_lat: float, 
    current_lon: float, 
    radius_meters: float
) -> bool:
    """
    Check if current location is within specified radius of target location
    
    Args:
        target_lat: Target latitude
        target_lon: Target longitude
        current_lat: Current latitude
        current_lon: Current longitude
        radius_meters: Allowed radius in meters
        
    Returns:
        True if within radius, False otherwise
    """
    distance = calculate_distance(target_lat, target_lon, current_lat, current_lon)
    return distance <= radius_meters

import type { LatLng } from "@/domain/geo/grid";
import { latLngToCell } from "@/domain/geo/grid";
import {
  createInitialTrackingState,
  handleLocationUpdate,
  type TrackingState,
} from "@/domain/tracking/tracker";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Platform,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import MapView, { Circle } from "react-native-maps";

export default function MapScreen() {
  // Initial coordinates for Timișoara city center
  const [region, setRegion] = useState({
    latitude: 45.7537,
    longitude: 21.2257,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
  });

  // Starea de tracking (distanță, puncte, celule vizitate)
  const [trackingState, setTrackingState] = useState<TrackingState>(
    () => createInitialTrackingState()
  );

  // Puncte reprezentative pentru celulele vizitate (pt. hartă)
  const [visitedCellsLocations, setVisitedCellsLocations] = useState<LatLng[]>(
    []
  );

  // Get user's current location + urmărim mișcarea
  useEffect(() => {
    let subscription: any = null;

    (async () => {
      // Request location permission
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Permission denied",
          "Location permission is required to use this feature"
        );
        return;
      }

      // Get current location
      let location = await Location.getCurrentPositionAsync({});
      const currentLocation = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };

      // Update region to user's location
      setRegion({
        ...currentLocation,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });

      // Începem să urmărim mișcarea user-ului
      subscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 3000,   // la ~3 secunde
          distanceInterval: 5,  // sau dacă s-a mișcat > 5m
        },
        (loc) => {
          const newLoc: LatLng = {
            lat: loc.coords.latitude,
            lng: loc.coords.longitude,
          };

          setTrackingState((prevState) => {
            const result = handleLocationUpdate(prevState, newLoc);

            // Dacă a intrat într-o celulă nouă, adăugăm un cerc la poziția utilizatorului
            if (result.newCellVisited) {
              setVisitedCellsLocations((prev) => [...prev, newLoc]);
            }

            console.log("Total points:", result.state.points);
            return result.state;
          });
        }
      );
    })();

    // cleanup când se închide ecranul
    return () => {
      if (subscription) {
        subscription.remove();
      }
    };
  }, []);

  // Custom map style - hides POIs, businesses, labels, etc.
  const customMapStyle = [
    {
      featureType: "poi",
      elementType: "labels",
      stylers: [{ visibility: "on" }],
    },
    {
      featureType: "poi.business",
      stylers: [{ visibility: "on" }],
    },
    {
      featureType: "transit",
      elementType: "labels.icon",
      stylers: [{ visibility: "on" }],
    },
    {
      featureType: "transit.station",
      stylers: [{ visibility: "on" }],
    },
  ];

  const handleCameraPress = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();

      if (status !== "granted") {
        Alert.alert(
          "Permission Required",
          "Camera permission is required to take photos.",
          [{ text: "OK" }]
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const photo = result.assets[0];
        console.log("Photo captured:", photo.uri);

        Alert.alert(
          "Photo Captured!",
          "Your photo has been saved successfully.",
          [{ text: "OK" }]
        );
      }
    } catch (error) {
      console.error("Error launching camera:", error);
      Alert.alert("Error", "Failed to open camera. Please try again.", [
        { text: "OK" },
      ]);
    }
  };

  const handleMapPress = (event: any) => {
    const { latitude, longitude } = event.nativeEvent.coordinate;

    const loc: LatLng = { lat: latitude, lng: longitude };
    const cellId = latLngToCell(loc);

    console.log("Clicked cell:", cellId);

    // ========================== DECOMMENT FOR DEBUG PURPOSES ==========================

    // // 1) actualizăm trackingState (pentru logică)
    // setTrackingState((prev) => {
    //   const newState: TrackingState = {
    //     ...prev,
    //     visitedCells: new Set(prev.visitedCells),
    //   };
    //   newState.visitedCells.add(cellId);
    //   return newState;
    // });

    // // 2) punem cerc exact la locul apăsat (debug frumos)
    // setVisitedCellsLocations((prev) => [...prev, loc]);

    // ========================== DECOMMENT FOR DEBUG PURPOSES ==========================
  };

  const handleProfilePress = () => {
    // console.log("Profile button pressed");
    try {
      router.push("/profile");
      // console.log("Navigation to profile triggered");
    } catch (error) {
      // console.error("Error navigating to profile:", error);
      Alert.alert("Navigation Error", "Could not navigate to profile");
    }
  };

  const handleLeaderboardPress = () => {
    // console.log("Leaderboard button pressed");
    try {
      router.push("/leaderboard");
      // console.log("Navigation to leaderboard triggered");
    } catch (error) {
      // console.error("Error navigating to leaderboard:", error);
      Alert.alert("Navigation Error", "Could not navigate to leaderboard");
    }
  };

  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        region={region}
        customMapStyle={customMapStyle}
        showsUserLocation={true}
        showsMyLocationButton={false}
        showsCompass={false}
        showsScale={false}
        showsBuildings={false}
        showsTraffic={false}
        showsIndoors={false}
        toolbarEnabled={false}
        onPress={handleMapPress}
        pointerEvents="auto"
      >
        {visitedCellsLocations.map((loc, index) => (
          <Circle
            key={index}
            center={{
              latitude: loc.lat,
              longitude: loc.lng,
            }}
            radius={35}
            strokeWidth={0}
            fillColor="rgba(0, 255, 0, 0.45)"
          />
        ))}
      </MapView>

      {/* Top Left - Leaderboard Button */}
      <TouchableOpacity
        style={[styles.topButton, styles.topLeftButton]}
        onPress={handleLeaderboardPress}
        activeOpacity={0.8}
        accessible={true}
        accessibilityLabel="Leaderboard"
      >
        <Ionicons name="trophy" size={24} color="#3e5abcff" />
      </TouchableOpacity>

      {/* Top Right - My Account Button */}
      <TouchableOpacity
        style={[styles.topButton, styles.topRightButton]}
        onPress={handleProfilePress}
        activeOpacity={0.8}
        accessible={true}
        accessibilityLabel="Profile"
      >
        <Ionicons name="person" size={24} color="#3e5abcff" />
      </TouchableOpacity>

      {/* Bottom Center - Camera Button */}
      <TouchableOpacity
        style={styles.cameraButton}
        onPress={handleCameraPress}
        activeOpacity={0.8}
        accessible={true}
        accessibilityLabel="Camera"
      >
        <Ionicons name="camera" size={55} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  topButton: {
    position: "absolute",
    top: Platform.OS === "ios" ? 60 : 40,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
    zIndex: 10,
  },
  topLeftButton: {
    left: 20,
  },
  topRightButton: {
    right: 20,
  },
  cameraButton: {
    position: "absolute",
    bottom: 50,
    alignSelf: "center",
    left: "50%",
    marginLeft: -38.5,
    width: 77,
    height: 77,
    borderRadius: 38.5,
    backgroundColor: "#3e5abcff",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
    zIndex: 10,
  },
});

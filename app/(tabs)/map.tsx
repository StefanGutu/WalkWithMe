import QuestFormModal from "@/components/admin/QuestFormModal";
import QuestDetailsModal from "@/components/quest/QuestDetailsModal";
import type { LatLng } from "@/domain/geo/grid";
import { latLngToCell } from "@/domain/geo/grid";
import type { QuestLocation } from "@/models/QuestLocation";
import {
  createQuestLocation,
  getActiveQuestLocations,
  updateQuestLocation,
  deactivateQuestLocation,
} from "@/utils/firebase/quests";
import { useTracking } from "@/utils/tracking/TrackingContext";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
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
import MapView, { Circle, Marker } from "react-native-maps";

export default function MapScreen() {
  // Initial coordinates for Timișoara city center
  const [region, setRegion] = useState({
    latitude: 45.7537,
    longitude: 21.2257,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
  });

  // 🔹 Tracking global din Context (logica e mutată acolo)
  const { visitedCellsLocations, onLocationUpdate } = useTracking();

  // Admin state
  const [isAdmin, setIsAdmin] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [showQuestModal, setShowQuestModal] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [questLocations, setQuestLocations] = useState<QuestLocation[]>([]);

  // Quest details modal state (for all users)
  const [showQuestDetails, setShowQuestDetails] = useState(false);
  const [selectedQuest, setSelectedQuest] = useState<QuestLocation | null>(
    null
  );

  // Edit quest state (admin only)
  const [isEditingQuest, setIsEditingQuest] = useState(false);
  const [questToEdit, setQuestToEdit] = useState<QuestLocation | null>(null);

  // Check if user is admin
  useEffect(() => {
    const checkAdminStatus = async () => {
      const adminStatus = await AsyncStorage.getItem("isAdmin");
      setIsAdmin(adminStatus === "true");
    };
    checkAdminStatus();
  }, []);

  // Load quest locations
  useEffect(() => {
    const loadQuestLocations = async () => {
      const quests = await getActiveQuestLocations();
      setQuestLocations(quests);
    };
    loadQuestLocations();
  }, []);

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
          timeInterval: 3000, // la ~3 secunde
          distanceInterval: 5, // sau dacă s-a mișcat > 5m
        },
        (loc) => {
          const newLoc: LatLng = {
            lat: loc.coords.latitude,
            lng: loc.coords.longitude,
          };

          // Trimitem locația nouă către context (scor + celule + buffer)
          onLocationUpdate(newLoc);
        }
      );
    })();

    // cleanup când se închide ecranul
    return () => {
      if (subscription) {
        subscription.remove();
      }
    };
  }, [onLocationUpdate]);

  // Custom map style
  const customMapStyle = [
    {
      featureType: "poi",
      elementType: "labels",
      stylers: [{ visibility: "on" }],
    },
    {
      featureType: "poi.business",
      stylers: [{ visibility: "off" }],
    },
    {
      featureType: "transit",
      elementType: "labels.icon",
      stylers: [{ visibility: "off" }],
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
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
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

    // If admin is in edit mode, allow selecting location for quest
    if (isAdmin && isEditMode) {
      setSelectedLocation({ lat: latitude, lng: longitude });
      setShowQuestModal(true);
      return;
    }

    const loc: LatLng = { lat: latitude, lng: longitude };
    const cellId = latLngToCell(loc);

    console.log("Clicked cell:", cellId);

    // DOAR debug acum, nu modificăm tracking-ul aici
  };

  const handleToggleEditMode = () => {
    setIsEditMode(!isEditMode);
    Alert.alert(
      isEditMode ? "Edit Mode Disabled" : "Edit Mode Enabled",
      isEditMode
        ? "You can no longer create quest locations."
        : "Tap anywhere on the map to create a quest location."
    );
  };

  const handleQuestSubmit = async (questData: {
    latitude: number;
    longitude: number;
    title: string;
    description: string;
    imageUri: string;
  }) => {
    try {
      const adminEmail = "admin@walkwithme.com"; // You can get this from auth context if needed
      await createQuestLocation(questData, adminEmail);

      // Reload quest locations
      const quests = await getActiveQuestLocations();
      setQuestLocations(quests);
    } catch (error) {
      console.error("Error creating quest:", error);
      throw error;
    }
  };

  const handleQuestMarkerPress = (quest: QuestLocation) => {
    try {
      console.log("Quest marker pressed:", quest);

      // If admin, show action sheet with edit/delete options
      if (isAdmin) {
        Alert.alert(
          "Quest Options",
          "What would you like to do with this quest?",
          [
            {
              text: "View Details",
              onPress: () => {
                setSelectedQuest(quest);
                setShowQuestDetails(true);
              },
            },
            {
              text: "Edit Quest",
              onPress: () => {
                setQuestToEdit(quest);
                setIsEditingQuest(true);
                setShowQuestModal(true);
              },
            },
            {
              text: "Delete Quest",
              style: "destructive",
              onPress: () => handleDeleteQuest(quest.id),
            },
            {
              text: "Cancel",
              style: "cancel",
            },
          ]
        );
      } else {
        // Normal users just see details
        setSelectedQuest(quest);
        setShowQuestDetails(true);
      }
    } catch (error) {
      console.error("Error opening quest options:", error);
      Alert.alert("Error", "Could not open quest options. Please try again.");
    }
  };

  const handleDeleteQuest = async (questId: string) => {
    Alert.alert(
      "Delete Quest",
      "Are you sure you want to delete this quest location? This action cannot be undone.",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deactivateQuestLocation(questId);
              Alert.alert("Success", "Quest location deleted successfully!");

              // Reload quest locations
              const quests = await getActiveQuestLocations();
              setQuestLocations(quests);
            } catch (error) {
              console.error("Error deleting quest:", error);
              Alert.alert("Error", "Failed to delete quest location. Please try again.");
            }
          },
        },
      ]
    );
  };

  const handleQuestUpdate = async (questData: {
    latitude: number;
    longitude: number;
    title: string;
    description: string;
    imageUri: string;
  }) => {
    if (!questToEdit) return;

    try {
      const updateData: any = {
        title: questData.title,
        description: questData.description,
      };

      // Only include imageUri if it's different from the existing one (new upload)
      if (questData.imageUri !== questToEdit.imageUrl) {
        updateData.imageUri = questData.imageUri;
      }

      await updateQuestLocation(questToEdit.id, updateData);

      // Reload quest locations
      const quests = await getActiveQuestLocations();
      setQuestLocations(quests);

      // Reset edit state
      setIsEditingQuest(false);
      setQuestToEdit(null);
    } catch (error) {
      console.error("Error updating quest:", error);
      throw error;
    }
  };

  const handleProfilePress = () => {
    try {
      router.push("/profile");
    } catch (error) {
      Alert.alert("Navigation Error", "Could not navigate to profile");
    }
  };

  const handleLeaderboardPress = () => {
    try {
      router.push("/leaderboard");
    } catch (error) {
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
      >
        {visitedCellsLocations.map((loc, index) => (
          <Circle
            key={index}
            center={{
              latitude: loc.lat,
              longitude: loc.lng,
            }}
            radius={80} // temporar exagerat
            strokeWidth={0}
            fillColor="rgba(0, 255, 0, 0.45)"
          />
        ))}

        {/* Quest Location Markers - Golden Question Mark Pins */}
        {questLocations.map((quest) => (
          <Marker
            key={quest.id}
            coordinate={{
              latitude: quest.latitude,
              longitude: quest.longitude,
            }}
            onPress={() => handleQuestMarkerPress(quest)}
          >
            <View style={styles.questMarker}>
              <Ionicons name="help" size={28} color="#FFFFFF" />
            </View>
          </Marker>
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

      {/* Admin Edit Mode Button - Bottom Right */}
      {isAdmin && (
        <TouchableOpacity
          style={[
            styles.editModeButton,
            isEditMode && styles.editModeButtonActive,
          ]}
          onPress={handleToggleEditMode}
          activeOpacity={0.8}
          accessible={true}
          accessibilityLabel="Toggle Edit Mode"
        >
          <Ionicons
            name={isEditMode ? "create" : "create-outline"}
            size={24}
            color={isEditMode ? "#FFFFFF" : "#3e5abcff"}
          />
        </TouchableOpacity>
      )}

      {/* Quest Form Modal - Create or Edit */}
      <QuestFormModal
        visible={showQuestModal}
        latitude={isEditingQuest && questToEdit ? questToEdit.latitude : selectedLocation?.lat || 0}
        longitude={isEditingQuest && questToEdit ? questToEdit.longitude : selectedLocation?.lng || 0}
        onClose={() => {
          setShowQuestModal(false);
          setSelectedLocation(null);
          setIsEditingQuest(false);
          setQuestToEdit(null);
        }}
        onSubmit={isEditingQuest ? handleQuestUpdate : handleQuestSubmit}
        editMode={isEditingQuest}
        existingQuest={
          questToEdit
            ? {
                id: questToEdit.id,
                title: questToEdit.title,
                description: questToEdit.description,
                imageUrl: questToEdit.imageUrl,
              }
            : null
        }
      />

      {/* Quest Details Modal - All Users */}
      <QuestDetailsModal
        visible={showQuestDetails}
        quest={selectedQuest}
        onClose={() => {
          setShowQuestDetails(false);
          setSelectedQuest(null);
        }}
      />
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
  editModeButton: {
    position: "absolute",
    bottom: 50,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
    zIndex: 10,
  },
  editModeButtonActive: {
    backgroundColor: "#FFD700", // Golden color when active
  },
  questMarker: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#FFD700", // Golden color
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
});

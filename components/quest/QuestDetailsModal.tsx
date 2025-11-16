import React from "react";
import {
  Modal,
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { QuestLocation } from "@/models/QuestLocation";

interface QuestDetailsModalProps {
  visible: boolean;
  quest: QuestLocation | null;
  onClose: () => void;
}

const { width } = Dimensions.get("window");

export default function QuestDetailsModal({
  visible,
  quest,
  onClose,
}: QuestDetailsModalProps) {
  if (!quest) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={styles.overlay}
        activeOpacity={1}
        onPress={onClose}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={styles.card}>
            {/* Close Button */}
            <TouchableOpacity
              style={styles.closeButton}
              onPress={onClose}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="close" size={24} color="#666" />
            </TouchableOpacity>

            <ScrollView
              showsVerticalScrollIndicator={false}
              bounces={false}
            >
              {/* Image */}
              <View style={styles.imageContainer}>
                {quest.imageUrl ? (
                  <Image
                    source={{ uri: quest.imageUrl }}
                    style={styles.image}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={[styles.image, { backgroundColor: "#F0F0F0" }]} />
                )}
                <View style={styles.badge}>
                  <Ionicons name="help" size={20} color="#FFFFFF" />
                </View>
              </View>

              {/* Content */}
              <View style={styles.content}>
                {/* Description */}
                {quest.description && (
                  <View style={styles.section}>
                    <Text style={styles.description}>{quest.description}</Text>
                  </View>
                )}

                {/* Coordinates */}
                <View style={styles.coordinatesBox}>
                  <View style={styles.coordinateRow}>
                    <Ionicons name="location" size={16} color="#666" />
                    <Text style={styles.coordinateLabel}>Latitude:</Text>
                    <Text style={styles.coordinateValue}>
                      {quest.latitude?.toFixed(6) || "N/A"}
                    </Text>
                  </View>
                  <View style={styles.coordinateRow}>
                    <Ionicons name="location" size={16} color="#666" />
                    <Text style={styles.coordinateLabel}>Longitude:</Text>
                    <Text style={styles.coordinateValue}>
                      {quest.longitude?.toFixed(6) || "N/A"}
                    </Text>
                  </View>
                </View>
              </View>
            </ScrollView>
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  card: {
    width: width - 40,
    maxWidth: 400,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  closeButton: {
    position: "absolute",
    top: 12,
    right: 12,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  imageContainer: {
    width: "100%",
    height: 200,
    position: "relative",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  badge: {
    position: "absolute",
    top: 12,
    left: 12,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#FFD700",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  content: {
    padding: 20,
  },
  section: {
    marginBottom: 16,
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    color: "#333",
    fontWeight: "400",
  },
  coordinatesBox: {
    backgroundColor: "#F8F8F8",
    borderRadius: 12,
    padding: 14,
    gap: 8,
  },
  coordinateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  coordinateLabel: {
    fontSize: 14,
    color: "#666",
    fontWeight: "500",
    marginLeft: 2,
  },
  coordinateValue: {
    fontSize: 14,
    color: "#333",
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    fontWeight: "600",
  },
});

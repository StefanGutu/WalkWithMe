import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

interface LeaderboardUser {
  id: number;
  rank: number;
  name: string;
  distance: string;
  walks: number;
  points: number;
}

export default function LeaderboardScreen() {
  // Mock leaderboard data - this will be replaced with actual data from backend
  const [leaderboardData, setLeaderboardData] = useState<LeaderboardUser[]>([
    {
      id: 1,
      rank: 1,
      name: "Alex Johnson",
      distance: "245.5 km",
      walks: 98,
      points: 2450,
    },
    {
      id: 2,
      rank: 2,
      name: "Maria Garcia",
      distance: "198.2 km",
      walks: 76,
      points: 1980,
    },
    {
      id: 3,
      rank: 3,
      name: "David Chen",
      distance: "187.8 km",
      walks: 72,
      points: 1875,
    },
    {
      id: 4,
      rank: 4,
      name: "Sarah Williams",
      distance: "165.4 km",
      walks: 65,
      points: 1650,
    },
    {
      id: 5,
      rank: 5,
      name: "James Brown",
      distance: "152.9 km",
      walks: 61,
      points: 1525,
    },
    {
      id: 6,
      rank: 6,
      name: "Emma Davis",
      distance: "142.3 km",
      walks: 58,
      points: 1420,
    },
    {
      id: 7,
      rank: 7,
      name: "Michael Wilson",
      distance: "138.7 km",
      walks: 55,
      points: 1385,
    },
    {
      id: 8,
      rank: 8,
      name: "Sophia Martinez",
      distance: "135.1 km",
      walks: 53,
      points: 1350,
    },
    {
      id: 9,
      rank: 9,
      name: "Daniel Anderson",
      distance: "128.4 km",
      walks: 51,
      points: 1280,
    },
    {
      id: 10,
      rank: 10,
      name: "Olivia Taylor",
      distance: "125.8 km",
      walks: 49,
      points: 1255,
    },
    {
      id: 11,
      rank: 11,
      name: "Liam Thomas",
      distance: "122.3 km",
      walks: 48,
      points: 1220,
    },
    {
      id: 12,
      rank: 12,
      name: "Ava Moore",
      distance: "118.9 km",
      walks: 46,
      points: 1185,
    },
    {
      id: 13,
      rank: 13,
      name: "Noah Jackson",
      distance: "115.6 km",
      walks: 45,
      points: 1155,
    },
    {
      id: 14,
      rank: 14,
      name: "Isabella White",
      distance: "112.2 km",
      walks: 43,
      points: 1120,
    },
    {
      id: 15,
      rank: 15,
      name: "You",
      distance: "108.5 km",
      walks: 42,
      points: 1085,
    },
  ]);

  const [selectedTab, setSelectedTab] = useState<
    "weekly" | "monthly" | "allTime"
  >("allTime");

  const getRankColor = (rank: number) => {
    switch (rank) {
      case 1:
        return "#FFD700"; // Gold
      case 2:
        return "#C0C0C0"; // Silver
      case 3:
        return "#CD7F32"; // Bronze
      default:
        return "#059669"; // Default green
    }
  };

  const getRankIcon = (rank: number) => {
    if (rank <= 3) {
      return "trophy";
    }
    return "ribbon";
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color="#064E3B" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Leaderboard</Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* Time Period Tabs */}
      <View style={styles.tabsContainer}>
        <TouchableOpacity
          style={[styles.tab, selectedTab === "weekly" && styles.activeTab]}
          onPress={() => setSelectedTab("weekly")}
          activeOpacity={0.7}
        >
          <Text
            style={[
              styles.tabText,
              selectedTab === "weekly" && styles.activeTabText,
            ]}
          >
            Weekly
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, selectedTab === "monthly" && styles.activeTab]}
          onPress={() => setSelectedTab("monthly")}
          activeOpacity={0.7}
        >
          <Text
            style={[
              styles.tabText,
              selectedTab === "monthly" && styles.activeTabText,
            ]}
          >
            Monthly
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, selectedTab === "allTime" && styles.activeTab]}
          onPress={() => setSelectedTab("allTime")}
          activeOpacity={0.7}
        >
          <Text
            style={[
              styles.tabText,
              selectedTab === "allTime" && styles.activeTabText,
            ]}
          >
            All Time
          </Text>
        </TouchableOpacity>
      </View>

      {/* Top 3 Podium */}
      <View style={styles.podiumContainer}>
        {/* 2nd Place */}
        <View style={styles.podiumItem}>
          <View style={[styles.podiumRank, { backgroundColor: "#C0C0C0" }]}>
            <Ionicons name="trophy" size={24} color="#FFFFFF" />
          </View>
          <View style={[styles.podiumBar, styles.secondPlace]}>
            <Text style={styles.podiumName}>
              {leaderboardData[1]?.name.split(" ")[0]}
            </Text>
            <Text style={styles.podiumPoints}>
              {leaderboardData[1]?.points} pts
            </Text>
          </View>
          <Text style={styles.podiumLabel}>2nd</Text>
        </View>

        {/* 1st Place */}
        <View style={styles.podiumItem}>
          <View style={[styles.podiumRank, { backgroundColor: "#FFD700" }]}>
            <Ionicons name="trophy" size={28} color="#FFFFFF" />
          </View>
          <View style={[styles.podiumBar, styles.firstPlace]}>
            <Text style={styles.podiumName}>
              {leaderboardData[0]?.name.split(" ")[0]}
            </Text>
            <Text style={styles.podiumPoints}>
              {leaderboardData[0]?.points} pts
            </Text>
          </View>
          <Text style={styles.podiumLabel}>1st</Text>
        </View>

        {/* 3rd Place */}
        <View style={styles.podiumItem}>
          <View style={[styles.podiumRank, { backgroundColor: "#CD7F32" }]}>
            <Ionicons name="trophy" size={20} color="#FFFFFF" />
          </View>
          <View style={[styles.podiumBar, styles.thirdPlace]}>
            <Text style={styles.podiumName}>
              {leaderboardData[2]?.name.split(" ")[0]}
            </Text>
            <Text style={styles.podiumPoints}>
              {leaderboardData[2]?.points} pts
            </Text>
          </View>
          <Text style={styles.podiumLabel}>3rd</Text>
        </View>
      </View>

      {/* Leaderboard List */}
      <ScrollView
        style={styles.listContainer}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.listHeader}>
          <Text style={styles.listHeaderText}>Full Rankings</Text>
        </View>

        {leaderboardData.map((user, index) => (
          <View
            key={user.id}
            style={[
              styles.listItem,
              user.name === "You" && styles.currentUserItem,
            ]}
          >
            <View style={styles.rankBadge}>
              <Ionicons
                name={getRankIcon(user.rank)}
                size={20}
                color={getRankColor(user.rank)}
              />
              <Text
                style={[styles.rankText, { color: getRankColor(user.rank) }]}
              >
                {user.rank}
              </Text>
            </View>

            <View style={styles.userInfo}>
              <Text
                style={[
                  styles.userName,
                  user.name === "You" && styles.currentUserName,
                ]}
              >
                {user.name}
              </Text>
              <View style={styles.statsRow}>
                <View style={styles.stat}>
                  <Ionicons name="navigate" size={12} color="#64748B" />
                  <Text style={styles.statText}>{user.distance}</Text>
                </View>
                <View style={styles.stat}>
                  <Ionicons name="footsteps" size={12} color="#64748B" />
                  <Text style={styles.statText}>{user.walks} walks</Text>
                </View>
              </View>
            </View>

            <View style={styles.pointsBadge}>
              <Text style={styles.pointsText}>{user.points}</Text>
              <Text style={styles.pointsLabel}>pts</Text>
            </View>
          </View>
        ))}

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F9FAFB",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: Platform.OS === "ios" ? 60 : 40,
    paddingBottom: 16,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#064E3B",
  },
  headerSpacer: {
    width: 40,
  },
  tabsContainer: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: "#FFFFFF",
    gap: 8,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: "center",
    backgroundColor: "#F3F4F6",
  },
  activeTab: {
    backgroundColor: "#059669",
  },
  tabText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#64748B",
  },
  activeTabText: {
    color: "#FFFFFF",
  },
  podiumContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 24,
    backgroundColor: "#FFFFFF",
    gap: 12,
  },
  podiumItem: {
    flex: 1,
    alignItems: "center",
  },
  podiumRank: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  podiumBar: {
    width: "100%",
    borderRadius: 12,
    padding: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  firstPlace: {
    height: 120,
    backgroundColor: "#D1FAE5",
  },
  secondPlace: {
    height: 100,
    backgroundColor: "#E0E7FF",
  },
  thirdPlace: {
    height: 80,
    backgroundColor: "#FEE2E2",
  },
  podiumName: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#064E3B",
    marginBottom: 4,
  },
  podiumPoints: {
    fontSize: 12,
    color: "#059669",
    fontWeight: "600",
  },
  podiumLabel: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 8,
    fontWeight: "600",
  },
  listContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  listHeader: {
    paddingVertical: 16,
  },
  listHeaderText: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#064E3B",
  },
  listItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  currentUserItem: {
    backgroundColor: "#D1FAE5",
    borderWidth: 2,
    borderColor: "#059669",
  },
  rankBadge: {
    width: 50,
    alignItems: "center",
    flexDirection: "row",
    gap: 4,
  },
  rankText: {
    fontSize: 16,
    fontWeight: "bold",
  },
  userInfo: {
    flex: 1,
    marginLeft: 12,
  },
  userName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#064E3B",
    marginBottom: 4,
  },
  currentUserName: {
    color: "#059669",
    fontWeight: "bold",
  },
  statsRow: {
    flexDirection: "row",
    gap: 12,
  },
  stat: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  statText: {
    fontSize: 12,
    color: "#64748B",
  },
  pointsBadge: {
    alignItems: "flex-end",
  },
  pointsText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#059669",
  },
  pointsLabel: {
    fontSize: 10,
    color: "#64748B",
  },
  bottomSpacer: {
    height: 40,
  },
});

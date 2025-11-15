import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import "react-native-reanimated";
import { TrackingProvider } from "@/utils/tracking/TrackingContext";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { AuthProvider, useAuth } from "@/utils/firebase/AuthContext";
import AsyncStorage from "@react-native-async-storage/async-storage";

export const unstable_settings = {
  initialRouteName: "login",
};

function RootLayoutNav() {
  const colorScheme = useColorScheme();
  const { user, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [adminCheckDone, setAdminCheckDone] = useState(false);

  // Check if user is admin
  useEffect(() => {
    const checkAdmin = async () => {
      const adminStatus = await AsyncStorage.getItem("isAdmin");
      setIsAdmin(adminStatus === "true");
      setAdminCheckDone(true);
    };
    checkAdmin();
  }, []);

  useEffect(() => {
    if (loading || !adminCheckDone) return;

    const inAuthGroup = segments[0] === "(tabs)";
    const inProtectedRoute =
      segments[0] === "profile" || segments[0] === "leaderboard";

    // Admin poate accesa orice rută
    if (isAdmin) {
      return;
    }

    if (!user && (inAuthGroup || inProtectedRoute)) {
      // Redirect to login if not authenticated and trying to access protected routes
      router.replace("/login");
    } else if (
      user &&
      !inAuthGroup &&
      !inProtectedRoute &&
      segments[0] !== "modal"
    ) {
      // Redirect to app if authenticated and not in tabs, profile, or leaderboard
      router.replace("/(tabs)/map");
    }
  }, [user, loading, segments, isAdmin, adminCheckDone]);

  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="signup" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="profile" options={{ headerShown: false }} />
        <Stack.Screen name="leaderboard" options={{ headerShown: false }} />
        <Stack.Screen
          name="modal"
          options={{ presentation: "modal", title: "Modal" }}
        />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <TrackingProvider>
        <RootLayoutNav />
      </TrackingProvider>
    </AuthProvider>
  );
}

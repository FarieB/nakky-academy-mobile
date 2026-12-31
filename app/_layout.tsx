
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import {
  Image,
  StyleSheet,
  View,
} from "react-native";

// Keep the native splash visible during initialization.
SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [showCustomSplash, setShowCustomSplash] = useState(true);
  const [sessionReady, setSessionReady] = useState(false);

  useEffect(() => {
    let mounted = true;

    const startApp = async () => {
      try {
        // Check whether the previous session should persist.
        const keepLoggedIn = await AsyncStorage.getItem(
          "keepLoggedIn"
        );

        // Without an explicit persistent-session preference,
        // clear the previous session before showing app screens.
        if (keepLoggedIn !== "true") {
          await AsyncStorage.multiRemove([
            "token",
            "user",
          ]);
        }
      } catch (error) {
        console.error(
          "SESSION INITIALIZATION ERROR:",
          error
        );

        // Fail closed: do not restore a session if its
        // persistence preference cannot be checked.
        try {
          await AsyncStorage.multiRemove([
            "token",
            "user",
          ]);
        } catch (clearError) {
          console.error(
            "SESSION CLEAR ERROR:",
            clearError
          );
        }
      }

      try {
        await SplashScreen.hideAsync();
      } catch (error) {
        console.error("SPLASH SCREEN ERROR:", error);
      }

      // Preserve the existing three-second splash screen.
      await new Promise((resolve) =>
        setTimeout(resolve, 3000)
      );

      if (mounted) {
        setSessionReady(true);
        setShowCustomSplash(false);
      }
    };

    startApp();

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <View style={styles.container}>
      {sessionReady && (
        <Stack
          screenOptions={{
            headerShown: false,
          }}
        />
      )}

      {showCustomSplash && (
        <View style={styles.splashContainer}>
          <StatusBar hidden />

          <Image
            source={require("../assets/images/splash.png")}
            style={styles.splashImage}
            resizeMode="cover"
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  splashContainer: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "#000000",
    zIndex: 9999,
  },

  splashImage: {
    width: "100%",
    height: "100%",
  },
});

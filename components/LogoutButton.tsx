
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import * as SecureStore from "expo-secure-store";
import {
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
} from "react-native";

import API from "../src/services/api";

export default function LogoutButton() {
  const router = useRouter();

  const logout = () => {
    Alert.alert(
      "Logout",
      "Are you sure you want to logout?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Logout",
          style: "destructive",
          onPress: async () => {
            try {
              // Read the refresh token from secure storage.
              const refreshToken =
                await SecureStore.getItemAsync(
                  "refreshToken"
                );

              // Ask the backend to revoke the session.
              // Local logout must still work if the
              // network is unavailable.
              if (refreshToken) {
                try {
                  await API.post("/auth/logout", {
                    refreshToken,
                  });
                } catch (error) {
                  console.log(
                    "SERVER LOGOUT ERROR:",
                    error
                  );
                }
              }
            } finally {
              try {
                // Clear local authentication state.
                await AsyncStorage.multiRemove(["token", "user"]);

                await SecureStore.deleteItemAsync(
                  "refreshToken"
                );
              } catch (error) {
                console.error(
                  "LOCAL LOGOUT ERROR:",
                  error
                );
              } finally {
                // Remove the default authorization header.
                delete API.defaults.headers.common[
                  "Authorization"
                ];

                // Return to the login screen.
                router.replace("/login");
              }
            }
          },
        },
      ]
    );
  };

  return (
    <TouchableOpacity
      style={styles.button}
      onPress={logout}
      activeOpacity={0.8}
    >
      <Text style={styles.text}>Logout</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: "#E53935",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 25,
    marginBottom: 40,
  },

  text: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 16,
  },
});

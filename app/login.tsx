
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import ImageCarousel from "../components/ImageCarousel";
import API from "../src/services/api";

const SAVED_EMAIL_KEY = "rememberedEmail";
const KEEP_LOGGED_IN_KEY = "keepLoggedIn";

export default function LoginScreen() {
  const router = useRouter();

  const passwordInputRef = useRef<TextInput>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const [rememberMe, setRememberMe] = useState(true);
  const [keepLoggedIn, setKeepLoggedIn] = useState(true);
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);

  // Load saved email and session preference.
  useEffect(() => {
    let mounted = true;

    const loadPreferences = async () => {
      try {
       const [savedEmail, savedPassword, savedKeepLoggedIn] =
          await Promise.all([
            AsyncStorage.getItem(SAVED_EMAIL_KEY),
            SecureStore.getItemAsync("savedCredentialPassword"),
            AsyncStorage.getItem(KEEP_LOGGED_IN_KEY),
          ]);

        if (!mounted) return;

        setRememberMe(Boolean(savedEmail));
        setKeepLoggedIn(savedKeepLoggedIn !== "false");

        if (savedEmail) {
          setEmail(savedEmail);
        }

        if (savedPassword) {
          setPassword(savedPassword);
        }
      } catch (error) {
        console.error("LOGIN PREFERENCES ERROR:", error);
      } finally {
        if (mounted) {
          setPreferencesLoaded(true);
        }
      }
    };

    loadPreferences();

    return () => {
      mounted = false;
    };
  }, []);

  // Remember email preference.
 const handleRememberMeChange = async () => {
  const nextValue = !rememberMe;
  setRememberMe(nextValue);

  try {
    if (!nextValue) {
      await AsyncStorage.removeItem(SAVED_EMAIL_KEY);
      await SecureStore.deleteItemAsync("savedCredentialPassword");
    } else {
      if (email.trim()) {
        await AsyncStorage.setItem(
          SAVED_EMAIL_KEY,
          email.trim().toLowerCase()
        );
      }

      if (password) {
        await SecureStore.setItemAsync(
          "savedCredentialPassword",
          password
        );
      }
    }
  } catch (error) {
    console.error("REMEMBER CREDENTIALS ERROR:", error);
  }
};

  // Remember whether the user wants a persistent session.
  const handleKeepLoggedInChange = async () => {
    const nextValue = !keepLoggedIn;
    setKeepLoggedIn(nextValue);

    try {
      await AsyncStorage.setItem(
        KEEP_LOGGED_IN_KEY,
        String(nextValue)
      );

      if (!nextValue) {
        await SecureStore.deleteItemAsync("refreshToken");
      }
    } catch (error) {
      console.error("SESSION PREFERENCE ERROR:", error);
    }
  };

  const login = async () => {
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail || !password) {
      Alert.alert(
        "Login details required",
        "Please enter your email address and password."
      );
      return;
    }

    try {
      setLoading(true);

      const startTime = Date.now();

      console.log("LOGIN: request started");

      const res = await API.post("/auth/login", {
        email: normalizedEmail,
        password,
        keepLoggedIn,
      });

      const token = res.data?.token;
      const user = res.data?.user;
      const refreshToken = res.data?.refreshToken;

      if (!token || !user || !user.role) {
        throw new Error(
          "The server returned an incomplete login response."
        );
      }

      // Save login credentials securely when Remember me is selected.
        if (rememberMe) {
          await AsyncStorage.setItem(
            SAVED_EMAIL_KEY,
            normalizedEmail
          );

          await SecureStore.setItemAsync(
            "savedCredentialPassword",
            password
          );
        } else {
          await AsyncStorage.removeItem(SAVED_EMAIL_KEY);

          await SecureStore.deleteItemAsync(
            "savedCredentialPassword"
          );
        }

      // Save the session preference.
      await AsyncStorage.setItem(
        KEEP_LOGGED_IN_KEY,
        String(keepLoggedIn)
      );

      // Persist the active session.
      await AsyncStorage.multiSet([
        ["token", token],
        ["user", JSON.stringify(user)],
      ]);

      // Save the refresh token only for persistent sessions.
      if (keepLoggedIn && refreshToken) {
        await SecureStore.setItemAsync(
          "refreshToken",
          refreshToken
        );
      } else {
        await SecureStore.deleteItemAsync("refreshToken");
      }

      API.defaults.headers.common.Authorization =
        `Bearer ${token}`;

      console.log("USER ROLE:", user.role);
      console.log(
        `LOGIN: completed in ${Date.now() - startTime}ms`
      );

      // Role-based navigation.
      switch (user.role) {
        case "employer":
          router.replace("/employer-dashboard");
          break;

        case "candidate":
          router.replace("/candidate-dashboard");
          break;

        case "student":
          router.replace("/student/dashboard");
          break;

        case "admin":
          router.replace("/admin/dashboard");
          break;

        default:
          Alert.alert(
            "Account error",
            "Your account has an unrecognised role. Please contact Nakky Academy support."
          );
      }
    } catch (error: any) {
      console.error(
        "LOGIN ERROR:",
        error?.response?.data || error?.message || error
      );

      Alert.alert(
        "Login failed",
        error?.response?.data?.message ||
          "Unable to log in. Please check your details and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const renderCheckbox = (
    checked: boolean,
    onPress: () => void,
    title: string,
    description: string
  ) => (
    <TouchableOpacity
      style={styles.checkboxRow}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={title}
    >
      <View
        style={[
          styles.checkbox,
          checked && styles.checkboxChecked,
        ]}
      >
        {checked && (
          <Text style={styles.checkmark}>✓</Text>
        )}
      </View>

      <View style={styles.checkboxTextContainer}>
        <Text style={styles.checkboxTitle}>{title}</Text>
        <Text style={styles.checkboxDescription}>
          {description}
        </Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={20}
    >
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <ImageCarousel />

        <View style={styles.formContainer}>
          <Image
            source={require("../assets/images/logo.png")}
            style={styles.logo}
            resizeMode="contain"
          />

          <Text style={styles.title}>Welcome Back</Text>

          <Text style={styles.subtitle}>
            Login to continue your Nakky Academy journey
          </Text>

          <TextInput
            placeholder="Email Address"
            placeholderTextColor="#777777"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="emailAddress"
            autoComplete="email"
            style={styles.input}
            editable={!loading}
            returnKeyType="next"
            onSubmitEditing={() =>
              passwordInputRef.current?.focus()
            }
          />

          <TextInput
            ref={passwordInputRef}
            placeholder="Password"
            placeholderTextColor="#777777"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            textContentType="password"
            autoComplete="current-password"
            style={styles.input}
            editable={!loading}
            returnKeyType="go"
            onSubmitEditing={login}
          />

          <View style={styles.preferencesContainer}>
            {renderCheckbox(
              rememberMe,
              handleRememberMeChange,
              "Remember me",
              "Save my email and password securely on this device."
            )}

            {renderCheckbox(
              keepLoggedIn,
              handleKeepLoggedInChange,
              "Keep me logged in",
              "Keep my session active across app restarts."
            )}
          </View>

         <TouchableOpacity
            onPress={() => router.push("/forgot-password")}
            activeOpacity={0.7}
            style={styles.forgotButton}
          >
            <Text style={styles.forgotText}>
              Forgot Password?
            </Text>
          </TouchableOpacity>


          {loading ? (
            <ActivityIndicator
              size="large"
              color="#E91E63"
              style={styles.loader}
            />
          ) : (
            <TouchableOpacity
              onPress={login}
              style={styles.loginButton}
              activeOpacity={0.8}
            >
              <Text style={styles.loginButtonText}>
                LOGIN
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            onPress={() => router.push("/register")}
            style={styles.createAccountButton}
          >
            <Text style={styles.createAccountText}>
              Don't have an account?{" "}
              <Text style={styles.createAccountLink}>
                Create Account
              </Text>
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push("/help-support")}
            activeOpacity={0.7}
            style={{ marginTop: 22, alignItems: "center" }}
          >
            <Text
              style={{
                color: "#C2185B",
                fontSize: 15,
                fontWeight: "600",
              }}
            >
              💬 Help & Support
            </Text>
          </TouchableOpacity>

          {!preferencesLoaded && (
            <Text style={styles.loadingPreferences}>
              Loading saved login details...
            </Text>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },

  scrollContent: {
    paddingBottom: 60,
  },

  formContainer: {
    marginTop: -35,
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 35,
    borderTopRightRadius: 35,
    padding: 25,
  },

  logo: {
    width: 90,
    height: 90,
    alignSelf: "center",
  },

  title: {
    fontSize: 28,
    fontWeight: "bold",
    textAlign: "center",
    color: "#E91E63",
    marginTop: 10,
  },

  subtitle: {
    textAlign: "center",
    color: "#777777",
    marginTop: 8,
    marginBottom: 30,
    fontSize: 15,
  },

  input: {
    backgroundColor: "#F5F5F5",
    borderRadius: 15,
    padding: 16,
    marginBottom: 15,
    fontSize: 16,
    color: "#222222",
    borderWidth: 1,
    borderColor: "#E2E2E2",
  },

  preferencesContainer: {
    marginTop: 2,
    marginBottom: 12,
    gap: 18,
  },

  checkboxRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },

  checkbox: {
    width: 22,
    height: 22,
    borderWidth: 1.5,
    borderColor: "#BDBDBD",
    borderRadius: 5,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
    marginTop: 2,
  },

  checkboxChecked: {
    backgroundColor: "#E91E63",
    borderColor: "#E91E63",
  },

  checkmark: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
  },

  checkboxTextContainer: {
    flex: 1,
  },

  checkboxTitle: {
    color: "#333333",
    fontSize: 15,
    fontWeight: "600",
  },

  checkboxDescription: {
    color: "#777777",
    fontSize: 12,
    lineHeight: 18,
    marginTop: 3,
  },

  forgotButton: {
    alignSelf: "flex-end",
    marginTop: 2,
  },

  forgotText: {
    color: "#E91E63",
    fontWeight: "600",
  },

  loader: {
    marginTop: 30,
  },

  loginButton: {
    backgroundColor: "#E91E63",
    padding: 18,
    borderRadius: 15,
    marginTop: 25,
  },

  loginButtonText: {
    color: "#FFFFFF",
    textAlign: "center",
    fontSize: 18,
    fontWeight: "bold",
  },

  createAccountButton: {
    marginTop: 25,
  },

  createAccountText: {
    textAlign: "center",
    color: "#666666",
    fontSize: 16,
  },

  createAccountLink: {
    color: "#E91E63",
    fontWeight: "bold",
  },

  loadingPreferences: {
    textAlign: "center",
    color: "#777777",
    fontSize: 12,
    marginTop: 15,
  },
});
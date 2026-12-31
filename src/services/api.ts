
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios, {
  AxiosError,
  InternalAxiosRequestConfig,
} from "axios";
import * as SecureStore from "expo-secure-store";

const BASE_URL = "https://api.nakkyacademy.co.za/api";

const API = axios.create({
  baseURL: BASE_URL,
  timeout: 120000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Separate client for refreshing tokens.
// This prevents the refresh request from triggering
// this client's own response interceptor.
const refreshAPI = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
});

interface RetryConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

let refreshPromise: Promise<string> | null = null;

// =====================================================
// CLEAR LOCAL AUTHENTICATION
// =====================================================

async function clearLocalSession() {
  try {
    await AsyncStorage.multiRemove(["token", "user"]);

    await SecureStore.deleteItemAsync("refreshToken");

    delete API.defaults.headers.common.Authorization;
  } catch (error) {
    console.error("CLEAR SESSION ERROR:", error);
  }
}

// =====================================================
// REFRESH ACCESS TOKEN
// =====================================================

async function refreshAccessToken(): Promise<string> {
  const refreshToken =
    await SecureStore.getItemAsync("refreshToken");

  if (!refreshToken) {
    throw new Error("No refresh token is available.");
  }

  const response = await refreshAPI.post("/auth/refresh", {
    refreshToken,
  });

  const newAccessToken = response.data.token;
  const newRefreshToken = response.data.refreshToken;
  const user = response.data.user;

  if (!newAccessToken || !newRefreshToken) {
    throw new Error("Invalid token refresh response.");
  }

  // Save the rotated refresh token securely first.
  await SecureStore.setItemAsync(
    "refreshToken",
    newRefreshToken
  );

  // Save the new access token for subsequent requests.
  await AsyncStorage.setItem("token", newAccessToken);

  if (user) {
    await AsyncStorage.setItem(
      "user",
      JSON.stringify(user)
    );
  }

  API.defaults.headers.common.Authorization =
    `Bearer ${newAccessToken}`;

  return newAccessToken;
}

// =====================================================
// REQUEST INTERCEPTOR
// Attach the current access token to API requests.
// =====================================================

API.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem("token");

      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.error("API TOKEN ERROR:", error);
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// =====================================================
// RESPONSE INTERCEPTOR
// Refresh expired tokens and retry failed requests.
// =====================================================

API.interceptors.response.use(
  (response) => response,

  async (error: AxiosError) => {
    const originalRequest =
      error.config as RetryConfig | undefined;

    if (error.response) {
      console.error(
        "API ERROR:",
        error.response.status,
        error.response.data
      );
    } else if (error.request) {
      console.error("API REQUEST ERROR:", error.message);
    } else {
      console.error("API ERROR:", error.message);
    }

    // Only retry unauthorized requests.
    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry
    ) {
      return Promise.reject(error);
    }

    const requestURL = originalRequest.url || "";

    // Never refresh login, logout or refresh requests.
    if (
      requestURL.includes("/auth/login") ||
      requestURL.includes("/auth/logout") ||
      requestURL.includes("/auth/refresh")
    ) {
      return Promise.reject(error);
    }

    // Do not refresh sessions that were not marked persistent.
    const keepLoggedIn =
      await AsyncStorage.getItem("keepLoggedIn");

    if (keepLoggedIn !== "true") {
      await clearLocalSession();
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      // Share one refresh operation across simultaneous
      // failed requests.
      if (!refreshPromise) {
        refreshPromise = refreshAccessToken().finally(() => {
          refreshPromise = null;
        });
      }

      const newAccessToken = await refreshPromise;

      originalRequest.headers.Authorization =
        `Bearer ${newAccessToken}`;

      return API.request(originalRequest);
    } catch (refreshError) {
      console.error(
        "SESSION REFRESH FAILED:",
        refreshError
      );

      await clearLocalSession();

      return Promise.reject(refreshError);
    }
  }
);

export default API;

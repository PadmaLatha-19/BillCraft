import axios from "axios";
import { getStoredToken, notifyUnauthorized } from "../utils/authStorage";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const STATUS_FALLBACK_MESSAGES = {
  401: "Your session has expired. Please sign in again.",
  403: "You do not have permission to perform this action.",
  404: "The requested resource was not found.",
  500: "A server error occurred. Please try again later.",
};

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    const token = getStoredToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || "";
    const isAuthRequest =
      requestUrl.includes("/auth/login") ||
      requestUrl.includes("/auth/register");

    if (status === 401 && !isAuthRequest) {
      notifyUnauthorized();
    }

    const serverMessage = error.response?.data?.message;
    const fallbackMessage =
      (status && STATUS_FALLBACK_MESSAGES[status]) ||
      (status >= 500 ? STATUS_FALLBACK_MESSAGES[500] : null) ||
      error.message ||
      "Request failed";

    const normalizedError = new Error(serverMessage || fallbackMessage);
    normalizedError.status = status;
    normalizedError.data = error.response?.data;
    normalizedError.response = error.response;

    return Promise.reject(normalizedError);
  }
);

export default api;

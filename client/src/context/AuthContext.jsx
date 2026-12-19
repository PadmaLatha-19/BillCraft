import { useCallback, useEffect, useState } from "react";
import { AuthContext } from "./useAuth";
import * as authService from "../services/authService";
import * as settingsService from "../services/settingsService";
import {
  AUTH_UNAUTHORIZED_EVENT,
  clearStoredAuth,
  decodeJwtPayload,
  getStoredToken,
  getStoredUser,
  setStoredAuth,
} from "../utils/authStorage";

function normalizeUser(apiUser, extra = {}) {
  if (!apiUser) return null;
  const fullName =
    apiUser.fullName || apiUser.name || extra.fullName || extra.name || "";

  return {
    id: apiUser.id || apiUser._id || extra.id || null,
    name: apiUser.name || fullName,
    fullName,
    email: apiUser.email || extra.email || "",
    businessName: apiUser.businessName ?? extra.businessName ?? "",
    role: apiUser.role ?? extra.role ?? "Business Owner",
    phone: apiUser.phone ?? extra.phone ?? "",
    address: apiUser.address ?? extra.address ?? "",
    createdAt: apiUser.createdAt ?? extra.createdAt ?? null,
  };
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(() => getStoredUser());
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()));

  const logout = useCallback(() => {
    clearStoredAuth();
    setToken(null);
    setUser(null);
  }, []);

  // Listen for 401 unauthorized events emitted by the Axios response interceptor.
  useEffect(() => {
    const handleUnauthorized = () => {
      setToken(null);
      setUser(null);
    };

    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => {
      window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
    };
  }, []);

  // Validate stored token with backend profile endpoint on initial mount.
  useEffect(() => {
    const storedToken = getStoredToken();
    if (!storedToken) return;

    let active = true;
    authService
      .getProfile()
      .then((res) => {
        if (!active) return;
        const cached = getStoredUser() || {};
        const verifiedUser = normalizeUser(res.user, cached);
        setStoredAuth(storedToken, verifiedUser);
        setToken(storedToken);
        setUser(verifiedUser);
      })
      .catch((err) => {
        if (!active) return;
        if (err.status === 401) {
          logout();
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [logout]);

  // Automatically log out when the JWT expiration timestamp is reached.
  useEffect(() => {
    if (!token) return;
    const payload = decodeJwtPayload(token);
    if (!payload || typeof payload.exp !== "number") return;

    const msUntilExpiry = Math.max(0, payload.exp * 1000 - Date.now());
    const maxTimeoutMs = 2147483647;
    if (msUntilExpiry > maxTimeoutMs) return;

    const timerId = window.setTimeout(() => {
      logout();
    }, msUntilExpiry);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [token, logout]);

  const login = async (email, password) => {
    try {
      const normalizedEmail = email.trim().toLowerCase();
      const data = await authService.login({
        email: normalizedEmail,
        password,
      });

      const loggedInUser = normalizeUser(data.user);
      setStoredAuth(data.token, loggedInUser);
      setToken(data.token);
      setUser(loggedInUser);

      return { success: true, user: loggedInUser, token: data.token };
    } catch (error) {
      return {
        success: false,
        error: error.message || "Invalid email or password.",
      };
    }
  };

  const register = async (formData) => {
    try {
      const normalizedEmail = formData.email.trim().toLowerCase();
      const fullName = (formData.fullName || formData.name || "").trim();

      await authService.register({
        name: fullName,
        email: normalizedEmail,
        password: formData.password,
      });

      // Backend /auth/register does not issue a JWT token, so sign in immediately.
      const loginData = await authService.login({
        email: normalizedEmail,
        password: formData.password,
      });

      const initialBusinessProfile = {
        businessName: formData.businessName?.trim() || "",
        email: normalizedEmail,
        phone: formData.phone?.trim() || "",
        address: formData.address?.trim() || "",
      };

      const registeredUser = normalizeUser(loginData.user, {
        fullName,
        businessName: initialBusinessProfile.businessName,
        role: formData.role?.trim() || "Business Owner",
        phone: initialBusinessProfile.phone,
        address: initialBusinessProfile.address,
      });

      setStoredAuth(loginData.token, registeredUser);
      setToken(loginData.token);
      setUser(registeredUser);

      // Persist initial business profile details into InvoiceSettings on MongoDB.
      if (
        initialBusinessProfile.businessName ||
        initialBusinessProfile.phone ||
        initialBusinessProfile.address
      ) {
        await settingsService
          .updateSettings({ businessProfile: initialBusinessProfile })
          .catch(() => {});
      }

      return { success: true, user: registeredUser, token: loginData.token };
    } catch (error) {
      return {
        success: false,
        error: error.message || "Registration failed.",
      };
    }
  };

  const updateProfile = async (updates) => {
    if (!user) return { success: false, error: "No active session." };

    try {
      const nextBusinessProfile = {
        businessName: updates.businessName?.trim() ?? user.businessName ?? "",
        email: updates.email?.trim() || user.email,
        phone: updates.phone?.trim() ?? user.phone ?? "",
        address: updates.address?.trim() ?? user.address ?? "",
        ...(updates.gstin !== undefined ? { gstin: updates.gstin.trim() } : {}),
      };

      await settingsService.updateSettings({
        businessProfile: nextBusinessProfile,
      });

      const updatedUser = normalizeUser(user, {
        ...user,
        fullName: updates.fullName?.trim() || user.fullName,
        businessName: nextBusinessProfile.businessName,
        role: updates.role?.trim() || user.role || "Business Owner",
        phone: nextBusinessProfile.phone,
        address: nextBusinessProfile.address,
      });

      setStoredAuth(token, updatedUser);
      setUser(updatedUser);
      return { success: true, user: updatedUser };
    } catch (error) {
      return {
        success: false,
        error: error.message || "Could not update business profile.",
      };
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        login,
        register,
        updateProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

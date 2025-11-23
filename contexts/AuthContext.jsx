"use client";

import React, { createContext, useState, useContext, useEffect } from "react";
import { verifyToken, parseExpiryTime, setTokens, getAccessToken, getRefreshToken, clearTokens } from "@/utils/tokens";

const AuthContext = createContext({
    loggedIn: false,
    loading: true,
    login: async () => {},
    logout: () => {},
    accessToken: null,
});

export function AuthProvider({ children }) {
    const [loggedIn, setLoggedIn] = useState(false);
    const [loading, setLoading] = useState(true);
    const [accessToken, setAccessToken] = useState(null);

    useEffect(() => {
        const authenticate = async () => {
            const accessTokenCook = getAccessToken();
            const refreshToken = getRefreshToken();

            if (!accessTokenCook && !refreshToken) {
                setLoggedIn(false);
                setLoading(false);
                return;
            }

            if (accessTokenCook) {
                const decoded = verifyToken(accessTokenCook);
                if (decoded && !decoded.refreshNeeded) {
                    setAccessToken(accessTokenCook);
                    setLoggedIn(true);
                    setLoading(false);
                    return;
                }
                // If decoded is null or refreshNeeded is true, continue to refresh token flow
            }

            if (refreshToken) {
                const newAccessToken = await refreshAccessToken(refreshToken);
                if (newAccessToken) {
                    setAccessToken(newAccessToken);
                    setLoggedIn(true);
                } else {
                    clearTokens();
                    setLoggedIn(false);
                }
            } else {
                setAccessToken(null);
                setLoggedIn(false);
            }

            setLoading(false);
        };

        authenticate().then(() => {});
    }, []);

    const login = async (email, password) => {
        try {
            const response = await fetch("/api/users/login", {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({email, password}),
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({ error: "Login failed" }));
                throw new Error(errorData.error || "Login failed");
            }

            const data = await response.json();
            const newAccessToken = data.accessToken;
            const refreshToken = data.refreshToken;

            if (!newAccessToken || !refreshToken) {
                throw new Error("Invalid response from server");
            }

            // Update cookie with new access token
            setTokens(newAccessToken, refreshToken);
            setAccessToken(newAccessToken);
            setLoggedIn(true);
            setLoading(false);

            return data;
        } catch (err) {
            console.error("Error logging in:", err);
            setLoggedIn(false);
            setLoading(false);
            throw err; // Re-throw to allow caller to handle
        }
    }

    const logout = async () => {
        try {
            const accessTokenCook = getAccessToken();
            const response = await fetch("/api/users/logout", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${accessTokenCook}`
                },
            });

            if (!response.ok) throw new Error("Logout failed");

            const data = await response.json();

            clearTokens();
            setAccessToken(null);
            setLoggedIn(false);
            setLoading(false);

            return data;
        } catch (err) {
            console.error("Error logging out:", err);
            return null;
        }
    }

    return (
        <AuthContext.Provider value={{ loggedIn, loading, login, logout, accessToken }}>
            {children}
        </AuthContext.Provider>
    );
}

const refreshAccessToken = async (refreshToken) => {
    try {
        const response = await fetch("/api/users/refresh", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ refreshToken }),
        });

        if (!response.ok) throw new Error("Refresh failed");

        const data = await response.json();
        const newAccessToken = data.accessToken;

        // Update cookie with new access token
        setTokens(newAccessToken, refreshToken);

        return newAccessToken;
    } catch (err) {
        console.error("Error refreshing token:", err);
        return null;
    }
};

export function useAuth() {
    return useContext(AuthContext);
}

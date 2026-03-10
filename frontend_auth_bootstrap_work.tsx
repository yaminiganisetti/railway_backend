import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { clearAuth, getAccessToken, getStoredUser, setAccessToken, setStoredUser, type StoredUser } from "@/lib/store/auth";

export function AuthBootstrap() {
  const token = getAccessToken();
  const storedUser = getStoredUser();

  const { data, error } = useQuery({
    queryKey: ["auth", "me"],
    queryFn: () => api.get<{ user: StoredUser }>("/auth/me"),
    enabled: Boolean(token),
    staleTime: 1000 * 60 * 5,
    retry: false,
  });

  useEffect(() => {
    if (token || !storedUser) return;
    (async () => {
      try {
        const refresh = await api.post<{ accessToken: string }>("/auth/refresh");
        if (refresh.data?.accessToken) {
          setAccessToken(refresh.data.accessToken);
        } else {
          throw new Error("Missing access token");
        }
      } catch {
        clearAuth();
        if (!window.location.pathname.startsWith("/login") && !window.location.pathname.startsWith("/register")) {
          window.location.href = "/login";
        }
      }
    })();
  }, [token, storedUser]);

  useEffect(() => {
    if (data?.data?.user) {
      setStoredUser(data.data.user);
    }
  }, [data]);

  useEffect(() => {
    if (error && token) {
      clearAuth();
      if (!window.location.pathname.startsWith("/login") && !window.location.pathname.startsWith("/register")) {
        window.location.href = "/login";
      }
    }
  }, [error, token]);

  useEffect(() => {
    if (!token && storedUser) {
      clearAuth();
    }
  }, [token, storedUser]);

  return null;
}

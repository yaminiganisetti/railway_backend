import { redirect } from "@tanstack/react-router";
import { getAccessToken, getStoredUser } from "@/lib/store/auth";

const PUBLIC_ROUTES = ["/", "/login", "/register", "/forgot-password"];
const isBrowser = () => typeof window !== "undefined";

export function requireAuth(pathname: string) {
  if (!isBrowser()) return;
  const token = getAccessToken();
  const user = getStoredUser();
  if (!token && !user && !PUBLIC_ROUTES.includes(pathname)) {
    throw redirect({ to: "/login" });
  }
}

export function requireGuest(pathname: string) {
  if (!isBrowser()) return;
  const token = getAccessToken();
  const user = getStoredUser();
  if ((token || user) && PUBLIC_ROUTES.includes(pathname)) {
    throw redirect({ to: "/dashboard" });
  }
}

export function requireRole(roles: Array<"admin" | "content_creator" | "moderator">) {
  if (!isBrowser()) return;
  const user = getStoredUser();
  if (!user || !roles.includes(user.role as "admin" | "content_creator" | "moderator")) {
    throw redirect({ to: "/dashboard" });
  }
}

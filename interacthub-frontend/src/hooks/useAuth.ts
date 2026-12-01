import { getStoredAuth } from "../services/authService";

export const useAuth = () => {
  const auth = getStoredAuth();

  if (!auth) {
    return { user: null, token: null, isAdmin: false, roles: [] as string[], role: "" };
  }

  const roles = auth.roles ?? (auth.role ? [auth.role] : []);
  const role = auth.role || roles[0] || "";
  const isAdmin = roles.some((r) => r.toUpperCase() === "ADMIN" || r.toUpperCase() === "ROLE_ADMIN");

  return {
    user: auth.user,
    token: auth.token || auth.accessToken,
    role,
    roles,
    isAdmin,
  };
};

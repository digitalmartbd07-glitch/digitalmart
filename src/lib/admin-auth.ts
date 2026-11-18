export type AdminRole = "admin" | "editor";

export type AdminUser = {
  username: string;
  password: string;
  role: AdminRole;
};

export type AdminSession = { username: string; role: AdminRole };

const USERS_KEY = "dm_admin_users";
const LEGACY_CREDS_KEY = "dm_admin_creds";
const SESSION_KEY = "dm_admin_session";

export const DEFAULT_ADMIN: AdminUser = { username: "admin", password: "admin123", role: "admin" };

export function getUsers(): AdminUser[] {
  if (typeof window === "undefined") return [DEFAULT_ADMIN];
  try {
    const raw = window.localStorage.getItem(USERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        const users = parsed
          .filter(
            (user): user is AdminUser =>
              Boolean(user) &&
              typeof (user as AdminUser).username === "string" &&
              typeof (user as AdminUser).password === "string"
          )
          .map(
            (user): AdminUser => ({
              username: user.username,
              password: user.password,
              role: user.role === "editor" ? "editor" : "admin",
            })
          );
        if (users.length > 0) return users;
      }
    }
    const legacyRaw = window.localStorage.getItem(LEGACY_CREDS_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw) as Partial<AdminUser>;
      if (legacy.username && legacy.password) {
        const users: AdminUser[] = [{ ...DEFAULT_ADMIN, username: legacy.username, password: legacy.password }];
        window.localStorage.setItem(USERS_KEY, JSON.stringify(users));
        return users;
      }
    }
  } catch {
    /* corrupted storage — fall back to defaults */
  }
  return [DEFAULT_ADMIN];
}

export function saveUsers(users: AdminUser[]) {
  window.localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function getSession(): AdminSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AdminSession>;
    if (parsed.username && (parsed.role === "admin" || parsed.role === "editor")) {
      return { username: parsed.username, role: parsed.role };
    }
  } catch {
    /* fall through */
  }
  return null;
}

export function getCurrentUser(): AdminUser | null {
  const session = getSession();
  if (!session) return null;
  return getUsers().find((user) => user.username === session.username) ?? null;
}

export function isAuthenticated(): boolean {
  return getSession() !== null;
}

export function signIn(username: string, password: string): boolean {
  const user = getUsers().find(
    (entry) => entry.username === username.trim() && entry.password === password
  );
  if (!user) return false;
  window.localStorage.setItem(SESSION_KEY, JSON.stringify({ username: user.username, role: user.role }));
  return true;
}

export function signOut() {
  window.localStorage.removeItem(SESSION_KEY);
}

/* Routes an editor account is not allowed to open. */
const EDITOR_BLOCKED_PREFIXES = [
  "/admin/speed",
  "/admin/header",
  "/admin/footer",
  "/admin/navigation",
  "/admin/settings",
  "/admin/account",
];

export function canAccessPath(role: AdminRole, pathname: string): boolean {
  if (role === "admin") return true;
  return !EDITOR_BLOCKED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(prefix + "/"));
}

export function isEditorPath(pathname: string): boolean {
  return EDITOR_BLOCKED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(prefix + "/"));
}

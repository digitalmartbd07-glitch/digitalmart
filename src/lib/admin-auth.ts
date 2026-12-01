export type AdminRole = "admin" | "editor";

/* Routes an editor account is not allowed to open. */
const EDITOR_BLOCKED_PREFIXES = [
  "/admin/speed",
  "/admin/header",
  "/admin/footer",
  "/admin/navigation",
  "/admin/settings",
  "/admin/account",
  "/admin/content/team",
  "/admin/customers",
];

export function canAccessPath(role: AdminRole, pathname: string): boolean {
  if (role === "admin") return true;
  return !EDITOR_BLOCKED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(prefix + "/"));
}

export function isEditorPath(pathname: string): boolean {
  return EDITOR_BLOCKED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(prefix + "/"));
}

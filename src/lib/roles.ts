export type AppRole = "worker" | "employer" | "admin";

export function signupRole(value: unknown): "worker" | "employer" {
  return value === "employer" ? "employer" : "worker";
}

export function primaryRole(roles: readonly AppRole[]): AppRole | null {
  if (roles.includes("admin")) return "admin";
  if (roles.includes("employer")) return "employer";
  if (roles.includes("worker")) return "worker";
  return null;
}

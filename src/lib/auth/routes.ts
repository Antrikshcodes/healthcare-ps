const workspace = [
  "/dashboard",
  "/settings",
  "/medications",
  "/appointments",
  "/records",
  "/assistant",
];
export function destination(input: unknown) {
  return typeof input === "string" && workspace.includes(input)
    ? input
    : "/dashboard";
}
export function routeRedirect(path: string, authenticated: boolean) {
  const base = "/" + path.split("/")[1];
  if (!authenticated && workspace.includes(base))
    return "/login?next=" + encodeURIComponent(base);
  if (!authenticated && base === "/reset-password")
    return "/forgot-password?error=expired";
  if (authenticated && (base === "/login" || base === "/signup"))
    return "/dashboard";
  return null;
}
export function callbackDestination(recovery: boolean, verified: boolean) {
  if (!verified)
    return recovery ? "/forgot-password?error=expired" : "/login?error=expired";
  return recovery ? "/reset-password" : "/dashboard";
}

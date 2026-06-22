const DEFAULT_AUTH_REDIRECT = "/";

export function getSafeNextPath(value?: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return DEFAULT_AUTH_REDIRECT;
  }

  if (value.startsWith("/login") || value.startsWith("/register")) {
    return DEFAULT_AUTH_REDIRECT;
  }

  return value;
}

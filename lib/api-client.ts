import { CSRF_COOKIE_NAME, CSRF_HEADER_NAME } from "@/lib/auth/constants";

const getCookieValue = (name: string) => {
  if (typeof document === "undefined") {
    return null;
  }

  const cookie = document.cookie
    .split("; ")
    .find((entry) => entry.startsWith(`${name}=`));

  return cookie ? decodeURIComponent(cookie.slice(name.length + 1)) : null;
};

const getRequestMethod = (input: RequestInfo | URL, init?: RequestInit) => {
  if (init?.method) {
    return init.method.toUpperCase();
  }

  return input instanceof Request ? input.method.toUpperCase() : "GET";
};

const isMutationMethod = (method: string) => ["POST", "PUT", "PATCH", "DELETE"].includes(method);

export async function apiFetch(input: RequestInfo | URL, init?: RequestInit) {
  const method = getRequestMethod(input, init);
  const headers = new Headers(init?.headers);

  if (isMutationMethod(method)) {
    const csrfToken = getCookieValue(CSRF_COOKIE_NAME);

    if (csrfToken) {
      headers.set(CSRF_HEADER_NAME, csrfToken);
    }
  }

  const response = await fetch(input, { ...init, headers });

  if (!response.ok) {
    const cloned = response.clone();
    const body = await cloned.text().catch(() => "(body unreadable)");
    console.warn(`[apiFetch] ${method} ${input} → ${response.status}`, body.length < 500 ? body : body.slice(0, 500) + "...");
  }

  return response;
}

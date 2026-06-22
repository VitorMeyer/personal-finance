import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { SESSION_COOKIE_NAME } from "./constants";
import { validateSession } from "./session";

const buildLoginRedirect = (nextPath: string) => `/login?next=${encodeURIComponent(nextPath)}`;

export async function getServerUser() {
  const cookieStore = await cookies();
  const cookieValue = cookieStore.get(SESSION_COOKIE_NAME)?.value ?? null;
  return validateSession(cookieValue);
}

export async function requireServerUser(nextPath: string) {
  const user = await getServerUser();
  if (!user) redirect(buildLoginRedirect(nextPath));
  return user;
}

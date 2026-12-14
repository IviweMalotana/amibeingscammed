import { cookies } from "next/headers";
import {
  SESSION_COOKIE,
  getSessionUserFromToken,
  type PublicUser,
} from "./auth";

/** Read the signed-in user in a server component or route handler. */
export async function getCurrentUser(): Promise<PublicUser | null> {
  const store = await cookies();
  return getSessionUserFromToken(store.get(SESSION_COOKIE)?.value);
}

export async function requireUser(): Promise<PublicUser | null> {
  return getCurrentUser();
}

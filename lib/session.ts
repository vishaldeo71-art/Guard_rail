import { getIronSession, type SessionOptions } from "iron-session";
import { cookies } from "next/headers";
export type SessionData = { address?: string; userId?: string };
const options: SessionOptions = {
  password: process.env.SESSION_SECRET || "dev-only-change-this-secret-at-least-32-chars",
  cookieName: "nfr_session",
  cookieOptions: { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 8 }
};
export async function getSession() { return getIronSession<SessionData>(await cookies(), options); }

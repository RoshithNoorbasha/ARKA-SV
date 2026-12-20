import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
const key = () => new TextEncoder().encode(process.env.AUTH_SECRET || "dev-secret-change-me");
export async function setSession(u) {
  const t = await new SignJWT({ id: u.id, role: u.role, plant_id: u.plant_id, name: u.name }).setProtectedHeader({ alg: "HS256" }).setExpirationTime("12h").sign(key());
  (await cookies()).set("s", t, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && !!process.env.VERCEL, path: "/", maxAge: 43200 });
}
export async function me() {
  const t = (await cookies()).get("s")?.value;
  if (!t) return null;
  try { return (await jwtVerify(t, key())).payload; } catch { return null; }
}
export const ALL = ["gm", "superadmin"];
export const can = { add: ["superadmin", "admin", "incharge"], out: ["superadmin", "admin", "incharge"], ack: ["superadmin", "gm"], del: ["superadmin", "admin"], createPlant: ["superadmin", "admin"], managePlants: ["superadmin", "admin"], manageUsers: ["superadmin", "admin"] };

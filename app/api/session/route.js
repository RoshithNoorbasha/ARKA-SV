import { db, init } from "@/lib/db";
import { me, setSession, ALL, can } from "@/lib/auth";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
export async function GET() {
  await init();
  const u = await me();
  if (!u) return new Response("Unauthorized", { status: 401 });
  const rs = ALL.includes(u.role)
    ? await db.execute("select id,name from plants where ack_by is not null order by name")
    : u.role === "admin"
      ? await db.execute({ sql: "select id,name from plants where (id=? or created_by_user_id=?) and ack_by is not null order by name", args: [u.plant_id, u.id] })
      : await db.execute({ sql: "select id,name from plants where id=? and ack_by is not null", args: [u.plant_id] });
  return Response.json({ user: u, plants: rs.rows.map((r) => ({ id: r[0], name: r[1] })), can: Object.fromEntries(Object.entries(can).map(([k, v]) => [k, v.includes(u.role)])), company: process.env.COMPANY_NAME || "" });
}
export async function POST(req) {
  await init();
  const { username, password } = await req.json();
  const r = (await db.execute({ sql: "select id,name,pass,role,plant_id from users where username=?", args: [String(username || "").trim().toLowerCase()] })).rows[0];
  if (!r || !bcrypt.compareSync(String(password || ""), r[2])) return new Response("Wrong username or password", { status: 401 });
  await setSession({ id: r[0], name: r[1], role: r[3], plant_id: r[4] });
  return Response.json({ ok: true });
}
export async function DELETE() { (await cookies()).delete("s"); return Response.json({ ok: true }); }

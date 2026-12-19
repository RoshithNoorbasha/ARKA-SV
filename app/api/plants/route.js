import { db, init } from "@/lib/db";
import { me, can } from "@/lib/auth";

export async function POST(req) {
  await init();
  const u = await me();
  if (!u || !can.createPlant.includes(u.role)) return new Response("Not allowed", { status: 403 });

  const body = await req.json();
  const name = String(body.name || "").trim();
  if (!name) return new Response("Plant name is required", { status: 400 });
  if (name.length > 100) return new Response("Plant name must be 100 characters or fewer", { status: 400 });

  const existing = await db.execute({ sql: "select 1 from plants where lower(name)=lower(?)", args: [name] });
  if (existing.rows.length) return new Response("A plant with this name already exists", { status: 409 });

  const result = await db.execute({ sql: "insert into plants(name,created_by_user_id) values(?,?)", args: [name, u.id] });
  return Response.json({ id: Number(result.lastInsertRowid), name });
}

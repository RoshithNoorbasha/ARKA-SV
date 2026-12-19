import { db, init } from "@/lib/db";
import { me, ALL, can } from "@/lib/auth";
async function load(id, u) {
  const r = (await db.execute({ sql: "select v.plant_id,p.created_by_user_id from visits v join plants p on p.id=v.plant_id where v.id=?", args: [Number(id)] })).rows[0];
  if (!r || (!ALL.includes(u.role) && r[0] !== u.plant_id && !(u.role === "admin" && r[1] === u.id))) return null;
  return r;
}
export async function PATCH(req, { params }) {
  await init();
  const u = await me();
  if (!u) return new Response("Unauthorized", { status: 401 });
  const { id } = await params;
  const b = await req.json();
  if (!(await load(id, u))) return new Response("Not found", { status: 404 });
  if (b.action === "ack") {
    if (!can.ack.includes(u.role)) return new Response("Only GM / CGM can acknowledge", { status: 403 });
    await db.execute({ sql: "update visits set ack_by=?,ack_at=? where id=? and ack_by is null", args: [u.name, new Date().toISOString(), Number(id)] });
  } else if (b.action === "out") {
    if (!can.out.includes(u.role)) return new Response("Not allowed", { status: 403 });
    await db.execute({ sql: "update visits set out_time=? where id=?", args: [String(b.out_time || ""), Number(id)] });
  } else return new Response("Bad request", { status: 400 });
  return Response.json({ ok: true });
}
export async function DELETE(_r, { params }) {
  await init();
  const u = await me();
  if (!u || !can.del.includes(u.role)) return new Response("Not allowed", { status: 403 });
  const { id } = await params;
  if (!(await load(id, u))) return new Response("Not found", { status: 404 });
  await db.execute({ sql: "delete from visits where id=?", args: [Number(id)] });
  return Response.json({ ok: true });
}

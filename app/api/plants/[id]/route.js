import { db, init } from "@/lib/db";
import { me, ALL, can } from "@/lib/auth";

async function load(id, u) {
  const r = (await db.execute({ sql: "select id,name,created_by_user_id from plants where id=?", args: [Number(id)] })).rows[0];
  if (!r) return null;
  const plant = { id: Number(r[0]), name: r[1], created_by_user_id: r[2] == null ? null : Number(r[2]) };
  return { plant, own: ALL.includes(u.role) || plant.created_by_user_id === Number(u.id) };
}

export async function PATCH(req, { params }) {
  await init();
  const u = await me();
  if (!u) return new Response("Unauthorized", { status: 401 });
  const { id } = await params;
  const body = await req.json();

  if (body.action === "ack") {
    if (!can.ack.includes(u.role)) return new Response("Only Super Admin or GM / CGM can acknowledge plants", { status: 403 });
    const r = (await db.execute({ sql: "select ack_by from plants where id=?", args: [Number(id)] })).rows[0];
    if (!r) return new Response("Plant not found", { status: 404 });
    if (r[0] != null) return new Response("Plant is already acknowledged", { status: 409 });
    const at = new Date().toISOString();
    await db.execute({ sql: "update plants set ack_by=?,ack_at=? where id=? and ack_by is null", args: [u.name, at, Number(id)] });
    return Response.json({ ok: true, ack_by: u.name, ack_at: at });
  }

  if (!can.managePlants.includes(u.role)) return new Response("Not allowed", { status: 403 });
  const found = await load(id, u);
  if (!found) return new Response("Plant not found", { status: 404 });
  if (!found.own) return new Response("You can only rename plants you created", { status: 403 });

  const name = String(body.name || "").trim();
  if (!name) return new Response("Plant name is required", { status: 400 });
  if (name.length > 100) return new Response("Plant name must be 100 characters or fewer", { status: 400 });

  const existing = await db.execute({ sql: "select 1 from plants where lower(name)=lower(?) and id<>?", args: [name, found.plant.id] });
  if (existing.rows.length) return new Response("A plant with this name already exists", { status: 409 });

  await db.execute({ sql: "update plants set name=? where id=?", args: [name, found.plant.id] });
  return Response.json({ id: found.plant.id, name });
}

export async function DELETE(_req, { params }) {
  await init();
  const u = await me();
  if (!u || !can.managePlants.includes(u.role)) return new Response("Not allowed", { status: 403 });
  const { id } = await params;
  const found = await load(id, u);
  if (!found) return new Response("Plant not found", { status: 404 });
  if (!found.own) return new Response("You can only delete plants you created", { status: 403 });
  if (u.plant_id != null && found.plant.id === Number(u.plant_id)) return new Response("You cannot delete the plant assigned to your account", { status: 409 });

  const visits = Number((await db.execute({ sql: "select count(*) from visits where plant_id=?", args: [found.plant.id] })).rows[0][0]);
  if (visits) return new Response("This plant has visit records. Delete its visits first.", { status: 409 });
  const users = Number((await db.execute({ sql: "select count(*) from users where plant_id=?", args: [found.plant.id] })).rows[0][0]);
  if (users) return new Response("Users are still assigned to this plant.", { status: 409 });

  await db.execute({ sql: "delete from plants where id=?", args: [found.plant.id] });
  return Response.json({ ok: true });
}

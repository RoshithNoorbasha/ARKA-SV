import { db, init } from "@/lib/db";
import { me, ALL, can } from "@/lib/auth";

export async function GET() {
  await init();
  const u = await me();
  if (!u || !(can.managePlants.includes(u.role) || can.ack.includes(u.role))) return new Response("Not allowed", { status: 403 });

  const select = "select p.id,p.name,p.created_by_user_id,count(v.id),p.ack_by,p.ack_at from plants p left join visits v on v.plant_id=p.id";
  const group = " group by p.id,p.name,p.created_by_user_id,p.ack_by,p.ack_at order by p.name";
  const rs = ALL.includes(u.role)
    ? await db.execute(select + group)
    : await db.execute({ sql: select + " where p.id=? or p.created_by_user_id=?" + group, args: [u.plant_id, u.id] });

  const canManage = can.managePlants.includes(u.role), canAck = can.ack.includes(u.role);
  const plants = rs.rows.map((r) => {
    const id = Number(r[0]), owner = r[2] == null ? null : Number(r[2]);
    const pending = r[4] == null, own = canManage && (ALL.includes(u.role) || owner === Number(u.id));
    const assigned = u.plant_id != null && id === Number(u.plant_id);
    return { id, name: r[1], visits: Number(r[3]), ack_by: r[4] ?? null, ack_at: r[5] ?? null, pending, assigned, canRename: own, canDelete: own && !assigned, canAck: pending && canAck };
  });
  return Response.json(plants);
}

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

  // Super admins approve immediately; admin-created plants wait for acknowledgement by a Super Admin or GM/CGM.
  const approved = ALL.includes(u.role);
  const result = await db.execute({ sql: "insert into plants(name,created_by_user_id,ack_by,ack_at) values(?,?,?,?)", args: [name, u.id, approved ? u.name : null, approved ? new Date().toISOString() : null] });
  return Response.json({ id: Number(result.lastInsertRowid), name, pending: !approved });
}

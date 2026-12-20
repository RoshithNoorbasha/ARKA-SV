import { db, init } from "@/lib/db";
import { me, ALL, can } from "@/lib/auth";
import bcrypt from "bcryptjs";

const ROLE_VALUES = ["superadmin", "gm", "admin", "incharge"];
const ASSIGNABLE = { superadmin: ["incharge", "admin", "gm", "superadmin"], admin: ["incharge", "admin"] };
const NO_PLANT_ROLES = ["superadmin", "gm"];

export async function GET() {
  await init();
  const u = await me();
  if (!u || !can.manageUsers.includes(u.role)) return new Response("Not allowed", { status: 403 });
  const rs = ALL.includes(u.role)
    ? await db.execute("select u.id,u.username,u.name,u.role,u.plant_id,p.name from users u left join plants p on p.id=u.plant_id order by u.role,u.username")
    : await db.execute({ sql: "select u.id,u.username,u.name,u.role,u.plant_id,p.name from users u left join plants p on p.id=u.plant_id where u.plant_id=? or u.plant_id in (select id from plants where created_by_user_id=? and ack_by is not null) order by u.role,u.username", args: [u.plant_id, u.id] });
  return Response.json(rs.rows.map((r) => ({ id: Number(r[0]), username: r[1], name: r[2], role: r[3], plant_id: r[4] == null ? null : Number(r[4]), plant: r[5] ?? null })));
}

export async function POST(req) {
  await init();
  const u = await me();
  if (!u || !can.manageUsers.includes(u.role)) return new Response("Not allowed", { status: 403 });

  const b = await req.json();
  const username = String(b.username || "").trim().toLowerCase();
  const name = String(b.name || "").trim();
  const password = String(b.password || "");
  const role = String(b.role || "");

  if (!/^[a-z0-9._-]{3,30}$/.test(username)) return new Response("Username must be 3-30 characters using letters, numbers, dot, dash or underscore", { status: 400 });
  if (!name) return new Response("Full name is required", { status: 400 });
  if (name.length > 100) return new Response("Name must be 100 characters or fewer", { status: 400 });
  if (password.length < 6) return new Response("Password must be at least 6 characters", { status: 400 });
  if (!ROLE_VALUES.includes(role)) return new Response("Invalid role", { status: 400 });
  if (!(ASSIGNABLE[u.role] || []).includes(role)) return new Response("You cannot create a user with this role", { status: 403 });

  let plantId = null;
  if (!NO_PLANT_ROLES.includes(role)) {
    plantId = Number(b.plant_id);
    if (!plantId) return new Response("Please select a plant for this user", { status: 400 });
    const allowed = ALL.includes(u.role)
      ? await db.execute({ sql: "select 1 from plants where id=? and ack_by is not null", args: [plantId] })
      : await db.execute({ sql: "select 1 from plants where id=? and ack_by is not null and (id=? or created_by_user_id=?)", args: [plantId, u.plant_id, u.id] });
    if (!allowed.rows.length) return new Response("Plant not found, not acknowledged or not allowed", { status: 403 });
  }

  const dup = await db.execute({ sql: "select 1 from users where lower(username)=lower(?)", args: [username] });
  if (dup.rows.length) return new Response("This username already exists", { status: 409 });

  const hash = bcrypt.hashSync(password, 10);
  const r = await db.execute({ sql: "insert into users(username,name,pass,role,plant_id) values(?,?,?,?,?)", args: [username, name, hash, role, plantId] });
  return Response.json({ id: Number(r.lastInsertRowid), username, name, role, plant_id: plantId });
}

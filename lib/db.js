import { createClient } from "@libsql/client";
import bcrypt from "bcryptjs";
const g = globalThis;
export const db = (g.__db ||= createClient({ url: process.env.DATABASE_URL || "file:data.db", authToken: process.env.DATABASE_AUTH_TOKEN || undefined }));
export function init() {
  return (g.__ready ||= (async () => {
    await db.batch([
      "create table if not exists plants(id integer primary key autoincrement,name text not null unique,created_by_user_id integer,ack_by text,ack_at text)",
      "create table if not exists users(id integer primary key autoincrement,username text not null unique,name text not null,pass text not null,role text not null,plant_id integer)",
      `create table if not exists visits(id integer primary key autoincrement,plant_id integer not null,visit_date text not null,visitor_name text not null,company text not null,persons integer not null default 1,purpose text not null,in_time text not null,out_time text,created_by text,ack_by text,ack_at text)`,
      "create index if not exists v_idx on visits(plant_id,visit_date)",
    ]);
    const plantColumns = await db.execute("pragma table_info(plants)");
    if (!plantColumns.rows.some((r) => r[1] === "created_by_user_id")) await db.execute("alter table plants add column created_by_user_id integer");
    if (!plantColumns.rows.some((r) => r[1] === "ack_by")) {
      await db.execute("alter table plants add column ack_by text");
      await db.execute("alter table plants add column ack_at text");
      await db.execute({ sql: "update plants set ack_by=?,ack_at=? where ack_by is null", args: ["System", new Date().toISOString()] });
    } else if (!plantColumns.rows.some((r) => r[1] === "ack_at")) {
      await db.execute("alter table plants add column ack_at text");
    }
    try { await db.execute("alter table visits add column names text"); } catch {}
    const n = (await db.execute("select count(*) c from users")).rows[0][0];
    if (!Number(n)) {
      const h = bcrypt.hashSync(process.env.SEED_PASSWORD || "Solar@123", 10);
      const p = await db.execute({ sql: "insert into plants(name,ack_by,ack_at) values(?,?,?)", args: ["Plant 1", "System", new Date().toISOString()] });
      const pid = Number(p.lastInsertRowid);
      for (const [u, nm, r, pl] of [["superadmin", "Super Admin", "superadmin", null], ["gm", "GM / CGM", "gm", null], ["incharge1", "Plant 1 In-charge", "incharge", pid], ["admin1", "Plant 1 Admin", "admin", pid]])
        await db.execute({ sql: "insert into users(username,name,pass,role,plant_id) values(?,?,?,?,?)", args: [u, nm, h, r, pl] });
    }
  })());
}

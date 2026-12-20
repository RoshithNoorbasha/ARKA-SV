import { db, init } from "@/lib/db";
import { me, ALL, can } from "@/lib/auth";
const rowsOf = (rs) => rs.rows.map((r) => Object.fromEntries(rs.columns.map((c, i) => [c, r[i]])));
export async function GET(req) {
  await init();
  const u = await me();
  if (!u) return new Response("Unauthorized", { status: 401 });
  const p = new URL(req.url).searchParams;
  let sql = "select v.*,p.name plant from visits v join plants p on p.id=v.plant_id where v.visit_date between ? and ?";
  const a = [p.get("from") || "0000-01-01", p.get("to") || "9999-12-31"];
  if (!ALL.includes(u.role)) {
    if (u.role === "admin") {
      sql += " and (v.plant_id=? or exists(select 1 from plants owned where owned.id=v.plant_id and owned.created_by_user_id=? and owned.ack_by is not null))";
      a.push(u.plant_id, u.id);
    } else {
      sql += " and v.plant_id=?";
      a.push(u.plant_id);
    }
  }
  if (p.get("plant")) { sql += " and v.plant_id=?"; a.push(Number(p.get("plant"))); }
  const rows = rowsOf(await db.execute({ sql: sql + " order by v.visit_date desc,v.id desc", args: a }));
  if (p.get("format") === "csv") {
    const h = ["plant", "visit_date", "visitor_name", "company", "persons", "names", "purpose", "in_time", "out_time", "ack_by", "ack_at"];
    const q = (x) => `"${String(x ?? "").replace(/"/g, '""')}"`;
    const csv = "\uFEFF" + [h.join(","), ...rows.map((r) => h.map((k) => q(k === "names" ? String(r[k] || "").split("\n").join("; ") : r[k])).join(","))].join("\r\n");
    return new Response(csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": "attachment; filename=visitors-report.csv" } });
  }
  return Response.json(rows);
}
export async function POST(req) {
  await init();
  const u = await me();
  if (!u || !can.add.includes(u.role)) return new Response("Not allowed", { status: 403 });
  const b = await req.json();
  const plant = ALL.includes(u.role) || u.role === "admin" ? Number(b.plant_id) : u.plant_id;
  const names = [...new Set(String(b.names || "").split(/[\n,]+/).map((x) => x.trim()).filter(Boolean))];
  const t = (k) => String(b[k] || "").trim();
  if (!plant || !t("visitor_name") || !t("company") || !t("purpose") || !t("visit_date") || !t("in_time")) return new Response("Please fill all required fields", { status: 400 });
  const allowedPlant = ALL.includes(u.role)
    ? await db.execute({ sql: "select ack_by from plants where id=?", args: [plant] })
    : u.role === "admin"
      ? await db.execute({ sql: "select ack_by from plants where id=? and (id=? or created_by_user_id=?)", args: [plant, u.plant_id, u.id] })
      : await db.execute({ sql: "select ack_by from plants where id=?", args: [plant] });
  if (!allowedPlant.rows.length || (!ALL.includes(u.role) && u.role !== "admin" && plant !== u.plant_id)) return new Response("Plant not found or not allowed", { status: 403 });
  if (allowedPlant.rows[0][0] == null) return new Response("This plant is pending acknowledgement by Super Admin or GM / CGM", { status: 409 });
  const ins = await db.execute({ sql: "insert into visits(plant_id,visit_date,visitor_name,company,persons,names,purpose,in_time,out_time,created_by) values(?,?,?,?,?,?,?,?,?,?)", args: [plant, t("visit_date"), t("visitor_name"), t("company"), Math.max(1, names.length, Number(b.persons) || 1), names.join("\n") || null, t("purpose"), t("in_time"), t("out_time") || null, u.name] });
  const created = rowsOf(await db.execute({ sql: "select v.*,p.name plant from visits v join plants p on p.id=v.plant_id where v.id=?", args: [Number(ins.lastInsertRowid)] }))[0];
  return Response.json({ ok: true, visit: created });
}

"use client";
import { useEffect, useRef, useState } from "react";
import { toPng } from "html-to-image";
import { Sun, ClipboardList, Plus, BarChart3, User, LogOut, Building2, Users, Clock, CalendarDays, Share2, Check, Trash2, DoorOpen, Download, Copy, X, ChevronLeft, ChevronRight, FileSpreadsheet, ShieldCheck, Hourglass, Pencil } from "lucide-react";
const ROLE = { superadmin: "Super Admin", gm: "GM / CGM", incharge: "Plant In-charge", admin: "Plant Admin" };
const today = () => new Date().toISOString().slice(0, 10);
const now = () => new Date().toTimeString().slice(0, 5);
const parse = (t) => String(t || "").split(/[\n,]+/).map((x) => x.trim()).filter(Boolean);
const shift = (d, n) => { const x = new Date(d + "T00:00"); x.setDate(x.getDate() + n); return x.toLocaleDateString("en-CA"); };
async function api(url, opt) {
  const r = await fetch(url, opt && { ...opt, headers: { "content-type": "application/json" } });
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}
export default function App() {
  const [s, setS] = useState(null), [ready, setReady] = useState(false);
  const load = () => api("/api/session").then((session) => { setS(session); return session; }).catch(() => setS(null)).finally(() => setReady(true));
  useEffect(() => { load(); }, []);
  if (!ready) return <div className="grid min-h-screen place-items-center"><Sun className="animate-spin text-sun" size={36} /></div>;
  return s ? <Main s={s} refreshSession={load} out={async () => { await api("/api/session", { method: "DELETE" }); setS(null); }} /> : <Login done={load} />;
}
function Login({ done }) {
  const [u, setU] = useState(""), [p, setP] = useState(""), [e, setE] = useState(""), [b, setB] = useState(false);
  const go = async (ev) => { ev.preventDefault(); setE(""); setB(true); try { await api("/api/session", { method: "POST", body: JSON.stringify({ username: u, password: p }) }); done(); } catch (x) { setE(x.message); setB(false); } };
  return (<div className="min-h-screen bg-gradient-to-b from-navy via-navy-600 to-slate-100 px-5 pt-16">
    <div className="mx-auto max-w-sm text-center text-white"><div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-sun shadow-lg shadow-sun/40"><Sun size={44} className="text-navy" /></div>
      <h1 className="mt-5 text-3xl font-bold">Plant Visitor Log</h1><p className="mt-1 text-slate-300">Record and acknowledge every site visit</p></div>
    <form onSubmit={go} className="mx-auto mt-8 max-w-sm rounded-3xl bg-white p-6 shadow-xl">
      <label className="lbl !mt-0">Username</label><input className="inp" value={u} onChange={(x) => setU(x.target.value)} autoCapitalize="none" autoFocus />
      <label className="lbl">Password</label><input className="inp" type="password" value={p} onChange={(x) => setP(x.target.value)} />
      {e && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{e}</p>}
      <button disabled={b} className="btn b-sun mt-6 w-full !py-3.5 text-base">{b ? "Signing in…" : "Sign in"}</button></form></div>);
}
function Main({ s, refreshSession, out }) {
  const [tab, setTab] = useState("visits"), [card, setCard] = useState(null), [bump, setBump] = useState(0);
  const { user: u, can } = s;
  const nav = [["visits", "Visits", ClipboardList], ...(can.add ? [["add", "Add", Plus]] : []), ...(can.managePlants || can.ack ? [["plants", "Plants", Building2]] : []), ...(can.manageUsers ? [["users", "Users", Users]] : []), ["rep", "Reports", BarChart3], ["me", "Account", User]];
  return (<div className="min-h-screen md:pl-64">
    <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col bg-navy p-5 text-white md:flex">
      <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-full bg-sun"><Sun className="text-navy" size={22} /></div><b className="leading-tight">{s.company || "Plant Visitor Log"}</b></div>
      <nav className="mt-8 space-y-1">{nav.map(([k, l, I]) => <button key={k} onClick={() => setTab(k)} className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left transition ${tab === k ? "bg-sun text-navy font-semibold" : "text-slate-300 hover:bg-navy-600"}`}><I size={20} />{l}</button>)}</nav>
      <div className="mt-auto rounded-xl bg-navy-600 p-3 text-sm"><b>{u.name}</b><div className="text-slate-300">{ROLE[u.role]}</div></div></aside>
    <header className="sticky top-0 z-10 flex items-center gap-3 bg-navy px-4 py-3.5 text-white md:hidden"><div className="grid h-9 w-9 place-items-center rounded-full bg-sun"><Sun className="text-navy" size={20} /></div>
      <div className="leading-tight"><b>{s.company || "Plant Visitor Log"}</b><div className="text-xs text-slate-300">{u.name}</div></div></header>
    <main className="mx-auto max-w-3xl px-4 pb-28 pt-5 md:pb-10">
      {tab === "visits" && <List key={bump} s={s} onCard={setCard} />}
      {tab === "add" && <Add s={s} refreshSession={refreshSession} done={(visit) => { setBump(bump + 1); setTab("visits"); if (visit) setCard(visit); }} />}
      {tab === "plants" && <Plants s={s} refreshSession={refreshSession} />}
      {tab === "users" && <UsersAdmin s={s} />}
      {tab === "rep" && <Report s={s} onCard={setCard} />}
      {tab === "me" && <div className="rounded-2xl bg-white p-6 text-center shadow-sm"><div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-sun-50 text-3xl font-bold text-sun-600">{u.name[0]}</div>
        <h2 className="mt-3 text-xl font-bold">{u.name}</h2><p className="text-slate-500">{ROLE[u.role]}</p><button onClick={out} className="btn b-bad mt-6 w-full !py-3"><LogOut size={18} />Sign out</button></div>}
    </main>
    <nav className="fixed inset-x-0 bottom-0 z-20 grid border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden" style={{ gridTemplateColumns: `repeat(${nav.length},1fr)` }}>
      {nav.map(([k, l, I]) => k === "add" ? <button key={k} onClick={() => setTab(k)} className="relative -mt-5 flex flex-col items-center"><span className="grid h-14 w-14 place-items-center rounded-full bg-sun text-navy shadow-lg shadow-sun/50 ring-4 ring-white"><Plus size={28} /></span><span className="text-[11px] font-medium text-slate-600">{l}</span></button>
        : <button key={k} onClick={() => setTab(k)} className={`flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium ${tab === k ? "text-sun-600" : "text-slate-500"}`}><I size={22} />{l}</button>)}</nav>
    {card && <Card v={card} company={s.company} close={() => setCard(null)} />}</div>);
}
const Info = ({ I, t }) => <div className="flex items-center gap-2 text-sm text-slate-600"><I size={16} className="shrink-0 text-slate-400" />{t}</div>;
function VisitItem({ v, can, reload, onCard }) {
  const [open, setOpen] = useState(false), names = parse(v.names);
  const act = async (b, m = "PATCH") => { try { await api(`/api/visits/${v.id}`, { method: m, body: JSON.stringify(b) }); reload(); } catch (x) { alert(x.message); } };
  const stop = (e) => e.stopPropagation();
  return (<div onClick={() => onCard(v)} className={`mb-3 cursor-pointer rounded-2xl border-l-4 bg-white p-4 shadow-sm transition hover:shadow-md ${v.ack_by ? "border-emerald-500" : "border-sun"}`}>
    <div className="flex items-start justify-between gap-2"><div className="flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-full bg-sun-50 text-lg font-bold text-sun-600">{v.visitor_name[0]}</div>
      <div className="leading-tight"><b className="text-base">{v.visitor_name}</b><div className="text-sm text-slate-500">{v.company}</div></div></div>
      {v.ack_by ? <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700"><ShieldCheck size={14} />Acknowledged</span>
        : <span className="flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700"><Hourglass size={14} />Pending</span>}</div>
    <div className="mt-3 grid grid-cols-2 gap-2"><Info I={CalendarDays} t={v.visit_date} /><Info I={Users} t={`${v.persons} person(s)`} /><Info I={Clock} t={`${v.in_time} → ${v.out_time || "inside"}`} /><Info I={Building2} t={v.plant} /></div>
    {names.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{(open ? names : names.slice(0, 4)).map((n, i) => <span key={i} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs">{n}</span>)}{names.length > 4 && <button onClick={(e) => { stop(e); setOpen(!open); }} className="rounded-full bg-sun-50 px-2.5 py-1 text-xs font-semibold text-sun-600">{open ? "Show less" : `+${names.length - 4} more`}</button>}</div>}
    <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">{v.purpose}</p>
    <div className="mt-3 flex flex-wrap gap-2" onClick={stop}>
      {can.ack && !v.ack_by && <button className="btn b-ok" onClick={() => act({ action: "ack" })}><Check size={16} />Acknowledge</button>}
      {can.out && !v.out_time && <button className="btn b-alt" onClick={() => { const t = prompt("Out time (HH:MM)", now()); if (t) act({ action: "out", out_time: t }); }}><DoorOpen size={16} />Mark out</button>}
      <button className="btn b-alt" onClick={() => onCard(v)}><Share2 size={16} />Share</button>
      {can.del && <button className="btn b-bad" onClick={() => confirm("Delete this visit?") && act({}, "DELETE")}><Trash2 size={16} />Delete</button>}</div></div>);
}
const Empty = ({ t }) => <div className="rounded-2xl border-2 border-dashed border-slate-300 p-10 text-center text-slate-500"><ClipboardList className="mx-auto mb-2 text-slate-400" size={36} />{t}</div>;
function List({ s, onCard }) {
  const [rows, setRows] = useState(null), [d, setD] = useState(today()), [plant, setPlant] = useState(""), [n, setN] = useState(0);
  useEffect(() => { api(`/api/visits?from=${d}&to=${d}&plant=${plant}`).then(setRows); }, [d, plant, n]);
  return (<><div className="mb-4 flex items-center gap-2"><button className="btn b-alt !p-3" onClick={() => setD(shift(d, -1))}><ChevronLeft size={20} /></button>
    <input type="date" className="inp text-center font-semibold" value={d} onChange={(e) => e.target.value && setD(e.target.value)} /><button className="btn b-alt !p-3" onClick={() => setD(shift(d, 1))}><ChevronRight size={20} /></button></div>
    <select className="inp mb-4" value={plant} onChange={(e) => setPlant(e.target.value)}><option value="">All plants</option>{s.plants.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
    {rows && !rows.length && <Empty t={s.can.add ? "No visits on this date. Tap + to record one." : "No visits on this date."} />}
    {rows?.map((v) => <VisitItem key={v.id} v={v} can={s.can} reload={() => setN(n + 1)} onCard={onCard} />)}</>);
}
function Add({ s, refreshSession, done }) {
  const [f, setF] = useState({ visit_date: today(), in_time: now(), persons: 1, plant_id: s.plants[0]?.id }), [e, setE] = useState("");
  const [plantName, setPlantName] = useState(""), [plantError, setPlantError] = useState(""), [plantNote, setPlantNote] = useState(""), [showPlantForm, setShowPlantForm] = useState(false);
  const set = (k) => (x) => setF({ ...f, [k]: x.target.value });
  const save = async (ev) => { ev.preventDefault(); setE(""); try { const res = await api("/api/visits", { method: "POST", body: JSON.stringify(f) }); done(res.visit); } catch (x) { setE(x.message); } };
  const createPlant = async () => {
    setPlantError(""); setPlantNote("");
    try {
      const created = await api("/api/plants", { method: "POST", body: JSON.stringify({ name: plantName }) });
      const next = await refreshSession();
      setPlantName("");
      if (next?.plants?.some((p) => p.id === created.id)) { setF((current) => ({ ...current, plant_id: created.id })); setShowPlantForm(false); }
      else setPlantNote(`${created.name} created. It can be used after a Super Admin or GM / CGM acknowledges it.`);
    } catch (x) { setPlantError(x.message); }
  };
  return (<form className="rounded-2xl bg-white p-5 shadow-sm" onSubmit={save}><h2 className="text-xl font-bold">New visit</h2>
    <label className="lbl">Plant</label><div className="flex gap-2"><select className="inp" value={f.plant_id || ""} onChange={set("plant_id")}>{s.plants.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
      {s.can.createPlant && <button type="button" className="btn b-alt shrink-0" onClick={() => setShowPlantForm(!showPlantForm)}><Plus size={16} />Add plant</button>}</div>
    {showPlantForm && <div className="mt-3 rounded-xl bg-slate-50 p-3"><div className="flex gap-2"><input className="inp" placeholder="Plant name" value={plantName} onChange={(e) => setPlantName(e.target.value)} maxLength={100} /><button type="button" className="btn b-sun shrink-0" onClick={createPlant}>Create</button></div>
      {plantError && <p className="mt-2 text-sm text-red-600">{plantError}</p>}{plantNote && <p className="mt-2 text-sm text-amber-700">{plantNote}</p>}</div>}
    <label className="lbl">Visitor / vendor name *</label><input className="inp" value={f.visitor_name || ""} onChange={set("visitor_name")} />
    <label className="lbl">Company name *</label><input className="inp" value={f.company || ""} onChange={set("company")} />
    <label className="lbl">Person names (one per line)</label><textarea rows={4} className="inp" placeholder={"Ravi Kumar\nSuresh Babu"} value={f.names || ""} onChange={(x) => setF({ ...f, names: x.target.value, persons: Math.max(parse(x.target.value).length, 1) })} />
    <div className="grid grid-cols-2 gap-3"><div><label className="lbl">Visit date *</label><input type="date" className="inp" value={f.visit_date} onChange={set("visit_date")} /></div><div><label className="lbl">No. of persons *</label><input type="number" min="1" className="inp" value={f.persons} onChange={set("persons")} /></div>
      <div><label className="lbl">In time *</label><input type="time" className="inp" value={f.in_time} onChange={set("in_time")} /></div><div><label className="lbl">Out time</label><input type="time" className="inp" value={f.out_time || ""} onChange={set("out_time")} /></div></div>
    <label className="lbl">Purpose of visit *</label><input className="inp" value={f.purpose || ""} onChange={set("purpose")} />
    {e && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{e}</p>}<button className="btn b-sun mt-6 w-full !py-3.5 text-base">Save visit</button></form>);
}
function Plants({ s, refreshSession }) {
  const [rows, setRows] = useState(null), [name, setName] = useState(""), [e, setE] = useState(""), [note, setNote] = useState(""), [busy, setBusy] = useState(false);
  const [editId, setEditId] = useState(null), [editName, setEditName] = useState(""), [rowErr, setRowErr] = useState("");
  const reload = () => api("/api/plants").then(setRows).catch((x) => setRowErr(x.message));
  useEffect(() => { reload(); }, []);
  const add = async (ev) => {
    ev.preventDefault(); setE(""); setNote(""); setBusy(true);
    try {
      const created = await api("/api/plants", { method: "POST", body: JSON.stringify({ name }) });
      setName("");
      setNote(created.pending ? `${created.name} created. Waiting for acknowledgement by Super Admin or GM / CGM before it can be used.` : `${created.name} added.`);
      await reload(); await refreshSession();
    } catch (x) { setE(x.message); } finally { setBusy(false); }
  };
  const rename = async (id) => {
    setRowErr("");
    try { await api(`/api/plants/${id}`, { method: "PATCH", body: JSON.stringify({ name: editName }) }); setEditId(null); await reload(); await refreshSession(); }
    catch (x) { setRowErr(x.message); }
  };
  const ack = async (p) => {
    setRowErr("");
    try { await api(`/api/plants/${p.id}`, { method: "PATCH", body: JSON.stringify({ action: "ack" }) }); await reload(); await refreshSession(); }
    catch (x) { setRowErr(x.message); }
  };
  const remove = async (p) => {
    if (!confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
    setRowErr("");
    try { await api(`/api/plants/${p.id}`, { method: "DELETE" }); await reload(); await refreshSession(); }
    catch (x) { setRowErr(x.message); }
  };
  return (<>
    {s.can.createPlant && <form onSubmit={add} className="mb-4 rounded-2xl bg-white p-5 shadow-sm">
      <h2 className="flex items-center gap-2 text-xl font-bold"><Building2 size={22} className="text-sun-600" />Plants</h2>
      <p className="mt-1 text-sm text-slate-500">Add plants you manage. A new plant can be used after acknowledgement by Super Admin or GM / CGM.</p>
      <label className="lbl">New plant name</label>
      <div className="flex gap-2"><input className="inp" placeholder="e.g. Plant 2" value={name} maxLength={100} onChange={(x) => setName(x.target.value)} /><button disabled={busy} className="btn b-sun shrink-0"><Plus size={16} />{busy ? "Adding…" : "Add"}</button></div>
      {e && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{e}</p>}
      {note && <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">{note}</p>}
    </form>}
    {!s.can.createPlant && <div className="mb-4 rounded-2xl bg-white p-5 shadow-sm"><h2 className="flex items-center gap-2 text-xl font-bold"><Building2 size={22} className="text-sun-600" />Plants</h2>
      <p className="mt-1 text-sm text-slate-500">Acknowledge plants created by admins so they can be used.</p></div>}
    {rowErr && <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{rowErr}</p>}
    {!rows && <p className="py-6 text-center text-sm text-slate-500">Loading plants…</p>}
    {rows && !rows.length && <Empty t="No plants yet." />}
    {rows?.map((p) => <div key={p.id} className={`mb-3 rounded-2xl border-l-4 bg-white p-4 shadow-sm ${p.pending ? "border-amber-400" : "border-emerald-500"}`}>
      {editId === p.id
        ? <div className="flex gap-2"><input className="inp" value={editName} maxLength={100} autoFocus onChange={(x) => setEditName(x.target.value)} /><button type="button" className="btn b-ok shrink-0" onClick={() => rename(p.id)}><Check size={16} />Save</button><button type="button" className="btn b-alt shrink-0" onClick={() => setEditId(null)}><X size={16} /></button></div>
        : <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0"><div className="truncate font-semibold">{p.name}</div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                {p.assigned && <span className="rounded-full bg-sun-50 px-2 py-0.5 font-semibold text-sun-600">Your plant</span>}
                {p.pending ? <span className="flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 font-semibold text-amber-700"><Hourglass size={12} />Pending acknowledgement</span> : <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700"><ShieldCheck size={12} />Acknowledged{p.ack_by && p.ack_by !== "System" ? ` by ${p.ack_by}` : ""}</span>}
                <span>{p.visits} visit{p.visits === 1 ? "" : "s"}</span>
              </div></div>
            <div className="flex shrink-0 flex-wrap justify-end gap-2">
              {p.canAck && <button type="button" className="btn b-ok" onClick={() => ack(p)}><Check size={16} />Acknowledge</button>}
              {p.canRename && <button type="button" className="btn b-alt" onClick={() => { setRowErr(""); setEditId(p.id); setEditName(p.name); }}><Pencil size={16} />Rename</button>}
              {p.canDelete && <button type="button" className="btn b-bad" onClick={() => remove(p)}><Trash2 size={16} />Delete</button>}
            </div>
          </div>}
    </div>)}
  </>);
}
function UsersAdmin({ s }) {
  const isSuper = s.user.role === "superadmin";
  const roles = isSuper ? ["incharge", "admin", "gm", "superadmin"] : ["incharge", "admin"];
  const [rows, setRows] = useState(null), [e, setE] = useState(""), [note, setNote] = useState(""), [busy, setBusy] = useState(false);
  const [f, setF] = useState({ username: "", name: "", password: "", role: roles[0], plant_id: s.plants[0]?.id ?? "" });
  const needsPlant = f.role === "incharge" || f.role === "admin";
  const reload = () => api("/api/users").then(setRows).catch((x) => setE(x.message));
  useEffect(() => { reload(); }, []);
  const set = (k) => (x) => setF((c) => ({ ...c, [k]: x.target.value }));
  const create = async (ev) => {
    ev.preventDefault(); setE(""); setNote(""); setBusy(true);
    try {
      const created = await api("/api/users", { method: "POST", body: JSON.stringify({ username: f.username, name: f.name, password: f.password, role: f.role, plant_id: needsPlant ? Number(f.plant_id) : null }) });
      setNote(`User "${created.username}" created. They can sign in now.`);
      setF((c) => ({ ...c, username: "", name: "", password: "" }));
      await reload();
    } catch (x) { setE(x.message); } finally { setBusy(false); }
  };
  return (<>
    <form onSubmit={create} className="mb-4 rounded-2xl bg-white p-5 shadow-sm">
      <h2 className="flex items-center gap-2 text-xl font-bold"><Users size={22} className="text-sun-600" />Create user</h2>
      <p className="mt-1 text-sm text-slate-500">{isSuper ? "Create any account and choose its plant access." : "Create an account for a plant you manage."}</p>
      <label className="lbl">Username *</label><input className="inp" placeholder="e.g. incharge2" value={f.username} autoCapitalize="none" maxLength={30} onChange={set("username")} />
      <label className="lbl">Full name *</label><input className="inp" placeholder="e.g. Plant 2 In-charge" value={f.name} maxLength={100} onChange={set("name")} />
      <label className="lbl">Password *</label><input className="inp" type="password" placeholder="At least 6 characters" value={f.password} onChange={set("password")} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="lbl">Role *</label><select className="inp" value={f.role} onChange={set("role")}>{roles.map((r) => <option key={r} value={r}>{ROLE[r]}</option>)}</select></div>
        {needsPlant && <div><label className="lbl">Plant access *</label><select className="inp" value={f.plant_id} onChange={set("plant_id")}>{s.plants.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>}
      </div>
      {!needsPlant && <p className="mt-3 text-xs text-slate-500">This role has access to all plants, so no plant needs to be selected.</p>}
      {e && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{e}</p>}
      {note && <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{note}</p>}
      <button disabled={busy} className="btn b-sun mt-5 w-full !py-3"><Plus size={18} />{busy ? "Creating…" : "Create user"}</button>
    </form>
    {!rows && <p className="py-6 text-center text-sm text-slate-500">Loading users…</p>}
    {rows && !rows.length && <Empty t="No users to show." />}
    {rows?.map((x) => <div key={x.id} className="mb-3 flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm">
      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-sun-50 text-lg font-bold text-sun-600">{(x.name || "?")[0]}</div>
      <div className="min-w-0 flex-1"><div className="truncate font-semibold">{x.name}</div><div className="truncate text-xs text-slate-500">@{x.username}</div></div>
      <div className="shrink-0 text-right"><div className="text-xs font-semibold text-navy">{ROLE[x.role] || x.role}</div><div className="text-xs text-slate-500">{x.plant || "All plants"}</div></div>
    </div>)}
  </>);
}
function Report({ s, onCard }) {
  const [mode, setMode] = useState("month"), [m, setM] = useState(today().slice(0, 7)), [y, setY] = useState(today().slice(0, 4)), [pl, setPl] = useState(""), [rows, setRows] = useState(null);
  const q = () => { const [a, b] = mode === "month" ? [m + "-01", m + "-31"] : [y + "-01-01", y + "-12-31"]; return `from=${a}&to=${b}&plant=${pl}`; };
  useEffect(() => { setRows(null); api("/api/visits?" + q()).then(setRows); }, [mode, m, y, pl]);
  const list = rows || [], ppl = list.reduce((a, r) => a + r.persons, 0), ack = list.filter((r) => r.ack_by).length, hasRows = list.length > 0;
  const St = ({ n, l, c }) => <div className="rounded-2xl bg-white p-4 shadow-sm"><b className={`text-3xl ${c}`}>{n}</b><div className="text-sm text-slate-500">{l}</div></div>;
  return (<><div className="mb-4 rounded-2xl bg-white p-5 shadow-sm"><div className="mb-3 grid grid-cols-2 rounded-xl bg-slate-100 p-1">{[["month", "Monthly"], ["year", "Yearly"]].map(([k, l]) => <button key={k} onClick={() => setMode(k)} className={`rounded-lg py-2 text-sm font-semibold ${mode === k ? "bg-white shadow text-navy" : "text-slate-500"}`}>{l}</button>)}</div>
    {mode === "month" ? <input type="month" className="inp" value={m} onChange={(e) => setM(e.target.value)} /> : <input type="number" className="inp" value={y} onChange={(e) => setY(e.target.value)} />}
    <select className="inp mt-3" value={pl} onChange={(e) => setPl(e.target.value)}><option value="">All plants</option>{s.plants.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
    {hasRows ? <a href={`/api/visits?${q()}&format=csv`} className="btn b-sun mt-4 w-full"><FileSpreadsheet size={18} />Download Excel report</a>
      : <button type="button" disabled className="btn b-sun mt-4 w-full cursor-not-allowed opacity-50"><FileSpreadsheet size={18} />Download Excel report</button>}</div>
    {hasRows && <div className="mb-4 grid grid-cols-3 gap-3"><St n={list.length} l="Visits" c="text-navy" /><St n={ppl} l="Persons" c="text-sun-600" /><St n={ack} l="Acknowledged" c="text-emerald-600" /></div>}
    {rows === null && <p className="py-6 text-center text-sm text-slate-500">Loading report…</p>}
    {rows !== null && !hasRows && <Empty t="No visits in this period." />}{list.map((v) => <VisitItem key={v.id} v={v} can={{}} reload={() => {}} onCard={onCard} />)}</>);
}
function Card({ v, company, close }) {
  const refs = useRef([]), [msg, setMsg] = useState("");
  const names = parse(v.names), pages = Math.max(1, Math.ceil(names.length / 10)), idx = [...Array(pages).keys()];
  const files = () => Promise.all(idx.map(async (i) => new File([await (await fetch(await toPng(refs.current[i], { pixelRatio: 2, cacheBust: true }))).blob()], `visit-${v.id}-p${i + 1}.png`, { type: "image/png" })));
  const save = (f) => { const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); };
  const share = async () => { try { const f = await files(); if (navigator.canShare?.({ files: f })) await navigator.share({ files: f, title: "Visit acknowledgement" }); else { f.forEach(save); setMsg("Images downloaded. Attach them in WhatsApp."); } } catch { setMsg("Could not share. Try Save."); } };
  const copy = async () => { try { await navigator.clipboard.write([new ClipboardItem({ "image/png": (await files())[0] })]); setMsg(pages > 1 ? `Copied page 1 of ${pages}. Use Share to send all pages.` : "Image copied. Paste it in WhatsApp."); } catch { setMsg("Copy not supported here. Use Share or Save."); } };
  const R = ([k, t]) => <div key={k} className="flex justify-between gap-4 border-b border-slate-100 py-2 text-sm"><span className="text-slate-500">{k}</span><b className="text-right">{t}</b></div>;
  return (<div className="fixed inset-0 z-30 flex overflow-auto bg-navy/80 p-4" onClick={close}><div className="m-auto w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
    <div className="mb-3 grid grid-cols-3 gap-2"><button className="btn b-sun" onClick={share}><Share2 size={16} />Share</button><button className="btn b-alt" onClick={copy}><Copy size={16} />Copy</button><button className="btn b-alt" onClick={async () => (await files()).forEach(save)}><Download size={16} />Save</button></div>
    {msg && <p className="mb-3 text-center text-sm text-white">{msg}</p>}
    {idx.map((i) => <div key={i} ref={(el) => (refs.current[i] = el)} className="mb-4 overflow-hidden rounded-3xl bg-white">
      <div className="bg-gradient-to-br from-navy to-navy-600 p-5 text-white"><div className="flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-full bg-sun"><Sun className="text-navy" size={24} /></div>
        <div className="leading-tight"><b className="text-lg">{company || "Plant Visitor Log"}</b><div className="text-sm text-sun">{v.plant}</div></div>{pages > 1 && <span className="ml-auto rounded-full bg-white/15 px-2.5 py-1 text-xs">Page {i + 1}/{pages}</span>}</div>
        <div className="mt-4 text-xs text-slate-300">VISITOR PASS</div><div className="text-2xl font-bold">{v.visitor_name}</div>{i > 0 && <div className="text-sm text-slate-300">{v.company} · {v.visit_date}</div>}</div>
      {i === 0 && <div className="px-5 py-2">{[["Company", v.company], ["Total persons", v.persons], ["Date", v.visit_date], ["In / Out", `${v.in_time} / ${v.out_time || "—"}`], ["Purpose", v.purpose]].map(R)}</div>}
      {names.length > 0 && <div className="px-5 pb-3 pt-3"><div className="mb-2 text-xs font-semibold text-slate-500">PERSONS ({names.length} listed)</div><ol className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm" start={i * 10 + 1}>{names.slice(i * 10, i * 10 + 10).map((n, j) => <li key={j} className="truncate"><span className="text-slate-400">{i * 10 + j + 1}.</span> {n}</li>)}</ol></div>}
      <div className={`px-5 py-3.5 text-sm font-semibold ${v.ack_by ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{v.ack_by ? `✔ Acknowledged by ${v.ack_by}` : "Acknowledgement pending"}</div></div>)}
    <button className="btn mt-1 w-full bg-white/10 text-white" onClick={close}><X size={16} />Close</button></div></div>);
}

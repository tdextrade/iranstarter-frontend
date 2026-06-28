"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { notFound, usePathname } from "next/navigation";
import { apiBaseUrl, apiSend, getMeClient, toman } from "../../lib/api";
import { withAuthHeaders } from "../../lib/auth";
import { faNumber } from "../../lib/format";

type View = "overview" | "projects" | "users" | "payments";
type Stats = { totalUsers: number; totalProjects: number; inReview: number; live: number; successful: number; failed: number; totalPledgedToman: number; pledgeCount: number; recentProjects: AdminProject[]; recentPayments: Payment[] };
type AdminProject = { _id: string; slug?: string; title: string; category?: string; status: string; goalAmountToman: number; fundedAmountToman: number; createdAt?: string; rejectionReason?: string; owner?: { fullName?: string; email?: string } | null };
type AdminUser = { id: string; fullName: string; email?: string; phone?: string; avatar?: string; role: "user" | "admin"; createdAt: string; projectCount: number };
type Payment = { id?: string; _id?: string; amountToman: number; gateway?: string; authority?: string; refId?: string; type: string; status: string; createdAt: string; project?: { title: string; slug?: string } | null; projectId?: string; user?: { fullName?: string; email?: string } | null };

const projectStatuses = ["review", "live", "successful", "failed", "rejected", "draft", "all"];
const paymentStatuses = ["all", "created", "authorized", "captured", "refunded", "failed"];
const labels: Record<string, string> = { overview: "نمای کلی", projects: "پروژه‌ها", users: "کاربران", payments: "تراکنش‌ها", review: "در بررسی", live: "زنده", successful: "موفق", failed: "ناموفق", rejected: "ردشده", draft: "پیش‌نویس", all: "همه", created: "ایجادشده", authorized: "تأییدشده", captured: "دریافت‌شده", refunded: "بازگشت‌داده‌شده" };
const statusClass = (status: string) => status === "live" || status === "successful" || status === "captured" ? "bg-emerald-50 text-emerald-700" : status === "review" || status === "authorized" ? "bg-amber-50 text-amber-700" : status === "failed" || status === "rejected" ? "bg-rose-50 text-rose-700" : "bg-stone-100 text-stone-600";
const date = (value?: string) => value ? new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium" }).format(new Date(value)) : "—";

export default function AdminPage() {
  const pathname = usePathname();
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [view, setView] = useState<View>("overview");
  const [stats, setStats] = useState<Stats | null>(null);
  const [projects, setProjects] = useState<AdminProject[]>([]);
  const [projectStatus, setProjectStatus] = useState("review");
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [paymentStatus, setPaymentStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const fetchAdmin = useCallback(async <T,>(path: string): Promise<T | null> => {
    try { const response = await fetch(`${apiBaseUrl}/admin${path}`, { credentials: "include", headers: withAuthHeaders(), cache: "no-store" }); return response.ok ? await response.json() as T : null; } catch { return null; }
  }, []);
  const loadStats = useCallback(async () => setStats(await fetchAdmin<Stats>("/stats")), [fetchAdmin]);
  const loadProjects = useCallback(async () => setProjects((await fetchAdmin<AdminProject[]>(`/projects?status=${projectStatus}`)) ?? []), [fetchAdmin, projectStatus]);
  const loadUsers = useCallback(async () => { const data = await fetchAdmin<{ items: AdminUser[] }>(`/users?limit=50&search=${encodeURIComponent(search)}`); setUsers(data?.items ?? []); }, [fetchAdmin, search]);
  const loadPayments = useCallback(async () => { const data = await fetchAdmin<{ items: Payment[] }>(`/payments?limit=50&status=${paymentStatus}`); setPayments(data?.items ?? []); }, [fetchAdmin, paymentStatus]);

  useEffect(() => { void (async () => { const me = await getMeClient(withAuthHeaders()); if (!me || me.role !== "admin") return setAuthorized(false); setAuthorized(true); await loadStats(); })(); }, [loadStats]);
  useEffect(() => {
    if (!authorized) return;
    const timer = window.setTimeout(() => {
      if (view === "projects") void loadProjects();
      if (view === "users") void loadUsers();
      if (view === "payments") void loadPayments();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [authorized, view, loadProjects, loadUsers, loadPayments]);

  const action = async (path: string, body?: unknown, success?: string) => { setBusy(path); const result = await apiSend(path, { method: path.includes("/role") ? "PATCH" : "POST", body, headers: withAuthHeaders() }); setMessage(result.ok ? success ?? "عملیات با موفقیت انجام شد." : result.message); setBusy(null); await Promise.all([loadStats(), loadProjects(), loadUsers(), loadPayments()]); };
  const reject = (id: string) => { const reason = window.prompt("دلیل رد پروژه را وارد کنید:"); if (reason?.trim()) void action(`/admin/projects/${id}/reject`, { reason }, "پروژه رد شد و دلیل آن برای سازنده ارسال شد."); };

  if (pathname === "/admin" || authorized === false) notFound();
  if (authorized === null) return <main className="mx-auto max-w-7xl px-4 py-10"><div className="h-72 animate-pulse rounded-3xl bg-stone-100" /></main>;

  return <main className="mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-10">
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-bold text-emerald-700">مرکز کنترل ایران‌استارتر</p><h1 className="mt-1 text-3xl font-black md:text-4xl">پنل مدیریت</h1><p className="mt-2 text-sm text-stone-500">پروژه‌ها، کاربران و جریان مالی را از یک‌جا مدیریت کنید.</p></div><button onClick={() => void action("/admin/settle", undefined, "تسویه کمپین‌های واجد شرایط انجام شد.")} disabled={Boolean(busy)} className="rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-bold hover:border-stone-950 disabled:opacity-50">تسویه کمپین‌های پایان‌یافته</button></div>
    <div className="grid gap-6 lg:grid-cols-[190px_1fr]"><aside className="flex gap-2 overflow-auto rounded-2xl border border-stone-200 bg-white p-2 lg:block lg:self-start">{(["overview", "projects", "users", "payments"] as View[]).map((item) => <button key={item} onClick={() => { setView(item); setSearch(""); }} className={`w-full whitespace-nowrap rounded-xl px-4 py-3 text-right text-sm font-bold transition ${view === item ? "bg-stone-950 text-white" : "text-stone-600 hover:bg-stone-100"}`}>{labels[item]}</button>)}</aside>
      <section className="min-w-0">{message && <div className="mb-4 flex items-center justify-between rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-800"><span>{message}</span><button onClick={() => setMessage("")}>×</button></div>}
        {view === "overview" && <Overview stats={stats} setView={setView} />}
        {view === "projects" && <Projects projects={projects} status={projectStatus} setStatus={setProjectStatus} busy={busy} approve={(id) => void action(`/admin/projects/${id}/approve`, undefined, "پروژه تأیید و منتشر شد.")} reject={reject} settle={(id) => void action(`/admin/projects/${id}/settle`, undefined, "پروژه تسویه شد.")} />}
        {view === "users" && <Users users={users} search={search} setSearch={setSearch} busy={busy} changeRole={(id, role) => void action(`/admin/users/${id}/role`, { role }, "نقش کاربر به‌روزرسانی شد.")} />}
        {view === "payments" && <Payments payments={payments} status={paymentStatus} setStatus={setPaymentStatus} />}
      </section></div></main>;
}

function Overview({ stats, setView }: { stats: Stats | null; setView: (value: View) => void }) { if (!stats) return <div className="h-48 animate-pulse rounded-3xl bg-stone-100" />; const cards = [["کاربران", faNumber(stats.totalUsers), "users"], ["کل پروژه‌ها", faNumber(stats.totalProjects), "projects"], ["در انتظار بررسی", faNumber(stats.inReview), "projects"], ["کمپین‌های زنده", faNumber(stats.live), "projects"], ["کل حمایت‌ها", toman(stats.totalPledgedToman), "payments"], ["تعداد حمایت", faNumber(stats.pledgeCount), "payments"]] as const; return <div className="space-y-6"><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{cards.map(([label, value, target]) => <button onClick={() => setView(target)} key={label} className="rounded-2xl border border-stone-200 bg-white p-5 text-right transition hover:border-stone-900"><p className="text-xs text-stone-500">{label}</p><p className="mt-2 text-2xl font-black">{value}</p></button>)}</div><div className="grid gap-5 xl:grid-cols-2"><Panel title="آخرین پروژه‌ها" action="مشاهده همه" onAction={() => setView("projects")}>{stats.recentProjects.map((p) => <div key={p._id} className="flex items-center justify-between gap-3 border-b border-stone-100 py-3 last:border-0"><div className="min-w-0"><p className="truncate text-sm font-bold">{p.title}</p><p className="mt-1 text-xs text-stone-500">{toman(p.fundedAmountToman)} از {toman(p.goalAmountToman)}</p></div><Badge status={p.status} /></div>)}</Panel><Panel title="آخرین تراکنش‌ها" action="مشاهده همه" onAction={() => setView("payments")}>{stats.recentPayments.map((p) => <div key={p._id} className="flex items-center justify-between gap-3 border-b border-stone-100 py-3 last:border-0"><div><p className="text-sm font-bold">{toman(p.amountToman)}</p><p className="mt-1 text-xs text-stone-500">{date(p.createdAt)} · {p.type}</p></div><Badge status={p.status} /></div>)}</Panel></div></div> }
function Panel({ title, action, onAction, children }: { title: string; action: string; onAction: () => void; children: React.ReactNode }) { return <section className="rounded-2xl border border-stone-200 bg-white p-5"><div className="mb-2 flex items-center justify-between"><h2 className="font-black">{title}</h2><button onClick={onAction} className="text-xs font-bold text-emerald-700">{action}</button></div>{children}</section> }
function Projects({ projects, status, setStatus, busy, approve, reject, settle }: { projects: AdminProject[]; status: string; setStatus: (x: string) => void; busy: string | null; approve: (id: string) => void; reject: (id: string) => void; settle: (id: string) => void }) { return <div><Toolbar values={projectStatuses} value={status} setValue={setStatus} /><div className="mt-4 overflow-hidden rounded-2xl border border-stone-200 bg-white">{projects.length === 0 ? <Empty /> : projects.map((p) => <div key={p._id} className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-100 p-4 last:border-0"><div className="min-w-0"><div className="flex gap-2"><Badge status={p.status} /><span className="text-xs text-stone-400">{p.category}</span></div><Link href={`/project/${p.slug ?? p._id}`} className="mt-2 block truncate font-black hover:text-emerald-700">{p.title}</Link><p className="mt-1 text-xs text-stone-500">{p.owner?.fullName ?? "سازنده نامشخص"} · {toman(p.fundedAmountToman)} از {toman(p.goalAmountToman)}</p>{p.rejectionReason && <p className="mt-1 text-xs text-rose-600">دلیل رد: {p.rejectionReason}</p>}</div><div className="flex gap-2">{p.status === "review" && <><Button disabled={busy !== null} onClick={() => approve(p._id)} primary>تأیید</Button><Button disabled={busy !== null} onClick={() => reject(p._id)} danger>رد</Button></>}{p.status === "live" && <Button disabled={busy !== null} onClick={() => settle(p._id)}>تسویه</Button>}</div></div>)}</div></div> }
function Users({ users, search, setSearch, busy, changeRole }: { users: AdminUser[]; search: string; setSearch: (x: string) => void; busy: string | null; changeRole: (id: string, role: "user" | "admin") => void }) { return <div><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="جستجو با نام، ایمیل یا شماره" className="mb-4 w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm outline-none focus:border-stone-900" /><div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">{users.length === 0 ? <Empty /> : users.map((u) => <div key={u.id} className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-100 p-4 last:border-0"><div className="flex min-w-0 items-center gap-3"><div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-stone-100 font-bold">{u.fullName?.[0] ?? "؟"}</div><div><p className="font-bold">{u.fullName}</p><p className="text-xs text-stone-500">{u.email ?? u.phone ?? "بدون اطلاعات تماس"} · {faNumber(u.projectCount)} پروژه</p></div></div><div className="flex items-center gap-3"><span className="text-xs text-stone-400">عضویت {date(u.createdAt)}</span><button disabled={busy !== null} onClick={() => changeRole(u.id, u.role === "admin" ? "user" : "admin")} className={`rounded-lg px-3 py-2 text-xs font-bold ${u.role === "admin" ? "bg-violet-100 text-violet-700" : "bg-stone-100 text-stone-600"}`}>{u.role === "admin" ? "مدیر · حذف دسترسی" : "کاربر · مدیر کن"}</button></div></div>)}</div></div> }
function Payments({ payments, status, setStatus }: { payments: Payment[]; status: string; setStatus: (x: string) => void }) { return <div><Toolbar values={paymentStatuses} value={status} setValue={setStatus} /><div className="mt-4 overflow-hidden rounded-2xl border border-stone-200 bg-white">{payments.length === 0 ? <Empty /> : payments.map((p) => <div key={p.id} className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-100 p-4 last:border-0"><div><p className="font-black">{toman(p.amountToman)}</p><p className="mt-1 text-xs text-stone-500">{p.user?.fullName ?? "کاربر نامشخص"} · {p.project?.title ?? "پروژه نامشخص"}</p><p className="mt-1 text-xs text-stone-400">{p.gateway ?? "mock"} · {date(p.createdAt)}{p.refId ? ` · کد پیگیری ${p.refId}` : ""}</p></div><div className="flex items-center gap-2"><span className="text-xs text-stone-400">{p.type}</span><Badge status={p.status} /></div></div>)}</div></div> }
function Toolbar({ values, value, setValue }: { values: string[]; value: string; setValue: (x: string) => void }) { return <div className="flex gap-2 overflow-auto pb-1">{values.map((item) => <button onClick={() => setValue(item)} key={item} className={`whitespace-nowrap rounded-xl px-3 py-2 text-xs font-bold ${value === item ? "bg-stone-950 text-white" : "border border-stone-200 bg-white text-stone-600"}`}>{labels[item] ?? item}</button>)}</div> }
function Badge({ status }: { status: string }) { return <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${statusClass(status)}`}>{labels[status] ?? status}</span> }
function Button({ children, onClick, disabled, primary, danger }: { children: React.ReactNode; onClick: () => void; disabled: boolean; primary?: boolean; danger?: boolean }) { return <button disabled={disabled} onClick={onClick} className={`rounded-lg px-3 py-2 text-xs font-bold disabled:opacity-50 ${primary ? "bg-emerald-700 text-white" : danger ? "border border-rose-200 text-rose-700" : "border border-stone-300"}`}>{children}</button> }
function Empty() { return <p className="p-10 text-center text-sm text-stone-500">موردی برای نمایش وجود ندارد.</p> }

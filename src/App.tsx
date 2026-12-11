import { useEffect, useMemo, useRef, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  Cell,
} from "recharts";
import { I18nProvider, useI18n, LANGS, money, type Lang } from "./i18n";
import {
  commodities,
  traderRows,
  hourlyFlow,
  feeRows,
  traderBills,
  billTotal,
  traderSalesTotal,
  dailyRates,
  rateDates,
  type TraderRow,
} from "./data";
import CommissionAgentApp from "./CommissionAgentApp";
import GutkaApp from "./GutkaApp";
import GateApp from "./GateApp";
import RentAndVeraManagement from "./RentAndVeraManagement";
import { initialRentBills, initialVeraShares } from "./rentData";
import { useGateDeliveries, addGateDelivery } from "./gateDeliveries";

type Section = "dashboard" | "gate" | "recon" | "charge" | "fee" | "commodity" | "ledger" | "traders" | "rent" | "assets" | "purchase" | "accounting";

/* ---------- small primitives ---------- */

function Chip({ tone, children }: { tone: string; children: React.ReactNode }) {
  const map: Record<string, string> = {
    green: "bg-green-soft text-green",
    saffron: "bg-saffron-soft text-saffron",
    blue: "bg-blue-soft text-blue",
    red: "bg-red-soft text-red",
    gray: "bg-line text-ink-soft",
  };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${map[tone]}`}>
      <span className="size-1.5 rounded-full bg-current opacity-80" />
      {children}
    </span>
  );
}

const statusTone: Record<string, string> = {
  ok: "green",
  short: "saffron",
  excess: "blue",
  review: "red",
  paid: "green",
  pending: "saffron",
  overdue: "red",
};

function SectionHead({ title, sub, right }: { title: string; sub: string; right?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-ink-soft">{sub}</p>
      </div>
      {right}
    </div>
  );
}

function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-line bg-panel ${className}`}>{children}</div>
  );
}

/* ---------- Language switcher ---------- */

function LangSwitcher() {
  const { lang, setLang } = useI18n();
  return (
    <div className="flex items-center rounded-lg border border-line bg-canvas p-0.5">
      {LANGS.map((l) => (
        <button
          key={l.code}
          onClick={() => setLang(l.code)}
          lang={l.code}
          className={`rounded-md px-3 py-1.5 text-sm font-semibold transition-colors ${
            lang === l.code ? "bg-panel text-green shadow-sm" : "text-ink-soft hover:text-ink"
          }`}
        >
          {l.native}
        </button>
      ))}
    </div>
  );
}

/* ---------- Sidebar ---------- */

const navGroups: { key: string; items: { id: Section; key: string; icon: string }[] }[] = [
  {
    key: "nav_ops",
    items: [
      { id: "dashboard", key: "nav_dashboard", icon: "M3 12l9-9 9 9M5 10v10h5v-6h4v6h5V10" },
      { id: "gate",      key: "nav_gate",      icon: "M4 21V5a2 2 0 012-2h12a2 2 0 012 2v16M9 21V9h6v12" },
      { id: "recon",     key: "nav_recon",     icon: "M3 6h18M7 12h10M10 18h4" },
    ],
  },
  {
    key: "nav_masters",
    items: [
      { id: "ledger",    key: "nav_ledger",    icon: "M4 4h16v16H4zM8 8h8M8 12h8M8 16h5" },
      { id: "traders",   key: "nav_traders",   icon: "M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" },
      { id: "charge",    key: "nav_charge",    icon: "M4 4h16v4H4zM4 12h16M4 16h16M4 20h16" },
      { id: "fee",       key: "nav_fee",       icon: "M12 1v22M17 5H9a3 3 0 000 6h6a3 3 0 010 6H7" },
      { id: "commodity", key: "nav_commodity", icon: "M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z" },
    ],
  },
  {
    key: "nav_admin",
    items: [
      { id: "rent",       key: "nav_rent",       icon: "M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" },
      { id: "assets",     key: "nav_assets",     icon: "M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2zM9 22V12h6v10" },
      { id: "purchase",   key: "nav_purchase",   icon: "M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z" },
      { id: "accounting", key: "nav_accounting", icon: "M3 3v18h18M7 15l3-3 3 3 5-6" },
    ],
  },
];

function Sidebar({ active, onNav, allowed, roleKey }: { active: Section; onNav: (s: Section) => void; allowed: Section[]; roleKey: string }) {
  const { t, lang } = useI18n();
  const groups = navGroups
    .map((g) => ({ ...g, items: g.items.filter((it) => allowed?.includes(it.id as Section)) }))
    .filter((g) => g.items.length);
  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-line bg-panel overflow-hidden">
      <div className="shrink-0">
        <div className="flex items-center gap-3 px-5 py-5">
          <div className="grid size-10 place-items-center rounded-lg bg-green text-lg font-bold text-white">कृ</div>
          <div lang={lang}>
            <div className="text-sm font-bold leading-tight">{t("appName")}</div>
            <div className="text-xs text-ink-soft">{t("appSub")}</div>
          </div>
        </div>
        <div lang={lang} className="mx-5 mb-2 flex items-center gap-2 rounded-lg border border-line bg-canvas px-3 py-2 text-xs">
          <span className="size-2 rounded-full bg-green" />
          <span className="text-ink-soft">{t("role_label")}:</span>
          <span className="font-semibold">{t(roleKey as any)}</span>
        </div>
      </div>
      <nav className="flex-1 min-h-0 overflow-y-auto space-y-6 px-3 py-2 pr-2 overscroll-contain">
        {groups.map((g) => (
          <div key={g.key}>
            <div lang={lang} className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-soft/70">
              {t(g.key as any)}
            </div>
            <div className="space-y-0.5">
              {g.items.map((it) => (
                <button
                  key={it.id}
                  onClick={() => onNav(it.id)}
                  lang={lang}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    active === it.id
                      ? "bg-green-soft text-green"
                      : "text-ink-soft hover:bg-canvas hover:text-ink"
                  }`}
                >
                  <svg className="size-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d={it.icon} />
                  </svg>
                  {t(it.key as any)}
                </button>
              ))}
            </div>
          </div>
        ))}
      </nav>
      <div className="shrink-0 m-3 rounded-lg border border-line bg-canvas p-3">
        <div className="text-xs font-semibold text-ink-soft">v2.4 · APMC Portal</div>
        <div className="mt-1 text-[11px] text-ink-soft/70">Gujarat State Agriculture</div>
      </div>
    </aside>
  );
}

/* ---------- Topbar ---------- */

function Topbar() {
  const { t, lang } = useI18n();
  const [date, setDate] = useState("2026-09-10");
  const [dateOpen, setDateOpen] = useState(false);
  const dateRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!dateOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (dateRef.current && !dateRef.current.contains(e.target as Node)) setDateOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [dateOpen]);

  const dateStr = new Date(`${date}T00:00:00`).toLocaleDateString(
    lang === "en" ? "en-IN" : lang === "hi" ? "hi-IN" : "gu-IN",
    { day: "numeric", month: "long", year: "numeric" }
  );
  return (
    <header className="sticky top-0 z-10 flex items-center gap-4 border-b border-line bg-panel/90 px-6 py-3 backdrop-blur">
      <div className="relative flex-1 max-w-md">
        <svg className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="7" /><path d="M21 21l-4-4" />
        </svg>
        <input
          lang={lang}
          placeholder={t("search_ph")}
          className="w-full rounded-lg border border-line bg-canvas py-2 pl-9 pr-3 text-sm outline-none transition-colors focus:border-green focus:bg-panel"
        />
      </div>
      <div className="relative hidden md:block" ref={dateRef}>
        <button onClick={() => setDateOpen((o) => !o)}
          className="flex items-center gap-2 rounded-lg border border-line bg-canvas px-3 py-2 text-sm transition-colors hover:border-green">
          <svg className="size-4 text-ink-soft" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></svg>
          <span lang={lang} className="font-medium">{dateStr}</span>
          <svg className="size-3.5 text-ink-soft" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M6 9l6 6 6-6" /></svg>
        </button>
        {dateOpen && (
          <div className="absolute right-0 z-20 mt-1.5 rounded-xl border border-line bg-panel p-3 shadow-lg">
            <input
              type="date"
              autoFocus
              value={date}
              onChange={(e) => { if (e.target.value) { setDate(e.target.value); setDateOpen(false); } }}
              className="rounded-lg border border-line bg-canvas px-2.5 py-2 text-sm outline-none focus:border-green"
            />
          </div>
        )}
      </div>
      <LangSwitcher />
      <button className="relative grid size-9 place-items-center rounded-lg border border-line text-ink-soft hover:text-ink">
        <svg className="size-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0" /></svg>
        <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-saffron ring-2 ring-panel" />
      </button>
      <div className="flex items-center gap-2.5">
        <div className="grid size-9 place-items-center rounded-full bg-blue-soft text-sm font-bold text-blue">RS</div>
        <div className="hidden leading-tight sm:block" lang={lang}>
          <div className="text-sm font-semibold">R. Sharma</div>
          <div className="text-xs text-ink-soft">{t("officer")}</div>
        </div>
      </div>
    </header>
  );
}

/* ---------- Dashboard ---------- */

function Kpi({ label, value, delta, tone, up }: { label: string; value: string; delta?: string; tone: string; up?: boolean }) {
  const { t, lang } = useI18n();
  const bar: Record<string, string> = { green: "bg-green", saffron: "bg-saffron", blue: "bg-blue", red: "bg-red" };
  return (
    <Panel className="relative overflow-hidden p-4">
      <div className={`absolute inset-y-0 left-0 w-1 ${bar[tone]}`} />
      <div lang={lang} className="pl-2 text-xs font-medium text-ink-soft">{label}</div>
      <div className="mt-2 pl-2 font-mono text-2xl font-bold tracking-tight">{value}</div>
      {delta && (
        <div lang={lang} className="mt-1.5 flex items-center gap-1 pl-2 text-xs">
          <span className={up ? "text-green" : "text-red"}>{up ? "▲" : "▼"} {delta}</span>
          <span className="text-ink-soft">{t("vsYesterday")}</span>
        </div>
      )}
    </Panel>
  );
}

const commColors = ["#2f7a4d", "#e07b1a", "#2563a8", "#8a5cc0", "#c23c3c"];

function Dashboard() {
  const { t, lang } = useI18n();
  const topComm = useMemo(
    () =>
      [
        { c: "c1", qty: 4200 },
        { c: "c2", qty: 3600 },
        { c: "c4", qty: 2800 },
        { c: "c7", qty: 1500 },
        { c: "c8", qty: 1200 },
      ].map((r) => ({
        name: commodities.find((x) => x.id === r.c)!.names[lang],
        qty: r.qty,
      })),
    [lang]
  );

  return (
    <div>
      <SectionHead
        title={t("nav_dashboard")}
        sub={new Date("2026-09-10").toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
      />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        <Kpi label={t("kpi_inward")} value="12,450 kg" delta="8%" up tone="green" />
        <Kpi label={t("kpi_sale")} value={money(486500)} delta="12%" up tone="blue" />
        <Kpi label={t("kpi_fee")} value={money(4865)} delta="12%" up tone="saffron" />
        <Kpi label={t("kpi_traders")} value="48" tone="green" />
        <Kpi label={t("kpi_mismatch")} value="5" delta="2" tone="red" />
        <Kpi label={t("kpi_pending")} value={money(124600)} tone="saffron" />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Panel className="p-5 lg:col-span-2">
          <h2 lang={lang} className="mb-4 text-sm font-semibold">{t("chart_flow")}</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height={256}>
              <AreaChart data={hourlyFlow} margin={{ left: -18, right: 6, top: 4 }}>
                <defs>
                  <linearGradient id="gIn" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2f7a4d" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#2f7a4d" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gSold" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#e07b1a" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#e07b1a" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e3e8e4" vertical={false} />
                <XAxis dataKey="h" tick={{ fontSize: 12, fill: "#55635b" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#55635b" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 10, border: "1px solid #e3e8e4", fontSize: 12 }} />
                <Area type="monotone" dataKey="inward" stroke="#2f7a4d" strokeWidth={2} fill="url(#gIn)" name={t("inward")} />
                <Area type="monotone" dataKey="sold" stroke="#e07b1a" strokeWidth={2} fill="url(#gSold)" name={t("sold")} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex gap-4 text-xs text-ink-soft" lang={lang}>
            <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-green" />{t("inward")}</span>
            <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-saffron" />{t("sold")}</span>
          </div>
        </Panel>

        <Panel className="p-5">
          <h2 lang={lang} className="mb-4 text-sm font-semibold">{t("chart_top_comm")}</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height={256}>
              <BarChart data={topComm} layout="vertical" margin={{ left: 8, right: 16 }}>
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="name" width={90} tick={{ fontSize: 11, fill: "#16211c" }} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: "#f6f8f5" }} contentStyle={{ borderRadius: 10, border: "1px solid #e3e8e4", fontSize: 12 }} />
                <Bar dataKey="qty" radius={[0, 6, 6, 0]} barSize={18}>
                  {topComm.map((_, i) => (
                    <Cell key={i} fill={commColors[i % commColors.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      <Panel className="mt-4 overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <h2 lang={lang} className="text-sm font-semibold">{t("top_traders")}</h2>
        </div>
        <TraderTable rows={traderRows} />
      </Panel>
    </div>
  );
}

/* ---------- shared trader table ---------- */

function TraderTable({ rows }: { rows: TraderRow[] }) {
  const { t, lang } = useI18n();
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr lang={lang} className="border-b border-line text-left text-xs font-semibold uppercase tracking-wide text-ink-soft">
            <th className="px-5 py-3">{t("th_trader")}</th>
            <th className="px-3 py-3">{t("th_stall")}</th>
            <th className="px-3 py-3">{t("th_commodity")}</th>
            <th className="px-3 py-3 text-right">{t("th_inwardQty")}</th>
            <th className="px-3 py-3 text-right">{t("th_soldQty")}</th>
            <th className="px-3 py-3 text-right">{t("th_balance")}</th>
            <th className="px-3 py-3 text-right">{t("th_sale")}</th>
            <th className="px-5 py-3">{t("th_status")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const comm = commodities.find((c) => c.id === r.commodity)!;
            const bal = r.inwardQty - r.soldQty;
            return (
              <tr key={r.id} className="border-b border-line/70 transition-colors last:border-0 hover:bg-canvas">
                <td lang={lang} className="px-5 py-3 font-medium">{r.name[lang]}</td>
                <td className="px-3 py-3 font-mono text-ink-soft">{r.stall}</td>
                <td lang={lang} className="px-3 py-3">{comm.names[lang]}</td>
                <td className="px-3 py-3 text-right font-mono">{r.inwardQty.toLocaleString("en-IN")}</td>
                <td className="px-3 py-3 text-right font-mono">{r.soldQty.toLocaleString("en-IN")}</td>
                <td className={`px-3 py-3 text-right font-mono font-semibold ${bal < 0 ? "text-blue" : bal > 200 ? "text-saffron" : "text-ink"}`}>
                  {bal > 0 ? "+" : ""}{bal.toLocaleString("en-IN")}
                </td>
                <td className="px-3 py-3 text-right font-mono">{money(r.sale)}</td>
                <td className="px-5 py-3">
                  <Chip tone={statusTone[r.status]}>{t(("st_" + r.status) as any)}</Chip>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/* ---------- Gate Entries — read-only view for APMC officer ---------- */

type GateRecord = {
  slip: string;
  time: string;
  type: string;
  seller: string;
  vehicle: string;
  net: number;
  bags: number;
  commodity: string;
  rateType?: "bag" | "kg";
  rate?: number;
  trader: string;
};

const gateRecords: GateRecord[] = [
  { slip: "W-9931", time: "08:14", type: "truck",  seller: "Ramesh Patel",   vehicle: "GJ-03-1234", net: 2000, bags: 40, commodity: "c1", rateType: "kg",  rate: 18,  trader: "t1" },
  { slip: "W-9932", time: "08:47", type: "farmer", seller: "Suresh Yadav",   vehicle: "RJ-14-5678", net:  800, bags: 16, commodity: "c4", rateType: "bag", rate: 700, trader: "t2" },
  { slip: "W-9933", time: "09:05", type: "truck",  seller: "Dinesh Shah",    vehicle: "GJ-01-9090", net: 3200, bags: 64, commodity: "c2", rateType: "kg",  rate: 27,  trader: "t3" },
  { slip: "W-9934", time: "09:31", type: "trader", seller: "Kanubhai Mer",   vehicle: "GJ-18-2233", net: 1500, bags: 30, commodity: "c1", rateType: "kg",  rate: 18,  trader: "t1" },
  { slip: "W-9935", time: "10:02", type: "farmer", seller: "Bhupat Rathod",  vehicle: "GJ-09-4411", net:  600, bags: 12, commodity: "c5", rateType: "bag", rate: 750, trader: "t4" },
  { slip: "W-9936", time: "10:38", type: "truck",  seller: "Haresh Thakor",  vehicle: "GJ-27-7711", net: 2600, bags: 52, commodity: "c3", rateType: "kg",  rate: 120, trader: "t2" },
];

function GateEntriesView() {
  const { t, lang } = useI18n();
  const { allDeliveries } = useGateDeliveries();
  const typeBadge: Record<string, string> = {
    farmer: "bg-green-soft text-green",
    trader: "bg-blue-soft text-blue",
    truck:  "bg-saffron-soft text-saffron",
  };
  const typeLabel: Record<string, string> = {
    farmer: t("at_farmer"),
    trader: t("at_trader"),
    truck:  t("at_truck"),
  };
  const totalBags = gateRecords.reduce((s, r) => s + r.bags, 0);
  const totalNet  = gateRecords.reduce((s, r) => s + r.net,  0);
  const totalVal  = gateRecords.reduce((s, r) => {
    if (!r.rate) return s;
    return s + (r.rateType === "bag" ? r.bags * r.rate : r.net * r.rate);
  }, 0);

  return (
    <div>
      <SectionHead title={t("gate_title")} sub={t("gate_sub")} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Arrivals"            value={String(gateRecords.length)} tone="green" />
        <Kpi label={t("bagsCol")}        value={String(totalBags)}          tone="saffron" />
        <Kpi label="Net wt (kg)"         value={totalNet.toLocaleString("en-IN")} tone="blue" />
        <Kpi label={t("total_value")}    value={`₹${totalVal.toLocaleString("en-IN")}`} tone="green" />
      </div>
      <Panel className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line bg-canvas text-left text-xs font-semibold text-ink-soft">
                <th lang={lang} className="px-4 py-3">{t("slip_no")}</th>
                <th lang={lang} className="px-4 py-3">Time</th>
                <th lang={lang} className="px-4 py-3">{t("f_arrivalType")}</th>
                <th lang={lang} className="px-4 py-3">{t("f_sellerName")}</th>
                <th lang={lang} className="px-4 py-3">{t("f_vehicle")}</th>
                <th lang={lang} className="px-4 py-3">{t("f_commodity")}</th>
                <th lang={lang} className="px-4 py-3 text-right">{t("bagsCol")}</th>
                <th lang={lang} className="px-4 py-3 text-right">{t("net")} (kg)</th>
                <th lang={lang} className="px-4 py-3 text-right">{t("f_rate")}</th>
                <th lang={lang} className="px-4 py-3 text-right">{t("est_val")}</th>
                <th lang={lang} className="px-4 py-3">{t("f_assignTrader")}</th>
                <th lang={lang} className="px-4 py-3">Trader Receipt</th>
              </tr>
            </thead>
            <tbody>
              {gateRecords.map((e) => {
                const comm = commodities.find((c) => c.id === e.commodity);
                const tr   = traderRows.find((r) => r.id === e.trader);
                const val  = e.rate ? (e.rateType === "bag" ? e.bags * e.rate : e.net * e.rate) : 0;
                const del  = allDeliveries.find((d) => d.slipNo === e.slip);
                const isReceived = del?.status === "received";
                const isRejected = del?.status === "rejected";

                return (
                  <tr key={e.slip} className="border-b border-line/60 last:border-0 hover:bg-canvas">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-ink-soft">{e.slip}</td>
                    <td className="px-4 py-3 font-mono text-xs">{e.time}</td>
                    <td className="px-4 py-3">
                      <span lang={lang} className={`rounded-full px-2 py-0.5 text-xs font-semibold ${typeBadge[e.type]}`}>
                        {typeLabel[e.type]}
                      </span>
                    </td>
                    <td lang={lang} className="px-4 py-3 font-medium">{e.seller}</td>
                    <td className="px-4 py-3 font-mono text-xs uppercase">{e.vehicle}</td>
                    <td lang={lang} className="px-4 py-3">{comm?.names[lang] ?? e.commodity}</td>
                    <td className="px-4 py-3 text-right font-mono">{e.bags}</td>
                    <td className="px-4 py-3 text-right font-mono font-semibold">{e.net.toLocaleString("en-IN")}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs">
                      {e.rate ? (
                        <span className="rounded bg-green-soft px-1.5 py-0.5 font-bold text-green">
                          ₹{e.rate}/{e.rateType === "bag" ? "bag" : "kg"}
                        </span>
                      ) : "—"}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-ink">
                      {val > 0 ? `₹${val.toLocaleString("en-IN")}` : "—"}
                    </td>
                    <td lang={lang} className="px-4 py-3 text-ink-soft">{tr ? `${tr.name[lang]} · Shop ${tr.stall}` : e.trader}</td>
                    <td className="px-4 py-3">
                      {isReceived ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-green-soft px-2 py-0.5 text-xs font-bold text-green">
                          ✓ {t("status_received_credited")} ({del?.receivedAt || e.time})
                        </span>
                      ) : isRejected ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-soft px-2 py-0.5 text-xs font-bold text-red">
                          ✕ {t("status_rejected")}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-saffron-soft px-2 py-0.5 text-xs font-semibold text-saffron">
                          ⏳ {t("status_pending_receipt")}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

/* ---------- Gate Entry ---------- */

const inputCls =
  "w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-sm outline-none transition-colors focus:border-green focus:bg-panel";
const labelCls = "mb-1.5 block text-xs font-semibold text-ink-soft";

type WeightMode = "itemized" | "overall";

type Alloc = {
  id: number;
  commodity: string;
  bags: string;
  qty: string;
  rateType: "bag" | "kg";
  rate: string;
  trader: string;
};

function GateEntry() {
  const { t, lang } = useI18n();
  const [mode, setMode] = useState<WeightMode>("itemized");
  const [form, setForm] = useState({ type: "truck", seller: "", vehicle: "", notes: "" });

  // Mode 1: Itemized (Bag / Commodity-wise)
  const [allocs, setAllocs] = useState<Alloc[]>([
    { id: 1, commodity: "c1", bags: "40", qty: "2000", rateType: "kg", rate: "18", trader: "t1" },
    { id: 2, commodity: "c4", bags: "20", qty: "1000", rateType: "bag", rate: "700", trader: "t3" },
  ]);

  // Mode 2: Overall Weight (Weighbridge Direct)
  const [overall, setOverall] = useState({
    gross: "4200",
    tare: "1200",
    net: "3000",
    bags: "60",
    commodity: "c1",
    rateType: "kg" as "bag" | "kg",
    rate: "18",
    trader: "t1",
  });

  const [weighbridgeIntegration, setWeighbridgeIntegration] = useState(true);
  const [generated, setGenerated] = useState(false);

  const set = (k: string, v: string) => { setForm((f) => ({ ...f, [k]: v })); setGenerated(false); };
  const setAlloc = (id: number, k: keyof Alloc, v: string) => { setAllocs((a) => a.map((r) => (r.id === id ? { ...r, [k]: v } : r))); setGenerated(false); };
  const addAlloc = () => setAllocs((a) => [...a, { id: Date.now(), commodity: "c1", bags: "", qty: "", rateType: "kg", rate: "18", trader: "t1" }]);
  const delAlloc = (id: number) => setAllocs((a) => a.filter((r) => r.id !== id));

  // Itemized calculations
  const itemizedBags = allocs.reduce((s, a) => s + (Number(a.bags) || 0), 0);
  const itemizedNet = allocs.reduce((s, a) => s + (Number(a.qty) || 0), 0);
  const itemizedValue = allocs.reduce((s, a) => {
    const r = Number(a.rate) || 0;
    return s + (a.rateType === "bag" ? (Number(a.bags) || 0) * r : (Number(a.qty) || 0) * r);
  }, 0);

  // Overall calculations
  const overallNetNum = Number(overall.net) || 0;
  const overallBagsNum = Number(overall.bags) || 0;
  const overallRateNum = Number(overall.rate) || 0;
  const overallValue = overall.rateType === "bag" ? overallBagsNum * overallRateNum : overallNetNum * overallRateNum;

  // Active totals based on mode
  const totalBags = mode === "itemized" ? itemizedBags : overallBagsNum;
  const net = mode === "itemized" ? itemizedNet : overallNetNum;
  const totalEstValue = mode === "itemized" ? itemizedValue : overallValue;
  const filled = form.seller && form.vehicle && net > 0;

  const overallComm = commodities.find((c) => c.id === overall.commodity);

  return (
    <div>
      <SectionHead title={t("gate_title")} sub={t("gate_sub")} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Panel className="p-5 lg:col-span-3">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label lang={lang} className={labelCls}>{t("f_arrivalType")}</label>
              <div className="flex gap-2">
                {[["farmer", "at_farmer"], ["trader", "at_trader"], ["truck", "at_truck"]].map(([v, k]) => (
                  <button key={v} lang={lang} onClick={() => set("type", v)}
                    className={`flex-1 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors ${form.type === v ? "border-green bg-green-soft text-green" : "border-line text-ink-soft hover:border-line-strong"}`}>
                    {t(k as any)}
                  </button>
                ))}
              </div>
            </div>
            <div className="col-span-2">
              <label lang={lang} className={labelCls}>{t("f_sellerName")}</label>
              <input lang={lang} className={inputCls} value={form.seller} onChange={(e) => set("seller", e.target.value)} placeholder="e.g. Ramesh Patel" />
            </div>
            <div className="col-span-2">
              <label lang={lang} className={labelCls}>{t("f_vehicle")}</label>
              <input className={`${inputCls} font-mono uppercase`} value={form.vehicle} onChange={(e) => set("vehicle", e.target.value)} placeholder="GJ-03-••••" />
            </div>
          </div>

          {/* Mode Switch: Bag & Commodity-wise vs Overall Weight */}
          <div className="mt-5">
            <div className="mb-1.5 flex items-center justify-between">
              <label lang={lang} className={labelCls}>{t("weight_mode")}</label>
              <span className="text-xs text-ink-soft">
                {mode === "itemized" ? t("mode_itemized_sub") : t("mode_overall_sub")}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-line bg-canvas p-1">
              <button
                type="button"
                lang={lang}
                onClick={() => { setMode("itemized"); setGenerated(false); }}
                className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-bold transition-all ${
                  mode === "itemized" ? "bg-green text-white shadow-sm" : "text-ink-soft hover:text-ink"
                }`}
              >
                <span>📦</span>
                <span>{t("mode_itemized")}</span>
              </button>
              <button
                type="button"
                lang={lang}
                onClick={() => { setMode("overall"); setGenerated(false); }}
                className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-bold transition-all ${
                  mode === "overall" ? "bg-green text-white shadow-sm" : "text-ink-soft hover:text-ink"
                }`}
              >
                <span>⚖️</span>
                <span>{t("mode_overall")}</span>
              </button>
            </div>
          </div>

          {/* Mode 1: Split allocation across traders with Bag / Commodity-wise Price */}
          {mode === "itemized" && (
            <div className="mt-4 rounded-lg border border-line bg-canvas p-3">
              <div className="mb-2 flex items-center justify-between">
                <div>
                  <div lang={lang} className="text-sm font-semibold">{t("allocation")}</div>
                  <div lang={lang} className="text-xs text-ink-soft">{t("allocSub")}</div>
                </div>
                <button lang={lang} onClick={addAlloc} className="rounded-md border border-green px-2.5 py-1.5 text-xs font-semibold text-green hover:bg-green-soft">{t("addAllocation")}</button>
              </div>

              <div className="space-y-3">
                {allocs.map((a, i) => {
                  const comm = commodities.find((c) => c.id === a.commodity);
                  const allocBags = Number(a.bags) || 0;
                  const allocQty = Number(a.qty) || 0;
                  const allocRate = Number(a.rate) || 0;
                  const allocSubtotal = a.rateType === "bag" ? allocBags * allocRate : allocQty * allocRate;

                  return (
                    <div key={a.id} className="rounded-lg border border-line bg-panel p-3">
                      <div className="mb-2 flex items-center justify-between text-xs">
                        <span className="font-bold text-ink-soft">Lot #{i + 1}</span>
                        {allocs.length > 1 && (
                          <button onClick={() => delAlloc(a.id)} className="grid size-6 place-items-center rounded text-red hover:bg-red-soft">✕</button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        {/* Commodity */}
                        <div className="sm:col-span-2">
                          <label lang={lang} className="mb-1 block text-[11px] font-semibold text-ink-soft">{t("f_commodity")}</label>
                          <select lang={lang} className={`${inputCls} py-2 text-xs`} value={a.commodity}
                            onChange={(e) => {
                              const c = commodities.find((x) => x.id === e.target.value);
                              setAlloc(a.id, "commodity", e.target.value);
                              if (c && !a.rate) setAlloc(a.id, "rate", String(c.modal));
                            }}>
                            {commodities.filter((c) => c.active).map((c) => (
                              <option key={c.id} value={c.id}>{c.names[lang]} (Modal: ₹{c.modal}/kg)</option>
                            ))}
                          </select>
                        </div>

                        {/* Bags */}
                        <div>
                          <label lang={lang} className="mb-1 block text-[11px] font-semibold text-ink-soft">{t("bagsCol")}</label>
                          <input inputMode="numeric" className={`${inputCls} py-2 text-right font-mono text-xs`} value={a.bags} onChange={(e) => setAlloc(a.id, "bags", e.target.value)} placeholder="0" />
                        </div>

                        {/* Weight kg */}
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-ink-soft">Net (kg)</label>
                          <input inputMode="numeric" className={`${inputCls} py-2 text-right font-mono text-xs`} value={a.qty} onChange={(e) => setAlloc(a.id, "qty", e.target.value)} placeholder="0" />
                        </div>

                        {/* Price / Rate with Per-Bag or Per-Kg selector */}
                        <div className="sm:col-span-2">
                          <div className="mb-1 flex items-center justify-between">
                            <label lang={lang} className="text-[11px] font-semibold text-ink-soft">{t("f_rate")}</label>
                            <div className="flex rounded border border-line bg-canvas p-0.5 text-[10px] font-semibold">
                              <button
                                type="button"
                                onClick={() => setAlloc(a.id, "rateType", "bag")}
                                className={`px-2 py-0.5 rounded transition-colors ${a.rateType === "bag" ? "bg-green text-white" : "text-ink-soft"}`}
                              >
                                {t("rate_per_bag")}
                              </button>
                              <button
                                type="button"
                                onClick={() => setAlloc(a.id, "rateType", "kg")}
                                className={`px-2 py-0.5 rounded transition-colors ${a.rateType === "kg" ? "bg-green text-white" : "text-ink-soft"}`}
                              >
                                {t("rate_per_kg")}
                              </button>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <div className="relative flex-1">
                              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 font-mono text-xs font-bold text-ink-soft">₹</span>
                              <input
                                inputMode="decimal"
                                className={`${inputCls} py-2 pl-6 font-mono text-xs font-bold`}
                                value={a.rate}
                                onChange={(e) => setAlloc(a.id, "rate", e.target.value)}
                                placeholder={a.rateType === "bag" ? "e.g. 800" : String(comm?.modal || "20")}
                              />
                            </div>
                            {comm && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (a.rateType === "kg") {
                                    setAlloc(a.id, "rate", String(comm.modal));
                                  } else {
                                    const avg = (Number(a.qty) && Number(a.bags)) ? (Number(a.qty) / Number(a.bags)) : 50;
                                    setAlloc(a.id, "rate", String(Math.round(comm.modal * avg)));
                                  }
                                }}
                                className="shrink-0 rounded border border-green/30 bg-green-soft px-2 py-1 text-[10px] font-semibold text-green hover:bg-green hover:text-white transition-colors"
                              >
                                {t("modal_hint")}: ₹{comm.modal}/kg
                              </button>
                            )}
                          </div>
                          {allocSubtotal > 0 && (
                            <div className="mt-1 text-right text-[11px] font-semibold text-green font-mono">
                              Est: ₹{allocSubtotal.toLocaleString("en-IN")}
                            </div>
                          )}
                        </div>

                        {/* Assigned Trader */}
                        <div className="sm:col-span-2">
                          <label lang={lang} className="mb-1 block text-[11px] font-semibold text-ink-soft">{t("f_assignTrader")}</label>
                          <select lang={lang} className={`${inputCls} py-2 text-xs`} value={a.trader} onChange={(e) => setAlloc(a.id, "trader", e.target.value)}>
                            {traderRows.map((tr) => <option key={tr.id} value={tr.id}>{tr.name[lang]} · Shop {tr.stall}</option>)}
                          </select>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div lang={lang} className="mt-3 flex flex-wrap items-center justify-between border-t border-line pt-2 text-xs font-semibold">
                <span className="text-ink-soft">{t("totalLoad")}</span>
                <span className="font-mono">
                  {totalBags} {t("bagsCol")} · {net.toLocaleString("en-IN")} kg
                  {totalEstValue > 0 ? ` · ₹${totalEstValue.toLocaleString("en-IN")}` : ""}
                </span>
              </div>
            </div>
          )}

          {/* Mode 2: Overall Weight (Weighbridge Scale Entry) */}
          {mode === "overall" && (
            <div className="mt-4 rounded-lg border border-line bg-canvas p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div lang={lang} className="text-sm font-semibold flex items-center gap-1.5">
                    <span>⚖️</span>
                    <span>{t("weighbridge_scale")}</span>
                  </div>
                  <div lang={lang} className="text-xs text-ink-soft">{t("mode_overall_sub")}</div>
                </div>
                <span className="rounded-full bg-blue-soft px-2.5 py-0.5 text-xs font-bold text-blue">
                  {t("mode_overall")}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label lang={lang} className={labelCls}>{t("gross_kg")}</label>
                  <input
                    inputMode="numeric"
                    className={`${inputCls} text-center font-mono font-bold text-sm`}
                    value={overall.gross}
                    onChange={(e) => {
                      const g = e.target.value;
                      const gNum = Number(g) || 0;
                      const tNum = Number(overall.tare) || 0;
                      setOverall((prev) => ({
                        ...prev,
                        gross: g,
                        net: gNum >= tNum && gNum > 0 ? String(gNum - tNum) : prev.net,
                      }));
                      setGenerated(false);
                    }}
                    placeholder="0"
                  />
                </div>
                <div>
                  <label lang={lang} className={labelCls}>{t("tare_kg")}</label>
                  <input
                    inputMode="numeric"
                    className={`${inputCls} text-center font-mono font-bold text-sm`}
                    value={overall.tare}
                    onChange={(e) => {
                      const tr = e.target.value;
                      const gNum = Number(overall.gross) || 0;
                      const tNum = Number(tr) || 0;
                      setOverall((prev) => ({
                        ...prev,
                        tare: tr,
                        net: gNum >= tNum && gNum > 0 ? String(gNum - tNum) : prev.net,
                      }));
                      setGenerated(false);
                    }}
                    placeholder="0"
                  />
                </div>
                <div>
                  <label lang={lang} className={`${labelCls} text-green`}>{t("net_kg")}</label>
                  <input
                    inputMode="numeric"
                    className={`${inputCls} border-green bg-green-soft/20 text-center font-mono font-bold text-sm text-green`}
                    value={overall.net}
                    onChange={(e) => {
                      setOverall((prev) => ({ ...prev, net: e.target.value }));
                      setGenerated(false);
                    }}
                    placeholder="0"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label lang={lang} className={labelCls}>{t("f_bags")}</label>
                  <input
                    inputMode="numeric"
                    className={`${inputCls} font-mono`}
                    value={overall.bags}
                    onChange={(e) => { setOverall((prev) => ({ ...prev, bags: e.target.value })); setGenerated(false); }}
                    placeholder="0"
                  />
                </div>
                <div>
                  <label lang={lang} className={labelCls}>{t("f_commodity")}</label>
                  <select
                    lang={lang}
                    className={inputCls}
                    value={overall.commodity}
                    onChange={(e) => {
                      const c = commodities.find((x) => x.id === e.target.value);
                      setOverall((prev) => ({
                        ...prev,
                        commodity: e.target.value,
                        rate: prev.rateType === "kg" && c ? String(c.modal) : prev.rate,
                      }));
                      setGenerated(false);
                    }}
                  >
                    {commodities.filter((c) => c.active).map((c) => (
                      <option key={c.id} value={c.id}>{c.names[lang]} (Modal: ₹{c.modal}/kg)</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label lang={lang} className={labelCls}>{t("f_rate")}</label>
                    <div className="flex rounded border border-line bg-canvas p-0.5 text-[10px] font-semibold">
                      <button
                        type="button"
                        onClick={() => setOverall((prev) => ({ ...prev, rateType: "bag" }))}
                        className={`px-2 py-0.5 rounded transition-colors ${overall.rateType === "bag" ? "bg-green text-white" : "text-ink-soft"}`}
                      >
                        {t("rate_per_bag")}
                      </button>
                      <button
                        type="button"
                        onClick={() => setOverall((prev) => ({ ...prev, rateType: "kg" }))}
                        className={`px-2 py-0.5 rounded transition-colors ${overall.rateType === "kg" ? "bg-green text-white" : "text-ink-soft"}`}
                      >
                        {t("rate_per_kg")}
                      </button>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 font-mono text-xs font-bold text-ink-soft">₹</span>
                      <input
                        inputMode="decimal"
                        className={`${inputCls} pl-6 font-mono font-bold text-sm`}
                        value={overall.rate}
                        onChange={(e) => { setOverall((prev) => ({ ...prev, rate: e.target.value })); setGenerated(false); }}
                        placeholder={overall.rateType === "bag" ? "e.g. 800" : String(overallComm?.modal || "20")}
                      />
                    </div>
                    {overallComm && (
                      <button
                        type="button"
                        onClick={() => {
                          if (overall.rateType === "kg") {
                            setOverall((prev) => ({ ...prev, rate: String(overallComm.modal) }));
                          } else {
                            const avg = (Number(overall.net) && Number(overall.bags)) ? (Number(overall.net) / Number(overall.bags)) : 50;
                            setOverall((prev) => ({ ...prev, rate: String(Math.round(overallComm.modal * avg)) }));
                          }
                        }}
                        className="shrink-0 rounded border border-green/30 bg-green-soft px-2.5 py-1 text-xs font-semibold text-green hover:bg-green hover:text-white transition-colors"
                      >
                        {t("modal_hint")}: ₹{overallComm.modal}/kg
                      </button>
                    )}
                  </div>
                  {overallValue > 0 && (
                    <div className="mt-1 text-[11px] font-semibold text-green font-mono">
                      {t("est_val")}: ₹{overallValue.toLocaleString("en-IN")}
                    </div>
                  )}
                </div>

                <div>
                  <label lang={lang} className={labelCls}>{t("f_assignTrader")}</label>
                  <select
                    lang={lang}
                    className={inputCls}
                    value={overall.trader}
                    onChange={(e) => { setOverall((prev) => ({ ...prev, trader: e.target.value })); setGenerated(false); }}
                  >
                    {traderRows.map((tr) => (
                      <option key={tr.id} value={tr.id}>{tr.name[lang]} · Shop {tr.stall}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div lang={lang} className="flex justify-between border-t border-line pt-2 text-xs font-semibold">
                <span className="text-ink-soft">{t("totalLoad")}</span>
                <span className="font-mono">
                  {overall.bags ? `${overall.bags} ${t("bagsCol")} · ` : ""}{Number(overall.net || 0).toLocaleString("en-IN")} kg
                  {overallValue > 0 ? ` · ₹${overallValue.toLocaleString("en-IN")}` : ""}
                </span>
              </div>
            </div>
          )}

          {/* Weighbridge Integration Charge Checkbox / Tick Option */}
          <div className="mt-4 rounded-lg border border-line bg-canvas p-3">
            <label className="flex items-center justify-between cursor-pointer select-none">
              <div className="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={weighbridgeIntegration}
                  onChange={(e) => {
                    setWeighbridgeIntegration(e.target.checked);
                    setGenerated(false);
                  }}
                  className="size-4.5 rounded border-line text-green accent-green focus:ring-green cursor-pointer"
                />
                <div>
                  <div lang={lang} className="text-xs font-bold text-ink flex items-center gap-2">
                    <span>{t("wb_integration")}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${weighbridgeIntegration ? "bg-green-soft text-green" : "border border-line text-ink-soft"}`}>
                      {weighbridgeIntegration ? "₹50 Applied" : "₹0 (Free / Nil)"}
                    </span>
                  </div>
                  <div lang={lang} className="text-[11px] text-ink-soft">
                    {weighbridgeIntegration ? t("wb_charge_applied") : t("wb_charge_exempt")}
                  </div>
                </div>
              </div>
              <span className={`font-mono text-sm font-bold ${weighbridgeIntegration ? "text-green" : "text-ink-soft line-through"}`}>
                ₹50
              </span>
            </label>
          </div>

          <div className="mt-4">
            <label lang={lang} className={labelCls}>{t("f_notes")}</label>
            <input lang={lang} className={inputCls} value={form.notes} onChange={(e) => set("notes", e.target.value)} placeholder="—" />
          </div>

          <div className="mt-5 flex gap-3">
            <button lang={lang} disabled={!filled} onClick={() => {
              setGenerated(true);
              const nowTime = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
              const nowDate = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
              const slipBase = `W-${Math.floor(1000 + Math.random() * 9000)}`;

              if (mode === "itemized") {
                allocs.forEach((a, idx) => {
                  const cObj = commodities.find((c) => c.id === a.commodity);
                  const tObj = traderRows.find((r) => r.id === a.trader);
                  const aBags = Number(a.bags) || 0;
                  const aQty = Number(a.qty) || 0;
                  const aRate = Number(a.rate) || 0;
                  const aVal = a.rateType === "bag" ? aBags * aRate : aQty * aRate;
                  addGateDelivery({
                    slipNo: allocs.length > 1 ? `${slipBase}-${idx + 1}` : slipBase,
                    date: nowDate,
                    time: nowTime,
                    type: form.type as any,
                    seller: form.seller,
                    vehicle: form.vehicle.toUpperCase(),
                    commodityId: a.commodity,
                    commodityName: cObj ? cObj.names.en : "Produce",
                    bags: aBags,
                    netKg: aQty,
                    rateType: a.rateType,
                    rate: aRate || undefined,
                    totalValue: aVal || undefined,
                    traderId: a.trader,
                    traderName: tObj ? tObj.name.en : "Trader",
                    traderStall: tObj ? tObj.stall : "A-12",
                    charge: idx === 0 && weighbridgeIntegration ? 50 : 0,
                    mode: "itemized",
                    status: "pending",
                  });
                });
              } else {
                const cObj = commodities.find((c) => c.id === overall.commodity);
                const tObj = traderRows.find((r) => r.id === overall.trader);
                addGateDelivery({
                  slipNo: slipBase,
                  date: nowDate,
                  time: nowTime,
                  type: form.type as any,
                  seller: form.seller,
                  vehicle: form.vehicle.toUpperCase(),
                  commodityId: overall.commodity,
                  commodityName: cObj ? cObj.names.en : "Produce",
                  bags: overallBagsNum,
                  netKg: overallNetNum,
                  rateType: overall.rateType,
                  rate: overallRateNum || undefined,
                  totalValue: overallValue || undefined,
                  traderId: overall.trader,
                  traderName: tObj ? tObj.name.en : "Trader",
                  traderStall: tObj ? tObj.stall : "A-12",
                  charge: weighbridgeIntegration ? 50 : 0,
                  mode: "overall",
                  status: "pending",
                });
              }
            }}
              className="flex-1 rounded-lg bg-green px-4 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40">
              {t("gate_generate")} ({mode === "itemized" ? allocs.length : 1})
            </button>
            <button lang={lang} onClick={() => {
              setForm({ type: "truck", seller: "", vehicle: "", notes: "" });
              setAllocs([{ id: 1, commodity: "c1", bags: "", qty: "", rateType: "kg", rate: "", trader: "t1" }]);
              setOverall({ gross: "", tare: "", net: "", bags: "", commodity: "c1", rateType: "kg", rate: "", trader: "t1" });
              setWeighbridgeIntegration(true);
              setGenerated(false);
            }}
              className="rounded-lg border border-line px-4 py-3 text-sm font-semibold text-ink-soft hover:bg-canvas">
              {t("gate_reset")}
            </button>
          </div>
        </Panel>

        {/* Slip preview */}
        <div className="lg:col-span-2">
          <div lang={lang} className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-soft">{t("slip_preview")}</div>
          {!generated ? (
            <Panel className="grid h-[420px] place-items-center border-dashed p-8 text-center">
              <div lang={lang} className="max-w-[200px] text-sm text-ink-soft">
                <svg className="mx-auto mb-3 size-10 text-line-strong" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M9 2h6l5 5v13a2 2 0 01-2 2H6a2 2 0 01-2-2V4a2 2 0 012-2z" /><path d="M14 2v6h6M8 13h8M8 17h5" /></svg>
                {t("emptyForm")}
              </div>
            </Panel>
          ) : (
            <div className="space-y-3">
              {/* Weighbridge — whole vehicle */}
              <Panel className="p-4 font-mono text-[13px]">
                <div className="flex items-center justify-between border-b border-dashed border-line pb-2">
                  <span lang={lang} className="font-sans text-xs font-bold text-blue">{t("slip_wb")}</span>
                  <span className="text-ink-soft">{t("slip_no")} W-9931</span>
                </div>
                <dl className="mt-2 space-y-1.5">
                  <Row k={t("weight_mode")} v={mode === "overall" ? `⚖️ ${t("mode_overall")}` : `📦 ${t("mode_itemized")}`} lang={lang} />
                  <Row k={t("f_vehicle")} v={form.vehicle.toUpperCase()} lang={lang} />
                  <Row k={t("f_sellerName")} v={form.seller} lang={lang} />
                  <Row k={t("gross")} v={`${(mode === "overall" && overall.gross ? Number(overall.gross) : net + 380).toLocaleString("en-IN")} kg`} lang={lang} />
                  <Row k={t("tare")} v={`${(mode === "overall" && overall.tare ? Number(overall.tare) : 380).toLocaleString("en-IN")} kg`} lang={lang} />
                  <Row k={t("net")} v={`${net.toLocaleString("en-IN")} kg`} lang={lang} bold />
                  {totalEstValue > 0 && <Row k={t("est_val")} v={`₹${totalEstValue.toLocaleString("en-IN")}`} lang={lang} bold />}
                  <Row k={t("wb_integration")} v={weighbridgeIntegration ? "₹50" : "₹0 (Free / Nil)"} lang={lang} bold={weighbridgeIntegration} />
                </dl>
              </Panel>

              {/* Arrival slips */}
              {mode === "itemized" ? (
                allocs.map((a, i) => {
                  const c = commodities.find((x) => x.id === a.commodity)!;
                  const tr = traderRows.find((x) => x.id === a.trader)!;
                  const r = Number(a.rate) || 0;
                  const val = a.rateType === "bag" ? (Number(a.bags) || 0) * r : (Number(a.qty) || 0) * r;
                  return (
                    <Panel key={a.id} className="p-4 font-mono text-[13px]">
                      <div className="flex items-center justify-between border-b border-dashed border-line pb-2">
                        <span lang={lang} className="font-sans text-xs font-bold text-green">{t("slip_arrival")}</span>
                        <span className="text-ink-soft">{t("slip_no")} A-4021{i + 1}</span>
                      </div>
                      <dl className="mt-2 space-y-1.5">
                        <Row k={t("f_assignTrader")} v={`${tr.name[lang]} · Shop ${tr.stall}`} lang={lang} bold />
                        <Row k={t("f_commodity")} v={c.names[lang]} lang={lang} />
                        <Row k={t("bagsCol")} v={a.bags || "—"} lang={lang} />
                        <Row k={t("net")} v={`${(Number(a.qty) || 0).toLocaleString("en-IN")} kg`} lang={lang} />
                        {a.rate && (
                          <Row k={t("f_rate")} v={`₹${a.rate} / ${a.rateType === "bag" ? "bag" : "kg"}`} lang={lang} />
                        )}
                        {val > 0 && (
                          <Row k={t("est_val")} v={`₹${val.toLocaleString("en-IN")}`} lang={lang} bold />
                        )}
                        <Row k={t("inTime")} v="06:42 AM" lang={lang} />
                      </dl>
                    </Panel>
                  );
                })
              ) : (
                (() => {
                  const c = commodities.find((x) => x.id === overall.commodity)!;
                  const tr = traderRows.find((x) => x.id === overall.trader)!;
                  return (
                    <Panel className="p-4 font-mono text-[13px]">
                      <div className="flex items-center justify-between border-b border-dashed border-line pb-2">
                        <span lang={lang} className="font-sans text-xs font-bold text-green">{t("slip_arrival")}</span>
                        <span className="text-ink-soft">{t("slip_no")} A-40211</span>
                      </div>
                      <dl className="mt-2 space-y-1.5">
                        <Row k={t("f_assignTrader")} v={`${tr.name[lang]} · Shop ${tr.stall}`} lang={lang} bold />
                        <Row k={t("f_commodity")} v={c.names[lang]} lang={lang} />
                        <Row k={t("bagsCol")} v={overall.bags || "—"} lang={lang} />
                        <Row k={t("net")} v={`${net.toLocaleString("en-IN")} kg`} lang={lang} />
                        {overall.rate && (
                          <Row k={t("f_rate")} v={`₹${overall.rate} / ${overall.rateType === "bag" ? "bag" : "kg"}`} lang={lang} />
                        )}
                        {overallValue > 0 && (
                          <Row k={t("est_val")} v={`₹${overallValue.toLocaleString("en-IN")}`} lang={lang} bold />
                        )}
                        <Row k={t("inTime")} v="06:42 AM" lang={lang} />
                      </dl>
                    </Panel>
                  );
                })()
              )}
              <button lang={lang} className="w-full rounded-lg bg-ink py-2.5 text-xs font-semibold text-white hover:opacity-90">{t("print")}</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ k, v, lang, bold }: { k: string; v: string; lang: Lang; bold?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt lang={lang} className="font-sans text-xs text-ink-soft">{k}</dt>
      <dd lang={lang} className={`text-right ${bold ? "font-bold text-green" : ""}`}>{v || "—"}</dd>
    </div>
  );
}

/* ---------- Reconciliation ---------- */

function Reconciliation() {
  const { t, lang } = useI18n();
  const [filter, setFilter] = useState("all");
  const rows = filter === "all" ? traderRows : traderRows.filter((r) => r.commodity === filter);
  return (
    <div>
      <SectionHead
        title={t("recon_title")}
        sub={t("recon_sub")}
        right={
          <select lang={lang} value={filter} onChange={(e) => setFilter(e.target.value)} className={`${inputCls} w-auto`}>
            <option value="all">{t("filter_all")}</option>
            {commodities.filter((c) => c.active).map((c) => (
              <option key={c.id} value={c.id}>{c.names[lang]}</option>
            ))}
          </select>
        }
      />
      <div className="mb-4 grid grid-cols-2 gap-4 md:grid-cols-4">
        <Kpi label={t("st_ok")} value="43" tone="green" />
        <Kpi label={t("st_short")} value="3" tone="saffron" />
        <Kpi label={t("st_excess")} value="1" tone="blue" />
        <Kpi label={t("st_review")} value="1" tone="red" />
      </div>
      <Panel className="overflow-hidden">
        <TraderTable rows={rows} />
      </Panel>
    </div>
  );
}

/* ---------- Daily Charge Sheet ---------- */

type ChargeTab = "edit" | "compare";

function ChargeSheet() {
  const { t, lang } = useI18n();
  const [mode, setMode] = useState<ChargeTab>("edit");
  const [rates, setRates] = useState(() =>
    commodities.filter((c) => c.active).map((c) => ({ id: c.id, min: c.min, max: c.max, modal: c.modal }))
  );
  const upd = (id: string, k: "min" | "max" | "modal", v: number) =>
    setRates((rs) => rs.map((r) => (r.id === id ? { ...r, [k]: v } : r)));

  return (
    <div>
      <SectionHead
        title={t("charge_title")}
        sub={t("charge_sub")}
        right={mode === "edit"
          ? <button lang={lang} className="rounded-lg bg-green px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90">{t("saveSheet")}</button>
          : undefined}
      />

      <div className="mb-4 flex rounded-xl border border-line bg-panel p-1 w-fit">
        {(["edit", "compare"] as ChargeTab[]).map((m) => (
          <button key={m} onClick={() => setMode(m)} lang={lang}
            className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors ${mode === m ? "bg-green text-white shadow" : "text-ink-soft hover:text-ink"}`}>
            {m === "edit" ? t("charge_tab_edit") : t("charge_tab_compare")}
          </button>
        ))}
      </div>

      {mode === "edit" ? (
        <Panel className="overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr lang={lang} className="border-b border-line text-left text-xs font-semibold uppercase tracking-wide text-ink-soft">
                <th className="px-5 py-3">{t("th_commodity")}</th>
                <th className="px-3 py-3">{t("th_category")}</th>
                <th className="px-3 py-3 w-32">{t("minRate")}</th>
                <th className="px-3 py-3 w-32">{t("maxRate")}</th>
                <th className="px-3 py-3 w-32">{t("modalRate")}</th>
              </tr>
            </thead>
            <tbody>
              {rates.map((r) => {
                const c = commodities.find((x) => x.id === r.id)!;
                return (
                  <tr key={r.id} className="border-b border-line/70 last:border-0 hover:bg-canvas">
                    <td lang={lang} className="px-5 py-2.5 font-medium">{c.names[lang]}</td>
                    <td lang={lang} className="px-3 py-2.5 text-ink-soft">{c.category[lang]}</td>
                    {(["min", "max", "modal"] as const).map((k) => (
                      <td key={k} className="px-3 py-2.5">
                        <input
                          inputMode="numeric"
                          value={r[k]}
                          onChange={(e) => upd(r.id, k, Number(e.target.value) || 0)}
                          className="w-24 rounded-md border border-line bg-canvas px-2 py-1.5 text-right font-mono text-sm outline-none focus:border-green focus:bg-panel"
                        />
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Panel>
      ) : (
        <RateCompare />
      )}
    </div>
  );
}

function RateCompare() {
  const { t, lang } = useI18n();
  const [dayA, setDayA] = useState(rateDates[rateDates.length - 2]);
  const [dayB, setDayB] = useState(rateDates[rateDates.length - 1]);
  const [search, setSearch] = useState("");

  const rows = useMemo(() => {
    const q = search.toLowerCase();
    return commodities
      .filter((c) => c.active && (!q || c.names[lang].toLowerCase().includes(q) || c.names.en.toLowerCase().includes(q)))
      .map((c) => {
        const a = dailyRates.find((d) => d.id === c.id && d.date === dayA);
        const b = dailyRates.find((d) => d.id === c.id && d.date === dayB);
        const delta = a && b ? b.modal - a.modal : 0;
        const pct = a && a.modal ? (delta / a.modal) * 100 : 0;
        return { c, a, b, delta, pct };
      });
  }, [search, dayA, dayB, lang]);

  const up   = rows.filter((r) => r.delta > 0).length;
  const down = rows.filter((r) => r.delta < 0).length;
  const same = rows.length - up - down;

  return (
    <div>
      {/* day pickers + search */}
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <div>
          <label lang={lang} className="mb-1 block text-[11px] font-semibold text-ink-soft">{t("compare_day_a")}</label>
          <select value={dayA} onChange={(e) => setDayA(e.target.value)}
            className="rounded-lg border border-line bg-panel px-3 py-2 text-sm outline-none focus:border-green">
            {rateDates.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
        <svg className="mb-2.5 size-4 shrink-0 text-ink-soft" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
        <div>
          <label lang={lang} className="mb-1 block text-[11px] font-semibold text-ink-soft">{t("compare_day_b")}</label>
          <select value={dayB} onChange={(e) => setDayB(e.target.value)}
            className="rounded-lg border border-line bg-panel px-3 py-2 text-sm outline-none focus:border-green">
            {rateDates.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
        <div className="flex flex-1 items-center gap-2 rounded-xl border border-line bg-panel px-4 py-2.5 min-w-[200px]">
          <svg className="size-4 shrink-0 text-ink-soft" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
          <input lang={lang} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("searchCommodity")}
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-ink-soft" />
        </div>
      </div>

      {/* summary */}
      <div className="mb-4 grid grid-cols-3 gap-4">
        <Kpi label={`▲ ${t("compare_up")}`}   value={String(up)}   tone="green" />
        <Kpi label={`▼ ${t("compare_down")}`} value={String(down)} tone="red" />
        <Kpi label={`— ${t("compare_same")}`} value={String(same)} tone="blue" />
      </div>

      <Panel className="overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr lang={lang} className="border-b border-line text-left text-xs font-semibold uppercase tracking-wide text-ink-soft">
              <th className="px-5 py-3">{t("th_commodity")}</th>
              <th className="px-3 py-3">{t("th_category")}</th>
              <th className="px-3 py-3 text-right">{dayA}</th>
              <th className="px-3 py-3 text-right">{dayB}</th>
              <th className="px-3 py-3 text-right">{t("compare_change")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ c, a, b, delta, pct }) => (
              <tr key={c.id} className="border-b border-line/70 last:border-0 hover:bg-canvas">
                <td lang={lang} className="px-5 py-2.5 font-medium">{c.names[lang]}</td>
                <td lang={lang} className="px-3 py-2.5 text-ink-soft">{c.category[lang]}</td>
                <td className="px-3 py-2.5 text-right">
                  <div className="font-mono font-semibold">{a ? money(a.modal) : "—"}</div>
                  {a && <div className="font-mono text-[10px] text-ink-soft">{a.min}–{a.max}</div>}
                </td>
                <td className="px-3 py-2.5 text-right">
                  <div className="font-mono font-semibold">{b ? money(b.modal) : "—"}</div>
                  {b && <div className="font-mono text-[10px] text-ink-soft">{b.min}–{b.max}</div>}
                </td>
                <td className="px-3 py-2.5 text-right">
                  <span className={`inline-flex items-center gap-1 font-mono text-xs font-semibold ${delta > 0 ? "text-green" : delta < 0 ? "text-red-600" : "text-ink-soft"}`}>
                    {delta > 0 ? "▲" : delta < 0 ? "▼" : "—"} {delta !== 0 ? `${Math.abs(delta)} (${pct > 0 ? "+" : ""}${pct.toFixed(1)}%)` : ""}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}

/* ---------- Fee Collection ---------- */

type FeeState = Record<string, { paid: number; status: "paid" | "pending" | "overdue" }>;

function FeeCollection() {
  const { t, lang } = useI18n();
  const [openBills, setOpenBills] = useState<string | null>(null);
  const [collectFor, setCollectFor] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [periodFilter, setPeriodFilter] = useState<string>("all");
  const [feeState, setFeeState] = useState<FeeState>(() =>
    Object.fromEntries(feeRows.map((r) => [r.id, { paid: r.paid, status: r.status }]))
  );

  const periods = Array.from(new Set(feeRows.map((r) => r.period)));

  const computed = feeRows.map((r) => {
    const bill = traderSalesTotal(r.id);
    const fee = Math.round(bill * 0.01 * 100) / 100;
    const fs = feeState[r.id] ?? { paid: r.paid, status: r.status };
    return { ...r, bill, fee, paid: fs.paid, status: fs.status, dueNow: Math.max(0, fee - fs.paid) };
  });

  const periodRows = computed.filter((r) => periodFilter === "all" || r.period === periodFilter);
  const totalDue   = periodRows.reduce((s, r) => s + r.dueNow, 0);
  const collected  = periodRows.reduce((s, r) => s + r.paid,   0);

  const displayRows = periodRows.filter((r) => {
    if (!search) return true;
    const tr = traderRows.find((x) => x.id === r.id)!;
    return tr.name[lang].toLowerCase().includes(search.toLowerCase()) ||
           tr.stall.toLowerCase().includes(search.toLowerCase());
  });

  const handleCollected = (id: string, amount: number) => {
    setFeeState((prev) => {
      const cur  = prev[id];
      const row  = feeRows.find((r) => r.id === id)!;
      const bill = traderSalesTotal(id);
      const fee  = Math.round(bill * 0.01 * 100) / 100;
      const newPaid = Math.min(cur.paid + amount, fee);
      return { ...prev, [id]: { paid: newPaid, status: newPaid >= fee ? "paid" : "pending" } };
    });
    setCollectFor(null);
  };

  return (
    <div>
      <SectionHead title={t("fee_title")} sub={t("fee_sub")} />
      <div className="mb-4 grid grid-cols-2 gap-4 md:grid-cols-3">
        <Kpi label={t("totalDue")}      value={money(totalDue)} tone="saffron" />
        <Kpi label={t("collectedThis")} value={money(collected)} tone="green" />
        <Kpi label={t("kpi_traders")}   value={`${feeRows.length}`} tone="blue" />
      </div>
      <Panel className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-3">
          <svg className="size-4 shrink-0 text-ink-soft" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
          <input lang={lang} value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search trader by name or shop…"
            className="min-w-[160px] flex-1 bg-transparent text-sm outline-none placeholder:text-ink-soft" />
          {search && <button onClick={() => setSearch("")} className="text-ink-soft hover:text-ink">✕</button>}
          <select lang={lang} value={periodFilter} onChange={(e) => setPeriodFilter(e.target.value)}
            className="rounded-lg border border-line bg-panel px-3 py-1.5 text-sm outline-none focus:border-green">
            <option value="all">{t("period_all")}</option>
            {periods.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr lang={lang} className="border-b border-line text-left text-xs font-semibold uppercase tracking-wide text-ink-soft">
                <th className="px-5 py-3">{t("th_trader")}</th>
                <th className="px-3 py-3">{t("period")}</th>
                <th className="px-3 py-3 text-right">{t("totalBill")}</th>
                <th className="px-3 py-3 text-right">{t("fee1")}</th>
                <th className="px-3 py-3 text-right">{t("due_amount")}</th>
                <th className="px-3 py-3">{t("th_status")}</th>
                <th className="px-5 py-3 text-right">{t("th_action")}</th>
              </tr>
            </thead>
            <tbody>
              {displayRows.map((r) => {
                const tr     = traderRows.find((x) => x.id === r.id)!;
                const nBills = (traderBills[r.id] ?? []).length;
                return (
                  <tr key={r.id + r.period} onClick={() => setOpenBills(r.id)}
                    className="cursor-pointer border-b border-line/70 last:border-0 hover:bg-canvas">
                    <td lang={lang} className="px-5 py-3 font-medium">
                      <div className="flex items-center gap-2">
                        {tr.name[lang]}
                        <span className="rounded-full bg-blue-soft px-1.5 py-0.5 font-mono text-[10px] font-semibold text-blue">{nBills} {t("bills")}</span>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-ink-soft">{r.period}</td>
                    <td className="px-3 py-3 text-right font-mono font-semibold">{money(r.bill)}</td>
                    <td className="px-3 py-3 text-right font-mono text-saffron">{money(r.fee)}</td>
                    <td className="px-3 py-3 text-right font-mono font-semibold text-red-600">{r.dueNow > 0 ? money(r.dueNow) : "—"}</td>
                    <td className="px-3 py-3"><Chip tone={statusTone[r.status]}>{t(("st_" + r.status) as any)}</Chip></td>
                    <td className="px-5 py-3 text-right">
                      <button lang={lang}
                        onClick={(e) => { e.stopPropagation(); setCollectFor(r.id); }}
                        disabled={r.status === "paid"}
                        className="rounded-md border border-green px-3 py-1.5 text-xs font-semibold text-green transition-colors hover:bg-green-soft disabled:cursor-not-allowed disabled:border-line disabled:text-ink-soft/50">
                        {t("collect")}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      {openBills   && <BillDrawer   traderId={openBills}   onClose={() => setOpenBills(null)} />}
      {collectFor  && <CollectModal traderId={collectFor}  computed={computed} onDone={handleCollected} onClose={() => setCollectFor(null)} />}
    </div>
  );
}

function CollectModal({ traderId, computed, onDone, onClose }: {
  traderId: string;
  computed: { id: string; fee: number; paid: number; dueNow: number }[];
  onDone: (id: string, amount: number) => void;
  onClose: () => void;
}) {
  const { t, lang } = useI18n();
  const tr   = traderRows.find((x) => x.id === traderId)!;
  const row  = computed.find((r) => r.id === traderId)!;
  const [amount, setAmount]   = useState(String(row.dueNow));
  const [mode, setMode]       = useState("cash");
  const [receipt, setReceipt] = useState(`RCP-${Date.now().toString().slice(-5)}`);
  const [done, setDone]       = useState(false);

  const confirm = () => {
    const amt = Number(amount);
    if (!amt || amt <= 0) return;
    onDone(traderId, amt);
    setDone(true);
    setTimeout(onClose, 1600);
  };

  const inputCls2 = "w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-sm outline-none focus:border-green";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl bg-panel shadow-2xl" onClick={(e) => e.stopPropagation()}>
        {done ? (
          <div className="flex flex-col items-center gap-3 px-8 py-12">
            <span className="grid size-16 place-items-center rounded-full bg-green-soft text-3xl text-green">✓</span>
            <div lang={lang} className="text-center text-base font-bold">{t("collect_done")}</div>
            <div lang={lang} className="text-sm text-ink-soft">{t("receipt_no")} {receipt}</div>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <div>
                <div lang={lang} className="font-bold">{t("collect_title")}</div>
                <div lang={lang} className="text-xs text-ink-soft">{tr.name[lang]} · Shop {tr.stall}</div>
              </div>
              <button onClick={onClose} className="rounded-lg border border-line px-3 py-1.5 text-sm text-ink-soft hover:bg-canvas">✕</button>
            </div>
            <div className="px-6 py-5 space-y-4">
              {/* fee summary */}
              <div className="grid grid-cols-3 gap-3 rounded-xl bg-canvas p-4 text-center text-sm">
                <div><div lang={lang} className="text-xs text-ink-soft">{t("fee1")}</div><div className="font-mono font-bold">{money(row.fee)}</div></div>
                <div><div lang={lang} className="text-xs text-green">{t("st_paid")}</div><div className="font-mono font-bold text-green">{money(row.paid)}</div></div>
                <div><div lang={lang} className="text-xs text-saffron">{t("due_amount")}</div><div className="font-mono font-bold text-saffron">{money(row.dueNow)}</div></div>
              </div>
              {/* amount */}
              <div>
                <label lang={lang} className="mb-1.5 block text-xs font-semibold text-ink-soft">{t("collect_amount")} (₹)</label>
                <input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} className={`${inputCls2} font-mono text-lg font-bold`} />
              </div>
              {/* mode */}
              <div>
                <label lang={lang} className="mb-1.5 block text-xs font-semibold text-ink-soft">{t("collect_mode")}</label>
                <div className="flex gap-2">
                  {["cash", "upi", "cheque"].map((m) => (
                    <button key={m} lang={lang} onClick={() => setMode(m)}
                      className={`flex-1 rounded-lg border py-2 text-sm font-semibold transition-colors ${mode === m ? "border-green bg-green-soft text-green" : "border-line text-ink-soft"}`}>
                      {t(("mode_" + m) as any)}
                    </button>
                  ))}
                </div>
              </div>
              {/* receipt */}
              <div>
                <label lang={lang} className="mb-1.5 block text-xs font-semibold text-ink-soft">{t("receipt_no")}</label>
                <input value={receipt} onChange={(e) => setReceipt(e.target.value)} className={`${inputCls2} font-mono`} />
              </div>
              <button lang={lang} onClick={confirm}
                disabled={!Number(amount) || Number(amount) <= 0}
                className="w-full rounded-xl bg-green py-3.5 text-sm font-bold text-white hover:opacity-90 disabled:opacity-40">
                {t("collect_confirm")} · {money(Number(amount) || 0)}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function BillDrawer({ traderId, onClose }: { traderId: string; onClose: () => void }) {
  const { t, lang } = useI18n();
  const tr = traderRows.find((x) => x.id === traderId)!;
  const bills = traderBills[traderId] ?? [];
  const total = traderSalesTotal(traderId);
  const fee = Math.round(total * 0.01 * 100) / 100;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/40 backdrop-blur-sm" onClick={onClose}>
      <div className="flex h-full w-full max-w-lg flex-col bg-canvas shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between border-b border-line bg-panel px-6 py-4">
          <div>
            <div lang={lang} className="text-lg font-bold">{tr.name[lang]}</div>
            <div lang={lang} className="text-xs text-ink-soft">{t("billDetail")} · Shop {tr.stall}</div>
          </div>
          <button onClick={onClose} lang={lang} className="rounded-lg border border-line px-3 py-1.5 text-sm font-semibold text-ink-soft hover:bg-canvas">{t("close")} ✕</button>
        </div>
        <div className="grid grid-cols-2 gap-3 border-b border-line bg-panel px-6 py-4">
          <div className="rounded-lg bg-canvas p-3"><div lang={lang} className="text-xs text-ink-soft">{t("totalBill")}</div><div className="font-mono text-xl font-bold">{money(total)}</div></div>
          <div className="rounded-lg bg-saffron-soft p-3"><div lang={lang} className="text-xs text-saffron">{t("fee1")}</div><div className="font-mono text-xl font-bold text-saffron">{money(fee)}</div></div>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto p-6">
          {bills.map((b) => (
            <Panel key={b.no} className="overflow-hidden">
              <div className="flex items-center justify-between border-b border-line bg-panel px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-bold">{b.no}</span>
                  <span lang={lang} className="text-xs text-ink-soft">{b.buyer[lang]}</span>
                </div>
                <span lang={lang} className="text-xs text-ink-soft">{b.date}</span>
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr lang={lang} className="text-left text-[11px] uppercase text-ink-soft">
                    <th className="px-4 py-2">{t("th_commodity")}</th>
                    <th className="px-3 py-2 text-right">{t("qtyKg")}</th>
                    <th className="px-3 py-2 text-right">{t("ratePerKg")}</th>
                    <th className="px-4 py-2 text-right">{t("colAmount")}</th>
                  </tr>
                </thead>
                <tbody>
                  {b.lines.map((l, i) => {
                    const c = commodities.find((x) => x.id === l.comm)!;
                    return (
                      <tr key={i} className="border-t border-line/60">
                        <td lang={lang} className="px-4 py-2">{c.names[lang]}</td>
                        <td className="px-3 py-2 text-right font-mono">{l.qty}</td>
                        <td className="px-3 py-2 text-right font-mono">₹{l.rate}</td>
                        <td className="px-4 py-2 text-right font-mono font-medium">{money(l.qty * l.rate)}</td>
                      </tr>
                    );
                  })}
                  <tr className="border-t border-line bg-canvas">
                    <td colSpan={3} lang={lang} className="px-4 py-2 text-right text-xs font-semibold text-ink-soft">{t("subtotal")}</td>
                    <td className="px-4 py-2 text-right font-mono font-bold text-green">{money(billTotal(b))}</td>
                  </tr>
                </tbody>
              </table>
            </Panel>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------- Collection Ledger ---------- */

const ledgerPeriods = [
  { period: "1–15 Sep", month: "Sep 2026",  collected: 12040, pending: 8760,  overdue: 0,    entries: 5 },
  { period: "16–30 Aug", month: "Aug 2026", collected: 19500, pending: 0,     overdue: 3200, entries: 6 },
  { period: "1–15 Aug", month: "Aug 2026",  collected: 22100, pending: 1800,  overdue: 0,    entries: 6 },
  { period: "16–31 Jul", month: "Jul 2026", collected: 18400, pending: 0,     overdue: 0,    entries: 5 },
  { period: "1–15 Jul", month: "Jul 2026",  collected: 21300, pending: 2100,  overdue: 1400, entries: 6 },
];

const traderLedger = feeRows.map((r) => {
  const bill = traderSalesTotal(r.id);
  const fee  = Math.round(bill * 0.01 * 100) / 100;
  return { id: r.id, bill, fee, paid: r.paid, pending: Math.max(0, fee - r.paid), status: r.status };
});

function CollectionLedger() {
  const { t, lang } = useI18n();
  const [traderFilter, setTraderFilter] = useState<"all" | "collected" | "pending">("all");

  const totalCollected = traderLedger.reduce((s, r) => s + r.paid,    0);
  const totalPending   = traderLedger.reduce((s, r) => s + r.pending, 0);
  const totalOverdue   = traderLedger.filter((r) => r.status === "overdue").reduce((s, r) => s + r.pending, 0);

  const filteredTraders = traderLedger.filter((r) => {
    if (traderFilter === "collected") return r.status === "paid";
    if (traderFilter === "pending")   return r.status !== "paid";
    return true;
  });

  return (
    <div>
      <SectionHead title={t("coll_ledger_title")} sub={t("coll_ledger_sub")} />

      {/* KPIs */}
      <div className="mb-6 grid grid-cols-3 gap-4">
        <Kpi label={t("total_collected")} value={money(totalCollected)} tone="green" />
        <Kpi label={t("total_pending")}   value={money(totalPending)}   tone="saffron" />
        <Kpi label={t("total_overdue")}   value={money(totalOverdue)}   tone="red" />
      </div>

      {/* Trader ledger */}
      <Panel className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-5 py-3">
          <div lang={lang} className="text-sm font-semibold">{t("trader_ledger")}</div>
          <div className="flex gap-1">
            {(["all", "collected", "pending"] as const).map((f) => (
              <button key={f} lang={lang} onClick={() => setTraderFilter(f)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${traderFilter === f ? "bg-green text-white" : "bg-canvas text-ink-soft hover:text-ink"}`}>
                {f === "all" ? t("filter_all") : f === "collected" ? t("filter_paid") : t("filter_pending")}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr lang={lang} className="border-b border-line text-left text-xs font-semibold uppercase tracking-wide text-ink-soft">
                <th className="px-5 py-3">{t("th_trader")}</th>
                <th className="px-3 py-3">{t("th_stall")}</th>
                <th className="px-3 py-3 text-right">{t("totalBill")}</th>
                <th className="px-3 py-3 text-right">{t("fee1")}</th>
                <th className="px-3 py-3 text-right">{t("pending_amt")}</th>
                <th className="px-3 py-3">{t("th_status")}</th>
              </tr>
            </thead>
            <tbody>
              {filteredTraders.map((r) => {
                const tr = traderRows.find((x) => x.id === r.id)!;
                return (
                  <tr key={r.id} className="border-b border-line/60 last:border-0 hover:bg-canvas">
                    <td lang={lang} className="px-5 py-3 font-medium">{tr.name[lang]}</td>
                    <td className="px-3 py-3 font-mono text-xs text-ink-soft">Shop {tr.stall}</td>
                    <td className="px-3 py-3 text-right font-mono">{money(r.bill)}</td>
                    <td className="px-3 py-3 text-right font-mono text-saffron">{money(r.fee)}</td>
                    <td className="px-3 py-3 text-right font-mono">{r.pending > 0 ? <span className="font-semibold text-red-600">{money(r.pending)}</span> : <span className="text-ink-soft">—</span>}</td>
                    <td className="px-3 py-3"><Chip tone={statusTone[r.status]}>{t(("st_" + r.status) as any)}</Chip></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

/* ---------- Trader Management ---------- */

type TraderDetail = {
  id: string;
  owner: Record<string, string>;
  licenseNo: string;
  licenseType: string;
  issued: string;
  expiry: string;
  licStatus: "active" | "expiring" | "expired";
  shopType: string;
  area: string;
  annualFee: number;
  licenseFeeStatus: "paid" | "due";
  lastFeeType: "new" | "renewal";
  commRate: string;
  mobile: string;
};

const traderDetails: TraderDetail[] = [
  { id: "t1", owner: { en: "Bharat Patel",   hi: "भरत पटेल",   gu: "ભરત પટેલ"   }, licenseNo: "APMC/RJK/2021/0142", licenseType: "Commission Agent", issued: "01 Apr 2021", expiry: "31 Mar 2027", licStatus: "active",   shopType: "Open Shop", area: "120 sq ft", annualFee: 6000, licenseFeeStatus: "paid", lastFeeType: "new",     commRate: "5%", mobile: "98240 11234" },
  { id: "t2", owner: { en: "Shakti Desai",   hi: "शक्ति देसाई", gu: "શક્તિ દેસાઈ" }, licenseNo: "APMC/RJK/2019/0088", licenseType: "Commission Agent", issued: "01 Apr 2019", expiry: "31 Oct 2026", licStatus: "expiring", shopType: "Covered Shop", area: "180 sq ft", annualFee: 8000, licenseFeeStatus: "due",  lastFeeType: "renewal", commRate: "5%", mobile: "94270 55432" },
  { id: "t3", owner: { en: "Umiya Kana",     hi: "उमिया काना",  gu: "ઉમિયા કાણા"  }, licenseNo: "APMC/RJK/2020/0113", licenseType: "Sub-Agent",        issued: "01 Apr 2020", expiry: "31 Mar 2026", licStatus: "expired",  shopType: "Open Shop", area: "100 sq ft", annualFee: 5000, licenseFeeStatus: "due",  lastFeeType: "renewal", commRate: "3%", mobile: "87650 99812" },
  { id: "t4", owner: { en: "Jalaram Mer",    hi: "जलाराम मेर",  gu: "જલારામ મેર"  }, licenseNo: "APMC/RJK/2022/0201", licenseType: "Commission Agent", issued: "01 Apr 2022", expiry: "31 Mar 2028", licStatus: "active",   shopType: "Covered Shop", area: "200 sq ft", annualFee: 9500, licenseFeeStatus: "paid", lastFeeType: "renewal", commRate: "5%", mobile: "91580 33210" },
  { id: "t5", owner: { en: "Krishna Gondi",  hi: "कृष्णा गोंडी", gu: "કૃષ્ણા ગોંડી" }, licenseNo: "APMC/RJK/2023/0256", licenseType: "Commission Agent", issued: "01 Apr 2023", expiry: "31 Mar 2029", licStatus: "active",   shopType: "Open Shop", area: "90 sq ft",  annualFee: 5500, licenseFeeStatus: "paid", lastFeeType: "renewal", commRate: "5%", mobile: "99090 77654" },
  { id: "t6", owner: { en: "Patel Kiran",    hi: "पटेल किरण",  gu: "પટેલ કિરણ"   }, licenseNo: "APMC/RJK/2021/0179", licenseType: "Sub-Agent",        issued: "01 Apr 2021", expiry: "31 Mar 2027", licStatus: "active",   shopType: "Covered Shop", area: "150 sq ft", annualFee: 7000, licenseFeeStatus: "due",  lastFeeType: "renewal", commRate: "3%", mobile: "88140 22309" },
];

const licTone: Record<string, string> = { active: "green", expiring: "saffron", expired: "red" };

// New-registration fee (one-time, higher) vs renewal fee (recurring), per license type
const licenseFeeSchedule: Record<string, { newFee: number; renewalFee: number }> = {
  "Commission Agent": { newFee: 12000, renewalFee: 6000 },
  "Sub-Agent":         { newFee: 8000,  renewalFee: 4000 },
};

function todayLabel() {
  return new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).replace(",", "");
}
function parseDMY(s: string) {
  const [dd, mon, yyyy] = s.split(" ");
  return new Date(`${mon} ${dd}, ${yyyy}`);
}
function formatDMY(d: Date) {
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).replace(",", "");
}
function addYears(dateStr: string, n: number) {
  const d = parseDMY(dateStr);
  d.setFullYear(d.getFullYear() + n);
  return formatDMY(d);
}

/* ---------- Security Deposit ledger ---------- */
type DepositTxn = { id: string; date: string; type: "deposit" | "deduction"; amount: number; reason: string };

const depositSeed: Record<string, DepositTxn[]> = {
  t1: [{ id: "d1", date: "01 Apr 2021", type: "deposit", amount: 25000, reason: "Initial registration deposit" }],
  t2: [{ id: "d1", date: "01 Apr 2019", type: "deposit", amount: 20000, reason: "Initial registration deposit" }],
  t3: [
    { id: "d1", date: "01 Apr 2020", type: "deposit",   amount: 15000, reason: "Initial registration deposit" },
    { id: "d2", date: "12 Jun 2025", type: "deduction", amount: 2000,  reason: "APMC fee shortfall adjustment" },
  ],
  t4: [{ id: "d1", date: "01 Apr 2022", type: "deposit", amount: 30000, reason: "Initial registration deposit" }],
  t5: [{ id: "d1", date: "01 Apr 2023", type: "deposit", amount: 18000, reason: "Initial registration deposit" }],
  t6: [
    { id: "d1", date: "01 Apr 2021", type: "deposit",   amount: 20000, reason: "Initial registration deposit" },
    { id: "d2", date: "20 Feb 2026", type: "deduction", amount: 1500,  reason: "Weighbridge damage penalty" },
  ],
};

function depositBalance(txns: DepositTxn[]) {
  return txns.reduce((s, tx) => s + (tx.type === "deposit" ? tx.amount : -tx.amount), 0);
}

function TraderManagement() {
  const { t, lang } = useI18n();
  const [search, setSearch]   = useState("");
  const [open, setOpen]       = useState<string | null>(null);
  const [extraTraders, setExtraTraders] = useState<TraderDetail[]>([]);
  const [extraRows, setExtraRows]       = useState<TraderRow[]>([]);
  const [showNewTrader, setShowNewTrader] = useState(false);
  const [feeStatus, setFeeStatus] = useState<Record<string, "paid" | "due">>(
    () => Object.fromEntries(traderDetails.map((d) => [d.id, d.licenseFeeStatus]))
  );
  const [deposits, setDeposits] = useState<Record<string, DepositTxn[]>>(depositSeed);
  const [payLicenseFor, setPayLicenseFor] = useState<string | null>(null);
  const [depositAction, setDepositAction] = useState<{ traderId: string; kind: "deposit" | "deduction" } | null>(null);
  const [licenseOverrides, setLicenseOverrides] = useState<Record<string, { expiry: string; licStatus: TraderDetail["licStatus"]; lastFeeType: TraderDetail["lastFeeType"] }>>({});

  const allDetails = [...traderDetails, ...extraTraders].map((d) => {
    const ov = licenseOverrides[d.id];
    return ov ? { ...d, expiry: ov.expiry, licStatus: ov.licStatus, lastFeeType: ov.lastFeeType } : d;
  });
  const findTraderRow = (id: string) => [...traderRows, ...extraRows].find((r) => r.id === id)!;

  const filtered = allDetails.filter((d) => {
    const tr   = findTraderRow(d.id);
    const q    = search.toLowerCase();
    return !q || tr.name[lang].toLowerCase().includes(q) || d.licenseNo.toLowerCase().includes(q) || tr.stall.toLowerCase().includes(q);
  });

  const openDetail = allDetails.find((d) => d.id === open);
  const openTr     = openDetail ? findTraderRow(open!) : null;
  const openFee    = open ? traderLedger.find((r) => r.id === open) : null;
  const openTxns   = open ? (deposits[open] ?? []) : [];
  const openBalance = depositBalance(openTxns);

  const addDepositTxn = (traderId: string, type: DepositTxn["type"], amount: number, reason: string) => {
    setDeposits((prev) => ({
      ...prev,
      [traderId]: [...(prev[traderId] ?? []), { id: `d-${Date.now()}`, date: todayLabel(), type, amount, reason }],
    }));
  };

  const registerTrader = (detail: TraderDetail, row: TraderRow) => {
    setExtraTraders((prev) => [...prev, detail]);
    setExtraRows((prev) => [...prev, row]);
    setFeeStatus((prev) => ({ ...prev, [detail.id]: "paid" }));
    setDeposits((prev) => ({ ...prev, [detail.id]: [] }));
  };

  return (
    <div>
      <SectionHead
        title={t("traders_title")}
        sub={t("traders_sub")}
        right={
          <button lang={lang} onClick={() => setShowNewTrader(true)}
            className="rounded-lg bg-green px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90">
            {t("add_trader")}
          </button>
        }
      />

      {/* search */}
      <div className="mb-4 flex items-center gap-3 rounded-xl border border-line bg-panel px-4 py-2.5">
        <svg className="size-4 text-ink-soft" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
        <input lang={lang} value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, shop, license…"
          className="flex-1 bg-transparent text-sm outline-none placeholder:text-ink-soft" />
      </div>

      <Panel className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr lang={lang} className="border-b border-line text-left text-xs font-semibold uppercase tracking-wide text-ink-soft">
                <th className="px-5 py-3">{t("th_trader")}</th>
                <th className="px-3 py-3">{t("owner_name")}</th>
                <th className="px-3 py-3">{t("th_shop")}</th>
                <th className="px-3 py-3">{t("th_license")}</th>
                <th className="px-3 py-3">{t("license_type")}</th>
                <th className="px-3 py-3">{t("th_expiry")}</th>
                <th className="px-3 py-3">{t("th_contact")}</th>
                <th className="px-5 py-3">{t("th_status")}</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((d) => {
                const tr = findTraderRow(d.id);
                return (
                  <tr key={d.id} className="border-b border-line/60 last:border-0 hover:bg-canvas">
                    <td lang={lang} className="px-5 py-3 font-medium">{tr.name[lang]}</td>
                    <td lang={lang} className="px-3 py-3 text-ink-soft">{d.owner[lang]}</td>
                    <td className="px-3 py-3">
                      <div className="font-mono text-xs font-bold">Shop {tr.stall}</div>
                      <div lang={lang} className="text-[11px] text-ink-soft">{d.shopType} · {d.area}</div>
                    </td>
                    <td className="px-3 py-3 font-mono text-xs">{d.licenseNo}</td>
                    <td lang={lang} className="px-3 py-3 text-xs text-ink-soft">{d.licenseType}</td>
                    <td className="px-3 py-3 text-xs">{d.expiry}</td>
                    <td className="px-3 py-3 font-mono text-xs">{d.mobile}</td>
                    <td className="px-3 py-3"><Chip tone={licTone[d.licStatus]}>{t(("lic_" + d.licStatus) as any)}</Chip></td>
                    <td className="px-5 py-3">
                      <button lang={lang} onClick={() => setOpen(d.id)}
                        className="rounded-md border border-line px-3 py-1.5 text-xs font-semibold text-ink-soft hover:border-green hover:text-green">
                        {t("view_detail")}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      {/* Detail drawer */}
      {open && openDetail && openTr && (
        <div className="fixed inset-0 z-50 flex justify-end bg-ink/40 backdrop-blur-sm" onClick={() => setOpen(null)}>
          <div className="flex h-full w-full max-w-lg flex-col bg-canvas shadow-2xl overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between border-b border-line bg-panel px-6 py-4 sticky top-0">
              <div>
                <div lang={lang} className="text-lg font-bold">{openTr.name[lang]}</div>
                <div lang={lang} className="text-xs text-ink-soft">{openDetail.licenseType} · Shop {openTr.stall}</div>
              </div>
              <button onClick={() => setOpen(null)} className="rounded-lg border border-line px-3 py-1.5 text-sm font-semibold text-ink-soft hover:bg-canvas">{t("close")} ✕</button>
            </div>

            <div className="p-6 space-y-5">
              {/* license badge */}
              <div className="flex items-center gap-3 rounded-xl border border-line bg-panel p-4">
                <div className={`grid size-10 place-items-center rounded-full text-lg ${licTone[openDetail.licStatus] === "green" ? "bg-green-soft text-green" : licTone[openDetail.licStatus] === "saffron" ? "bg-saffron-soft text-saffron" : "bg-red-soft text-red"}`}>📋</div>
                <div className="flex-1">
                  <div className="font-mono text-sm font-bold">{openDetail.licenseNo}</div>
                  <div lang={lang} className="text-xs text-ink-soft">{openDetail.licenseType}</div>
                </div>
                <Chip tone={licTone[openDetail.licStatus]}>{t(("lic_" + openDetail.licStatus) as any)}</Chip>
              </div>

              {/* owner & contact */}
              <div>
                <div lang={lang} className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-soft">Owner & Contact</div>
                <Panel className="p-4 space-y-2 text-sm">
                  <Row2 k={t("owner_name")}  v={openDetail.owner[lang]} lang={lang} />
                  <Row2 k={t("th_contact")}   v={openDetail.mobile}      lang={lang} />
                </Panel>
              </div>

              {/* shop details */}
              <div>
                <div lang={lang} className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-soft">{t("th_shop")}</div>
                <Panel className="p-4 space-y-2 text-sm">
                  <Row2 k={t("th_stall")}    v={`Shop ${openTr.stall}`}  lang={lang} />
                  <Row2 k={t("shop_type")}   v={openDetail.shopType}    lang={lang} />
                  <Row2 k={t("shop_area")}   v={openDetail.area}        lang={lang} />
                  <Row2 k={t("commission_rate")} v={openDetail.commRate} lang={lang} />
                </Panel>
              </div>

              {/* license validity */}
              <div>
                <div lang={lang} className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-soft">License Details</div>
                <Panel className="p-4 space-y-2 text-sm">
                  <Row2 k={t("license_issued")} v={openDetail.issued}    lang={lang} />
                  <Row2 k={t("license_expiry")} v={openDetail.expiry}    lang={lang} />
                  <Row2 k={t("annual_fee")}      v={money(openDetail.annualFee)} lang={lang} />
                  <div className="flex items-center justify-between gap-4 pt-1">
                    <span lang={lang} className="text-ink-soft">{t("license_fee_title")}</span>
                    {feeStatus[openDetail.id] === "paid" ? (
                      <Chip tone="green">{t("pay_status_paid")}</Chip>
                    ) : (
                      <button lang={lang} onClick={() => setPayLicenseFor(openDetail.id)}
                        className="rounded-md border border-green px-3 py-1.5 text-xs font-semibold text-green hover:bg-green-soft">
                        {openDetail.licStatus === "active" ? t("collect_license_fee") : t("renew_license")}
                      </button>
                    )}
                  </div>
                </Panel>
              </div>

              {/* security deposit */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <div lang={lang} className="text-xs font-bold uppercase tracking-wider text-ink-soft">{t("deposit_title")}</div>
                  <div className="flex gap-2">
                    <button lang={lang} onClick={() => setDepositAction({ traderId: openDetail.id, kind: "deposit" })}
                      className="rounded-md border border-green px-2.5 py-1 text-[11px] font-semibold text-green hover:bg-green-soft">
                      {t("add_deposit")}
                    </button>
                    <button lang={lang} onClick={() => setDepositAction({ traderId: openDetail.id, kind: "deduction" })}
                      disabled={openBalance <= 0}
                      className="rounded-md border border-red px-2.5 py-1 text-[11px] font-semibold text-red hover:bg-red-soft disabled:cursor-not-allowed disabled:opacity-40">
                      {t("deduct_deposit")}
                    </button>
                  </div>
                </div>
                <Panel className="p-4">
                  <div className="mb-3 rounded-xl bg-canvas border border-line p-3 text-center">
                    <div lang={lang} className="text-[11px] text-ink-soft">{t("deposit_balance")}</div>
                    <div className={`font-mono text-2xl font-bold ${openBalance > 0 ? "text-green" : "text-ink-soft"}`}>{money(openBalance)}</div>
                  </div>
                  <div lang={lang} className="mb-1.5 text-[11px] font-semibold text-ink-soft">{t("deposit_history")}</div>
                  {openTxns.length === 0 ? (
                    <div lang={lang} className="py-4 text-center text-xs text-ink-soft">{t("deposit_no_txns")}</div>
                  ) : (
                    <div className="space-y-1.5">
                      {[...openTxns].reverse().map((tx) => (
                        <div key={tx.id} className="flex items-center justify-between gap-2 rounded-lg border border-line/70 bg-canvas px-3 py-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <Chip tone={tx.type === "deposit" ? "green" : "red"}>{t(("deposit_type_" + tx.type) as any)}</Chip>
                              <span className="text-[11px] text-ink-soft">{tx.date}</span>
                            </div>
                            <div lang={lang} className="mt-0.5 truncate text-xs text-ink-soft">{tx.reason}</div>
                          </div>
                          <div className={`shrink-0 font-mono text-sm font-semibold ${tx.type === "deposit" ? "text-green" : "text-red-600"}`}>
                            {tx.type === "deposit" ? "+" : "−"}{money(tx.amount)}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </Panel>
              </div>

              {/* fee summary */}
              {openFee && (
                <div>
                  <div lang={lang} className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-soft">Current Season Fee</div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-xl bg-canvas border border-line p-3 text-center">
                      <div lang={lang} className="text-[11px] text-ink-soft">{t("totalBill")}</div>
                      <div className="font-mono text-base font-bold">{money(openFee.bill)}</div>
                    </div>
                    <div className="rounded-xl bg-green-soft border border-green/20 p-3 text-center">
                      <div lang={lang} className="text-[11px] text-green">{t("collected_amt")}</div>
                      <div className="font-mono text-base font-bold text-green">{money(openFee.paid)}</div>
                    </div>
                    <div className="rounded-xl bg-saffron-soft border border-saffron/20 p-3 text-center">
                      <div lang={lang} className="text-[11px] text-saffron">{t("pending_amt")}</div>
                      <div className="font-mono text-base font-bold text-saffron">{money(openFee.pending)}</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {payLicenseFor && (() => {
        const d = allDetails.find((x) => x.id === payLicenseFor)!;
        const tr = findTraderRow(payLicenseFor);
        const isRenewal = d.licStatus !== "active";
        const amount = isRenewal ? (licenseFeeSchedule[d.licenseType]?.renewalFee ?? d.annualFee) : d.annualFee;
        return (
          <PayModal
            title={isRenewal ? t("renew_license") : t("collect_license_fee")}
            subtitle={`${tr.name[lang]} · ${d.licenseNo}`}
            amountLabel={isRenewal ? t("renewal_fee") : t("annual_fee")}
            amount={amount}
            onClose={() => setPayLicenseFor(null)}
            onPaid={() => {
              setFeeStatus((prev) => ({ ...prev, [payLicenseFor]: "paid" }));
              const base = d.licStatus === "expired" ? todayLabel() : d.expiry;
              setLicenseOverrides((prev) => ({
                ...prev,
                [payLicenseFor]: {
                  expiry: isRenewal ? addYears(base, 1) : d.expiry,
                  licStatus: isRenewal ? "active" : d.licStatus,
                  lastFeeType: "renewal",
                },
              }));
            }}
            doneText={isRenewal ? t("license_renewed_done") : t("license_fee_paid_done")}
          />
        );
      })()}

      {depositAction && (() => {
        const tr = findTraderRow(depositAction.traderId);
        const balance = depositBalance(deposits[depositAction.traderId] ?? []);
        return (
          <DepositModal
            traderName={tr.name[lang]}
            kind={depositAction.kind}
            balance={balance}
            onClose={() => setDepositAction(null)}
            onSubmit={(amount, reason) => addDepositTxn(depositAction.traderId, depositAction.kind, amount, reason)}
          />
        );
      })()}

      {showNewTrader && (
        <NewTraderModal
          existing={allDetails}
          onClose={() => setShowNewTrader(false)}
          onCreate={registerTrader}
        />
      )}
    </div>
  );
}

function NewTraderModal({ existing, onClose, onCreate }: {
  existing: TraderDetail[]; onClose: () => void; onCreate: (detail: TraderDetail, row: TraderRow) => void;
}) {
  const { t, lang } = useI18n();
  const [ownerName, setOwnerName]   = useState("");
  const [licenseType, setLicenseType] = useState<"Commission Agent" | "Sub-Agent">("Commission Agent");
  const [stall, setStall]           = useState("");
  const [shopType, setShopType]     = useState("Open Shop");
  const [area, setArea]             = useState("");
  const [mobile, setMobile]         = useState("");
  const [done, setDone]             = useState(false);

  const commRate = licenseType === "Commission Agent" ? "5%" : "3%";
  const fee = licenseFeeSchedule[licenseType].newFee;
  const valid = ownerName.trim() && stall.trim() && area.trim() && mobile.trim();

  const nextLicenseNo = () => {
    const year = new Date().getFullYear();
    const nums = existing.map((d) => Number(d.licenseNo.split("/").pop())).filter((n) => !isNaN(n));
    const next = (nums.length ? Math.max(...nums) : 0) + 1;
    return `APMC/RJK/${year}/${String(next).padStart(4, "0")}`;
  };

  const create = () => {
    if (!valid) return;
    const id = `tn-${Date.now()}`;
    const today = todayLabel();
    const detail: TraderDetail = {
      id,
      owner: { en: ownerName.trim(), hi: ownerName.trim(), gu: ownerName.trim() },
      licenseNo: nextLicenseNo(),
      licenseType,
      issued: today,
      expiry: addYears(today, 1),
      licStatus: "active",
      shopType,
      area: area.trim(),
      annualFee: licenseFeeSchedule[licenseType].renewalFee,
      licenseFeeStatus: "paid",
      lastFeeType: "new",
      commRate,
      mobile: mobile.trim(),
    };
    const row: TraderRow = {
      id,
      name: { en: ownerName.trim(), hi: ownerName.trim(), gu: ownerName.trim() },
      stall: stall.trim(),
      commodity: "c1",
      inwardQty: 0,
      soldQty: 0,
      sale: 0,
      status: "ok",
    };
    onCreate(detail, row);
    setDone(true);
    setTimeout(onClose, 1400);
  };

  const inputCls2 = "w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-sm outline-none focus:border-green";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl bg-panel shadow-2xl" onClick={(e) => e.stopPropagation()}>
        {done ? (
          <div className="flex flex-col items-center gap-3 px-8 py-12">
            <span className="grid size-16 place-items-center rounded-full bg-green-soft text-3xl text-green">✓</span>
            <div className="text-center text-base font-bold">{t("trader_registered_done")}</div>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <div className="font-bold">{t("new_trader_title")}</div>
              <button onClick={onClose} className="rounded-lg border border-line px-3 py-1.5 text-sm text-ink-soft hover:bg-canvas">✕</button>
            </div>
            <div className="max-h-[75vh] overflow-y-auto px-6 py-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-ink-soft">{t("owner_name")}</label>
                <input value={ownerName} onChange={(e) => setOwnerName(e.target.value)} className={inputCls2} />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-ink-soft">{t("license_type")}</label>
                <select value={licenseType} onChange={(e) => setLicenseType(e.target.value as any)} className={inputCls2}>
                  <option value="Commission Agent">Commission Agent</option>
                  <option value="Sub-Agent">Sub-Agent</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-ink-soft">{t("th_stall")}</label>
                  <input value={stall} onChange={(e) => setStall(e.target.value)} placeholder="e.g. E-01" className={inputCls2} />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-ink-soft">{t("shop_type")}</label>
                  <select value={shopType} onChange={(e) => setShopType(e.target.value)} className={inputCls2}>
                    <option value="Open Shop">Open Shop</option>
                    <option value="Covered Shop">Covered Shop</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-ink-soft">{t("shop_area")}</label>
                  <input value={area} onChange={(e) => setArea(e.target.value)} placeholder="e.g. 100 sq ft" className={inputCls2} />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-ink-soft">{t("f_mobile")}</label>
                  <input value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="98xxx xxxxx" className={`${inputCls2} font-mono`} />
                </div>
              </div>

              <div className="rounded-xl bg-canvas p-4 text-sm">
                <div className="flex justify-between py-0.5"><span className="text-ink-soft">{t("commission_rate")}</span><span className="font-mono">{commRate}</span></div>
                <div className="my-2 border-t border-dashed border-line" />
                <div className="flex justify-between font-bold"><span>{t("new_license_fee")}</span><span className="font-mono text-green">{money(fee)}</span></div>
              </div>

              <button lang={lang} onClick={create} disabled={!valid}
                className="w-full rounded-xl bg-green py-3.5 text-sm font-bold text-white hover:opacity-90 disabled:opacity-40">
                {t("register_collect")} · {money(fee)}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function DepositModal({ traderName, kind, balance, onClose, onSubmit }: {
  traderName: string; kind: "deposit" | "deduction"; balance: number;
  onClose: () => void; onSubmit: (amount: number, reason: string) => void;
}) {
  const { t, lang } = useI18n();
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [done, setDone]     = useState(false);

  const amt = Number(amount) || 0;
  const isDeduction = kind === "deduction";
  const exceeds = isDeduction && amt > balance;
  const valid = amt > 0 && reason.trim() && !exceeds;

  const submit = () => {
    if (!valid) return;
    onSubmit(amt, reason.trim());
    setDone(true);
    setTimeout(onClose, 1300);
  };

  const inputCls2 = "w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-sm outline-none focus:border-green";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl bg-panel shadow-2xl" onClick={(e) => e.stopPropagation()}>
        {done ? (
          <div className="flex flex-col items-center gap-3 px-8 py-12">
            <span className={`grid size-16 place-items-center rounded-full text-3xl ${isDeduction ? "bg-red-soft text-red" : "bg-green-soft text-green"}`}>✓</span>
            <div className="text-center text-base font-bold">
              {isDeduction ? t("deduct_new_title") : t("deposit_new_title")}
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <div>
                <div className="font-bold">{isDeduction ? t("deduct_new_title") : t("deposit_new_title")}</div>
                <div className="text-xs text-ink-soft">{traderName}</div>
              </div>
              <button onClick={onClose} className="rounded-lg border border-line px-3 py-1.5 text-sm text-ink-soft hover:bg-canvas">✕</button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <div className="rounded-xl bg-canvas p-4 text-center">
                <div lang={lang} className="text-xs text-ink-soft">{t("deposit_balance")}</div>
                <div className="font-mono text-xl font-bold">{money(balance)}</div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-ink-soft">{t("colAmount")} (₹)</label>
                <input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)}
                  className={`${inputCls2} font-mono font-bold`} />
                {exceeds && <div lang={lang} className="mt-1 text-xs font-medium text-red">{t("insufficient_balance")}</div>}
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-ink-soft">{t("deposit_reason")}</label>
                <input value={reason} onChange={(e) => setReason(e.target.value)}
                  placeholder={isDeduction ? "e.g. Stall damage penalty" : "e.g. Additional security deposit"}
                  className={inputCls2} />
              </div>
              {amt > 0 && !exceeds && (
                <div className="flex items-center justify-between rounded-lg bg-canvas px-3 py-2 text-xs">
                  <span lang={lang} className="text-ink-soft">{t("balance_after")}</span>
                  <span className="font-mono font-semibold">{money(isDeduction ? balance - amt : balance + amt)}</span>
                </div>
              )}
              <button lang={lang} onClick={submit} disabled={!valid}
                className={`w-full rounded-xl py-3.5 text-sm font-bold text-white disabled:opacity-40 ${isDeduction ? "bg-red hover:opacity-90" : "bg-green hover:opacity-90"}`}>
                {t("deposit_save")}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Row2({ k, v, lang }: { k: string; v: string; lang: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-line/50 pb-2 last:border-0 last:pb-0">
      <span lang={lang} className="text-ink-soft">{k}</span>
      <span className="font-medium text-right">{v}</span>
    </div>
  );
}

/* ---------- Purchase & Vendor Management ---------- */

type POStatus = "approved" | "pending" | "paid" | "cancelled";

type Vendor = { id: string; name: string; category: string; contact: string; gstin: string; outstanding: number };
type PO = { no: string; vendor: string; desc: string; amount: number; date: string; status: POStatus };

const vendors: Vendor[] = [
  { id: "V001", name: "Sunrise Equipment Co.",   category: "Equipment",     contact: "98765 43210", gstin: "24AABCS1429B1Z5", outstanding: 48000  },
  { id: "V002", name: "Gujarat Civil Works",      category: "Civil",         contact: "98900 11223", gstin: "24AACCG2341D1Z1", outstanding: 0      },
  { id: "V003", name: "Om Electricals",           category: "Electrical",    contact: "97000 55678", gstin: "24AABCO1138C1Z8", outstanding: 12500  },
  { id: "V004", name: "Shree Cleaning Services",  category: "Housekeeping",  contact: "96700 22334", gstin: "24AABCS9912A1Z4", outstanding: 0      },
  { id: "V005", name: "National Stationers",      category: "Stationery",    contact: "94270 88990", gstin: "24AABCN5621E1Z3", outstanding: 3200   },
  { id: "V006", name: "Precision Scales Pvt Ltd", category: "Equipment",     contact: "98200 44556", gstin: "27AABCP4471K1Z9", outstanding: 0      },
];

// APMC yard is registered in Gujarat (state code 24) — GSTIN's first 2 digits give the vendor's state
const APMC_STATE_CODE = "24";
const gstStateCode = (gstin: string) => gstin.slice(0, 2);
const isIntraState = (gstin: string) => gstStateCode(gstin) === APMC_STATE_CODE;

const GST_RATES = [0, 5, 12, 18, 28] as const;

type Bill = { no: string; vendor: string; po?: string; date: string; taxable: number; gstRate: number; status: "unpaid" | "paid" };

function billTax(b: Bill, vendor: Vendor) {
  const intra = isIntraState(vendor.gstin);
  const gstAmt = Math.round(b.taxable * b.gstRate) / 100;
  const cgst = intra ? gstAmt / 2 : 0;
  const sgst = intra ? gstAmt / 2 : 0;
  const igst = intra ? 0 : gstAmt;
  return { intra, cgst, sgst, igst, gstAmt, total: b.taxable + gstAmt };
}

const seedBills: Bill[] = [
  { no: "INV-7741", vendor: "V001", po: "PO-2026-041", date: "08 Sep 2026", taxable: 40678, gstRate: 18, status: "unpaid" },
  { no: "INV-2210", vendor: "V003", po: "PO-2026-040", date: "03 Sep 2026", taxable: 94915, gstRate: 18, status: "paid"   },
  { no: "GCW-118",  vendor: "V002", po: "PO-2026-039", date: "29 Aug 2026", taxable: 80952, gstRate: 5,  status: "paid"   },
  { no: "PS-3390",  vendor: "V006", date: "14 Aug 2026", taxable: 25000, gstRate: 18, status: "unpaid" },
  { no: "NS-556",   vendor: "V005", po: "PO-2026-037", date: "16 Jul 2026", taxable: 3048,  gstRate: 5,  status: "unpaid" },
];

const purchaseOrders: PO[] = [
  { no: "PO-2026-041", vendor: "V001", desc: "Weighbridge calibration & servicing",     amount: 48000,  date: "05 Sep 2026", status: "approved"  },
  { no: "PO-2026-040", vendor: "V003", desc: "Auction hall LED lighting upgrade",        amount: 112000, date: "02 Sep 2026", status: "paid"      },
  { no: "PO-2026-039", vendor: "V002", desc: "Drainage repair – Zone 2",                 amount: 85000,  date: "28 Aug 2026", status: "paid"      },
  { no: "PO-2026-038", vendor: "V004", desc: "Monthly cleaning contract – Aug 2026",     amount: 18000,  date: "01 Aug 2026", status: "paid"      },
  { no: "PO-2026-037", vendor: "V005", desc: "Office stationery – Q2",                   amount: 3200,   date: "15 Jul 2026", status: "pending"   },
  { no: "PO-2026-036", vendor: "V001", desc: "Forklift #2 motor replacement",            amount: 95000,  date: "10 Jul 2026", status: "cancelled" },
];

const poStatusTone: Record<POStatus, string> = { approved: "blue", pending: "saffron", paid: "green", cancelled: "red" };
const poStatusKey: Record<POStatus, string>  = { approved: "po_status_approved", pending: "po_status_pending", paid: "po_status_paid", cancelled: "po_status_cancelled" };

type PurchaseTab = "po" | "bills" | "vendors";

function PurchaseManagement() {
  const { t, lang } = useI18n();
  const [tab, setTab]       = useState<PurchaseTab>("po");
  const [search, setSearch] = useState("");
  const [openVendor, setOpenVendor] = useState<Vendor | null>(null);
  const [poList, setPoList] = useState<PO[]>(purchaseOrders);
  const [billList, setBillList] = useState<Bill[]>(seedBills);
  const [showNewPO, setShowNewPO] = useState(false);
  const [showNewBill, setShowNewBill] = useState(false);
  const [payFor, setPayFor] = useState<PO | null>(null);
  const [payBillFor, setPayBillFor] = useState<Bill | null>(null);

  const totalPaid       = poList.filter(p => p.status === "paid").reduce((s, p) => s + p.amount, 0);
  const totalPending    = poList.filter(p => p.status !== "paid" && p.status !== "cancelled").reduce((s, p) => s + p.amount, 0);
  const totalVendors    = vendors.length;

  const filteredPOs = poList.filter(p => {
    const q = search.toLowerCase();
    const v = vendors.find(v => v.id === p.vendor);
    return !q || p.no.toLowerCase().includes(q) || p.desc.toLowerCase().includes(q) || v?.name.toLowerCase().includes(q);
  });
  const filteredVendors = vendors.filter(v => {
    const q = search.toLowerCase();
    return !q || v.name.toLowerCase().includes(q) || v.category.toLowerCase().includes(q);
  });
  const filteredBills = billList.filter(b => {
    const q = search.toLowerCase();
    const v = vendors.find(v => v.id === b.vendor);
    return !q || b.no.toLowerCase().includes(q) || v?.name.toLowerCase().includes(q) || (b.po ?? "").toLowerCase().includes(q);
  });

  const billTotals = billList.reduce((acc, b) => {
    const v = vendors.find(v => v.id === b.vendor)!;
    const { gstAmt, total } = billTax(b, v);
    acc.taxable += b.taxable;
    acc.gst     += gstAmt;
    acc.unpaid  += b.status === "unpaid" ? total : 0;
    return acc;
  }, { taxable: 0, gst: 0, unpaid: 0 });

  const approve      = (no: string) => setPoList(list => list.map(p => p.no === no ? { ...p, status: "approved" } : p));
  const markPaid     = (no: string) => setPoList(list => list.map(p => p.no === no ? { ...p, status: "paid" } : p));
  const addPO        = (po: PO)     => setPoList(list => [po, ...list]);
  const addBill      = (b: Bill)    => setBillList(list => [b, ...list]);
  const markBillPaid = (no: string) => setBillList(list => list.map(b => b.no === no ? { ...b, status: "paid" } : b));

  return (
    <div>
      <SectionHead
        title={t("purchase_title")}
        sub={t("purchase_sub")}
        right={
          <button lang={lang}
            onClick={() => tab === "po" ? setShowNewPO(true) : tab === "bills" ? setShowNewBill(true) : undefined}
            className="rounded-lg bg-green px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90">
            {tab === "po" ? t("add_po") : tab === "bills" ? t("add_bill") : t("add_vendor")}
          </button>
        }
      />

      {/* KPIs */}
      <div className="mb-5 grid grid-cols-3 gap-4">
        <Kpi label="Total Paid (FY)"      value={money(totalPaid)}    tone="green" />
        <Kpi label="Pending / Approved"   value={money(totalPending)} tone="saffron" />
        <Kpi label="Active Vendors"       value={String(totalVendors)} tone="blue" />
      </div>

      {/* tabs + search */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex rounded-xl border border-line bg-panel p-1">
          {(["po", "bills", "vendors"] as PurchaseTab[]).map((tb) => (
            <button key={tb} onClick={() => { setTab(tb); setSearch(""); }}
              className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors ${tab === tb ? "bg-green text-white shadow" : "text-ink-soft hover:text-ink"}`}>
              {tb === "po" ? t("po_title") : tb === "bills" ? t("bill_title") : t("vendor_title")}
            </button>
          ))}
        </div>
        <div className="flex flex-1 items-center gap-2 rounded-xl border border-line bg-panel px-4 py-2.5">
          <svg className="size-4 shrink-0 text-ink-soft" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
          <input value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder={tab === "po" ? "Search PO, description, vendor…" : tab === "bills" ? "Search bill no., vendor, PO ref…" : "Search vendor, category…"}
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-ink-soft" />
        </div>
      </div>

      {/* GST summary — Bills tab only */}
      {tab === "bills" && (
        <div className="mb-4 grid grid-cols-3 gap-4">
          <Kpi label="Total Taxable Value"  value={money(billTotals.taxable)} tone="green" />
          <Kpi label={t("gst_input_credit")} value={money(billTotals.gst)}    tone="blue" />
          <Kpi label={t("bills_unpaid")}     value={money(billTotals.unpaid)} tone="saffron" />
        </div>
      )}

      {/* Purchase Orders table */}
      {tab === "po" && (
        <Panel className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr lang={lang} className="border-b border-line text-left text-xs font-semibold uppercase tracking-wide text-ink-soft">
                  <th className="px-5 py-3">{t("po_no")}</th>
                  <th className="px-3 py-3">{t("po_vendor")}</th>
                  <th className="px-3 py-3">{t("po_desc")}</th>
                  <th className="px-3 py-3">{t("po_date")}</th>
                  <th className="px-3 py-3 text-right">{t("po_amount")}</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {filteredPOs.map((po) => {
                  const v = vendors.find(x => x.id === po.vendor)!;
                  return (
                    <tr key={po.no} className="border-b border-line/60 last:border-0 hover:bg-canvas">
                      <td className="px-5 py-3 font-mono text-xs font-semibold text-ink-soft">{po.no}</td>
                      <td className="px-3 py-3 font-medium">{v.name}</td>
                      <td className="px-3 py-3 text-ink-soft">{po.desc}</td>
                      <td className="px-3 py-3 text-xs text-ink-soft">{po.date}</td>
                      <td className="px-3 py-3 text-right font-mono font-semibold">{money(po.amount)}</td>
                      <td className="px-3 py-3"><Chip tone={poStatusTone[po.status]}>{t(poStatusKey[po.status] as any)}</Chip></td>
                      <td className="px-5 py-3">
                        {po.status === "pending" && (
                          <button lang={lang} onClick={() => approve(po.no)}
                            className="rounded-md border border-blue px-3 py-1.5 text-xs font-semibold text-blue hover:bg-blue-soft">
                            {t("po_approve")}
                          </button>
                        )}
                        {po.status === "approved" && (
                          <button lang={lang} onClick={() => setPayFor(po)}
                            className="rounded-md border border-green px-3 py-1.5 text-xs font-semibold text-green hover:bg-green-soft">
                            {t("pay_mark_paid")}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {/* GST Purchase Bills table */}
      {tab === "bills" && (
        <Panel className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr lang={lang} className="border-b border-line text-left text-xs font-semibold uppercase tracking-wide text-ink-soft">
                  <th className="px-5 py-3">{t("bill_no")}</th>
                  <th className="px-3 py-3">{t("po_vendor")}</th>
                  <th className="px-3 py-3">{t("po_date")}</th>
                  <th className="px-3 py-3 text-right">{t("th_taxable")}</th>
                  <th className="px-3 py-3">{t("th_gst")}</th>
                  <th className="px-3 py-3 text-right">{t("th_total")}</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {filteredBills.map((b) => {
                  const v = vendors.find(x => x.id === b.vendor)!;
                  const { intra, gstAmt, total } = billTax(b, v);
                  return (
                    <tr key={b.no} className="border-b border-line/60 last:border-0 hover:bg-canvas">
                      <td className="px-5 py-3">
                        <div className="font-mono text-xs font-semibold text-ink-soft">{b.no}</div>
                        {b.po && <div className="mt-0.5 font-mono text-[10px] text-ink-soft/70">{b.po}</div>}
                      </td>
                      <td className="px-3 py-3">
                        <div className="font-medium">{v.name}</div>
                        <div className="font-mono text-[10px] text-ink-soft">{v.gstin}</div>
                      </td>
                      <td className="px-3 py-3 text-xs text-ink-soft">{b.date}</td>
                      <td className="px-3 py-3 text-right font-mono">{money(b.taxable)}</td>
                      <td className="px-3 py-3">
                        <div className="font-mono text-xs">{b.gstRate}% · {money(gstAmt)}</div>
                        <div className="text-[10px] text-ink-soft">{intra ? `${t("cgst")} + ${t("sgst")}` : t("igst")}</div>
                      </td>
                      <td className="px-3 py-3 text-right font-mono font-semibold">{money(total)}</td>
                      <td className="px-3 py-3">
                        <Chip tone={b.status === "paid" ? "green" : "saffron"}>
                          {b.status === "paid" ? t("pay_status_paid") : t("pay_status_due")}
                        </Chip>
                      </td>
                      <td className="px-5 py-3">
                        {b.status === "unpaid" && (
                          <button lang={lang} onClick={() => setPayBillFor(b)}
                            className="rounded-md border border-green px-3 py-1.5 text-xs font-semibold text-green hover:bg-green-soft">
                            {t("pay_mark_paid")}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {/* Vendors table */}
      {tab === "vendors" && (
        <Panel className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr lang={lang} className="border-b border-line text-left text-xs font-semibold uppercase tracking-wide text-ink-soft">
                  <th className="px-5 py-3">Vendor ID</th>
                  <th className="px-3 py-3">Name</th>
                  <th className="px-3 py-3">Category</th>
                  <th className="px-3 py-3">Contact</th>
                  <th className="px-3 py-3">GSTIN</th>
                  <th className="px-3 py-3 text-right">Outstanding</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {filteredVendors.map((v) => (
                  <tr key={v.id} className="border-b border-line/60 last:border-0 hover:bg-canvas">
                    <td className="px-5 py-3 font-mono text-xs font-semibold text-ink-soft">{v.id}</td>
                    <td className="px-3 py-3 font-medium">{v.name}</td>
                    <td className="px-3 py-3 text-ink-soft">{v.category}</td>
                    <td className="px-3 py-3 font-mono text-xs">{v.contact}</td>
                    <td className="px-3 py-3 font-mono text-xs text-ink-soft">{v.gstin}</td>
                    <td className={`px-3 py-3 text-right font-mono font-semibold ${v.outstanding > 0 ? "text-saffron" : "text-green"}`}>
                      {v.outstanding > 0 ? money(v.outstanding) : "Nil"}
                    </td>
                    <td className="px-5 py-3">
                      <button onClick={() => setOpenVendor(v)} lang={lang}
                        className="rounded-md border border-line px-3 py-1.5 text-xs font-semibold text-ink-soft hover:border-green hover:text-green">
                        {t("view_detail")}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {/* Vendor detail drawer */}
      {openVendor && (
        <div className="fixed inset-0 z-50 flex justify-end bg-ink/40 backdrop-blur-sm" onClick={() => setOpenVendor(null)}>
          <div className="flex h-full w-full max-w-md flex-col bg-canvas shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 flex items-start justify-between border-b border-line bg-panel px-6 py-4">
              <div>
                <div className="text-lg font-bold">{openVendor.name}</div>
                <div className="font-mono text-xs text-ink-soft">{openVendor.id} · {openVendor.category}</div>
              </div>
              <button onClick={() => setOpenVendor(null)} className="rounded-lg border border-line px-3 py-1.5 text-sm font-semibold text-ink-soft hover:bg-canvas">{t("close")} ✕</button>
            </div>
            <div className="overflow-y-auto p-6 space-y-4">
              <Panel className="p-4 space-y-2 text-sm">
                <Row2 k="Contact"     v={openVendor.contact}     lang="en" />
                <Row2 k="GSTIN"       v={openVendor.gstin}       lang="en" />
                <Row2 k="Category"    v={openVendor.category}    lang="en" />
                <Row2 k="Outstanding" v={openVendor.outstanding > 0 ? money(openVendor.outstanding) : "Nil"} lang="en" />
              </Panel>
              <div className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Purchase Orders</div>
              <div className="space-y-2">
                {poList.filter(po => po.vendor === openVendor.id).map(po => (
                  <div key={po.no} className="flex items-center justify-between rounded-xl border border-line bg-panel px-4 py-3">
                    <div>
                      <div className="font-mono text-xs font-semibold text-ink-soft">{po.no}</div>
                      <div className="mt-0.5 text-sm">{po.desc}</div>
                      <div className="text-xs text-ink-soft">{po.date}</div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <div className="font-mono font-semibold">{money(po.amount)}</div>
                      <Chip tone={poStatusTone[po.status]}>{t(poStatusKey[po.status] as any)}</Chip>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {showNewPO && <NewPOModal onClose={() => setShowNewPO(false)} onCreate={addPO} existing={poList} />}
      {showNewBill && <NewBillModal onClose={() => setShowNewBill(false)} onCreate={addBill} existing={billList} poOptions={poList} />}
      {payFor && (
        <PayModal
          title={t("po_pay_title")}
          subtitle={`${vendors.find(v => v.id === payFor.vendor)!.name} · ${payFor.no}`}
          amountLabel={t("po_amount")}
          amount={payFor.amount}
          note={payFor.desc}
          onClose={() => setPayFor(null)}
          onPaid={() => markPaid(payFor.no)}
          doneText={t("po_payment_done")}
        />
      )}
      {payBillFor && (
        <PayModal
          title={t("bill_pay_title")}
          subtitle={`${vendors.find(v => v.id === payBillFor.vendor)!.name} · ${payBillFor.no}`}
          amountLabel={t("th_total")}
          amount={billTax(payBillFor, vendors.find(v => v.id === payBillFor.vendor)!).total}
          onClose={() => setPayBillFor(null)}
          onPaid={() => markBillPaid(payBillFor.no)}
          doneText={t("bill_payment_done")}
        />
      )}
    </div>
  );
}

function NewPOModal({ onClose, onCreate, existing }: { onClose: () => void; onCreate: (po: PO) => void; existing: PO[] }) {
  const { t, lang } = useI18n();
  const [vendor, setVendor] = useState(vendors[0].id);
  const [desc, setDesc]     = useState("");
  const [amount, setAmount] = useState("");
  const [done, setDone]     = useState(false);

  const nextNo = () => {
    const nums = existing.map(p => Number(p.no.split("-").pop())).filter(n => !isNaN(n));
    const next = (nums.length ? Math.max(...nums) : 0) + 1;
    return `PO-2026-${String(next).padStart(3, "0")}`;
  };

  const today = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).replace(",", "");

  const create = () => {
    const amt = Number(amount);
    if (!desc.trim() || !amt || amt <= 0) return;
    onCreate({ no: nextNo(), vendor, desc: desc.trim(), amount: amt, date: today, status: "pending" });
    setDone(true);
    setTimeout(onClose, 1400);
  };

  const inputCls2 = "w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-sm outline-none focus:border-green";
  const valid = desc.trim() && Number(amount) > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl bg-panel shadow-2xl" onClick={(e) => e.stopPropagation()}>
        {done ? (
          <div className="flex flex-col items-center gap-3 px-8 py-12">
            <span className="grid size-16 place-items-center rounded-full bg-green-soft text-3xl text-green">✓</span>
            <div className="text-center text-base font-bold">{t("po_created_done")}</div>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <div className="font-bold">{t("po_new_title")}</div>
              <button onClick={onClose} className="rounded-lg border border-line px-3 py-1.5 text-sm text-ink-soft hover:bg-canvas">✕</button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-ink-soft">{t("po_vendor")}</label>
                <select value={vendor} onChange={(e) => setVendor(e.target.value)} className={inputCls2}>
                  {vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-ink-soft">{t("po_desc")}</label>
                <input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="e.g. Weighbridge servicing"
                  className={inputCls2} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-ink-soft">{t("po_amount")} (₹)</label>
                  <input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)}
                    className={`${inputCls2} font-mono font-bold`} />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-ink-soft">{t("po_date")}</label>
                  <input value={today} disabled className={`${inputCls2} font-mono text-ink-soft`} />
                </div>
              </div>
              <button lang={lang} onClick={create} disabled={!valid}
                className="w-full rounded-xl bg-green py-3.5 text-sm font-bold text-white hover:opacity-90 disabled:opacity-40">
                {t("po_create")}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function PayModal({ title, subtitle, amountLabel, amount, note, onClose, onPaid, doneText }: {
  title: string; subtitle: string; amountLabel: string; amount: number; note?: string;
  onClose: () => void; onPaid: () => void; doneText: string;
}) {
  const { t, lang } = useI18n();
  const [mode, setMode]   = useState("bank");
  const [ref, setRef]     = useState(`UTR-${Date.now().toString().slice(-6)}`);
  const [done, setDone]   = useState(false);

  const confirm = () => {
    onPaid();
    setDone(true);
    setTimeout(onClose, 1600);
  };

  const inputCls2 = "w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-sm outline-none focus:border-green";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl bg-panel shadow-2xl" onClick={(e) => e.stopPropagation()}>
        {done ? (
          <div className="flex flex-col items-center gap-3 px-8 py-12">
            <span className="grid size-16 place-items-center rounded-full bg-green-soft text-3xl text-green">✓</span>
            <div className="text-center text-base font-bold">{doneText}</div>
            <div className="text-sm text-ink-soft">{t("po_ref_no")}: {ref}</div>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <div>
                <div className="font-bold">{title}</div>
                <div className="text-xs text-ink-soft">{subtitle}</div>
              </div>
              <button onClick={onClose} className="rounded-lg border border-line px-3 py-1.5 text-sm text-ink-soft hover:bg-canvas">✕</button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <div className="rounded-xl bg-canvas p-4 text-center">
                <div className="text-xs text-ink-soft">{amountLabel}</div>
                <div className="font-mono text-2xl font-bold text-green">{money(amount)}</div>
                {note && <div className="mt-1 text-xs text-ink-soft">{note}</div>}
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-ink-soft">{t("collect_mode")}</label>
                <div className="flex gap-2">
                  {["bank", "upi", "cash", "cheque"].map((m) => (
                    <button key={m} lang={lang} onClick={() => setMode(m)}
                      className={`flex-1 rounded-lg border py-2 text-xs font-semibold transition-colors ${mode === m ? "border-green bg-green-soft text-green" : "border-line text-ink-soft"}`}>
                      {t(("mode_" + m) as any)}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-ink-soft">{t("po_ref_no")}</label>
                <input value={ref} onChange={(e) => setRef(e.target.value)} className={`${inputCls2} font-mono`} />
              </div>
              <button lang={lang} onClick={confirm}
                className="w-full rounded-xl bg-green py-3.5 text-sm font-bold text-white hover:opacity-90">
                {title} · {money(amount)}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function NewBillModal({ onClose, onCreate, existing, poOptions }: {
  onClose: () => void; onCreate: (b: Bill) => void; existing: Bill[]; poOptions: PO[];
}) {
  const { t, lang } = useI18n();
  const [vendorId, setVendorId] = useState(vendors[0].id);
  const [billNo, setBillNo]     = useState("");
  const [po, setPo]             = useState("");
  const [taxable, setTaxable]   = useState("");
  const [gstRate, setGstRate]   = useState<number>(18);
  const [done, setDone]         = useState(false);

  const vendor = vendors.find(v => v.id === vendorId)!;
  const intra  = isIntraState(vendor.gstin);
  const vendorPOs = poOptions.filter(p => p.vendor === vendorId);
  const today = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).replace(",", "");

  const taxableNum = Number(taxable) || 0;
  const preview = billTax({ no: "", vendor: vendorId, date: today, taxable: taxableNum, gstRate, status: "unpaid" }, vendor);
  const valid = billNo.trim() && taxableNum > 0 && !existing.some(b => b.no.toLowerCase() === billNo.trim().toLowerCase());

  const create = () => {
    if (!valid) return;
    onCreate({ no: billNo.trim(), vendor: vendorId, po: po || undefined, date: today, taxable: taxableNum, gstRate, status: "unpaid" });
    setDone(true);
    setTimeout(onClose, 1400);
  };

  const inputCls2 = "w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-sm outline-none focus:border-green";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl bg-panel shadow-2xl" onClick={(e) => e.stopPropagation()}>
        {done ? (
          <div className="flex flex-col items-center gap-3 px-8 py-12">
            <span className="grid size-16 place-items-center rounded-full bg-green-soft text-3xl text-green">✓</span>
            <div className="text-center text-base font-bold">{t("bill_created_done")}</div>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <div className="font-bold">{t("bill_new_title")}</div>
              <button onClick={onClose} className="rounded-lg border border-line px-3 py-1.5 text-sm text-ink-soft hover:bg-canvas">✕</button>
            </div>
            <div className="max-h-[75vh] overflow-y-auto px-6 py-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-ink-soft">{t("po_vendor")}</label>
                <select value={vendorId} onChange={(e) => { setVendorId(e.target.value); setPo(""); }} className={inputCls2}>
                  {vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                </select>
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-ink-soft">
                  <span className="font-mono">GSTIN: {vendor.gstin}</span>
                  <span className={`font-semibold ${intra ? "text-blue" : "text-saffron"}`}>{intra ? t("gst_type_intra") : t("gst_type_inter")}</span>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-ink-soft">{t("bill_no")}</label>
                <input value={billNo} onChange={(e) => setBillNo(e.target.value)} placeholder="e.g. INV-1042" className={inputCls2} />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-ink-soft">{t("link_po")}</label>
                <select value={po} onChange={(e) => setPo(e.target.value)} className={inputCls2}>
                  <option value="">{t("no_po_link")}</option>
                  {vendorPOs.map(p => <option key={p.no} value={p.no}>{p.no} · {p.desc}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-ink-soft">{t("taxable_amount")} (₹)</label>
                  <input inputMode="numeric" value={taxable} onChange={(e) => setTaxable(e.target.value)}
                    className={`${inputCls2} font-mono font-bold`} />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-ink-soft">{t("gst_rate")}</label>
                  <select value={gstRate} onChange={(e) => setGstRate(Number(e.target.value))} className={inputCls2}>
                    {GST_RATES.map(r => <option key={r} value={r}>{r}%</option>)}
                  </select>
                </div>
              </div>

              {/* live GST breakup */}
              <div className="rounded-xl bg-canvas p-4 text-sm">
                <div className="flex justify-between py-0.5"><span className="text-ink-soft">{t("taxable_amount")}</span><span className="font-mono">{money(taxableNum)}</span></div>
                {intra ? (
                  <>
                    <div className="flex justify-between py-0.5"><span className="text-ink-soft">{t("cgst")} ({gstRate / 2}%)</span><span className="font-mono">{money(preview.cgst)}</span></div>
                    <div className="flex justify-between py-0.5"><span className="text-ink-soft">{t("sgst")} ({gstRate / 2}%)</span><span className="font-mono">{money(preview.sgst)}</span></div>
                  </>
                ) : (
                  <div className="flex justify-between py-0.5"><span className="text-ink-soft">{t("igst")} ({gstRate}%)</span><span className="font-mono">{money(preview.igst)}</span></div>
                )}
                <div className="my-2 border-t border-dashed border-line" />
                <div className="flex justify-between font-bold"><span>{t("total_amount")}</span><span className="font-mono text-green">{money(preview.total)}</span></div>
              </div>

              <button lang={lang} onClick={create} disabled={!valid}
                className="w-full rounded-xl bg-green py-3.5 text-sm font-bold text-white hover:opacity-90 disabled:opacity-40">
                {t("bill_create")}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ---------- Accounting ---------- */

type ManualExpense = { id: string; date: string; category: string; desc: string; amount: number; mode: string };

const expenseCategories = ["Salaries", "Electricity & Utilities", "Repairs & Maintenance", "Stationery & Office", "Transport", "Miscellaneous"];

const seedManualExpenses: ManualExpense[] = [
  { id: "e1", date: "31 Aug 2026", category: "Salaries",                amount: 42000, desc: "Staff salaries — August", mode: "bank" },
  { id: "e2", date: "05 Sep 2026", category: "Electricity & Utilities", amount: 8600,  desc: "Yard electricity bill",   mode: "bank" },
];

function periodToDate(period: string) {
  const [range, mon] = period.split(" ");
  const endDay = range.split(/[–-]/).pop()!;
  return `${endDay.padStart(2, "0")} ${mon} 2026`;
}

type LedgerEntry = { date: string; type: "income" | "expense"; category: string; desc: string; amount: number };

function buildLedger(manualExpenses: ManualExpense[]): LedgerEntry[] {
  const entries: LedgerEntry[] = [];

  Object.entries(traderBills).forEach(([traderId, bills]) => {
    const tr = traderRows.find((r) => r.id === traderId);
    const d  = traderDetails.find((x) => x.id === traderId);
    const rate = d ? Number(d.commRate.replace("%", "")) / 100 : 0.05;
    bills.forEach((b) => {
      entries.push({ date: `${b.date} 2026`, type: "income", category: "Commission", desc: `${b.no} · ${tr?.name.en ?? traderId}`, amount: billTotal(b) * rate });
    });
  });

  feeRows.forEach((r) => {
    if (r.paid <= 0) return;
    const tr = traderRows.find((x) => x.id === r.id);
    entries.push({ date: periodToDate(r.period), type: "income", category: "APMC Fee", desc: `${tr?.name.en ?? r.id} · ${r.period}`, amount: r.paid });
  });

  traderDetails.forEach((d) => {
    if (d.licenseFeeStatus !== "paid") return;
    const tr = traderRows.find((x) => x.id === d.id);
    entries.push({
      date: d.issued,
      type: "income",
      category: d.lastFeeType === "new" ? "New Registration" : "License Renewal",
      desc: `${tr?.name.en ?? d.id} · ${d.licenseNo}`,
      amount: d.annualFee,
    });
  });

  seedBills.filter((b) => b.status === "paid").forEach((b) => {
    const v = vendors.find((x) => x.id === b.vendor)!;
    entries.push({ date: b.date, type: "expense", category: "Vendor Payment", desc: `${b.no} · ${v.name}`, amount: billTax(b, v).total });
  });

  manualExpenses.forEach((e) => {
    entries.push({ date: e.date, type: "expense", category: e.category, desc: e.desc, amount: e.amount });
  });

  return entries.sort((a, b) => parseDMY(b.date).getTime() - parseDMY(a.date).getTime());
}

type AcctTab = "overview" | "ledger";

function Accounting() {
  const { t, lang } = useI18n();
  const [tab, setTab] = useState<AcctTab>("overview");
  const [ledgerFilter, setLedgerFilter] = useState<"all" | "income" | "expense">("all");
  const [manualExpenses, setManualExpenses] = useState<ManualExpense[]>(seedManualExpenses);
  const [showExpense, setShowExpense] = useState(false);

  // Commission income at market-wide scale, matching the "Total Sale Today" figure shown on the
  // Dashboard/trader app (₹4,86,500 × 5%) — the handful of sample bills in traderBills are just
  // illustrative line items for the Fee Collection drill-down, not the full season's trade volume.
  const totalSaleToday = 486500;
  const commissionIncome = Math.round(totalSaleToday * 0.05);

  const apmcFeeIncome = feeRows.reduce((s, r) => s + r.paid, 0);

  const registrationIncome = traderDetails
    .filter((d) => d.licenseFeeStatus === "paid" && d.lastFeeType === "new")
    .reduce((s, d) => s + d.annualFee, 0);

  const renewalIncome = traderDetails
    .filter((d) => d.licenseFeeStatus === "paid" && d.lastFeeType === "renewal")
    .reduce((s, d) => s + d.annualFee, 0);

  // Large one-off infrastructure/repair projects are capitalized (see Asset Management) rather than
  // expensed against a single period's operating profit — only smaller routine vendor bills count here.
  const CAPEX_THRESHOLD = 50000;
  const paidBills = seedBills.filter((b) => b.status === "paid");
  const vendorExpense = paidBills
    .filter((b) => billTax(b, vendors.find((v) => v.id === b.vendor)!).total < CAPEX_THRESHOLD)
    .reduce((s, b) => s + billTax(b, vendors.find((v) => v.id === b.vendor)!).total, 0);
  const capitalExpense = paidBills
    .filter((b) => billTax(b, vendors.find((v) => v.id === b.vendor)!).total >= CAPEX_THRESHOLD)
    .reduce((s, b) => s + billTax(b, vendors.find((v) => v.id === b.vendor)!).total, 0);

  const manualExpenseTotal = manualExpenses.reduce((s, e) => s + e.amount, 0);

  const rentCollectedIncome = initialRentBills.filter((b) => b.status === "paid").reduce((s, b) => s + (b.paidAmount || b.baseRent), 0);
  const penaltyCollectedIncome = initialRentBills.filter((b) => b.status === "paid" && b.penaltyAmount > 0 && !b.penaltyWaived).reduce((s, b) => s + b.penaltyAmount, 0);
  const veraTaxRecovery = initialVeraShares.filter((s) => s.status === "paid").reduce((s, x) => s + x.shareAmount, 0);

  const incomeRows = [
    { label: t("acct_commission_income"),  value: commissionIncome },
    { label: t("acct_apmc_fee_income"),     value: apmcFeeIncome },
    { label: "Shop Rent Collected",         value: rentCollectedIncome },
    { label: "Late Rent Penalties",         value: penaltyCollectedIncome },
    { label: "Vera Tax Recoveries",         value: veraTaxRecovery },
    { label: t("acct_registration_income"), value: registrationIncome },
    { label: t("acct_renewal_income"),      value: renewalIncome },
  ];
  const expenseRows = [
    { label: t("acct_vendor_expense"),  value: vendorExpense },
    { label: t("acct_manual_expense"),  value: manualExpenseTotal },
  ];

  const totalIncome  = incomeRows.reduce((s, r) => s + r.value, 0);
  const totalExpense = expenseRows.reduce((s, r) => s + r.value, 0);
  const netProfit     = totalIncome - totalExpense;

  const chartData = [
    { name: t("acct_total_income"),  value: totalIncome,           fill: "#2f7a4d" },
    { name: t("acct_total_expense"), value: totalExpense,          fill: "#c23c3c" },
    { name: netProfit >= 0 ? t("acct_net_profit") : t("acct_net_loss"), value: Math.abs(netProfit), fill: netProfit >= 0 ? "#2563a8" : "#c23c3c" },
  ];

  const ledger = useMemo(() => buildLedger(manualExpenses), [manualExpenses]);
  const ledgerWithBalance = useMemo(() => {
    const chronological = [...ledger].reverse();
    let bal = 0;
    const withBal = chronological.map((e) => {
      bal += e.type === "income" ? e.amount : -e.amount;
      return { ...e, balance: bal };
    });
    return withBal.reverse();
  }, [ledger]);
  const filteredLedger = ledgerWithBalance.filter((e) => ledgerFilter === "all" || e.type === ledgerFilter);

  return (
    <div>
      <SectionHead
        title={t("acct_title")}
        sub={t("acct_sub")}
        right={
          <button lang={lang} onClick={() => setShowExpense(true)}
            className="rounded-lg bg-green px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90">
            {t("add_expense")}
          </button>
        }
      />

      <div className="mb-4 grid grid-cols-3 gap-4">
        <Kpi label={t("acct_total_income")} value={money(totalIncome)} tone="green" />
        <Kpi label={t("acct_total_expense")} value={money(totalExpense)} tone="red" />
        <Kpi label={netProfit >= 0 ? t("acct_net_profit") : t("acct_net_loss")} value={money(Math.abs(netProfit))} tone={netProfit >= 0 ? "green" : "red"} />
      </div>

      <div className="mb-4 flex rounded-xl border border-line bg-panel p-1 w-fit">
        {(["overview", "ledger"] as AcctTab[]).map((m) => (
          <button key={m} onClick={() => setTab(m)} lang={lang}
            className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors ${tab === m ? "bg-green text-white shadow" : "text-ink-soft hover:text-ink"}`}>
            {m === "overview" ? t("acct_tab_overview") : t("acct_tab_ledger")}
          </button>
        ))}
      </div>

      {tab === "overview" ? (
        <>
          <div lang={lang} className="mb-4 text-xs text-ink-soft">{t("acct_season_note")}</div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Income breakdown */}
            <Panel className="p-5">
              <div className="mb-3 flex items-center justify-between">
                <span lang={lang} className="text-sm font-bold">{t("acct_income")}</span>
                <span className="font-mono text-sm font-bold text-green">{money(totalIncome)}</span>
              </div>
              <div className="space-y-2.5">
                {incomeRows.map((r) => (
                  <div key={r.label}>
                    <div className="flex items-center justify-between text-sm">
                      <span lang={lang} className="text-ink-soft">{r.label}</span>
                      <span className="font-mono font-semibold">{money(r.value)}</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line">
                      <div className="h-full rounded-full bg-green" style={{ width: `${totalIncome ? (r.value / totalIncome) * 100 : 0}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </Panel>

            {/* Expense breakdown */}
            <Panel className="p-5">
              <div className="mb-3 flex items-center justify-between">
                <span lang={lang} className="text-sm font-bold">{t("acct_expense")}</span>
                <span className="font-mono text-sm font-bold text-red-600">{money(totalExpense)}</span>
              </div>
              <div className="space-y-2.5">
                {expenseRows.map((r) => (
                  <div key={r.label}>
                    <div className="flex items-center justify-between text-sm">
                      <span lang={lang} className="text-ink-soft">{r.label}</span>
                      <span className="font-mono font-semibold">{money(r.value)}</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line">
                      <div className="h-full rounded-full bg-red" style={{ width: `${totalExpense ? (r.value / totalExpense) * 100 : 0}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </Panel>
          </div>

          {/* chart + capex */}
          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Panel className="p-5 lg:col-span-2">
              <div lang={lang} className="mb-3 text-sm font-bold">{t("acct_income")} vs {t("acct_expense")}</div>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={chartData} margin={{ left: -18, right: 6, top: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e3e8e4" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 10, border: "1px solid #e3e8e4", fontSize: 12 }} formatter={(v: any) => money(Number(v))} />
                  <Bar dataKey="value" radius={[6, 6, 0, 0]} barSize={64}>
                    {chartData.map((d, i) => <Cell key={i} fill={d.fill} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Panel>
            <Panel className="flex flex-col items-center justify-center p-5 text-center">
              <div lang={lang} className="text-xs text-ink-soft">{t("acct_capex")}</div>
              <div className="mt-1 font-mono text-2xl font-bold text-ink">{money(capitalExpense)}</div>
              <div lang={lang} className="mt-2 text-[11px] text-ink-soft">{t("acct_capex_note")}</div>
            </Panel>
          </div>
        </>
      ) : (
        <>
          <div className="mb-3 flex rounded-xl border border-line bg-panel p-1 w-fit">
            {(["all", "income", "expense"] as const).map((f) => (
              <button key={f} onClick={() => setLedgerFilter(f)} lang={lang}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${ledgerFilter === f ? "bg-ink text-white shadow" : "text-ink-soft hover:text-ink"}`}>
                {f === "all" ? t("ledger_all") : f === "income" ? t("acct_income") : t("acct_expense")}
              </button>
            ))}
          </div>
          <Panel className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr lang={lang} className="border-b border-line text-left text-xs font-semibold uppercase tracking-wide text-ink-soft">
                    <th className="px-5 py-3">{t("colDate")}</th>
                    <th className="px-3 py-3">{t("ledger_type")}</th>
                    <th className="px-3 py-3">{t("th_category")}</th>
                    <th className="px-3 py-3">{t("po_desc")}</th>
                    <th className="px-3 py-3 text-right">{t("colAmount")}</th>
                    <th className="px-5 py-3 text-right">{t("ledger_balance")}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLedger.length === 0 && (
                    <tr><td colSpan={6} lang={lang} className="px-5 py-8 text-center text-xs text-ink-soft">{t("ledger_empty")}</td></tr>
                  )}
                  {filteredLedger.map((e, i) => (
                    <tr key={i} className="border-b border-line/60 last:border-0 hover:bg-canvas">
                      <td className="px-5 py-2.5 text-xs text-ink-soft">{e.date}</td>
                      <td className="px-3 py-2.5"><Chip tone={e.type === "income" ? "green" : "red"}>{e.type === "income" ? t("acct_income") : t("acct_expense")}</Chip></td>
                      <td className="px-3 py-2.5 text-xs text-ink-soft">{e.category}</td>
                      <td className="px-3 py-2.5">{e.desc}</td>
                      <td className={`px-3 py-2.5 text-right font-mono font-semibold ${e.type === "income" ? "text-green" : "text-red-600"}`}>
                        {e.type === "income" ? "+" : "−"}{money(e.amount)}
                      </td>
                      <td className="px-5 py-2.5 text-right font-mono text-ink-soft">{money(e.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      )}

      {showExpense && (
        <ExpenseEntryModal
          onClose={() => setShowExpense(false)}
          onCreate={(e) => setManualExpenses((prev) => [e, ...prev])}
        />
      )}
    </div>
  );
}

function ExpenseEntryModal({ onClose, onCreate }: { onClose: () => void; onCreate: (e: ManualExpense) => void }) {
  const { t, lang } = useI18n();
  const [category, setCategory] = useState(expenseCategories[0]);
  const [desc, setDesc]     = useState("");
  const [amount, setAmount] = useState("");
  const [mode, setMode]     = useState("bank");
  const [done, setDone]     = useState(false);

  const valid = desc.trim() && Number(amount) > 0;

  const create = () => {
    if (!valid) return;
    onCreate({ id: `exp-${Date.now()}`, date: todayLabel(), category, desc: desc.trim(), amount: Number(amount), mode });
    setDone(true);
    setTimeout(onClose, 1300);
  };

  const inputCls2 = "w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-sm outline-none focus:border-green";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl bg-panel shadow-2xl" onClick={(e) => e.stopPropagation()}>
        {done ? (
          <div className="flex flex-col items-center gap-3 px-8 py-12">
            <span className="grid size-16 place-items-center rounded-full bg-red-soft text-3xl text-red">✓</span>
            <div className="text-center text-base font-bold">{t("expense_saved_done")}</div>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <div className="font-bold">{t("expense_entry_title")}</div>
              <button onClick={onClose} className="rounded-lg border border-line px-3 py-1.5 text-sm text-ink-soft hover:bg-canvas">✕</button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-ink-soft">{t("expense_category")}</label>
                <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputCls2}>
                  {expenseCategories.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-ink-soft">{t("po_desc")}</label>
                <input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="e.g. Diesel for generator" className={inputCls2} />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-ink-soft">{t("colAmount")} (₹)</label>
                <input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} className={`${inputCls2} font-mono font-bold`} />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-ink-soft">{t("collect_mode")}</label>
                <div className="flex gap-2">
                  {["bank", "upi", "cash", "cheque"].map((m) => (
                    <button key={m} lang={lang} onClick={() => setMode(m)}
                      className={`flex-1 rounded-lg border py-2 text-xs font-semibold transition-colors ${mode === m ? "border-green bg-green-soft text-green" : "border-line text-ink-soft"}`}>
                      {t(("mode_" + m) as any)}
                    </button>
                  ))}
                </div>
              </div>
              <button lang={lang} onClick={create} disabled={!valid}
                className="w-full rounded-xl bg-green py-3.5 text-sm font-bold text-white hover:opacity-90 disabled:opacity-40">
                {t("expense_save")}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ---------- Asset Management ---------- */

type AssetCondition = "good" | "fair" | "poor";
type Asset = { id: string; name: string; category: string; location: string; value: number; date: string; condition: AssetCondition };

const assetData: Asset[] = [
  { id: "AST-001", name: "Weighbridge 80T",        category: "Equipment",     location: "Main Gate",     value: 1800000, date: "12 Mar 2019", condition: "good" },
  { id: "AST-002", name: "Weighbridge 20T",         category: "Equipment",     location: "Gate B",        value:  950000, date: "05 Jun 2021", condition: "good" },
  { id: "AST-003", name: "Cold Storage Unit A",     category: "Infrastructure",location: "Zone 1",        value: 2500000, date: "18 Jan 2018", condition: "fair" },
  { id: "AST-004", name: "Admin Building",          category: "Property",      location: "Central",       value: 8500000, date: "01 Apr 2010", condition: "good" },
  { id: "AST-005", name: "Auction Hall",            category: "Property",      location: "Zone 2",        value: 4200000, date: "15 Aug 2014", condition: "fair" },
  { id: "AST-006", name: "Forklift #1",             category: "Equipment",     location: "Warehouse",     value:  420000, date: "22 Nov 2020", condition: "good" },
  { id: "AST-007", name: "Forklift #2",             category: "Equipment",     location: "Zone 1",        value:  420000, date: "22 Nov 2020", condition: "poor" },
  { id: "AST-008", name: "CCTV System (48 cam)",    category: "Security",      location: "Yard-wide",     value:  360000, date: "09 Feb 2022", condition: "good" },
  { id: "AST-009", name: "Generator 250kVA",        category: "Utility",       location: "Power Room",    value:  780000, date: "30 Jul 2017", condition: "fair" },
  { id: "AST-010", name: "Water Pump Station",      category: "Utility",       location: "North Block",   value:  190000, date: "11 Apr 2016", condition: "poor" },
];

const conditionTone: Record<AssetCondition, string> = { good: "green", fair: "saffron", poor: "red" };
const categories = ["All", ...Array.from(new Set(assetData.map((a) => a.category)))];

function AssetManagement() {
  const { t, lang } = useI18n();
  const [search, setSearch]     = useState("");
  const [catFilter, setCatFilter] = useState("All");
  const [openAsset, setOpenAsset] = useState<Asset | null>(null);

  const totalValue = assetData.reduce((s, a) => s + a.value, 0);
  const goodCount  = assetData.filter((a) => a.condition === "good").length;
  const poorCount  = assetData.filter((a) => a.condition === "poor").length;

  const filtered = assetData.filter((a) => {
    const q = search.toLowerCase();
    const matchSearch = !q || a.name.toLowerCase().includes(q) || a.id.toLowerCase().includes(q) || a.location.toLowerCase().includes(q);
    const matchCat = catFilter === "All" || a.category === catFilter;
    return matchSearch && matchCat;
  });

  return (
    <div>
      <SectionHead
        title={t("asset_title")}
        sub={t("asset_sub")}
        right={<button lang={lang} className="rounded-lg bg-green px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90">{t("add_asset")}</button>}
      />

      <div className="mb-5 grid grid-cols-3 gap-4">
        <Kpi label="Total Assets"        value={String(assetData.length)} tone="blue" />
        <Kpi label="Total Asset Value"   value={money(totalValue)}         tone="green" />
        <Kpi label="Needs Repair"        value={String(poorCount)}         tone="red" />
      </div>

      {/* filters */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex flex-1 items-center gap-2 rounded-xl border border-line bg-panel px-4 py-2.5">
          <svg className="size-4 shrink-0 text-ink-soft" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, ID, location…"
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-ink-soft" />
        </div>
        <div className="flex gap-1.5">
          {categories.map((c) => (
            <button key={c} onClick={() => setCatFilter(c)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${catFilter === c ? "bg-green text-white" : "bg-canvas border border-line text-ink-soft hover:text-ink"}`}>
              {c}
            </button>
          ))}
        </div>
      </div>

      <Panel className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr lang={lang} className="border-b border-line text-left text-xs font-semibold uppercase tracking-wide text-ink-soft">
                <th className="px-5 py-3">{t("asset_id")}</th>
                <th className="px-3 py-3">{t("asset_name")}</th>
                <th className="px-3 py-3">{t("asset_category")}</th>
                <th className="px-3 py-3">{t("asset_location")}</th>
                <th className="px-3 py-3">{t("asset_date")}</th>
                <th className="px-3 py-3 text-right">{t("asset_value")}</th>
                <th className="px-3 py-3">{t("asset_condition")}</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((a) => (
                <tr key={a.id} className="border-b border-line/60 last:border-0 hover:bg-canvas">
                  <td className="px-5 py-3 font-mono text-xs font-semibold text-ink-soft">{a.id}</td>
                  <td lang={lang} className="px-3 py-3 font-medium">{a.name}</td>
                  <td lang={lang} className="px-3 py-3 text-ink-soft">{a.category}</td>
                  <td lang={lang} className="px-3 py-3 text-ink-soft">{a.location}</td>
                  <td className="px-3 py-3 text-xs text-ink-soft">{a.date}</td>
                  <td className="px-3 py-3 text-right font-mono font-semibold">{money(a.value)}</td>
                  <td className="px-3 py-3"><Chip tone={conditionTone[a.condition]}>{t(("asset_" + a.condition) as any)}</Chip></td>
                  <td className="px-5 py-3">
                    <button lang={lang} onClick={() => setOpenAsset(a)}
                      className="rounded-md border border-line px-3 py-1.5 text-xs font-semibold text-ink-soft hover:border-green hover:text-green">
                      {t("view_detail")}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      {/* Detail drawer */}
      {openAsset && (
        <div className="fixed inset-0 z-50 flex justify-end bg-ink/40 backdrop-blur-sm" onClick={() => setOpenAsset(null)}>
          <div className="flex h-full w-full max-w-md flex-col bg-canvas shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between border-b border-line bg-panel px-6 py-4 sticky top-0">
              <div>
                <div lang={lang} className="text-lg font-bold">{openAsset.name}</div>
                <div className="font-mono text-xs text-ink-soft">{openAsset.id}</div>
              </div>
              <button onClick={() => setOpenAsset(null)} className="rounded-lg border border-line px-3 py-1.5 text-sm font-semibold text-ink-soft hover:bg-canvas">{t("close")} ✕</button>
            </div>
            <div className="p-6 space-y-4 overflow-y-auto">
              <div className="flex items-center gap-3 rounded-xl border border-line bg-panel p-4">
                <Chip tone={conditionTone[openAsset.condition]}>{t(("asset_" + openAsset.condition) as any)}</Chip>
                <span lang={lang} className="text-sm text-ink-soft">{openAsset.category}</span>
              </div>
              <Panel className="p-4 space-y-2 text-sm">
                <Row2 k={t("asset_location")} v={openAsset.location} lang={lang} />
                <Row2 k={t("asset_date")}     v={openAsset.date}     lang={lang} />
                <Row2 k={t("asset_value")}    v={money(openAsset.value)} lang={lang} />
              </Panel>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- Commodity Master ---------- */

function CommodityMaster() {
  const { t, lang } = useI18n();
  const [items, setItems] = useState(commodities);
  const toggleFav = (id: string) => setItems((xs) => xs.map((c) => (c.id === id ? { ...c, fav: !c.fav } : c)));
  return (
    <div>
      <SectionHead
        title={t("comm_title")}
        sub={t("comm_sub")}
        right={<button lang={lang} className="rounded-lg bg-green px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90">+ {t("addCommodity")}</button>}
      />
      <Panel className="overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs font-semibold uppercase tracking-wide text-ink-soft">
              <th className="px-5 py-3">English</th>
              <th className="px-3 py-3" lang="hi">हिन्दी</th>
              <th className="px-3 py-3" lang="gu">ગુજરાતી</th>
              <th lang={lang} className="px-3 py-3">{t("th_category")}</th>
              <th lang={lang} className="px-3 py-3 text-center">{t("th_fav")}</th>
              <th lang={lang} className="px-5 py-3">{t("th_active")}</th>
            </tr>
          </thead>
          <tbody>
            {items.map((c) => (
              <tr key={c.id} className="border-b border-line/70 last:border-0 hover:bg-canvas">
                <td className="px-5 py-3 font-medium">{c.names.en}</td>
                <td className="px-3 py-3" lang="hi">{c.names.hi}</td>
                <td className="px-3 py-3" lang="gu">{c.names.gu}</td>
                <td lang={lang} className="px-3 py-3 text-ink-soft">{c.category[lang]}</td>
                <td className="px-3 py-3 text-center">
                  <button onClick={() => toggleFav(c.id)} className={c.fav ? "text-saffron" : "text-line-strong hover:text-ink-soft"} aria-label="favorite">
                    <svg className="mx-auto size-5" viewBox="0 0 24 24" fill={c.fav ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6"><path d="M12 2l3 6.5 7 .9-5 4.9 1.2 7L12 18l-6.4 3.3L7 14.3 2 9.4l7-.9z" /></svg>
                  </button>
                </td>
                <td className="px-5 py-3">
                  <Chip tone={c.active ? "green" : "gray"}>{c.active ? t("st_ok") : "—"}</Chip>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}

/* ---------- Shell ---------- */

type Role = "gate" | "officer" | "trader" | "gutka";

const roleConfig: Record<Role, { key: string; sub: string; icon: string; allowed: Section[]; home: Section }> = {
  gate: { key: "role_gate", sub: "role_gate_sub", icon: "M4 21V5a2 2 0 012-2h12a2 2 0 012 2v16M9 21V9h6v12", allowed: ["gate", "commodity"], home: "gate" },
  officer: { key: "role_officer", sub: "role_officer_sub", icon: "M3 12l9-9 9 9M5 10v10h14V10", allowed: ["dashboard", "gate", "recon", "charge", "fee", "commodity", "ledger", "traders", "rent", "assets", "purchase", "accounting"], home: "dashboard" },
  trader: { key: "role_trader", sub: "role_trader_sub", icon: "M7 2h10v20H7zM11 18h2", allowed: [], home: "dashboard" },
  gutka: { key: "role_gutka", sub: "role_gutka_sub", icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2", allowed: [], home: "dashboard" },
};

function RoleSwitch({ role, onChange }: { role: Role; onChange: (r: Role) => void }) {
  const { t, lang } = useI18n();
  return (
    <div className="pointer-events-none fixed bottom-4 left-1/2 z-40 -translate-x-1/2 px-2">
      <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-line bg-panel/95 p-1 shadow-lg backdrop-blur">
        {(["gate", "officer", "trader", "gutka"] as Role[]).map((r) => {
          const c = roleConfig[r];
          const on = role === r;
          return (
            <button key={r} lang={lang} onClick={() => onChange(r)}
              className={`flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold transition-colors sm:px-4 ${on ? "bg-green text-white" : "text-ink-soft hover:text-ink"}`}>
              <svg className="size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d={c.icon} /></svg>
              <span className="hidden sm:inline">{t(c.key as any)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Shell() {
  const [role, setRole] = useState<Role>("officer");
  const [section, setSection] = useState<Section>("dashboard");
  const cfg = roleConfig[role];
  const changeRole = (r: Role) => { setRole(r); setSection(roleConfig[r].home); };

  const views: Record<Section, React.ReactNode> = {
    dashboard: <Dashboard />,
    gate: role === "officer" ? <GateEntriesView /> : <GateEntry />,
    recon: <Reconciliation />,
    charge: <ChargeSheet />,
    fee: <FeeCollection />,
    commodity: <CommodityMaster />,
    ledger: <CollectionLedger />,
    traders: <TraderManagement />,
    rent: <RentAndVeraManagement />,
    assets: <AssetManagement />,
    purchase: <PurchaseManagement />,
    accounting: <Accounting />,
  };
  const activeSection = cfg.allowed.includes(section) ? section : cfg.home;
  return (
    <>
      {role === "trader" ? (
        <div className="h-full overflow-y-auto pb-16">
          <CommissionAgentApp />
        </div>
      ) : role === "gutka" ? (
        <div className="h-full overflow-y-auto pb-16">
          <GutkaApp />
        </div>
      ) : role === "gate" ? (
        <div className="h-full overflow-y-auto pb-16">
          <GateApp />
        </div>
      ) : (
        <div className="flex h-full overflow-hidden">
          <Sidebar active={activeSection} onNav={setSection} allowed={cfg.allowed} roleKey={cfg.key} />
          <div className="flex min-w-0 flex-1 flex-col">
            <Topbar />
            <main className="flex-1 overflow-y-auto p-6 pb-24">{views[activeSection]}</main>
          </div>
        </div>
      )}
      <RoleSwitch role={role} onChange={changeRole} />
    </>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <Shell />
    </I18nProvider>
  );
}

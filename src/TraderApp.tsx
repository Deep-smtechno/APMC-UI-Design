import { useEffect, useMemo, useRef, useState } from "react";
import { useI18n, LANGS, money, type Lang } from "./i18n";
import { commodities, buyers, traderStock, commodityIcon, subTypesOf, type Commodity } from "./data";
import { initialRentBills, initialVeraShares, type RentBill, type VeraTraderShare } from "./rentData";
import { useGateDeliveries, type GateDelivery } from "./gateDeliveries";

type Screen = "home" | "sale" | "stock" | "addstock" | "payments" | "more";
type Line = { id: number; comm: string; qty: number; rate: number; bags: number };

// APMC fee is settled twice a month: 1st–15th (due on the 15th) and 16th–month-end (due on the last day)
function currentFeeCycle(now = new Date()) {
  const day = now.getDate();
  const month = now.getMonth();
  const year = now.getFullYear();
  const monLabel = now.toLocaleString("en", { month: "short" });
  const lastDay = new Date(year, month + 1, 0).getDate();
  const fmt = (d: number) => `${String(d).padStart(2, "0")} ${monLabel}`;

  if (day <= 15) {
    return { label: `1–15 ${monLabel}`, dueLabel: fmt(15), dueToday: day === 15 };
  }
  return { label: `16–${lastDay} ${monLabel}`, dueLabel: fmt(lastDay), dueToday: day === lastDay };
}

/* ---------- stock ledger (shared by Home, New Sale, Stock and Add Stock) ---------- */
// Every change to the trader's stock is a movement: "in" is stock the trader adds, "out" is
// taken off automatically when a bill is saved. Balances are always derived from this list.
type Movement = {
  id: number;
  type: "in" | "out";
  comm: string;
  qty: number;
  bags?: number;
  note: string;      // source for "in", buyer for "out"
  time: string;
  amount?: number;   // bill value of an "out" movement
  manual: boolean;   // false for the morning snapshot seeded from traderStock
};

const SEED_SALE_VALUE = 486500;

const round2 = (n: number) => Math.round(n * 100) / 100;
const kg = (n: number) => round2(n).toLocaleString("en-IN");
const nowHM = () => new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

const seedMovements: Movement[] = traderStock.flatMap((s, i) => [
  { id: -(2 * i + 1), type: "in" as const,  comm: s.c, qty: s.inward, note: "", time: "", manual: false },
  { id: -(2 * i + 2), type: "out" as const, comm: s.c, qty: s.sold,   note: "", time: "", manual: false },
]);

function useStockStore() {
  const [movements, setMovements] = useState<Movement[]>(seedMovements);
  const nextId = useRef(1);

  const rows = useMemo(() => {
    const acc = new Map<string, { c: string; inward: number; sold: number }>();
    for (const m of movements) {
      const r = acc.get(m.comm) ?? { c: m.comm, inward: 0, sold: 0 };
      if (m.type === "in") r.inward += m.qty;
      else r.sold += m.qty;
      acc.set(m.comm, r);
    }
    return [...acc.values()].map((r) => ({ c: r.c, inward: round2(r.inward), sold: round2(r.sold), bal: round2(r.inward - r.sold) }));
  }, [movements]);

  const totals = useMemo(() => {
    const inward = round2(rows.reduce((s, r) => s + r.inward, 0));
    const sold = round2(rows.reduce((s, r) => s + r.sold, 0));
    return { inward, sold, remaining: round2(inward - sold) };
  }, [rows]);

  const saleValue = SEED_SALE_VALUE + movements.reduce((s, m) => s + (m.amount ?? 0), 0);
  const balanceOf = (id: string) => rows.find((r) => r.c === id)?.bal ?? 0;

  const addInward = (e: { comm: string; qty: number; bags: number; source: string }) => {
    const m: Movement = { id: nextId.current++, type: "in", comm: e.comm, qty: e.qty, bags: e.bags || undefined, note: e.source, time: nowHM(), manual: true };
    setMovements((ms) => [...ms, m]);
  };

  // Stock that has already been sold on can't be taken back out
  const canRemove = (m: Movement) => m.manual && m.type === "in" && balanceOf(m.comm) - m.qty >= 0;
  const removeInward = (id: number) => setMovements((ms) => ms.filter((m) => m.id !== id));

  // Saving a bill takes each commodity's quantity off the stock
  const recordSale = (lines: Line[], buyer: string) => {
    const byComm = new Map<string, { qty: number; bags: number; amount: number }>();
    for (const l of lines) {
      const g = byComm.get(l.comm) ?? { qty: 0, bags: 0, amount: 0 };
      g.qty += l.qty;
      g.bags += l.bags;
      g.amount += l.qty * l.rate;
      byComm.set(l.comm, g);
    }
    const time = nowHM();
    const out = [...byComm].map(([comm, g]): Movement => ({
      id: nextId.current++, type: "out", comm, qty: round2(g.qty), bags: g.bags, note: buyer, time, amount: g.amount, manual: true,
    }));
    setMovements((ms) => [...ms, ...out]);
  };

  return { movements, rows, totals, saleValue, balanceOf, addInward, canRemove, removeInward, recordSale };
}
type StockStore = ReturnType<typeof useStockStore>;

function CommodityTile({ c, selected, onClick, compact, stockKg, flagEmpty }: {
  c: Commodity; selected: boolean; onClick: () => void; compact?: boolean; stockKg?: number; flagEmpty?: boolean;
}) {
  const { t, lang } = useI18n();
  const subs = subTypesOf(c.id);
  const stockLabel = stockKg === undefined ? null : stockKg > 0 ? `${kg(stockKg)} kg` : flagEmpty ? t("stk_no_stock") : null;
  return (
    <button type="button" lang={lang} onClick={onClick}
      className={`relative flex w-full items-start gap-1.5 rounded-xl border ${compact ? "px-2 py-2.5 text-xs" : "px-2 py-3 text-sm"} text-left font-semibold leading-tight transition-all active:scale-95 ${selected ? "border-green bg-green text-white shadow-md shadow-green/25" : "border-line bg-panel"}`}>
      <span className={`shrink-0 leading-none ${compact ? "text-base" : "text-lg"}`}>{commodityIcon(c)}</span>
      <span className="min-w-0 whitespace-normal break-words">
        {c.names[lang]}
        {stockLabel && (
          <span className={`mt-0.5 block font-mono text-[10px] font-medium ${selected ? "text-white/80" : stockKg! > 0 ? "text-ink-soft" : "text-red"}`}>{stockLabel}</span>
        )}
      </span>
      {subs.length > 0 && (
        <span className={`absolute -right-1.5 -top-1.5 grid size-4 shrink-0 place-items-center rounded-full text-[9px] font-bold ${selected ? "bg-white text-green" : "bg-saffron text-white"}`}>
          {subs.length}
        </span>
      )}
    </button>
  );
}

/* ---------- voice search (browser speech recognition, in the app's current language) ---------- */
type SpeechRec = {
  lang: string; interimResults: boolean; continuous: boolean;
  onresult: ((e: any) => void) | null; onerror: ((e: any) => void) | null; onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
};
const speechCtor = (): (new () => SpeechRec) | null => {
  const w = window as any;
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
};
const SPEECH_LANG: Record<Lang, string> = { en: "en-IN", hi: "hi-IN", gu: "gu-IN" };

function useVoiceSearch(lang: Lang, onText: (text: string) => void) {
  const recRef = useRef<SpeechRec | null>(null);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<"voice_unavailable" | "voice_denied" | "voice_nospeech" | null>(null);

  useEffect(() => () => recRef.current?.abort(), []);

  const toggle = () => {
    if (recRef.current) { recRef.current.stop(); return; }
    const Ctor = speechCtor();
    if (!Ctor) { setError("voice_unavailable"); return; }
    setError(null);
    const rec = new Ctor();
    rec.lang = SPEECH_LANG[lang];
    rec.interimResults = true;
    rec.continuous = false;
    // interim results stream in while speaking, so the item grid filters live
    rec.onresult = (e) => {
      let text = "";
      for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript;
      onText(text.replace(/[.,!?।]/g, "").trim());
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") setError("voice_denied");
      else if (e.error === "no-speech") setError("voice_nospeech");
      else if (e.error !== "aborted") setError("voice_unavailable");
    };
    rec.onend = () => { recRef.current = null; setListening(false); };
    recRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      recRef.current = null;
      setError("voice_unavailable");
    }
  };

  return { listening, error, toggle };
}

// Search / favourites / recents / all-items picker with the variety sheet, shared by New Sale and Add Stock.
// Pass stockOf to show what's on hand under each name (a parent item shows the total of its varieties).
function CommodityPicker({ sel, onPick, recentIds = [], stockOf, flagEmpty }: {
  sel: string; onPick: (c: Commodity) => void; recentIds?: string[]; stockOf?: (id: string) => number; flagEmpty?: boolean;
}) {
  const { t, lang } = useI18n();
  const active = useMemo(() => commodities.filter((c) => c.active), []);
  const favs = useMemo(() => active.filter((c) => c.fav), [active]);
  const grouped = useMemo(() => {
    const map = new Map<string, typeof active>();
    for (const c of active) {
      const key = c.category.en;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(c);
    }
    return [...map.values()];
  }, [active]);

  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [subTypeFor, setSubTypeFor] = useState<string | null>(null);
  const voice = useVoiceSearch(lang, setQuery);

  const pick = (c: Commodity) => {
    if (subTypesOf(c.id).length > 0) {
      setSubTypeFor(c.id);
      return;
    }
    onPick(c);
    setQuery("");
  };

  const pickSub = (c: Commodity) => {
    onPick(c);
    setQuery("");
    setSubTypeFor(null);
  };

  const subTypeParent  = subTypeFor ? commodities.find((c) => c.id === subTypeFor) ?? null : null;
  const subTypeOptions = subTypeFor ? subTypesOf(subTypeFor) : [];

  const recents: Commodity[] = [];
  const seenRecent = new Set<string>();
  for (const id of recentIds) {
    if (recents.length >= 6) break;
    if (seenRecent.has(id) || favs.some((f) => f.id === id)) continue;
    seenRecent.add(id);
    const c = commodities.find((x) => x.id === id);
    if (c) recents.push(c);
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return active.filter(
      (c) => c.names.en.toLowerCase().includes(q) || c.names.hi.includes(query.trim()) || c.names.gu.includes(query.trim())
    );
  }, [query, active]);

  const stockFor = (c: Commodity) => {
    if (!stockOf) return undefined;
    const subs = subTypesOf(c.id);
    return subs.length ? round2(subs.reduce((s, x) => s + stockOf(x.id), 0)) : stockOf(c.id);
  };
  const tile = (c: Commodity, compact?: boolean) => (
    <CommodityTile key={c.id} c={c} selected={sel === c.id} onClick={() => pick(c)} compact={compact} stockKg={stockFor(c)} flagEmpty={flagEmpty} />
  );

  return (
    <div className="mt-4">
      <div className="relative">
        <svg className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></svg>
        <input lang={lang} value={query} onChange={(e) => setQuery(e.target.value)} placeholder={voice.listening ? t("voice_listening") : t("searchItem")}
          className={`w-full rounded-xl border bg-panel py-2.5 pl-9 text-sm outline-none focus:border-green ${query ? "pr-16" : "pr-10"} ${voice.listening ? "border-red" : "border-line"}`} />
        {query && (
          <button onClick={() => setQuery("")} className="absolute right-9 top-1/2 grid size-5 -translate-y-1/2 place-items-center rounded-full text-ink-soft hover:bg-line">✕</button>
        )}
        <button type="button" onClick={voice.toggle} aria-label={t("voice_search")} aria-pressed={voice.listening}
          className={`absolute right-1.5 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full transition-colors ${voice.listening ? "animate-pulse bg-red text-white" : "text-ink-soft hover:bg-line"}`}>
          <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 11a7 7 0 0014 0M12 18v4M8 22h8" /></svg>
        </button>
      </div>
      {voice.error && <div lang={lang} className="mt-1.5 px-1 text-[11px] font-medium text-red">{t(voice.error)}</div>}

      {query ? (
        filtered.length ? (
          <div className="mt-2 grid grid-cols-3 gap-2">
            {filtered.slice(0, 15).map((c) => tile(c, true))}
          </div>
        ) : (
          <div lang={lang} className="mt-2 rounded-xl border border-dashed border-line py-6 text-center text-xs text-ink-soft">{t("noResults")}</div>
        )
      ) : (
        <>
          <div lang={lang} className="mb-1.5 mt-3 text-xs font-semibold text-ink-soft">{t("favorites")}</div>
          <div className="grid grid-cols-3 gap-2">
            {favs.map((c) => tile(c))}
          </div>

          {recents.length > 0 && (
            <>
              <div lang={lang} className="mb-1.5 mt-3 text-xs font-semibold text-ink-soft">{t("recentItems")}</div>
              <div className="grid grid-cols-3 gap-2">
                {recents.map((c) => tile(c, true))}
              </div>
            </>
          )}

          <button lang={lang} onClick={() => setShowAll((s) => !s)}
            className="mt-3 flex w-full items-center justify-center gap-1 rounded-xl border border-dashed border-line py-2.5 text-xs font-bold text-green active:scale-[0.98]">
            {showAll ? t("showLess") : `${t("allItems")} (${active.length})`}
            <svg className={`size-3.5 transition-transform ${showAll ? "rotate-180" : ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M6 9l6 6 6-6" /></svg>
          </button>

          {showAll && (
            <div className="mt-3 space-y-3">
              {grouped.map((items) => (
                <div key={items[0].category.en}>
                  <div lang={lang} className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-ink-soft">{items[0].category[lang]}</div>
                  <div className="grid grid-cols-3 gap-2">
                    {items.map((c) => tile(c, true))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {subTypeParent && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40" onClick={() => setSubTypeFor(null)}>
          <div className="w-full max-w-[420px] rounded-t-3xl bg-panel shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-line" />
            <div className="px-5 pb-6 pt-3">
              <div className="mb-3 flex items-center gap-2">
                <span className="grid size-9 place-items-center rounded-xl bg-green-soft text-lg">{commodityIcon(subTypeParent)}</span>
                <div>
                  <div lang={lang} className="text-xs text-ink-soft">{t("selectVariety")}</div>
                  <div lang={lang} className="text-base font-bold">{subTypeParent.names[lang]}</div>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {subTypeOptions.map((c) => (
                  <CommodityTile key={c.id} c={c} selected={sel === c.id} onClick={() => pickSub(c)} compact
                    stockKg={stockOf?.(c.id)} flagEmpty={flagEmpty} />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- phone frame ---------- */
export default function TraderApp() {
  return (
    <div className="grid min-h-full place-items-center bg-[radial-gradient(circle_at_30%_20%,#eaf4ec,transparent_60%),radial-gradient(circle_at_80%_80%,#fbeed9,transparent_55%)] p-3 sm:p-6">
      <div className="relative aspect-[380/780] h-[min(780px,calc(100dvh-6rem))] max-h-[780px] w-full max-w-[min(420px,94vw)] overflow-hidden rounded-[2.5rem] border-[8px] border-ink bg-canvas shadow-2xl sm:border-[10px] sm:rounded-[2.8rem]">
        <div className="absolute left-1/2 top-0 z-30 h-5 w-28 -translate-x-1/2 rounded-b-2xl bg-ink sm:h-6 sm:w-32" />
        <Phone />
      </div>
    </div>
  );
}

function Phone() {
  const [screen, setScreen] = useState<Screen>("home");
  const store = useStockStore();
  const { pendingDeliveries, deliveries, confirmReceipt, rejectDelivery } = useGateDeliveries("t1");
  const scroller = useRef<HTMLDivElement>(null);
  const { t, lang } = useI18n();
  useEffect(() => { scroller.current?.scrollTo({ top: 0 }); }, [screen]);
  const tabs: { id: Screen; key: string; icon: string; badge?: number }[] = [
    { id: "home",     key: "m_home",     icon: "M3 12l9-9 9 9M5 10v10h14V10", badge: pendingDeliveries.length },
    { id: "sale",     key: "m_sale",     icon: "M12 5v14M5 12h14" },
    { id: "stock",    key: "m_stock",    icon: "M3 6h18M7 12h10M10 18h4",    badge: pendingDeliveries.length },
    { id: "payments", key: "m_payments", icon: "M12 1v22M17 5H9a3 3 0 000 6h6a3 3 0 010 6H7" },
    { id: "more",     key: "m_more",     icon: "M5 12h.01M12 12h.01M19 12h.01" },
  ];
  return (
    <div className="flex h-full flex-col">
      {/* status bar */}
      <div className="flex items-center justify-between bg-green px-6 pb-2 pt-3 text-xs font-medium text-white">
        <span className="font-mono">6:47</span>
        <span className="flex items-center gap-1"><span>▮▮▮</span><span>4G</span><span>82%</span></span>
      </div>
      <div ref={scroller} className="flex-1 overflow-y-auto">
        {screen === "home" && (
          <Home
            go={setScreen}
            store={store}
            pendingDeliveries={pendingDeliveries}
            confirmReceipt={confirmReceipt}
            rejectDelivery={rejectDelivery}
          />
        )}
        {/* kept mounted so an open bill survives a trip to Add Stock */}
        <div className={screen === "sale" ? "" : "hidden"}><RushSale store={store} go={setScreen} /></div>
        {screen === "stock" && (
          <Stock
            store={store}
            go={setScreen}
            pendingDeliveries={pendingDeliveries}
            deliveries={deliveries}
            confirmReceipt={confirmReceipt}
            rejectDelivery={rejectDelivery}
          />
        )}
        {screen === "addstock" && <AddStock store={store} go={setScreen} />}
        {screen === "payments" && <Payments />}
        {screen === "more"     && <More />}
      </div>
      {/* bottom nav */}
      <nav className="grid grid-cols-5 border-t border-line bg-panel pb-2 pt-1">
        {tabs.map((tb) => {
          const on = screen === tb.id || (tb.id === "stock" && screen === "addstock");
          const primary = tb.id === "sale";
          const showBadge = (tb.badge ?? 0) > 0 && !primary;
          return (
            <button key={tb.id} onClick={() => setScreen(tb.id)} lang={lang} className="relative flex flex-col items-center gap-1 py-1.5">
              <span className={`relative grid place-items-center rounded-xl transition-colors ${primary ? "-mt-5 size-12 bg-green text-white shadow-lg shadow-green/30" : `size-8 ${on ? "text-green" : "text-ink-soft"}`}`}>
                <svg className={primary ? "size-6" : "size-[20px]"} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={tb.icon} /></svg>
                {showBadge && (
                  <span className="absolute -top-1 -right-1 grid size-4.5 place-items-center rounded-full bg-saffron text-[9px] font-bold text-white shadow-sm ring-1 ring-white">
                    {tb.badge}
                  </span>
                )}
              </span>
              <span className={`text-[10px] font-semibold ${on ? "text-green" : "text-ink-soft"}`}>{t(tb.key as any)}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

/* ---------- Home ---------- */
function Home({
  go,
  store,
  pendingDeliveries,
  confirmReceipt,
  rejectDelivery,
}: {
  go: (s: Screen) => void;
  store: StockStore;
  pendingDeliveries: GateDelivery[];
  confirmReceipt: (slipNo: string) => GateDelivery | null;
  rejectDelivery: (slipNo: string) => GateDelivery | null;
}) {
  const { t, lang } = useI18n();
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const handleConfirm = (del: GateDelivery) => {
    store.addInward({
      comm: del.commodityId,
      qty: del.netKg,
      bags: del.bags,
      source: `Gate Pass ${del.slipNo} · ${del.seller} (${del.vehicle})`,
    });
    confirmReceipt(del.slipNo);
    setToastMsg(`${t("stock_credited_toast")} (+${kg(del.netKg)} kg · ${del.bags} bags)`);
    setTimeout(() => setToastMsg(null), 2500);
  };

  const handleReject = (del: GateDelivery) => {
    rejectDelivery(del.slipNo);
    setToastMsg(`${t("status_rejected")}: ${del.slipNo}`);
    setTimeout(() => setToastMsg(null), 2000);
  };

  const stat = (label: string, value: string, tone: string) => {
    const tint: Record<string, string> = { green: "text-green", saffron: "text-saffron", blue: "text-blue", red: "text-red", ink: "text-ink" };
    return (
      <div className="rounded-2xl border border-line bg-panel p-3">
        <div lang={lang} className="text-[11px] font-medium text-ink-soft">{label}</div>
        <div className={`mt-1 font-mono text-lg font-bold ${tint[tone]}`}>{value}</div>
      </div>
    );
  };
  return (
    <div className="bg-green px-4 pb-5 pt-3">
      {/* Toast Notification */}
      {toastMsg && (
        <div lang={lang} className="fixed left-1/2 top-16 z-50 -translate-x-1/2 max-w-[90%] rounded-full bg-ink px-5 py-2.5 text-center text-xs font-bold text-white shadow-2xl ring-1 ring-white/20">
          ✓ {toastMsg}
        </div>
      )}

      <div className="flex items-center justify-between text-white">
        <div lang={lang}>
          <div className="text-xs opacity-80">{t("greet")}</div>
          <div className="text-lg font-bold">{t("traderNm")}</div>
        </div>
        <div className="grid size-10 place-items-center rounded-full bg-white/20 text-sm font-bold">BV</div>
      </div>

      <div className="mt-4 rounded-2xl bg-white/12 p-4 text-white backdrop-blur">
        <div lang={lang} className="text-xs opacity-80">{t("m_saleValue")}</div>
        <div className="font-mono text-3xl font-bold">{money(store.saleValue)}</div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div><div className="font-mono text-sm font-bold">{kg(store.totals.inward)}</div><div lang={lang} className="text-[10px] opacity-80">{t("m_todayInward")} kg</div></div>
          <div><div className="font-mono text-sm font-bold">{kg(store.totals.sold)}</div><div lang={lang} className="text-[10px] opacity-80">{t("m_todaySold")} kg</div></div>
          <div><div className="font-mono text-sm font-bold">{kg(store.totals.remaining)}</div><div lang={lang} className="text-[10px] opacity-80">{t("m_remaining")} kg</div></div>
        </div>
      </div>

      <div className="mt-4 rounded-t-3xl bg-canvas p-4 pb-1 -mx-4">
        <div className="grid grid-cols-2 gap-3">
          {stat(t("m_apmcFee"), money(Math.round(store.saleValue * 0.01)), "saffron")}
          {stat(t("m_commission"), money(Math.round(store.saleValue * 0.05)), "green")}
          {stat(t("m_buyers"), "63", "blue")}
          {stat(t("m_pending"), money(6670), "red")}
        </div>

        {/* Incoming Produce from Gate — Prompt to verify and credit inventory */}
        {pendingDeliveries.length > 0 && (
          <div className="mt-3 mb-2 rounded-2xl border-2 border-green/50 bg-green-soft/60 p-3.5 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="relative flex size-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green opacity-75"></span>
                  <span className="relative inline-flex rounded-full size-2.5 bg-green"></span>
                </span>
                <span lang={lang} className="text-xs font-bold uppercase tracking-wider text-green">
                  {t("trader_inward_title")}
                </span>
              </div>
              <span className="rounded-full bg-green px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
                {pendingDeliveries.length} {t("pending_badge")}
              </span>
            </div>
            <div lang={lang} className="mt-1 text-[11px] text-ink-soft">
              {t("trader_inward_sub")}
            </div>

            <div className="mt-2.5 space-y-2.5">
              {pendingDeliveries.map((del) => {
                const c = commodities.find((x) => x.id === del.commodityId);
                return (
                  <div key={del.slipNo} className="rounded-xl border border-line bg-panel p-3 shadow-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-green-soft text-xl">
                          {c ? commodityIcon(c) : "📦"}
                        </span>
                        <div>
                          <div lang={lang} className="text-sm font-bold text-ink">
                            {c ? c.names[lang] : del.commodityName}
                          </div>
                          <div className="font-mono text-[11px] text-ink-soft">
                            {del.slipNo} · {del.time}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-mono text-base font-bold text-green">
                          +{kg(del.netKg)} kg
                        </div>
                        <div className="font-mono text-[11px] font-medium text-ink-soft">
                          {del.bags} bags
                        </div>
                      </div>
                    </div>

                    <div className="mt-2 flex items-center justify-between rounded-lg bg-canvas border border-line px-2.5 py-1.5 text-[11px] text-ink-soft">
                      <span className="truncate">{del.seller} ({del.vehicle})</span>
                      {del.rate ? (
                        <span className="font-mono font-semibold text-ink shrink-0 ml-2">
                          ₹{del.rate}/{del.rateType || "kg"}
                          {del.totalValue ? ` · ₹${del.totalValue.toLocaleString("en-IN")}` : ""}
                        </span>
                      ) : null}
                    </div>

                    {/* Question & Actions: Did you receive this produce? */}
                    <div className="mt-2.5 pt-2 border-t border-line/60">
                      <div lang={lang} className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-ink">
                        <span className="text-saffron font-bold text-sm">❓</span>
                        <span>{t("did_you_receive")}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          lang={lang}
                          onClick={() => handleConfirm(del)}
                          className="flex items-center justify-center gap-1.5 rounded-xl bg-green py-2 px-3 text-xs font-bold text-white shadow-md shadow-green/20 hover:opacity-95 active:scale-95 transition-transform"
                        >
                          <span>✓</span>
                          <span>{t("btn_confirm_receive")}</span>
                        </button>
                        <button
                          type="button"
                          lang={lang}
                          onClick={() => handleReject(del)}
                          className="flex items-center justify-center gap-1.5 rounded-xl border border-red/40 bg-red-soft/40 py-2 px-3 text-xs font-semibold text-red active:scale-95 transition-transform"
                        >
                          <span>✕</span>
                          <span>{t("btn_not_received")}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Overdue Shop Rent Banner */}
        <div
          onClick={() => go("payments")}
          className="cursor-pointer mt-3 mb-2 rounded-2xl border border-red/40 bg-red-soft/60 p-3.5 text-red transition-transform active:scale-[0.98]"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-xs">
              <span className="grid size-5 place-items-center rounded-full bg-red text-white text-[10px]">!</span>
              <span>Shop A-12 Rent Overdue</span>
            </div>
            <span className="font-mono text-sm font-bold text-red">₹6,500</span>
          </div>
          <div className="mt-1 text-[11px] text-red/80">
            Due 10 Sep · Base ₹6,000 + ₹500 late penalty applied. Tap to pay now ›
          </div>
        </div>

        <div lang={lang} className="mb-2 mt-4 text-sm font-bold">{t("quickActions")}</div>
        <div className="grid grid-cols-2 gap-3 pb-4">
          <button onClick={() => go("addstock")} lang={lang} className="col-span-2 flex items-center gap-3 rounded-2xl border border-saffron/40 bg-saffron-soft p-4 text-left active:scale-[0.98]">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-saffron text-white">
              <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 8l-9-5-9 5v8l9 5 9-5V8zM3 8l9 5 9-5M12 13v8" /></svg>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-bold">{t("stk_add_title")}</span>
              <span className="block text-xs text-ink-soft">{t("stk_add_sub")}</span>
            </span>
            <span className="text-ink-soft">›</span>
          </button>
          <button onClick={() => go("sale")} lang={lang} className="rounded-2xl bg-green p-4 text-left text-white shadow-lg shadow-green/25 active:scale-[0.98]">
            <svg className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M12 5v14M5 12h14" /></svg>
            <div className="mt-2 font-bold">{t("m_sale")}</div>
          </button>
          <button onClick={() => go("stock")} lang={lang} className="rounded-2xl border border-line bg-panel p-4 text-left active:scale-[0.98]">
            <svg className="size-6 text-saffron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M7 12h10M10 18h4" /></svg>
            <div lang={lang} className="mt-2 font-bold">{t("m_stock")}</div>
          </button>
          <button onClick={() => go("payments")} lang={lang} className="rounded-2xl border border-line bg-panel p-4 text-left active:scale-[0.98]">
            <svg className="size-6 text-blue" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 1v22M17 5H9a3 3 0 000 6h6a3 3 0 010 6H7" /></svg>
            <div lang={lang} className="mt-2 font-bold">{t("m_payments")}</div>
          </button>
          <button onClick={() => go("more")} lang={lang} className="rounded-2xl border border-line bg-panel p-4 text-left active:scale-[0.98]">
            <svg className="size-6 text-ink-soft" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h.01M12 12h.01M19 12h.01" /></svg>
            <div lang={lang} className="mt-2 font-bold">{t("m_more")}</div>
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- Rush Sale ---------- */
function RushSale({ store, go }: { store: StockStore; go: (s: Screen) => void }) {
  const { t, lang } = useI18n();
  const [buyer, setBuyer] = useState("");
  const [sel, setSel] = useState(() => commodities.find((c) => c.active && c.fav)!.id);
  const [qty, setQty] = useState("");
  const [rate, setRate] = useState("");
  const [bags, setBags] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [paid, setPaid] = useState(true);
  const [hideTrolley, setHideTrolley] = useState(false);
  const [toast, setToast] = useState(false);
  const [clearedPending, setClearedPending] = useState<Set<string>>(new Set());

  // Stock left for an item once everything already in this bill is taken out of it
  const inBill = useMemo(() => {
    const m = new Map<string, number>();
    for (const l of lines) m.set(l.comm, (m.get(l.comm) ?? 0) + l.qty);
    return m;
  }, [lines]);
  const availableFor = (id: string) => round2(store.balanceOf(id) - (inBill.get(id) ?? 0));
  const available = availableFor(sel);
  const overStock = (Number(qty) || 0) > available;
  const stockWarn = overStock || available <= 0;
  const lastLine = lines[lines.length - 1];
  const canDup = !!lastLine && lastLine.qty <= availableFor(lastLine.comm);

  const recentIds = useMemo(() => lines.map((l) => l.comm).reverse(), [lines]);

  const addLine = () => {
    const q = Number(qty), r = Number(rate);
    if (!q || !r || overStock) return;
    setLines((ls) => [...ls, { id: Date.now(), comm: sel, qty: q, rate: r, bags: Number(bags) || 1 }]);
    setQty(""); setRate(""); setBags("");
  };
  const dupLast = () => {
    if (lastLine && canDup) setLines((ls) => [...ls, { ...lastLine, id: Date.now() }]);
  };
  const del = (id: number) => setLines((ls) => ls.filter((l) => l.id !== id));

  const subtotal = useMemo(() => lines.reduce((s, l) => s + l.qty * l.rate, 0), [lines]);
  const totalBags = useMemo(() => lines.reduce((s, l) => s + l.bags, 0), [lines]);
  const hamal = totalBags * 3;
  const trolley = totalBags * 5;
  const apmc = Math.round(subtotal * 0.01 * 100) / 100;
  const comm = Math.round(subtotal * 0.05);

  const selectedBuyer = buyers.find((b) => b.name[lang] === buyer);
  const pendingDue = selectedBuyer && !clearedPending.has(selectedBuyer.id) ? selectedBuyer.outstanding : 0;

  // Hamal, trolley, APMC fee and commission are the trader's own cost/earning — the buyer only
  // pays for the goods (subtotal) plus any pending dues carried over from before.
  const buyerPays = subtotal + pendingDue;

  const suggestRate = commodities.find((c) => c.id === sel)!.modal;

  return (
    <div className="px-4 py-4">
      <div lang={lang} className="mb-3 flex items-center gap-2 text-base font-bold">
        <span className="grid size-7 place-items-center rounded-lg bg-saffron-soft text-saffron">⚡</span>
        {t("rush_title")}
      </div>

      {/* buyer */}
      <label lang={lang} className="text-xs font-semibold text-ink-soft">{t("buyer")}</label>
      <input lang={lang} value={buyer} onChange={(e) => setBuyer(e.target.value)} placeholder={t("buyerPh")}
        className="mt-1 w-full rounded-xl border border-line bg-panel px-3 py-3 text-sm outline-none focus:border-green" />
      <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
        {buyers.map((b) => (
          <button key={b.id} lang={lang} onClick={() => setBuyer(b.name[lang])}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${buyer === b.name[lang] ? "border-green bg-green-soft text-green" : "border-line bg-panel text-ink-soft"}`}>
            {b.name[lang]}
          </button>
        ))}
      </div>

      {pendingDue > 0 && (
        <div className="mt-2 flex items-center justify-between rounded-xl border border-saffron/30 bg-saffron-soft px-3 py-2.5">
          <span lang={lang} className="text-xs font-semibold text-saffron">⚠ {t("previousPending")}</span>
          <span className="font-mono text-sm font-bold text-saffron">{money(pendingDue)}</span>
        </div>
      )}

      {/* commodity picker */}
      <CommodityPicker sel={sel} recentIds={recentIds} stockOf={availableFor} flagEmpty
        onPick={(c) => { setSel(c.id); setRate(String(c.modal)); }} />

      {/* bags + qty + rate */}
      <div className="mt-3 grid grid-cols-3 gap-3">
        <div className="flex flex-col">
          <label lang={lang} className="mb-1.5 text-[11px] font-semibold text-ink-soft">{t("bagsCol")}</label>
          <input inputMode="numeric" value={bags} onChange={(e) => setBags(e.target.value)} placeholder="1"
            className="flex-1 w-full rounded-2xl border border-line bg-panel px-2 py-4 text-center font-mono text-2xl font-bold outline-none focus:border-green" />
        </div>
        <div className="flex flex-col">
          <label lang={lang} className="mb-1.5 text-[11px] font-semibold text-ink-soft">{t("qtyKg")}</label>
          <input inputMode="decimal" value={qty} onChange={(e) => setQty(e.target.value)} placeholder="0"
            className="flex-1 w-full rounded-2xl border-2 border-green/40 bg-green-soft/30 px-2 py-4 text-center font-mono text-2xl font-bold text-green outline-none focus:border-green" />
        </div>
        <div className="flex flex-col">
          <label lang={lang} className="mb-1.5 text-[11px] font-semibold text-ink-soft">{t("ratePerKg")}</label>
          <input inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} placeholder={String(suggestRate)}
            className="flex-1 w-full rounded-2xl border border-line bg-panel px-2 py-4 text-center font-mono text-2xl font-bold outline-none focus:border-green" />
        </div>
      </div>

      {/* live stock for the picked item, net of what's already in this bill */}
      <div className={`mt-2 flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${stockWarn ? "border-red/40 bg-red-soft text-red" : "border-line bg-panel text-ink-soft"}`}>
        <span lang={lang} className="font-semibold">
          {overStock
            ? `${t("stk_exceeds")} · ${t("stk_only")} ${kg(available)} kg ${t("stk_left")}`
            : <>{t("stk_available")}: <span className="font-mono font-bold">{kg(available)} kg</span></>}
        </span>
        {stockWarn && (
          <button lang={lang} onClick={() => go("addstock")} className="shrink-0 font-bold underline">{t("stk_goto_add")}</button>
        )}
      </div>
      {/* quick-add qty — full width row */}
      <div className="mt-2.5 rounded-2xl border border-line bg-panel p-2">
        <div lang={lang} className="mb-1.5 text-center text-[10px] font-semibold uppercase tracking-wide text-ink-soft">{t("qtyKg")} — quick add</div>
        <div className="grid grid-cols-5 gap-1.5">
          {[10, 15, 20, 50, 100].map((n) => (
            <button key={n} onClick={() => setQty((prev) => String((Number(prev) || 0) + n))}
              className="rounded-xl border border-green/40 bg-green-soft py-2.5 text-sm font-bold text-green active:bg-green active:text-white active:border-green">
              +{n}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button onClick={addLine} disabled={overStock} lang={lang} className="rounded-xl bg-green py-3 text-sm font-bold text-white disabled:opacity-40 active:scale-[0.98]">+ {t("addLine")}</button>
        <button onClick={dupLast} disabled={!canDup} lang={lang} className="rounded-xl border border-line bg-panel py-3 text-sm font-bold text-ink-soft disabled:opacity-40 active:scale-[0.98]">⟳ {t("dupLast")}</button>
      </div>

      {/* lines */}
      <div className="mb-1.5 mt-4 flex items-center justify-between">
        <div lang={lang} className="text-xs font-semibold text-ink-soft">{t("lineItems")}</div>
        {lines.length > 0 && <div className="rounded-full bg-green-soft px-2 py-0.5 text-[10px] font-bold text-green">{lines.length}</div>}
      </div>
      <div className="max-h-[calc(6*3.5rem)] overflow-y-auto space-y-1.5 pr-0.5">
        {lines.length === 0 && <div lang={lang} className="rounded-xl border border-dashed border-line py-6 text-center text-xs text-ink-soft">{t("noLines")}</div>}
        {lines.map((l) => {
          const c = commodities.find((x) => x.id === l.comm)!;
          return (
            <div key={l.id} className="flex items-center gap-2 rounded-xl border border-line bg-panel px-3 py-2.5">
              <div className="flex-1">
                <div lang={lang} className="text-sm font-semibold">{c.names[lang]}</div>
                <div lang={lang} className="font-mono text-xs text-ink-soft">{l.bags} {t("bagsCol")} · {l.qty} kg × ₹{l.rate}</div>
              </div>
              <div className="font-mono text-sm font-bold">{money(l.qty * l.rate)}</div>
              <button onClick={() => del(l.id)} className="grid size-6 place-items-center rounded-md text-red hover:bg-red-soft">✕</button>
            </div>
          );
        })}
      </div>

      {/* totals */}
      {lines.length > 0 && (
        <div className="mt-4 rounded-2xl border border-line bg-panel p-4">
          <Ln k={t("subtotal")} v={money(subtotal)} lang={lang} />
          {pendingDue > 0 && <Ln k={t("previousPending")} v={money(pendingDue)} lang={lang} />}
          <div className="my-2 border-t border-dashed border-line" />
          <div className="flex items-center justify-between">
            <span lang={lang} className="text-sm font-bold">{t("grandTotal")}</span>
            <span className="font-mono text-2xl font-bold text-green">{money(buyerPays)}</span>
          </div>

          <div className="mt-4 rounded-xl bg-canvas p-3">
            <div lang={lang} className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-ink-soft">{t("traderCostNote")}</div>
            <Ln k={`${t("hamal")} · ${totalBags} × ₹3`} v={money(hamal)} lang={lang} muted />
            {!hideTrolley && <Ln k={`${t("trolley")} · ${totalBags} × ₹5`} v={money(trolley)} lang={lang} muted />}
            <Ln k={t("apmc1")} v={money(apmc)} lang={lang} muted />
            <Ln k={t("comm5")} v={money(comm)} lang={lang} muted />
          </div>

          <label lang={lang} className="mt-3 flex items-center gap-2 text-xs text-ink-soft">
            <input type="checkbox" checked={hideTrolley} onChange={(e) => setHideTrolley(e.target.checked)} className="accent-green" />
            {t("hideTrolley")}
          </label>

          <div className="mt-3 flex gap-2">
            {[["paid", true], ["unpaid", false]].map(([k, val]) => (
              <button key={String(k)} lang={lang} onClick={() => setPaid(val as boolean)}
                className={`flex-1 rounded-xl border py-2.5 text-sm font-bold transition-colors ${paid === val ? (val ? "border-green bg-green-soft text-green" : "border-saffron bg-saffron-soft text-saffron") : "border-line text-ink-soft"}`}>
                {t(k as any)}
              </button>
            ))}
          </div>

          <button lang={lang} onClick={() => {
              store.recordSale(lines, buyer.trim());
              setToast(true);
              setTimeout(() => setToast(false), 1600);
              setLines([]);
              if (selectedBuyer && pendingDue > 0) setClearedPending((prev) => new Set(prev).add(selectedBuyer.id));
            }}
            className="mt-3 w-full rounded-xl bg-ink py-3.5 text-base font-bold text-white active:scale-[0.98]">
            {t("saveBill")} · {money(buyerPays)}
          </button>
        </div>
      )}

      {toast && (
        <div lang={lang} className="fixed left-1/2 top-24 z-50 -translate-x-1/2 rounded-full bg-green px-5 py-2.5 text-sm font-bold text-white shadow-xl">
          ✓ {t("saved")} · {t("stk_updated")}
        </div>
      )}
    </div>
  );
}

function Ln({ k, v, lang, muted }: { k: string; v: string; lang: string; muted?: boolean }) {
  return (
    <div className="flex items-center justify-between py-0.5 text-sm">
      <span lang={lang} className={muted ? "text-ink-soft" : ""}>{k}</span>
      <span className={`font-mono ${muted ? "text-ink-soft" : "font-medium"}`}>{v}</span>
    </div>
  );
}

/* ---------- Stock ---------- */
function Stock({
  store,
  go,
  pendingDeliveries = [],
  deliveries = [],
  confirmReceipt,
  rejectDelivery,
}: {
  store: StockStore;
  go: (s: Screen) => void;
  pendingDeliveries?: GateDelivery[];
  deliveries?: GateDelivery[];
  confirmReceipt?: (slipNo: string) => GateDelivery | null;
  rejectDelivery?: (slipNo: string) => GateDelivery | null;
}) {
  const { t, lang } = useI18n();
  const [stockTab, setStockTab] = useState<"balances" | "gate">("balances");
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const activity = store.movements.filter((m) => m.manual).reverse().slice(0, 12);

  const handleConfirm = (del: GateDelivery) => {
    store.addInward({
      comm: del.commodityId,
      qty: del.netKg,
      bags: del.bags,
      source: `Gate Pass ${del.slipNo} · ${del.seller} (${del.vehicle})`,
    });
    confirmReceipt?.(del.slipNo);
    setToastMsg(`${t("stock_credited_toast")} (+${kg(del.netKg)} kg)`);
    setTimeout(() => setToastMsg(null), 2500);
  };

  const handleReject = (del: GateDelivery) => {
    rejectDelivery?.(del.slipNo);
    setToastMsg(`${t("status_rejected")}: ${del.slipNo}`);
    setTimeout(() => setToastMsg(null), 2000);
  };

  return (
    <div className="px-4 py-4">
      {/* Toast Notification */}
      {toastMsg && (
        <div lang={lang} className="fixed left-1/2 top-16 z-50 -translate-x-1/2 max-w-[90%] rounded-full bg-ink px-5 py-2.5 text-center text-xs font-bold text-white shadow-2xl ring-1 ring-white/20">
          ✓ {toastMsg}
        </div>
      )}

      <div className="mb-3 flex items-center justify-between">
        <div lang={lang} className="text-base font-bold">{t("stock_title")}</div>
        <button lang={lang} onClick={() => go("addstock")} className="rounded-xl bg-green px-3 py-2 text-xs font-bold text-white active:scale-95">{t("stk_add_btn")}</button>
      </div>

      {/* Sub tabs: Stock Balances vs Gate Deliveries */}
      <div className="mb-3 grid grid-cols-2 gap-2 rounded-xl border border-line bg-canvas p-1">
        <button
          type="button"
          onClick={() => setStockTab("balances")}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-colors ${
            stockTab === "balances" ? "bg-panel text-ink shadow-xs" : "text-ink-soft hover:text-ink"
          }`}
        >
          <span>📦</span>
          <span>{t("m_stock")}</span>
        </button>
        <button
          type="button"
          onClick={() => setStockTab("gate")}
          className={`relative flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-colors ${
            stockTab === "gate" ? "bg-panel text-green shadow-xs" : "text-ink-soft hover:text-ink"
          }`}
        >
          <span>🚪</span>
          <span>{t("tab_gate_inwards")}</span>
          {pendingDeliveries.length > 0 && (
            <span className="grid size-4 place-items-center rounded-full bg-saffron text-[9px] font-bold text-white">
              {pendingDeliveries.length}
            </span>
          )}
        </button>
      </div>

      {stockTab === "gate" ? (
        <div className="space-y-3">
          {/* Gate Deliveries Tab */}
          <div className="flex items-center justify-between">
            <div lang={lang} className="text-xs font-bold text-ink-soft uppercase tracking-wide">
              {t("tab_gate_inwards")} ({deliveries.length})
            </div>
            {pendingDeliveries.length > 0 && (
              <span className="rounded-full bg-saffron-soft px-2 py-0.5 text-[10px] font-bold text-saffron">
                {pendingDeliveries.length} {t("pending_badge")}
              </span>
            )}
          </div>

          {deliveries.length === 0 ? (
            <div lang={lang} className="rounded-xl border border-dashed border-line py-8 text-center text-xs text-ink-soft">
              No gate arrivals recorded yet.
            </div>
          ) : (
            deliveries.map((del) => {
              const c = commodities.find((x) => x.id === del.commodityId);
              const isPending = del.status === "pending";
              const isReceived = del.status === "received";
              const isRejected = del.status === "rejected";

              return (
                <div key={del.slipNo} className={`rounded-2xl border p-3.5 transition-all ${isPending ? "border-green/60 bg-green-soft/40 shadow-xs" : "border-line bg-panel"}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-green-soft text-xl">
                        {c ? commodityIcon(c) : "📦"}
                      </span>
                      <div>
                        <div lang={lang} className="font-bold text-sm text-ink">
                          {c ? c.names[lang] : del.commodityName}
                        </div>
                        <div className="font-mono text-[11px] text-ink-soft">
                          {del.slipNo} · {del.time} · {del.date}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono text-base font-bold text-green">
                        +{kg(del.netKg)} kg
                      </div>
                      <div className="font-mono text-[11px] text-ink-soft">
                        {del.bags} bags
                      </div>
                    </div>
                  </div>

                  <div className="mt-2 flex items-center justify-between rounded-lg bg-canvas border border-line px-2.5 py-1.5 text-[11px] text-ink-soft">
                    <span className="truncate">{del.seller} ({del.vehicle})</span>
                    {del.rate ? (
                      <span className="font-mono font-semibold text-ink shrink-0 ml-2">
                        ₹{del.rate}/{del.rateType || "kg"}
                        {del.totalValue ? ` · ₹${del.totalValue.toLocaleString("en-IN")}` : ""}
                      </span>
                    ) : null}
                  </div>

                  {/* Status Badge & Actions */}
                  <div className="mt-2.5 pt-2 border-t border-line/60">
                    {isPending ? (
                      <div>
                        <div lang={lang} className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-ink">
                          <span className="text-saffron font-bold">❓</span>
                          <span>{t("did_you_receive")}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            lang={lang}
                            onClick={() => handleConfirm(del)}
                            className="flex items-center justify-center gap-1.5 rounded-xl bg-green py-2 px-3 text-xs font-bold text-white shadow-sm hover:opacity-95 active:scale-95 transition-transform"
                          >
                            <span>✓</span>
                            <span>{t("btn_confirm_receive")}</span>
                          </button>
                          <button
                            type="button"
                            lang={lang}
                            onClick={() => handleReject(del)}
                            className="flex items-center justify-center gap-1.5 rounded-xl border border-red/40 bg-red-soft/40 py-2 px-3 text-xs font-semibold text-red active:scale-95 transition-transform"
                          >
                            <span>✕</span>
                            <span>{t("btn_not_received")}</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between text-xs">
                        {isReceived ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-green-soft px-2.5 py-1 text-[11px] font-bold text-green">
                            ✓ {t("status_received_credited")} ({del.receivedAt || del.time})
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-soft px-2.5 py-1 text-[11px] font-bold text-red">
                            ✕ {t("status_rejected")}
                          </span>
                        )}
                        <span className="text-[10px] text-ink-soft">WB: ₹{del.charge}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        <>
          {store.rows.length === 0 && (
            <div lang={lang} className="rounded-xl border border-dashed border-line py-8 text-center text-xs text-ink-soft">{t("stk_empty")}</div>
          )}
          <div className="space-y-2.5">
            {store.rows.map((s) => {
              const c = commodities.find((x) => x.id === s.c)!;
              const pct = s.inward > 0 ? Math.min(100, Math.round((s.sold / s.inward) * 100)) : 0;
              const out = s.bal <= 0;
              const low = !out && s.bal / s.inward <= 0.15;
              return (
                <div key={s.c} className="rounded-2xl border border-line bg-panel p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span lang={lang} className="font-semibold">{c.names[lang]}</span>
                      {(out || low) && (
                        <span lang={lang} className={`ml-2 rounded-full px-2 py-0.5 text-[10px] font-bold ${out ? "bg-red-soft text-red" : "bg-saffron-soft text-saffron"}`}>
                          {out ? t("stk_out") : t("stk_low")}
                        </span>
                      )}
                    </div>
                    <div className="shrink-0 text-right">
                      <div lang={lang} className="text-[10px] text-ink-soft">{t("stk_available")}</div>
                      <div className={`font-mono text-base font-bold ${out ? "text-red" : "text-green"}`}>{kg(s.bal)} kg</div>
                    </div>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-line">
                    <div className="h-full rounded-full bg-green" style={{ width: `${pct}%` }} />
                  </div>
                  <div lang={lang} className="mt-1.5 flex justify-between font-mono text-xs text-ink-soft">
                    <span>{t("m_todayInward")} {kg(s.inward)}</span>
                    <span>{t("m_todaySold")} {kg(s.sold)} ({pct}%)</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div lang={lang} className="mb-1.5 mt-5 text-xs font-semibold text-ink-soft">{t("stk_movements")}</div>
          {activity.length === 0 ? (
            <div lang={lang} className="rounded-xl border border-dashed border-line py-6 text-center text-xs text-ink-soft">{t("stk_no_movements")}</div>
          ) : (
            <div className="space-y-1.5">
              {activity.map((m) => {
                const c = commodities.find((x) => x.id === m.comm)!;
                const isIn = m.type === "in";
                return (
                  <div key={m.id} className="flex items-center gap-2 rounded-xl border border-line bg-panel px-3 py-2.5">
                    <span className={`grid size-7 shrink-0 place-items-center rounded-lg text-sm ${isIn ? "bg-green-soft" : "bg-saffron-soft"}`}>{commodityIcon(c)}</span>
                    <div className="min-w-0 flex-1">
                      <div lang={lang} className="truncate text-sm font-semibold">{c.names[lang]}</div>
                      <div lang={lang} className="truncate text-[11px] text-ink-soft">{[m.time, m.note || (isIn ? "" : t("stk_walkin"))].filter(Boolean).join(" · ")}</div>
                    </div>
                    <div className={`font-mono text-sm font-bold ${isIn ? "text-green" : "text-saffron"}`}>{isIn ? "+" : "−"}{kg(m.qty)} kg</div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}

/* ---------- Add daily stock ---------- */
function AddStock({ store, go }: { store: StockStore; go: (s: Screen) => void }) {
  const { t, lang } = useI18n();
  const [sel, setSel] = useState(() => commodities.find((c) => c.active && c.fav)!.id);
  const [qty, setQty] = useState("");
  const [bags, setBags] = useState("");
  const [source, setSource] = useState("");
  const [toast, setToast] = useState(false);

  const c = commodities.find((x) => x.id === sel)!;
  const q = Number(qty);
  const added = store.movements.filter((m) => m.manual && m.type === "in").reverse();
  const addedTotal = round2(added.reduce((s, m) => s + m.qty, 0));
  const farmers = useMemo(() => [...new Set(stockBought.map((r) => r.farmer))], []);
  const today = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

  const add = () => {
    if (!(q > 0)) return;
    store.addInward({ comm: sel, qty: q, bags: Number(bags) || 0, source: source.trim() });
    setQty(""); setBags(""); setSource("");
    setToast(true);
    setTimeout(() => setToast(false), 1600);
  };

  return (
    <div className="px-4 py-4">
      <div className="mb-1 flex items-center gap-2">
        <button onClick={() => go("stock")} aria-label="Back" className="grid size-8 place-items-center rounded-lg border border-line bg-panel text-lg leading-none text-ink-soft active:scale-95">‹</button>
        <div className="flex-1">
          <div lang={lang} className="text-base font-bold">{t("stk_add_title")}</div>
          <div className="font-mono text-[11px] text-ink-soft">{today}</div>
        </div>
      </div>

      <CommodityPicker sel={sel} recentIds={added.map((m) => m.comm)} stockOf={store.balanceOf} onPick={(x) => setSel(x.id)} />

      <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-green/30 bg-green-soft px-3 py-2.5">
        <span lang={lang} className="text-sm font-semibold">{commodityIcon(c)} {c.names[lang]}</span>
        <span lang={lang} className="shrink-0 text-xs text-ink-soft">{t("stk_current")}: <span className="font-mono font-bold text-ink">{kg(store.balanceOf(sel))} kg</span></span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <div className="flex flex-col">
          <label lang={lang} className="mb-1.5 text-[11px] font-semibold text-ink-soft">{t("bagsCol")}</label>
          <input inputMode="numeric" value={bags} onChange={(e) => setBags(e.target.value)} placeholder="0"
            className="w-full rounded-2xl border border-line bg-panel px-2 py-4 text-center font-mono text-2xl font-bold outline-none focus:border-green" />
        </div>
        <div className="flex flex-col">
          <label lang={lang} className="mb-1.5 text-[11px] font-semibold text-ink-soft">{t("qtyKg")}</label>
          <input inputMode="decimal" value={qty} onChange={(e) => setQty(e.target.value)} placeholder="0"
            className="w-full rounded-2xl border-2 border-green/40 bg-green-soft/30 px-2 py-4 text-center font-mono text-2xl font-bold text-green outline-none focus:border-green" />
        </div>
      </div>

      <div className="mt-2.5 rounded-2xl border border-line bg-panel p-2">
        <div lang={lang} className="mb-1.5 text-center text-[10px] font-semibold uppercase tracking-wide text-ink-soft">{t("qtyKg")} — quick add</div>
        <div className="grid grid-cols-5 gap-1.5">
          {[50, 100, 250, 500, 1000].map((n) => (
            <button key={n} onClick={() => setQty((prev) => String((Number(prev) || 0) + n))}
              className="rounded-xl border border-green/40 bg-green-soft py-2.5 text-sm font-bold text-green active:bg-green active:text-white active:border-green">
              +{n}
            </button>
          ))}
        </div>
      </div>

      <label lang={lang} className="mt-3 block text-xs font-semibold text-ink-soft">{t("stk_source")}</label>
      <input lang={lang} value={source} onChange={(e) => setSource(e.target.value)} placeholder={t("stk_source_ph")}
        className="mt-1 w-full rounded-xl border border-line bg-panel px-3 py-3 text-sm outline-none focus:border-green" />
      <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
        {farmers.map((f) => (
          <button key={f} onClick={() => setSource(f)}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${source === f ? "border-green bg-green-soft text-green" : "border-line bg-panel text-ink-soft"}`}>
            {f}
          </button>
        ))}
      </div>

      <button lang={lang} onClick={add} disabled={!(q > 0)}
        className="mt-3 w-full rounded-xl bg-green py-3.5 text-base font-bold text-white active:scale-[0.98] disabled:opacity-40">
        + {t("stk_add_to")}{q > 0 ? ` · ${kg(q)} kg` : ""}
      </button>

      <div className="mb-1.5 mt-5 flex items-center justify-between">
        <div lang={lang} className="text-xs font-semibold text-ink-soft">{t("stk_added_today")}</div>
        {added.length > 0 && <div className="font-mono text-xs font-bold text-green">{kg(addedTotal)} kg</div>}
      </div>
      {added.length === 0 ? (
        <div lang={lang} className="rounded-xl border border-dashed border-line py-6 text-center text-xs text-ink-soft">{t("stk_none_added")}</div>
      ) : (
        <div className="space-y-1.5">
          {added.map((m) => {
            const cm = commodities.find((x) => x.id === m.comm)!;
            const removable = store.canRemove(m);
            const detail = [m.bags ? `${m.bags} ${t("bagsCol")}` : "", m.note, m.time].filter(Boolean).join(" · ");
            return (
              <div key={m.id} className="flex items-center gap-2 rounded-xl border border-line bg-panel px-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <div lang={lang} className="truncate text-sm font-semibold">{cm.names[lang]}</div>
                  <div lang={lang} className="truncate font-mono text-[11px] text-ink-soft">{detail}</div>
                  {!removable && <div lang={lang} className="text-[10px] font-semibold text-saffron">{t("stk_cant_remove")}</div>}
                </div>
                <div className="font-mono text-sm font-bold text-green">+{kg(m.qty)} kg</div>
                <button onClick={() => store.removeInward(m.id)} disabled={!removable} aria-label="Remove"
                  className="grid size-6 place-items-center rounded-md text-red hover:bg-red-soft disabled:opacity-30 disabled:hover:bg-transparent">✕</button>
              </div>
            );
          })}
        </div>
      )}

      {toast && (
        <div lang={lang} className="fixed left-1/2 top-24 z-50 -translate-x-1/2 rounded-full bg-green px-5 py-2.5 text-sm font-bold text-white shadow-xl">
          ✓ {t("stk_added")}
        </div>
      )}
    </div>
  );
}

/* ---------- Payments ---------- */

type PayTab = "bought" | "sold" | "commission" | "rent";

const stockBought = [
  { id: 1, farmer: "Ramesh Patel",  commodity: "c1", date: "09 Sep", bags: 40, qty: 2000, rate: 18, paid: false },
  { id: 2, farmer: "Suresh Yadav",  commodity: "c4", date: "09 Sep", bags: 16, qty:  800, rate: 28, paid: true  },
  { id: 3, farmer: "Bhupat Rathod", commodity: "c1", date: "08 Sep", bags: 30, qty: 1500, rate: 17, paid: false },
];

const stockSold = buyers.map((b, i) => ({
  id: b.id,
  buyer: b.name,
  commodity: ["c1", "c2", "c4", "c1", "c3"][i] ?? "c1",
  date: b.last.split(" ")[2] ?? "08 Sep",
  amount: b.outstanding > 0 ? b.outstanding + 4000 : 3200 + i * 500,
  received: b.outstanding === 0,
}));

function Payments() {
  const { t, lang } = useI18n();
  const [tab, setTab] = useState<PayTab>("bought");
  const [boughtState, setBoughtState] = useState(stockBought);
  const [soldState,   setSoldState]   = useState(stockSold);
  const [apmcPaid, setApmcPaid]       = useState(0);
  const [showPayApmc, setShowPayApmc] = useState(false);

  // Shop Rent & Vera Tax state for Trader t1 (Shop A-12)
  const [rentBillState, setRentBillState] = useState<RentBill>(() => {
    return initialRentBills.find((b) => b.traderId === "t1" && b.month === "2026-09") || initialRentBills[0];
  });
  const [traderVeraList, setTraderVeraList] = useState<VeraTraderShare[]>(() => {
    return initialVeraShares.filter((s) => s.traderId === "t1");
  });
  const [showPayRent, setShowPayRent] = useState(false);
  const [showPayVera, setShowPayVera] = useState<VeraTraderShare | null>(null);
  const [selectedReceipt, setSelectedReceipt] = useState<{
    receiptNo: string;
    title: string;
    date: string;
    amount: number;
    mode: string;
  } | null>(null);

  const totalBought    = boughtState.reduce((s, r) => s + r.qty * r.rate, 0);
  const paidBought     = boughtState.filter((r) => r.paid).reduce((s, r) => s + r.qty * r.rate, 0);
  const dueBought      = totalBought - paidBought;

  const totalSold      = soldState.reduce((s, r) => s + r.amount, 0);
  const receivedSold   = soldState.filter((r) => r.received).reduce((s, r) => s + r.amount, 0);
  const pendingSold    = totalSold - receivedSold;

  const commissionEarned = Math.round(totalSold * 0.05);
  const apmcFee          = Math.round(totalSold * 0.01);
  const apmcDue          = Math.max(0, apmcFee - apmcPaid);
  const netCommission    = commissionEarned - apmcFee;
  const cycle             = currentFeeCycle();

  const rentDueAmount = rentBillState.status === "paid" ? 0 : rentBillState.totalPayable;
  const veraDueAmount = traderVeraList.filter((s) => s.status !== "paid").reduce((acc, s) => acc + s.shareAmount, 0);

  const tabs: { id: PayTab; label: string; icon: string; alert?: boolean }[] = [
    { id: "bought",     label: t("pay_bought"),     icon: "M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 7a4 4 0 100-8 4 4 0 000 8z" },
    { id: "sold",       label: t("pay_sold"),        icon: "M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 7a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" },
    { id: "commission", label: t("pay_commission"),  icon: "M12 1v22M17 5H9a3 3 0 000 6h6a3 3 0 010 6H7" },
    { id: "rent",       label: t("m_rent"),          icon: "M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4", alert: rentBillState.status === "overdue" },
  ];

  return (
    <div className="flex h-full flex-col">
      {/* header */}
      <div className="bg-green px-4 pb-4 pt-3 text-white">
        <div lang={lang} className="mb-3 text-sm font-bold">{t("pay_summary")}</div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <button onClick={() => apmcDue > 0 && setShowPayApmc(true)} disabled={apmcDue <= 0}
            className="rounded-xl bg-white/15 p-2.5 transition-transform active:scale-95">
            <div lang={lang} className="text-[10px] opacity-80">{t("pay_apmc")}</div>
            <div className="font-mono text-sm font-bold">{money(apmcDue)}</div>
            {apmcDue > 0
              ? <div lang={lang} className="mt-0.5 text-[9px] font-bold text-yellow-200">{t("tapToPay")} ›</div>
              : <div lang={lang} className="mt-0.5 text-[9px] font-bold text-green-200">✓ {t("pay_status_paid")}</div>}
          </button>

          <button onClick={() => setTab("rent")}
            className="rounded-xl bg-white/15 p-2.5 transition-transform active:scale-95">
            <div lang={lang} className="text-[10px] opacity-80">Rent & Vera</div>
            <div className={`font-mono text-sm font-bold ${rentDueAmount > 0 ? "text-yellow-200" : "text-white"}`}>
              {money(rentDueAmount + veraDueAmount)}
            </div>
            {rentDueAmount > 0
              ? <div className="mt-0.5 text-[9px] font-bold text-red-200">Overdue ›</div>
              : <div className="mt-0.5 text-[9px] font-bold text-green-200">Up to date ✓</div>}
          </button>

          <div className="rounded-xl bg-white/15 p-2.5">
            <div lang={lang} className="text-[10px] opacity-80">Due to Farmers</div>
            <div className="font-mono text-sm font-bold text-red-200">{money(dueBought)}</div>
          </div>
        </div>
      </div>

      {/* sub-tabs */}
      <div className="flex border-b border-line bg-panel overflow-x-auto">
        {tabs.map((tb) => (
          <button key={tb.id} onClick={() => setTab(tb.id)} lang={lang}
            className={`relative flex-1 py-2.5 px-2 text-[11px] font-semibold transition-colors whitespace-nowrap ${tab === tb.id ? "border-b-2 border-green text-green" : "text-ink-soft"}`}>
            {tb.label}
            {tb.alert && (
              <span className="ml-1 inline-block size-1.5 rounded-full bg-red align-middle" />
            )}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2.5">
        {/* Stock Bought — payable to farmers */}
        {tab === "bought" && (
          <>
            <div className="mb-1 flex justify-between text-xs text-ink-soft">
              <span lang={lang}>{t("pay_bought")}</span>
              <span className="font-mono font-semibold text-red-600">Due {money(dueBought)}</span>
            </div>
            {boughtState.map((r) => {
              const c   = commodities.find((x) => x.id === r.commodity)!;
              const amt = r.qty * r.rate;
              return (
                <div key={r.id} className={`rounded-2xl border p-3.5 ${r.paid ? "border-green/30 bg-green-soft/40" : "border-line bg-panel"}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div lang={lang} className="text-sm font-semibold">{r.farmer}</div>
                      <div lang={lang} className="mt-0.5 text-xs text-ink-soft">{c.names[lang]} · {r.bags} bags · {r.qty} kg @ ₹{r.rate}</div>
                      <div className="mt-0.5 font-mono text-xs text-ink-soft">{r.date}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono text-base font-bold">{money(amt)}</div>
                      {r.paid
                        ? <span lang={lang} className="text-xs font-semibold text-green">{t("pay_status_paid")} ✓</span>
                        : <button lang={lang} onClick={() => setBoughtState((prev) => prev.map((x) => x.id === r.id ? { ...x, paid: true } : x))}
                            className="mt-1 rounded-lg bg-green px-2.5 py-1 text-xs font-semibold text-white active:scale-95">
                            {t("pay_mark_paid")}
                          </button>
                      }
                    </div>
                  </div>
                </div>
              );
            })}
          </>
        )}

        {/* Stock Sold — receivable from buyers */}
        {tab === "sold" && (
          <>
            <div className="mb-1 flex justify-between text-xs text-ink-soft">
              <span lang={lang}>{t("pay_sold")}</span>
              <span className="font-mono font-semibold text-saffron">Pending {money(pendingSold)}</span>
            </div>
            {soldState.map((r) => {
              const c = commodities.find((x) => x.id === r.commodity)!;
              return (
                <div key={r.id} className={`rounded-2xl border p-3.5 ${r.received ? "border-green/30 bg-green-soft/40" : "border-line bg-panel"}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div lang={lang} className="text-sm font-semibold">{r.buyer[lang]}</div>
                      <div lang={lang} className="mt-0.5 text-xs text-ink-soft">{c.names[lang]}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono text-base font-bold">{money(r.amount)}</div>
                      {r.received
                        ? <span lang={lang} className="text-xs font-semibold text-green">{t("pay_status_paid")} ✓</span>
                        : <button lang={lang} onClick={() => setSoldState((prev) => prev.map((x) => x.id === r.id ? { ...x, received: true } : x))}
                            className="mt-1 rounded-lg border border-green px-2.5 py-1 text-xs font-semibold text-green active:scale-95">
                            {t("pay_mark_paid")}
                          </button>
                      }
                    </div>
                  </div>
                </div>
              );
            })}
          </>
        )}

        {/* Commission summary */}
        {tab === "commission" && (
          <>
            <div className="rounded-2xl bg-green p-4 text-white">
              <div lang={lang} className="text-xs opacity-80">{t("pay_net")}</div>
              <div className="font-mono text-3xl font-bold">{money(netCommission)}</div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between rounded-2xl border border-line bg-panel px-4 py-3">
                <span lang={lang} className="text-sm text-ink-soft">{t("pay_sold")}</span>
                <span className="font-mono text-sm text-ink">{money(totalSold)}</span>
              </div>
              <div className="flex items-center justify-between rounded-2xl border border-line bg-panel px-4 py-3">
                <span lang={lang} className="text-sm text-ink-soft">Commission @ 5%</span>
                <span className="font-mono text-sm text-green">{money(commissionEarned)}</span>
              </div>

              <div className="rounded-2xl border border-line bg-panel px-4 py-3">
                <div className="flex items-center justify-between">
                  <span lang={lang} className="text-sm text-ink-soft">{t("pay_apmc")}</span>
                  <span className="font-mono text-sm text-red-500">- {money(apmcFee)}</span>
                </div>
                <div lang={lang} className="mt-1 text-[11px] text-ink-soft">
                  {cycle.label} · {cycle.dueToday
                    ? <span className="font-semibold text-red-500">{t("dueToday")}</span>
                    : <>{t("dueBy")} {cycle.dueLabel}</>}
                </div>
                <div className="mt-2.5 flex items-center justify-between border-t border-dashed border-line pt-2.5">
                  {apmcDue > 0 ? (
                    <>
                      <span lang={lang} className="text-xs font-semibold text-saffron">{t("due_amount")} · {money(apmcDue)}</span>
                      <button lang={lang} onClick={() => setShowPayApmc(true)}
                        className="rounded-lg bg-green px-3 py-1.5 text-xs font-bold text-white active:scale-95">
                        {t("pay_apmc_btn")}
                      </button>
                    </>
                  ) : (
                    <span lang={lang} className="text-xs font-bold text-green">✓ {t("pay_status_paid")}</span>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between rounded-2xl border border-line bg-panel px-4 py-3">
                <span lang={lang} className="text-sm text-ink-soft">{t("pay_net")}</span>
                <span className="font-mono text-sm font-bold text-green">{money(netCommission)}</span>
              </div>
            </div>
            <div lang={lang} className="mt-3 rounded-2xl border border-line bg-canvas p-4 text-xs text-ink-soft">
              Commission is calculated at 5% of total sales. APMC fee of 1% is deducted from the commission before payout.
            </div>
          </>
        )}

        {/* Shop Rent & Municipal Vera Tax */}
        {tab === "rent" && (
          <div className="space-y-3 pb-4">
            {/* Shop Allotment Header */}
            <div className="rounded-2xl border border-line bg-canvas p-3.5 flex items-center justify-between">
              <div>
                <div className="text-[10px] font-semibold text-ink-soft uppercase tracking-wider">Allotted Premises</div>
                <div className="font-bold text-sm text-ink">Shop A-12 · Block A (Main Mandi)</div>
                <div className="text-[11px] text-ink-soft">120 sq ft · Ground Floor · Meter: MTR-A12-88</div>
              </div>
              <span className="rounded-full bg-green-soft px-2.5 py-1 text-[11px] font-bold text-green">
                Lease Active
              </span>
            </div>

            {/* Monthly Shop Rent Card */}
            <div className={`rounded-2xl border p-4 ${rentBillState.status === "overdue" ? "border-red/40 bg-red-soft/20" : rentBillState.status === "paid" ? "border-green/30 bg-green-soft/30" : "border-line bg-panel"}`}>
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-xs font-bold text-ink">September 2026 Shop Rent</div>
                  <div className="text-[11px] text-ink-soft">Due: {rentBillState.dueDate}</div>
                </div>
                {rentBillState.status === "paid" ? (
                  <span className="rounded-full bg-green px-2 py-0.5 text-[10px] font-bold text-white">Paid ✓</span>
                ) : (
                  <span className="rounded-full bg-red px-2 py-0.5 text-[10px] font-bold text-white">
                    +{rentBillState.overdueDays}d Overdue
                  </span>
                )}
              </div>

              {/* Itemized breakdown */}
              <div className="mt-3 rounded-xl border border-line bg-panel/90 p-3 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-ink-soft">Base Monthly Rent:</span>
                  <span className="font-mono font-semibold text-ink">{money(rentBillState.baseRent)}</span>
                </div>
                {rentBillState.penaltyAmount > 0 && !rentBillState.penaltyWaived && (
                  <div className="flex justify-between text-red font-semibold">
                    <span>Late Penalty (19 days overdue):</span>
                    <span className="font-mono">+{money(rentBillState.penaltyAmount)}</span>
                  </div>
                )}
                <div className="border-t border-line pt-1.5 flex justify-between font-bold text-sm">
                  <span>Total Due:</span>
                  <span className="font-mono text-base text-ink">
                    {money(rentBillState.paidAmount || rentBillState.totalPayable)}
                  </span>
                </div>
              </div>

              {rentBillState.status === "overdue" && (
                <div className="mt-2 text-[11px] font-medium text-red">
                  ⚠️ Rent was due on 10 Sep. A late penalty of ₹500 has been applied as per APMC rules.
                </div>
              )}

              <div className="mt-3">
                {rentBillState.status === "paid" ? (
                  <div className="flex items-center justify-between text-xs text-green font-semibold">
                    <span>Receipt: {rentBillState.receiptNo}</span>
                    <button
                      onClick={() => setSelectedReceipt({
                        receiptNo: rentBillState.receiptNo || "APMC/RNT/2609-01",
                        title: "September 2026 Shop Rent",
                        date: rentBillState.paidDate || "29 Sep 2026",
                        amount: rentBillState.paidAmount || rentBillState.totalPayable,
                        mode: rentBillState.paymentMode || "UPI",
                      })}
                      className="rounded-lg border border-green px-2.5 py-1 text-green hover:bg-green hover:text-white"
                    >
                      View Receipt
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowPayRent(true)}
                    className="w-full rounded-xl bg-red py-2.5 text-xs font-bold text-white shadow-md transition-transform active:scale-95"
                  >
                    Pay Shop Rent Now · {money(rentBillState.totalPayable)}
                  </button>
                )}
              </div>
            </div>

            {/* Municipal Vera Tax Share */}
            <div className="rounded-2xl border border-line bg-panel p-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-xs font-bold text-ink">Municipal Vera (Property Tax) Share</div>
                  <div className="text-[11px] text-ink-soft">Bifurcated by APMC for Shop A-12 (120 sq ft · 14.3%)</div>
                </div>
                <span className="rounded-full bg-blue-soft px-2 py-0.5 text-[10px] font-bold text-blue">
                  Vera Tax
                </span>
              </div>

              <div className="mt-3 space-y-2">
                {traderVeraList.map((vs) => (
                  <div key={vs.id} className="rounded-xl border border-line bg-canvas p-3">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-ink">
                        {vs.veraBillId === "VERA-2026-Q2" ? "SMC Commercial Property Tax (Q2)" : "Yard Sanitation & Drainage Cess"}
                      </span>
                      <span className="font-mono font-bold text-ink">{money(vs.shareAmount)}</span>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-ink-soft">
                      <span>Due: {vs.dueDate}</span>
                      {vs.status === "paid" ? (
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-green">Paid ✓</span>
                          <button
                            onClick={() => setSelectedReceipt({
                              receiptNo: vs.receiptNo || "APMC/VERA/REC-01",
                              title: vs.veraBillId === "VERA-2026-Q2" ? "SMC Property Tax Share" : "Yard Sanitation Cess",
                              date: vs.paidDate || "10 Sep 2026",
                              amount: vs.shareAmount,
                              mode: vs.paymentMode || "UPI",
                            })}
                            className="underline text-green"
                          >
                            Receipt
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setShowPayVera(vs)}
                          className="rounded-lg bg-green px-2.5 py-1 text-[11px] font-bold text-white shadow-sm"
                        >
                          Pay {money(vs.shareAmount)}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Past Rent Receipts */}
            <div className="rounded-2xl border border-line bg-canvas p-3.5">
              <div className="text-xs font-bold text-ink mb-2">Previous Month Ledger</div>
              <div className="flex justify-between items-center text-xs text-ink-soft py-1 border-b border-line/60">
                <span>August 2026 Rent</span>
                <span className="font-mono font-semibold text-ink">₹6,000 · Paid on 09 Aug ✓</span>
              </div>
              <div className="flex justify-between items-center text-xs text-ink-soft py-1">
                <span>July 2026 Rent</span>
                <span className="font-mono font-semibold text-ink">₹6,000 · Paid on 08 Jul ✓</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Pay APMC Fee Modal */}
      {showPayApmc && (
        <PayApmcModal
          due={apmcDue}
          fee={apmcFee}
          periodLabel={cycle.label}
          dueLabel={cycle.dueLabel}
          onClose={() => setShowPayApmc(false)}
          onDone={(amt) => setApmcPaid((p) => Math.min(p + amt, apmcFee))}
        />
      )}

      {/* Pay Shop Rent Modal */}
      {showPayRent && (
        <PayRentTraderModal
          bill={rentBillState}
          onClose={() => setShowPayRent(false)}
          onDone={(mode) => {
            const today = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
            const rec = `APMC/RNT/REC-${Math.floor(1000 + Math.random() * 9000)}`;
            setRentBillState((prev) => ({
              ...prev,
              status: "paid",
              overdueDays: 0,
              paidAmount: prev.totalPayable,
              paidDate: today,
              paymentMode: mode,
              receiptNo: rec,
            }));
            setShowPayRent(false);
            setSelectedReceipt({
              receiptNo: rec,
              title: "September 2026 Shop Rent (Stall A-12)",
              date: today,
              amount: rentBillState.totalPayable,
              mode,
            });
          }}
        />
      )}

      {/* Pay Vera Modal */}
      {showPayVera && (
        <PayVeraTraderModal
          share={showPayVera}
          onClose={() => setShowPayVera(null)}
          onDone={(mode) => {
            const today = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
            const rec = `APMC/VERA/REC-${Math.floor(1000 + Math.random() * 9000)}`;
            setTraderVeraList((prev) =>
              prev.map((s) => (s.id === showPayVera.id ? { ...s, status: "paid", paidDate: today, paymentMode: mode, receiptNo: rec } : s))
            );
            const target = showPayVera;
            setShowPayVera(null);
            setSelectedReceipt({
              receiptNo: rec,
              title: "Municipal Vera Tax Share (Shop A-12)",
              date: today,
              amount: target.shareAmount,
              mode,
            });
          }}
        />
      )}

      {/* Receipt Modal */}
      {selectedReceipt && (
        <TraderReceiptModal receipt={selectedReceipt} onClose={() => setSelectedReceipt(null)} />
      )}
    </div>
  );
}

function PayApmcModal({ due, fee, periodLabel, dueLabel, onClose, onDone }: {
  due: number; fee: number; periodLabel: string; dueLabel: string; onClose: () => void; onDone: (amt: number) => void;
}) {
  const { t, lang } = useI18n();
  const [amount, setAmount]   = useState(String(due));
  const [receipt, setReceipt] = useState(`RCP-${Date.now().toString().slice(-5)}`);
  const [done, setDone]       = useState(false);

  const confirm = () => {
    const amt = Number(amount);
    if (!amt || amt <= 0) return;
    onDone(amt);
    setDone(true);
    setTimeout(onClose, 1600);
  };

  const inputCls2 = "w-full rounded-xl border border-line bg-canvas px-3 py-3 text-sm outline-none focus:border-green";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40" onClick={onClose}>
      <div className="w-full max-w-[420px] rounded-t-3xl bg-panel shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-line" />
        {done ? (
          <div className="flex flex-col items-center gap-3 px-8 py-10">
            <span className="grid size-16 place-items-center rounded-full bg-green-soft text-3xl text-green">✓</span>
            <div lang={lang} className="text-center text-base font-bold">{t("pay_apmc_done")}</div>
            <div lang={lang} className="text-sm text-ink-soft">{t("receipt_no")} {receipt}</div>
          </div>
        ) : (
          <div className="px-5 pb-6 pt-3">
            <div lang={lang} className="text-base font-bold">{t("pay_apmc_btn")}</div>
            <div lang={lang} className="mb-4 text-xs text-ink-soft">{periodLabel} · {t("dueBy")} {dueLabel}</div>

            <div className="grid grid-cols-2 gap-3 rounded-xl bg-canvas p-4 text-center text-sm">
              <div>
                <div lang={lang} className="text-xs text-ink-soft">{t("fee1")}</div>
                <div className="font-mono font-bold">{money(fee)}</div>
              </div>
              <div>
                <div lang={lang} className="text-xs text-saffron">{t("due_amount")}</div>
                <div className="font-mono font-bold text-saffron">{money(due)}</div>
              </div>
            </div>

            <div className="mt-4">
              <label lang={lang} className="mb-1.5 block text-xs font-semibold text-ink-soft">{t("collect_amount")} (₹)</label>
              <input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} className={`${inputCls2} font-mono text-lg font-bold`} />
            </div>

            <div className="mt-4">
              <label lang={lang} className="mb-1.5 block text-xs font-semibold text-ink-soft">{t("receipt_no")}</label>
              <input value={receipt} onChange={(e) => setReceipt(e.target.value)} className={`${inputCls2} font-mono`} />
            </div>

            <button lang={lang} onClick={confirm} disabled={!Number(amount) || Number(amount) <= 0}
              className="mt-5 w-full rounded-xl bg-green py-3.5 text-base font-bold text-white active:scale-[0.98] disabled:opacity-40">
              {t("pay_apmc_btn")} · {money(Number(amount) || 0)}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function PayRentTraderModal({
  bill,
  onClose,
  onDone,
}: {
  bill: RentBill;
  onClose: () => void;
  onDone: (mode: "UPI" | "Cash" | "Bank Transfer") => void;
}) {
  const [mode, setMode] = useState<"UPI" | "Cash" | "Bank Transfer">("UPI");
  const [paying, setPaying] = useState(false);
  const [done, setDone] = useState(false);

  const handlePay = () => {
    setPaying(true);
    setTimeout(() => {
      setPaying(false);
      setDone(true);
      setTimeout(() => {
        onDone(mode);
      }, 1200);
    }, 900);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 backdrop-blur-xs" onClick={onClose}>
      <div className="w-full max-w-[420px] rounded-t-3xl bg-panel shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-line" />
        {done ? (
          <div className="flex flex-col items-center gap-3 px-8 py-10">
            <span className="grid size-16 place-items-center rounded-full bg-green-soft text-3xl text-green">✓</span>
            <div className="text-center text-base font-bold text-ink">Shop Rent Paid Successfully!</div>
            <div className="text-xs text-ink-soft">Official APMC receipt generated</div>
          </div>
        ) : (
          <div className="px-5 pb-6 pt-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-base font-bold text-ink">Pay Shop Monthly Rent</div>
                <div className="text-xs text-ink-soft">Shop A-12 · September 2026</div>
              </div>
              <button onClick={onClose} className="text-sm font-semibold text-ink-soft">✕</button>
            </div>

            {/* Bill Summary */}
            <div className="mt-3.5 rounded-xl border border-line bg-canvas p-3.5 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-ink-soft">Base Monthly Rent:</span>
                <span className="font-mono font-semibold text-ink">{money(bill.baseRent)}</span>
              </div>
              {bill.penaltyAmount > 0 && (
                <div className="flex justify-between text-red font-semibold">
                  <span>Late Fee Penalty (19 days):</span>
                  <span className="font-mono">+{money(bill.penaltyAmount)}</span>
                </div>
              )}
              <div className="border-t border-line pt-1.5 flex justify-between font-bold text-sm">
                <span>Total Amount:</span>
                <span className="font-mono text-base text-ink">{money(bill.totalPayable)}</span>
              </div>
            </div>

            {/* Payment Mode Selection */}
            <div className="mt-4">
              <div className="text-xs font-semibold text-ink-soft uppercase tracking-wider mb-2">Select Payment Method</div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "UPI", label: "UPI / QR" },
                  { id: "Bank Transfer", label: "NetBanking" },
                  { id: "Cash", label: "At Mandi Desk" },
                ].map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setMode(m.id as any)}
                    className={`rounded-xl border py-2.5 text-xs font-bold transition-all ${
                      mode === m.id ? "border-green bg-green text-white shadow-sm" : "border-line bg-canvas text-ink"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Fast UPI simulation note */}
            {mode === "UPI" && (
              <div className="mt-3 rounded-xl border border-green/30 bg-green-soft/30 p-2.5 flex items-center gap-2.5 text-xs text-green">
                <span className="text-lg">📲</span>
                <div>
                  <span className="font-bold">Instant UPI Clearance</span>
                  <div className="text-[10px] text-green/80">Google Pay, PhonePe, Paytm, BHIM</div>
                </div>
              </div>
            )}

            <button
              onClick={handlePay}
              disabled={paying}
              className="mt-5 w-full rounded-xl bg-green py-3.5 text-base font-bold text-white shadow-md transition-transform active:scale-[0.98] disabled:opacity-50"
            >
              {paying ? "Processing Payment…" : `Confirm & Pay ${money(bill.totalPayable)}`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function PayVeraTraderModal({
  share,
  onClose,
  onDone,
}: {
  share: VeraTraderShare;
  onClose: () => void;
  onDone: (mode: "UPI" | "Cash" | "Bank Transfer") => void;
}) {
  const [mode, setMode] = useState<"UPI" | "Cash" | "Bank Transfer">("UPI");
  const [paying, setPaying] = useState(false);
  const [done, setDone] = useState(false);

  const handlePay = () => {
    setPaying(true);
    setTimeout(() => {
      setPaying(false);
      setDone(true);
      setTimeout(() => {
        onDone(mode);
      }, 1200);
    }, 900);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 backdrop-blur-xs" onClick={onClose}>
      <div className="w-full max-w-[420px] rounded-t-3xl bg-panel shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-line" />
        {done ? (
          <div className="flex flex-col items-center gap-3 px-8 py-10">
            <span className="grid size-16 place-items-center rounded-full bg-blue-soft text-3xl text-blue">✓</span>
            <div className="text-center text-base font-bold text-ink">Vera Tax Share Paid!</div>
            <div className="text-xs text-ink-soft">APMC e-receipt credited to your account</div>
          </div>
        ) : (
          <div className="px-5 pb-6 pt-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-base font-bold text-ink">Pay Municipal Vera Tax Share</div>
                <div className="text-xs text-ink-soft">Shop A-12 · Due {share.dueDate}</div>
              </div>
              <button onClick={onClose} className="text-sm font-semibold text-ink-soft">✕</button>
            </div>

            <div className="mt-3.5 rounded-xl border border-line bg-canvas p-3.5 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-ink-soft">Tax Assessment:</span>
                <span className="font-semibold text-ink">SMC Commercial Property Tax</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-soft">Bifurcated Share (14.3%):</span>
                <span className="font-mono font-bold text-base text-ink">{money(share.shareAmount)}</span>
              </div>
            </div>

            <div className="mt-4">
              <div className="text-xs font-semibold text-ink-soft uppercase tracking-wider mb-2">Select Payment Method</div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "UPI", label: "UPI / QR" },
                  { id: "Bank Transfer", label: "NetBanking" },
                  { id: "Cash", label: "At Mandi Desk" },
                ].map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setMode(m.id as any)}
                    className={`rounded-xl border py-2.5 text-xs font-bold transition-all ${
                      mode === m.id ? "border-green bg-green text-white shadow-sm" : "border-line bg-canvas text-ink"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={handlePay}
              disabled={paying}
              className="mt-5 w-full rounded-xl bg-green py-3.5 text-base font-bold text-white shadow-md transition-transform active:scale-[0.98] disabled:opacity-50"
            >
              {paying ? "Processing Payment…" : `Confirm & Pay ${money(share.shareAmount)}`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function TraderReceiptModal({
  receipt,
  onClose,
}: {
  receipt: { receiptNo: string; title: string; date: string; amount: number; mode: string };
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-xs" onClick={onClose}>
      <div className="w-full max-w-[360px] rounded-3xl bg-panel p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="text-center border-b border-line pb-3">
          <div className="inline-grid size-10 place-items-center rounded-xl bg-green font-bold text-white mb-1.5">
            कृ
          </div>
          <div className="font-bold text-xs uppercase tracking-wider text-ink">APMC Market Yard Receipt</div>
          <div className="text-[10px] text-ink-soft">Official Payment Acknowledgment</div>
        </div>

        <div className="mt-3 space-y-2 text-xs">
          <div className="flex justify-between border-b border-dashed border-line pb-1.5">
            <span className="text-ink-soft">Receipt No:</span>
            <span className="font-mono font-bold text-green">{receipt.receiptNo}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-ink-soft">Item:</span>
            <span className="font-semibold text-ink text-right">{receipt.title}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-ink-soft">Date:</span>
            <span className="font-medium text-ink">{receipt.date}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-ink-soft">Trader:</span>
            <span className="font-bold text-ink">Bharat Vegetable Co. (Shop A-12)</span>
          </div>
          <div className="flex justify-between">
            <span className="text-ink-soft">Mode:</span>
            <span className="font-medium text-ink">{receipt.mode}</span>
          </div>

          <div className="mt-2 rounded-xl bg-canvas p-3 flex justify-between items-center font-bold text-sm">
            <span>Total Paid:</span>
            <span className="font-mono text-base text-green">{money(receipt.amount)}</span>
          </div>
        </div>

        <div className="mt-4 flex gap-2">
          <button
            onClick={onClose}
            className="w-full rounded-xl bg-green py-2.5 text-xs font-bold text-white shadow-md active:scale-95"
          >
            Done ✓
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- More (language switch lives here too) ---------- */
function More() {
  const { t, lang, setLang } = useI18n();
  return (
    <div className="px-4 py-4">
      <div lang={lang} className="mb-3 text-base font-bold">{t("m_more")}</div>
      <div className="rounded-2xl border border-line bg-panel p-4">
        <div lang={lang} className="mb-2 text-xs font-semibold text-ink-soft">{t("nav_masters")}</div>
        <div className="grid grid-cols-3 gap-2">
          {LANGS.map((l) => (
            <button key={l.code} lang={l.code} onClick={() => setLang(l.code)}
              className={`rounded-xl border py-3 text-sm font-bold transition-colors ${lang === l.code ? "border-green bg-green-soft text-green" : "border-line text-ink-soft"}`}>
              {l.native}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-3 space-y-1.5">
        {["m_stock", "m_ledger", "quickActions"].map((k) => (
          <div key={k} lang={lang} className="flex items-center justify-between rounded-xl border border-line bg-panel px-4 py-3.5 text-sm font-medium">
            {t(k as any)} <span className="text-ink-soft">›</span>
          </div>
        ))}
      </div>
    </div>
  );
}

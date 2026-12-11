import { useEffect, useMemo, useRef, useState } from "react";
import { useI18n, LANGS, type Lang } from "./i18n";
import { commodities, traderRows, type Commodity, type TraderRow } from "./data";
import {
  useApmcWorkflow,
  createDigitalGatePass,
  type DigitalGatePass,
  type VehicleType,
} from "./apmcStore";

type Screen = "entry" | "passes" | "commodity" | "more";

type ConsignmentRow = {
  id: number;
  farmerName: string;
  farmerAddress: string;
  commodityId: string;
  dagina: string;
  commissionAgentId: string;
};

const inputCls =
  "w-full rounded-xl border border-line bg-canvas px-3 py-2.5 text-sm outline-none transition-colors focus:border-green focus:bg-panel";
const labelCls = "mb-1 block text-[11px] font-semibold text-ink-soft";

function matchesCommodity(c: Commodity, q: string) {
  const s = q.trim().toLowerCase();
  if (!s) return true;
  return c.names.en.toLowerCase().includes(s) || c.names.hi.includes(s) || c.names.gu.includes(s);
}

/* ---------- Searchable Commodity Picker ---------- */
export function CommodityPicker({ value, onChange, lang }: { value: string; onChange: (id: string) => void; lang: Lang }) {
  const { t } = useI18n();
  const active = commodities.filter((c) => c.active);
  const selected = commodities.find((c) => c.id === value);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(selected?.names[lang] ?? "");
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) setQuery(selected?.names[lang] ?? "");
  }, [value, lang, open, selected]);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery(selected?.names[lang] ?? "");
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [open, selected, lang]);

  const isEditing = query !== (selected?.names[lang] ?? "");
  const filtered = isEditing ? active.filter((c) => matchesCommodity(c, query)) : active;

  return (
    <div className="relative" ref={boxRef}>
      <input
        lang={lang}
        value={query}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        placeholder={t("searchItem")}
        className={inputCls}
      />
      {open && (
        <div className="absolute z-30 mt-1 max-h-52 w-full overflow-y-auto rounded-xl border border-line bg-panel shadow-lg">
          {filtered.length ? (
            filtered.map((c) => (
              <button
                key={c.id}
                type="button"
                lang={lang}
                onClick={() => {
                  onChange(c.id);
                  setQuery(c.names[lang]);
                  setOpen(false);
                }}
                className={`block w-full px-3 py-2 text-left text-xs transition-colors hover:bg-green-soft ${
                  c.id === value ? "bg-green-soft font-semibold text-green" : ""
                }`}
              >
                <span className="font-medium text-ink">{c.names[lang]}</span>
                <span className="ml-1.5 text-[10px] text-ink-soft">({c.names.gu})</span>
              </button>
            ))
          ) : (
            <div className="px-3 py-3 text-center text-xs text-ink-soft">{t("noResults")}</div>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------- Searchable Commission Agent Picker ---------- */
function CommissionAgentPicker({
  value,
  onChange,
  lang,
}: {
  value: string;
  onChange: (agent: TraderRow) => void;
  lang: Lang;
}) {
  const selected = traderRows.find((tr) => tr.id === value);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(selected ? `${selected.name[lang]} (${selected.stall})` : "");
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) setQuery(selected ? `${selected.name[lang]} (${selected.stall})` : "");
  }, [value, lang, open, selected]);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery(selected ? `${selected.name[lang]} (${selected.stall})` : "");
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [open, selected, lang]);

  const isEditing = query !== (selected ? `${selected.name[lang]} (${selected.stall})` : "");
  const filtered = isEditing
    ? traderRows.filter(
        (tr) =>
          tr.name.en.toLowerCase().includes(query.toLowerCase()) ||
          tr.name.gu.includes(query) ||
          tr.stall.toLowerCase().includes(query.toLowerCase())
      )
    : traderRows;

  return (
    <div className="relative" ref={boxRef}>
      <input
        value={query}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        placeholder="Search Commission Agent or Stall..."
        className={inputCls}
      />
      {open && (
        <div className="absolute z-30 mt-1 max-h-48 w-full overflow-y-auto rounded-xl border border-line bg-panel shadow-lg">
          {filtered.map((tr) => (
            <button
              key={tr.id}
              type="button"
              onClick={() => {
                onChange(tr);
                setQuery(`${tr.name[lang]} (${tr.stall})`);
                setOpen(false);
              }}
              className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs hover:bg-green-soft ${
                tr.id === value ? "bg-green-soft font-semibold text-green" : ""
              }`}
            >
              <span className="font-medium text-ink">{tr.name[lang]}</span>
              <span className="rounded bg-canvas px-1.5 py-0.5 font-mono text-[10px] font-bold text-ink-soft">
                Stall {tr.stall}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- Printable Surat APMC Digital Gate Pass Modal ---------- */
function PrintableGatePassModal({ pass, onClose }: { pass: DigitalGatePass; onClose: () => void }) {
  const uniqueStalls = [...new Set(pass.items.map((it) => `${it.commissionAgentName} (${it.stallNo})`))];
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-line bg-panel p-5 shadow-2xl">
        <div className="border-b-2 border-dashed border-line pb-3 text-center">
          <div className="text-[11px] font-bold uppercase tracking-wider text-green">
            ખેતીવાડી ઉત્પન્ન બજાર સમિતિ, સુરત (APMC Surat)
          </div>
          <h3 className="mt-0.5 text-base font-bold text-ink">DIGITAL GATE ENTRY PASS · ગેટ પ્રવેશ પાસ</h3>
          <div className="mt-1 inline-flex items-center gap-2 rounded-full bg-green-soft px-3 py-0.5 font-mono text-xs font-bold text-green">
            {pass.gatePassNo}
          </div>
        </div>

        <div className="mt-3 space-y-2.5 text-xs">
          <div className="grid grid-cols-3 gap-2 rounded-xl bg-canvas p-2.5">
            <div>
              <span className="text-[10px] text-ink-soft block">Arrival Date</span>
              <span className="font-semibold text-ink">{pass.arrivalDate}</span>
            </div>
            <div>
              <span className="text-[10px] text-ink-soft block">Time</span>
              <span className="font-semibold text-ink">{pass.arrivalTime}</span>
            </div>
            <div>
              <span className="text-[10px] text-ink-soft block">Vehicle (ગાડી નં.)</span>
              <span className="font-mono font-bold text-ink">
                {pass.vehicleType} · {pass.vehicleNo}
              </span>
            </div>
          </div>

          {/* Multi-Farmer & Multi-Stall Consignments Table */}
          <div>
            <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-ink-soft">
              Truck Consignments · ખેડૂત અને સ્ટોલ ધારક મુજબ માલની વિગત ({pass.items.length} Lots)
            </div>
            <div className="rounded-xl border border-line overflow-x-auto">
              <table className="w-full text-[11px]">
                <thead className="bg-canvas text-[10px] text-ink-soft">
                  <tr>
                    <th className="px-2.5 py-1.5 text-left">Farmer (ખેડૂત)</th>
                    <th className="px-2.5 py-1.5 text-left">Commodity (જણસી)</th>
                    <th className="px-2.5 py-1.5 text-left">Stall Holder (સ્ટોલ)</th>
                    <th className="px-2.5 py-1.5 text-right">Dagina</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {pass.items.map((it) => (
                    <tr key={it.id}>
                      <td className="px-2.5 py-1.5">
                        <div className="font-semibold text-ink">{it.farmerName}</div>
                        <div className="text-[10px] text-ink-soft">{it.farmerAddress || "—"}</div>
                      </td>
                      <td className="px-2.5 py-1.5 font-medium text-ink">{it.commodityName}</td>
                      <td className="px-2.5 py-1.5">
                        <div className="font-semibold text-green">{it.commissionAgentName}</div>
                        <span className="rounded bg-saffron-soft px-1.5 py-0.5 font-mono text-[9px] font-bold text-saffron">
                          Stall {it.stallNo}
                        </span>
                      </td>
                      <td className="px-2.5 py-1.5 text-right font-mono font-bold text-ink">{it.dagina}</td>
                    </tr>
                  ))}
                  <tr className="bg-green-soft/40 font-bold">
                    <td colSpan={3} className="px-2.5 py-1.5 text-ink">
                      Total Truck Dagina (કુલ દાગીના)
                    </td>
                    <td className="px-2.5 py-1.5 text-right font-mono text-green">{pass.totalDagina}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-xl bg-canvas p-2.5 text-[11px] space-y-1">
            <div className="font-semibold text-ink-soft">Synced to Commission Agent Accounts:</div>
            <div className="flex flex-wrap gap-1">
              {uniqueStalls.map((st) => (
                <span key={st} className="rounded-md bg-green-soft px-2 py-0.5 font-semibold text-green">
                  ✓ {st}
                </span>
              ))}
            </div>
          </div>

          <div className="flex justify-between pt-1 text-[11px] text-ink-soft">
            <span>Entry By: {pass.createdBy}</span>
            <span>APMC Surat Gate Pass</span>
          </div>
        </div>

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-line py-2 text-xs font-semibold text-ink-soft hover:bg-canvas"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex-1 rounded-xl bg-green py-2 text-xs font-bold text-white shadow-sm"
          >
            Print Gate Pass
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- Main GateApp Shell ---------- */
export default function GateApp() {
  return (
    <div className="grid min-h-full place-items-center bg-[radial-gradient(circle_at_20%_10%,#eaf4ec,transparent_55%),radial-gradient(circle_at_85%_85%,#e8f0fb,transparent_50%)] p-3 sm:p-6">
      <div className="relative aspect-[390/800] h-[min(800px,calc(100dvh-6rem))] max-h-[800px] w-full max-w-[min(440px,95vw)] overflow-hidden rounded-[2.5rem] border-[8px] border-ink bg-canvas shadow-2xl sm:border-[10px] sm:rounded-[2.8rem]">
        <div className="absolute left-1/2 top-0 z-30 h-5 w-28 -translate-x-1/2 rounded-b-2xl bg-ink sm:h-6 sm:w-32" />
        <GatePhone />
      </div>
    </div>
  );
}

function GatePhone() {
  const [screen, setScreen] = useState<Screen>("entry");
  const { gatePasses, nextGatePassNo } = useApmcWorkflow();
  const { t } = useI18n();

  const tabs: { id: Screen; icon: string; label: string; primary?: boolean }[] = [
    {
      id: "passes",
      icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2",
      label: "Passes",
    },
    { id: "entry", icon: "M12 5v14M5 12h14", label: "Gate Pass", primary: true },
    { id: "commodity", icon: "M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z", label: t("nav_commodity") },
    { id: "more", icon: "M5 12h.01M12 12h.01M19 12h.01", label: t("m_more") },
  ];

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 items-center justify-between bg-panel px-5 pb-2 pt-7 text-[11px] font-semibold">
        <span>APMC Surat · Gate-1</span>
        <span className="flex items-center gap-1.5 text-green">
          <span className="size-1.5 rounded-full bg-green" />K. Parmar (Gate User)
        </span>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3.5 pb-4 pt-2">
        {screen === "entry" && <GatePassEntryScreen nextGatePassNo={nextGatePassNo} />}
        {screen === "passes" && <GatePassesListScreen passes={gatePasses} />}
        {screen === "commodity" && <GateCommodityScreen />}
        {screen === "more" && <GateMoreScreen />}
      </div>

      <nav className="grid shrink-0 grid-cols-4 border-t border-line bg-panel pb-3 pt-1.5">
        {tabs.map((tb) => {
          const on = screen === tb.id;
          return (
            <button
              key={tb.id}
              onClick={() => setScreen(tb.id)}
              className={`flex flex-col items-center gap-0.5 py-1 text-[10px] font-semibold transition-colors ${
                on ? "text-green" : "text-ink-soft"
              }`}
            >
              {tb.primary ? (
                <span
                  className={`grid size-8 place-items-center rounded-xl transition-transform active:scale-95 ${
                    on ? "bg-green text-white shadow-md shadow-green/30" : "bg-green-soft text-green"
                  }`}
                >
                  <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d={tb.icon} />
                  </svg>
                </span>
              ) : (
                <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d={tb.icon} />
                </svg>
              )}
              <span>{tb.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

/* ---------- Screen 1: Surat APMC Digital Gate Entry Pass (Multi-Farmer & Multi-Stall) ---------- */
function GatePassEntryScreen({ nextGatePassNo }: { nextGatePassNo: string }) {
  const { lang } = useI18n();
  const [vehicleType, setVehicleType] = useState<VehicleType>("Truck");
  const [vehicleNo, setVehicleNo] = useState("");
  const [rows, setRows] = useState<ConsignmentRow[]>([
    {
      id: 1,
      farmerName: "",
      farmerAddress: "",
      commodityId: "c5",
      dagina: "",
      commissionAgentId: "t7",
    },
  ]);
  const [errorMsg, setErrorMsg] = useState("");
  const [printedPass, setPrintedPass] = useState<DigitalGatePass | null>(null);
  const nextRowId = useRef(2);

  const now = new Date();
  const dateStr = now.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  const timeStr = now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });

  const totalDagina = useMemo(
    () => rows.reduce((sum, r) => sum + (Math.max(0, parseInt(r.dagina, 10) || 0)), 0),
    [rows]
  );

  const uniqueStallCount = useMemo(() => new Set(rows.map((r) => r.commissionAgentId)).size, [rows]);

  const addRow = (copyLastFarmer: boolean) => {
    const last = rows[rows.length - 1];
    setRows((prev) => [
      ...prev,
      {
        id: nextRowId.current++,
        farmerName: copyLastFarmer && last ? last.farmerName : "",
        farmerAddress: copyLastFarmer && last ? last.farmerAddress : "",
        commodityId: "c1",
        dagina: "",
        commissionAgentId: last?.commissionAgentId || "t7",
      },
    ]);
  };

  const removeRow = (id: number) => {
    setRows((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== id) : prev));
  };

  const updateRow = (id: number, patch: Partial<ConsignmentRow>) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const handleGenerateGatePass = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!vehicleNo.trim()) {
      setErrorMsg("Please enter Vehicle Registration Number (ગાડી નંબર).");
      return;
    }

    for (let i = 0; i < rows.length; i++) {
      if (!rows[i].farmerName.trim()) {
        setErrorMsg(`Lot #${i + 1}: Please enter Farmer / Supplier Name (માલ લાવનારનું નામ).`);
        return;
      }
      if ((parseInt(rows[i].dagina, 10) || 0) <= 0) {
        setErrorMsg(`Lot #${i + 1}: Please enter valid Dagina quantity.`);
        return;
      }
    }

    const items = rows.map((r) => {
      const c = commodities.find((x) => x.id === r.commodityId);
      return {
        farmerName: r.farmerName,
        farmerAddress: r.farmerAddress,
        commodityId: r.commodityId,
        commodityName: c ? c.names[lang] : r.commodityId,
        dagina: parseInt(r.dagina, 10) || 0,
        commissionAgentId: r.commissionAgentId,
      };
    });

    const result = createDigitalGatePass({
      gatePassNo: nextGatePassNo,
      items,
      vehicleType,
      vehicleNo,
      createdBy: "K. Parmar (Gate-1)",
    });

    if (!result.ok) {
      setErrorMsg(result.error);
      return;
    }

    setPrintedPass(result.pass);
    setVehicleNo("");
    setRows([
      {
        id: nextRowId.current++,
        farmerName: "",
        farmerAddress: "",
        commodityId: "c5",
        dagina: "",
        commissionAgentId: "t7",
      },
    ]);
  };

  return (
    <form onSubmit={handleGenerateGatePass} className="space-y-3">
      {/* Header Banner */}
      <div className="rounded-2xl border border-green/25 bg-green-soft/60 p-3">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-green">
              ગેટ પ્રવેશ પાસ · Surat APMC
            </div>
            <div className="text-sm font-bold text-ink">Digital Gate Entry Pass</div>
          </div>
          <div className="text-right">
            <div className="rounded-lg bg-green px-2.5 py-1 font-mono text-xs font-bold text-white">
              {nextGatePassNo}
            </div>
            <div className="mt-0.5 text-[10px] text-ink-soft">
              {dateStr} · {timeStr}
            </div>
          </div>
        </div>
        <div className="mt-1.5 text-[10px] text-ink-soft">
          Supports multiple Farmers (ખેડૂત) &amp; multiple Stall Holders (સ્ટોલ ધારક) in one truck.
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red/30 bg-red-soft px-3 py-2 text-xs font-semibold text-red">
          {errorMsg}
        </div>
      )}

      {/* Vehicle Details */}
      <div className="rounded-2xl border border-line bg-panel p-3">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className={labelCls}>Vehicle Type (વાહન પ્રકાર)</label>
            <select
              value={vehicleType}
              onChange={(e) => setVehicleType(e.target.value as VehicleType)}
              className={inputCls}
            >
              {(["Truck", "Tempo", "Tractor", "Pickup", "Rickshaw", "Other"] as VehicleType[]).map((vt) => (
                <option key={vt} value={vt}>
                  {vt}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Vehicle No (ગાડી નંબર) *</label>
            <input
              type="text"
              value={vehicleNo}
              onChange={(e) => setVehicleNo(e.target.value.toUpperCase())}
              placeholder="GJ-05-XX-1234"
              className={`${inputCls} font-mono uppercase`}
            />
          </div>
        </div>
      </div>

      {/* Multi-Farmer & Multi-Stall Lots */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">
            Truck Lots ({rows.length}) · {uniqueStallCount} Stall(s)
          </span>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => addRow(true)}
              className="rounded-lg bg-blue-soft px-2 py-1 text-[10px] font-bold text-blue hover:bg-blue hover:text-white"
            >
              + Same Farmer Item
            </button>
            <button
              type="button"
              onClick={() => addRow(false)}
              className="rounded-lg bg-green-soft px-2 py-1 text-[10px] font-bold text-green hover:bg-green hover:text-white"
            >
              + New Farmer / Stall
            </button>
          </div>
        </div>

        {rows.map((r, idx) => {
          const ag = traderRows.find((t) => t.id === r.commissionAgentId);
          return (
            <div key={r.id} className="rounded-2xl border border-line bg-panel p-3 space-y-2.5">
              <div className="flex items-center justify-between border-b border-line pb-1.5">
                <span className="text-[11px] font-bold text-green">
                  Lot #{idx + 1} (ખેડૂત અને સ્ટોલ)
                </span>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-saffron-soft px-1.5 py-0.5 font-mono text-[10px] font-bold text-saffron">
                    Stall {ag?.stall || "—"}
                  </span>
                  {rows.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeRow(r.id)}
                      className="text-xs font-bold text-red hover:underline"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Farmer Name (ખેડૂત) *</label>
                  <input
                    type="text"
                    value={r.farmerName}
                    onChange={(e) => updateRow(r.id, { farmerName: e.target.value })}
                    placeholder="e.g. Ramesh Patel"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Village / Address (ગામ)</label>
                  <input
                    type="text"
                    value={r.farmerAddress}
                    onChange={(e) => updateRow(r.id, { farmerAddress: e.target.value })}
                    placeholder="e.g. Kamrej"
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="flex items-end gap-2">
                <div className="min-w-0 flex-1">
                  <label className={labelCls}>Commodity (જણસી) *</label>
                  <CommodityPicker
                    value={r.commodityId}
                    onChange={(cid) => updateRow(r.id, { commodityId: cid })}
                    lang={lang}
                  />
                </div>
                <div className="w-24 shrink-0">
                  <label className={labelCls}>Dagina *</label>
                  <input
                    type="number"
                    min={1}
                    value={r.dagina}
                    onChange={(e) => updateRow(r.id, { dagina: e.target.value })}
                    placeholder="20"
                    className={`${inputCls} font-mono font-bold text-center`}
                  />
                </div>
              </div>

              <div>
                <label className={labelCls}>Commission Agent / Stall Holder (સ્ટોલ ધારક) *</label>
                <CommissionAgentPicker
                  value={r.commissionAgentId}
                  onChange={(agent) => updateRow(r.id, { commissionAgentId: agent.id })}
                  lang={lang}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Total Summary */}
      <div className="flex items-center justify-between rounded-xl bg-green-soft/60 px-3.5 py-2.5 text-xs">
        <span className="font-semibold text-ink-soft">
          Total ({rows.length} Lots · {uniqueStallCount} Stalls):
        </span>
        <span className="font-mono text-sm font-bold text-green">{totalDagina} Dagina</span>
      </div>

      <button
        type="submit"
        className="w-full rounded-2xl bg-green py-3.5 text-sm font-bold text-white shadow-lg shadow-green/25 transition-all active:scale-[0.99]"
      >
        Generate Gate Pass &amp; Route to Stalls
      </button>

      {printedPass && <PrintableGatePassModal pass={printedPass} onClose={() => setPrintedPass(null)} />}
    </form>
  );
}

/* ---------- Screen 2: Issued Gate Passes ---------- */
function GatePassesListScreen({ passes }: { passes: DigitalGatePass[] }) {
  const [search, setSearch] = useState("");
  const [viewPass, setViewPass] = useState<DigitalGatePass | null>(null);

  const filtered = passes.filter((p) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      p.gatePassNo.toLowerCase().includes(q) ||
      p.vehicleNo.toLowerCase().includes(q) ||
      p.items.some(
        (it) =>
          it.farmerName.toLowerCase().includes(q) ||
          it.commissionAgentName.toLowerCase().includes(q) ||
          it.stallNo.toLowerCase().includes(q) ||
          it.commodityName.toLowerCase().includes(q)
      )
    );
  });

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-ink">Issued Gate Passes ({filtered.length})</h2>
        <span className="text-[11px] font-semibold text-green">Auto-routed to Stalls</span>
      </div>

      <input
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search GP No, farmer, stall, vehicle..."
        className={inputCls}
      />

      <div className="space-y-2.5">
        {filtered.map((p) => {
          const farmers = [...new Set(p.items.map((i) => i.farmerName))];
          const stalls = [...new Set(p.items.map((i) => i.stallNo))];
          return (
            <div key={p.id} className="rounded-2xl border border-line bg-panel p-3 space-y-2">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-green">{p.gatePassNo}</span>
                    <span className="rounded bg-canvas px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink">
                      {p.vehicleType} · {p.vehicleNo}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] font-semibold text-ink">
                    {farmers.length} Farmer(s) · {stalls.length} Stall(s) ({stalls.join(", ")})
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-sm font-bold text-ink">{p.totalDagina} Dagina</div>
                  <div className="text-[10px] text-ink-soft">{p.arrivalTime}</div>
                </div>
              </div>

              <div className="space-y-1">
                {p.items.map((it) => (
                  <div key={it.id} className="flex items-center justify-between rounded-lg bg-canvas px-2.5 py-1.5 text-[11px]">
                    <div className="min-w-0 truncate">
                      <span className="font-semibold text-ink">{it.farmerName}</span>{" "}
                      <span className="text-ink-soft">→ {it.commodityName}</span>
                    </div>
                    <div className="shrink-0 flex items-center gap-1.5">
                      <span className="rounded bg-saffron-soft px-1.5 py-0.5 font-mono text-[9px] font-bold text-saffron">
                        {it.stallNo}
                      </span>
                      <span className="font-mono font-bold text-green">{it.dagina}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between border-t border-line pt-2 text-[11px]">
                <span className="text-ink-soft">By: {p.createdBy}</span>
                <button
                  type="button"
                  onClick={() => setViewPass(p)}
                  className="rounded-lg border border-line px-2.5 py-1 font-semibold text-green hover:bg-green-soft"
                >
                  Print Pass
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {viewPass && <PrintableGatePassModal pass={viewPass} onClose={() => setViewPass(null)} />}
    </div>
  );
}

/* ---------- Screen 3: Commodity Master Reference ---------- */
function GateCommodityScreen() {
  const { lang } = useI18n();
  const [q, setQ] = useState("");
  const list = commodities.filter((c) => c.active && matchesCommodity(c, q));

  return (
    <div className="space-y-3">
      <h2 className="text-sm font-bold text-ink">APMC Produce List ({list.length})</h2>
      <input
        type="text"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search commodity (e.g. Brinjal, Potato)..."
        className={inputCls}
      />
      <div className="divide-y divide-line rounded-2xl border border-line bg-panel">
        {list.slice(0, 40).map((c) => (
          <div key={c.id} className="flex items-center justify-between px-3 py-2 text-xs">
            <div>
              <div className="font-semibold text-ink">{c.names[lang]}</div>
              <div className="text-[10px] text-ink-soft">{c.names.gu}</div>
            </div>
            <span className="rounded bg-canvas px-2 py-0.5 text-[10px] font-medium text-ink-soft">
              {c.category[lang]}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Screen 4: Language & Info ---------- */
function GateMoreScreen() {
  const { lang, setLang } = useI18n();
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-line bg-panel p-4">
        <div className="text-xs font-bold uppercase tracking-wider text-ink-soft">Language / ભાષા</div>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {LANGS.map((l) => (
            <button
              key={l.code}
              onClick={() => setLang(l.code)}
              className={`rounded-xl border py-2 text-xs font-semibold ${
                lang === l.code ? "border-green bg-green-soft text-green" : "border-line bg-canvas text-ink-soft"
              }`}
            >
              {l.native}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-line bg-panel p-4 text-xs space-y-1.5 text-ink-soft">
        <div className="font-bold text-ink">Gate User Guidelines</div>
        <p>• One truck/vehicle can carry produce from multiple farmers (ખેડૂત) and for multiple stall holders (સ્ટોલ ધારક).</p>
        <p>• Each lot automatically creates an arrival record in that specific Commission Agent&apos;s account.</p>
        <p>• Weight, selling rate, market fee, and commission are recorded later by the Gutka User.</p>
      </div>
    </div>
  );
}


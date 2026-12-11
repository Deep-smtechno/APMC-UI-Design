import { useMemo, useState } from "react";
import { useI18n, LANGS, money } from "./i18n";
import { traderRows } from "./data";
import { initialRentBills, initialVeraShares } from "./rentData";
import {
  useApmcWorkflow,
  addGutkaUser,
  toggleGutkaUserActive,
  updateApmcFeeConfig,
  recordFarmerSettlement,
  collectBuyerUdhar,
  addAgentLedgerEntry,
  round2,
  type ArrivalRecord,
  type GutkaSaleEntry,
} from "./apmcStore";
import { BuyerBillModal, FarmerBillModal, PattiModal } from "./GutkaApp";

type AgentSection =
  | "dashboard"
  | "arrivals"
  | "patti"
  | "gutka_users"
  | "accounting"
  | "daybook"
  | "farmer_ledger"
  | "buyer_ledger"
  | "settings";

const navGroups: {
  group: string;
  items: { id: AgentSection; label: string; subGu: string; icon: string }[];
}[] = [
  {
    group: "Operations",
    items: [
      { id: "dashboard", label: "Overview", subGu: "ડેશબોર્ડ", icon: "M3 12l9-9 9 9M5 10v10h14V10" },
      { id: "arrivals", label: "Arrivals & Dagina", subGu: "માલની આવક", icon: "M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10" },
      { id: "patti", label: "Patti & Buyer Bills", subGu: "પટ્ટી અને બિલ", icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2" },
      { id: "gutka_users", label: "Gutka Users", subGu: "ગુટકા યુઝર", icon: "M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 7a4 4 0 100 8 4 4 0 000-8z" },
    ],
  },
  {
    group: "Accounting & Ledgers",
    items: [
      { id: "accounting", label: "Accounts & P&L", subGu: "હિસાબ અને નફો", icon: "M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" },
      { id: "daybook", label: "Daybook / Cashbook", subGu: "રોજમેળ", icon: "M4 19.5A2.5 2.5 0 016.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" },
      { id: "farmer_ledger", label: "Farmer Ledger", subGu: "ખેડૂત ખાતાવહી", icon: "M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8z" },
      { id: "buyer_ledger", label: "Buyer Udhar Ledger", subGu: "ગ્રાહક ઉધાર ખાતા", icon: "M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" },
    ],
  },
  {
    group: "Yard & Rules",
    items: [
      { id: "settings", label: "Rent, Vera & Fees", subGu: "ભાડું, વેરા અને નિયમો", icon: "M12 15a3 3 0 100-6 3 3 0 000 6z" },
    ],
  },
];

export default function CommissionAgentApp() {
  const { lang, setLang } = useI18n();
  const [agentId, setAgentId] = useState("t7");
  const [section, setSection] = useState<AgentSection>("dashboard");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [daybookFilter, setDaybookFilter] = useState<string>("all");

  const { arrivals, sales, gutkaUsers, feeConfig, buyers, ledgerEntries } = useApmcWorkflow(agentId);
  const currentAgent = traderRows.find((t) => t.id === agentId) || traderRows[0];

  // Modals
  const [pattiArrival, setPattiArrival] = useState<ArrivalRecord | null>(null);
  const [farmerBillArrival, setFarmerBillArrival] = useState<ArrivalRecord | null>(null);
  const [billSale, setBillSale] = useState<GutkaSaleEntry | null>(null);

  // Add Gutka User
  const [newGuName, setNewGuName] = useState("");
  const [newGuPhone, setNewGuPhone] = useState("");

  // Fee Config
  const [apmcPct, setApmcPct] = useState(String(feeConfig.apmcFeePercent));
  const [commPct, setCommPct] = useState(String(feeConfig.commissionPercent));
  const [savedCfgMsg, setSavedCfgMsg] = useState("");

  // Daybook Entry Form
  const [expCategory, setExpCategory] = useState("Shop / Stall Expense");
  const [expDesc, setExpDesc] = useState("");
  const [expAmount, setExpAmount] = useState("");
  const [expMode, setExpMode] = useState<"Cash" | "UPI" | "Bank Transfer" | "Cheque">("Cash");
  const [expType, setExpType] = useState<"expense" | "income">("expense");

  // Buyer Udhar Collection
  const [udharCollectBuyerId, setUdharCollectBuyerId] = useState<string | null>(null);
  const [udharCollectAmt, setUdharCollectAmt] = useState("");
  const [udharCollectMode, setUdharCollectMode] = useState<"Cash" | "UPI" | "Bank Transfer" | "Cheque">("Cash");

  const kpis = useMemo(() => {
    const received = arrivals.reduce((s, a) => s + a.receivedDagina, 0);
    const sold = arrivals.reduce((s, a) => s + a.soldDagina, 0);
    const remaining = arrivals.reduce((s, a) => s + a.remainingDagina, 0);
    const totalSalesVal = round2(sales.reduce((s, x) => s + x.grandTotal, 0));
    const totalCommodityVal = round2(sales.reduce((s, x) => s + x.commodityAmount, 0));
    const totalCommission = round2(sales.reduce((s, x) => s + x.commissionCharge, 0));
    const totalApmcFee = round2(sales.reduce((s, x) => s + x.apmcMarketFee, 0));
    const totalHamali = round2(sales.reduce((s, x) => s + x.hamaliCharge, 0));
    const totalTrolley = round2(sales.reduce((s, x) => s + x.trolleyCharge, 0));
    const totalHamaliTrolley = round2(totalHamali + totalTrolley);

    const cashSales = round2(sales.filter((s) => s.paymentMode === "cash").reduce((sum, s) => sum + s.grandTotal, 0));
    const onlineSales = round2(sales.filter((s) => s.paymentMode === "online").reduce((sum, s) => sum + s.grandTotal, 0));
    const udharSales = round2(sales.filter((s) => s.paymentMode === "udhar").reduce((sum, s) => sum + s.grandTotal, 0));

    const totalFreight = round2(arrivals.reduce((s, a) => s + (a.freightCarting || 0), 0));
    const totalFarmerNetPayable = round2(Math.max(0, totalCommodityVal - totalFreight));
    const totalFarmerPaid = round2(arrivals.reduce((s, a) => s + (a.farmerPaidAmount || 0), 0));
    const farmerBalanceDue = round2(Math.max(0, totalFarmerNetPayable - totalFarmerPaid));

    const totalExpenses = round2(ledgerEntries.filter((e) => e.type === "expense").reduce((s, e) => s + e.amount, 0));
    const totalOtherIncome = round2(ledgerEntries.filter((e) => e.type === "income").reduce((s, e) => s + e.amount, 0));
    const totalUdharRecovered = round2(
      ledgerEntries.filter((e) => e.type === "buyer_recovery").reduce((s, e) => s + e.amount, 0)
    );
    const totalBuyerOutstanding = round2(buyers.reduce((s, b) => s + b.outstanding, 0));
    const netAgentProfit = round2(totalCommission + totalHamaliTrolley + totalOtherIncome - totalExpenses);

    return {
      received,
      sold,
      remaining,
      totalSalesVal,
      totalCommodityVal,
      totalCommission,
      totalApmcFee,
      totalHamali,
      totalTrolley,
      totalHamaliTrolley,
      cashSales,
      onlineSales,
      udharSales,
      totalFreight,
      totalFarmerNetPayable,
      totalFarmerPaid,
      farmerBalanceDue,
      totalExpenses,
      totalOtherIncome,
      totalUdharRecovered,
      totalBuyerOutstanding,
      netAgentProfit,
    };
  }, [arrivals, sales, ledgerEntries, buyers]);

  const filteredArrivals = useMemo(() => {
    return arrivals.filter((a) => {
      if (statusFilter !== "all" && a.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (
          !a.gatePassNo.toLowerCase().includes(q) &&
          !a.farmerName.toLowerCase().includes(q) &&
          !a.commodityName.toLowerCase().includes(q) &&
          !a.vehicleNo.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [arrivals, statusFilter, search]);

  const filteredLedger = useMemo(() => {
    if (daybookFilter === "all") return ledgerEntries;
    return ledgerEntries.filter((e) => e.type === daybookFilter);
  }, [ledgerEntries, daybookFilter]);

  const agentRentBills = initialRentBills.filter((b) => b.traderId === agentId);
  const agentVeraShares = initialVeraShares.filter((v) => v.traderId === agentId);

  const handleAddGutkaUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGuName.trim()) return;
    addGutkaUser({ name: newGuName, phone: newGuPhone, commissionAgentId: agentId });
    setNewGuName("");
    setNewGuPhone("");
  };

  const activeNavItem = navGroups.flatMap((g) => g.items).find((i) => i.id === section);

  return (
    <div className="flex h-full overflow-hidden bg-canvas">
      {/* LEFT SIDEBAR NAVIGATION */}
      <aside className="hidden md:flex w-64 shrink-0 flex-col border-r border-line bg-panel">
        <div className="border-b border-line p-4">
          <div className="flex items-center gap-2.5">
            <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-green text-sm font-bold text-white">
              ક
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-bold text-ink">{currentAgent.name[lang]}</div>
              <div className="flex items-center gap-1.5 text-[11px] text-ink-soft">
                <span className="rounded bg-saffron-soft px-1.5 py-0.2 font-mono font-bold text-saffron">
                  Stall {currentAgent.stall}
                </span>
                <span>Commission Agent</span>
              </div>
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-5">
          {navGroups.map((grp) => (
            <div key={grp.group}>
              <div className="px-2.5 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-ink-soft">
                {grp.group}
              </div>
              <div className="space-y-0.5">
                {grp.items.map((item) => {
                  const on = section === item.id;
                  const badge =
                    item.id === "arrivals" && kpis.remaining > 0
                      ? `${kpis.remaining}`
                      : item.id === "farmer_ledger" && kpis.farmerBalanceDue > 0
                        ? "Due"
                        : null;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setSection(item.id)}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition-colors ${
                        on
                          ? "bg-green text-white shadow-sm"
                          : "text-ink-soft hover:bg-canvas hover:text-ink"
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <svg className="size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                          <path d={item.icon} />
                        </svg>
                        <span className="truncate">
                          <span className="block leading-tight">{item.label}</span>
                          <span className={`block text-[10px] font-normal ${on ? "text-white/80" : "text-ink-soft"}`}>
                            {item.subGu}
                          </span>
                        </span>
                      </span>
                      {badge && (
                        <span
                          className={`ml-2 rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                            on ? "bg-white/20 text-white" : "bg-saffron-soft text-saffron"
                          }`}
                        >
                          {badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-line p-3 text-[11px] text-ink-soft">
          <div className="flex justify-between">
            <span>Net Profit:</span>
            <span className="font-mono font-bold text-green">{money(kpis.netAgentProfit)}</span>
          </div>
          <div className="mt-1 flex justify-between">
            <span>Farmer Due:</span>
            <span className="font-mono font-bold text-saffron">{money(kpis.farmerBalanceDue)}</span>
          </div>
        </div>
      </aside>

      {/* RIGHT WORKSPACE: TOPBAR + MAIN */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Topbar */}
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-line bg-panel px-5 py-3">
          <div>
            <h1 className="text-lg font-bold text-ink">
              {activeNavItem?.label} <span className="text-sm font-normal text-ink-soft">· {activeNavItem?.subGu}</span>
            </h1>
            <p className="text-[11px] text-ink-soft">
              {currentAgent.name[lang]} · Stall {currentAgent.stall} · APMC Surat
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Mobile Section Switcher */}
            <select
              value={section}
              onChange={(e) => setSection(e.target.value as AgentSection)}
              className="md:hidden rounded-xl border border-line bg-canvas px-2.5 py-1.5 text-xs font-semibold text-ink outline-none"
            >
              {navGroups.flatMap((g) =>
                g.items.map((it) => (
                  <option key={it.id} value={it.id}>
                    {it.label}
                  </option>
                ))
              )}
            </select>

            <select
              value={agentId}
              onChange={(e) => setAgentId(e.target.value)}
              className="rounded-xl border border-line bg-canvas px-3 py-1.5 text-xs font-semibold text-ink outline-none focus:border-green"
            >
              {traderRows.map((tr) => (
                <option key={tr.id} value={tr.id}>
                  {tr.name[lang]} (Stall {tr.stall})
                </option>
              ))}
            </select>

            <div className="inline-flex rounded-xl border border-line bg-canvas p-0.5 text-[11px] font-semibold">
              {LANGS.map((l) => (
                <button
                  key={l.code}
                  onClick={() => setLang(l.code)}
                  className={`rounded-lg px-2 py-1 ${lang === l.code ? "bg-green text-white" : "text-ink-soft"}`}
                >
                  {l.code.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        </header>

        {/* Main Scrollable Content */}
        <main className="flex-1 overflow-y-auto p-5 pb-24 space-y-5">
          {/* ===================================================================== */}
          {/* 1. DASHBOARD OVERVIEW                                                 */}
          {/* ===================================================================== */}
          {section === "dashboard" && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-line bg-panel p-4">
                  <div className="text-xs font-semibold uppercase text-ink-soft">Received / Remaining Dagina</div>
                  <div className="mt-1 font-mono text-2xl font-bold text-ink">
                    {kpis.received} <span className="text-base text-saffron">/ {kpis.remaining} left</span>
                  </div>
                  <div className="mt-1 text-xs text-ink-soft">{arrivals.length} Gate Pass consignments</div>
                </div>
                <div className="rounded-xl border border-line bg-panel p-4">
                  <div className="text-xs font-semibold uppercase text-ink-soft">Total Billed to Buyers</div>
                  <div className="mt-1 font-mono text-2xl font-bold text-ink">{money(kpis.totalSalesVal)}</div>
                  <div className="mt-1 text-xs text-ink-soft">{sales.length} Gutka sales entries</div>
                </div>
                <div className="rounded-xl border border-green/30 bg-green-soft/30 p-4">
                  <div className="text-xs font-semibold uppercase text-green">Net Agent Profit</div>
                  <div className="mt-1 font-mono text-2xl font-bold text-green">{money(kpis.netAgentProfit)}</div>
                  <div className="mt-1 text-xs text-ink-soft">
                    Comm ({feeConfig.commissionPercent}%): {money(kpis.totalCommission)}
                  </div>
                </div>
                <div className="rounded-xl border border-line bg-panel p-4">
                  <div className="text-xs font-semibold uppercase text-ink-soft">Farmer Balance Due</div>
                  <div className="mt-1 font-mono text-2xl font-bold text-saffron">{money(kpis.farmerBalanceDue)}</div>
                  <div className="mt-1 text-xs text-ink-soft">Buyer Udhar: {money(kpis.totalBuyerOutstanding)}</div>
                </div>
              </div>

              {/* Quick Consignment Cards */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {arrivals.slice(0, 4).map((arr) => {
                  const pctSold = arr.receivedDagina > 0 ? Math.round((arr.soldDagina / arr.receivedDagina) * 100) : 0;
                  return (
                    <div key={arr.id} className="rounded-2xl border border-line bg-panel p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-ink">
                            {arr.farmerName} · <span className="text-green">{arr.commodityName}</span>
                          </div>
                          <div className="text-xs text-ink-soft">
                            {arr.gatePassNo} · {arr.farmerAddress} · {arr.vehicleNo}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => setFarmerBillArrival(arr)}
                            className="rounded-xl bg-green-soft px-2.5 py-1.5 text-xs font-bold text-green hover:bg-green hover:text-white"
                          >
                            Farmer Bill
                          </button>
                          <button
                            onClick={() => setPattiArrival(arr)}
                            className="rounded-xl bg-blue-soft px-2.5 py-1.5 text-xs font-bold text-blue hover:bg-blue hover:text-white"
                          >
                            Full Patti
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-2 rounded-xl bg-canvas p-2.5 text-center text-xs">
                        <div>
                          <div className="text-[10px] text-ink-soft">Received</div>
                          <div className="font-mono font-bold text-ink">{arr.receivedDagina}</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-ink-soft">Sold</div>
                          <div className="font-mono font-bold text-green">{arr.soldDagina}</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-ink-soft">Remaining</div>
                          <div className="font-mono font-bold text-saffron">{arr.remainingDagina}</div>
                        </div>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-line">
                        <div className="h-full rounded-full bg-green" style={{ width: `${pctSold}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ===================================================================== */}
          {/* 2. ARRIVALS & DAGINA                                                  */}
          {/* ===================================================================== */}
          {section === "arrivals" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-xl border border-line bg-panel px-3 py-2 text-sm font-medium outline-none focus:border-green"
                >
                  <option value="all">All Arrival Statuses</option>
                  <option value="pending_sale">Pending Sale</option>
                  <option value="partially_sold">Partially Sold</option>
                  <option value="fully_sold">Fully Sold</option>
                </select>
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search Gate Pass, Farmer, Commodity, Vehicle..."
                  className="w-72 rounded-xl border border-line bg-panel px-3.5 py-2 text-sm outline-none focus:border-green"
                />
              </div>

              <div className="rounded-2xl border border-line bg-panel overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-line bg-canvas text-left text-[10px] font-bold uppercase tracking-wider text-ink-soft">
                        <th className="px-4 py-3">Gate Pass</th>
                        <th className="px-3 py-3">Date &amp; Time</th>
                        <th className="px-3 py-3">Farmer / Supplier</th>
                        <th className="px-3 py-3">Address</th>
                        <th className="px-3 py-3">Commodity</th>
                        <th className="px-3 py-3">Vehicle</th>
                        <th className="px-3 py-3 text-right">Rcvd</th>
                        <th className="px-3 py-3 text-right">Sold</th>
                        <th className="px-3 py-3 text-right">Rem</th>
                        <th className="px-3 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Bills</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {filteredArrivals.map((a) => (
                        <tr key={a.id} className="hover:bg-canvas/60">
                          <td className="px-4 py-3 font-mono font-bold text-green">{a.gatePassNo}</td>
                          <td className="px-3 py-3 text-ink-soft">
                            {a.arrivalDate} · {a.arrivalTime}
                          </td>
                          <td className="px-3 py-3 font-semibold text-ink">{a.farmerName}</td>
                          <td className="px-3 py-3 text-ink-soft">{a.farmerAddress || "—"}</td>
                          <td className="px-3 py-3 font-semibold text-ink">{a.commodityName}</td>
                          <td className="px-3 py-3 font-mono">{a.vehicleNo}</td>
                          <td className="px-3 py-3 text-right font-mono font-bold">{a.receivedDagina}</td>
                          <td className="px-3 py-3 text-right font-mono font-bold text-green">{a.soldDagina}</td>
                          <td className="px-3 py-3 text-right font-mono font-bold text-saffron">{a.remainingDagina}</td>
                          <td className="px-3 py-3">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                a.status === "fully_sold"
                                  ? "bg-green-soft text-green"
                                  : a.status === "partially_sold"
                                    ? "bg-saffron-soft text-saffron"
                                    : "bg-blue-soft text-blue"
                              }`}
                            >
                              {a.status === "fully_sold"
                                ? "Fully Sold"
                                : a.status === "partially_sold"
                                  ? "Partially Sold"
                                  : "Pending Sale"}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                onClick={() => setFarmerBillArrival(a)}
                                className="rounded-lg border border-green/40 px-2 py-1 font-semibold text-green hover:bg-green-soft"
                              >
                                Farmer Bill
                              </button>
                              <button
                                onClick={() => setPattiArrival(a)}
                                className="rounded-lg border border-line px-2 py-1 font-semibold text-blue hover:bg-blue-soft"
                              >
                                Full Patti
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ===================================================================== */}
          {/* 3. PATTI & BUYER BILLS                                                */}
          {/* ===================================================================== */}
          {section === "patti" && (
            <div className="rounded-2xl border border-line bg-panel overflow-hidden">
              <div className="border-b border-line p-4">
                <h3 className="text-sm font-bold text-ink">All Gutka Sales &amp; Buyer Bills ({sales.length})</h3>
                <p className="text-xs text-ink-soft">Individual buyer bills and consolidated farmer-wise Patti (પટ્ટી)</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-line bg-canvas text-left text-[10px] font-bold uppercase tracking-wider text-ink-soft">
                      <th className="px-4 py-3">Bill No</th>
                      <th className="px-3 py-3">Farmer (GP)</th>
                      <th className="px-3 py-3">Buyer</th>
                      <th className="px-3 py-3 text-right">Dagina</th>
                      <th className="px-3 py-3 text-right">Weight</th>
                      <th className="px-3 py-3 text-right">Rate/20kg</th>
                      <th className="px-3 py-3 text-right">Col. 5 Amt</th>
                      <th className="px-3 py-3 text-right">Total Payable</th>
                      <th className="px-3 py-3">Mode</th>
                      <th className="px-3 py-3">Gutka User</th>
                      <th className="px-4 py-3 text-right">Print</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {sales.map((s) => (
                      <tr key={s.id} className="hover:bg-canvas/60">
                        <td className="px-4 py-2.5 font-mono font-bold text-green">{s.billNo}</td>
                        <td className="px-3 py-2.5">
                          <div className="font-semibold text-ink">{s.farmerName}</div>
                          <div className="font-mono text-[10px] text-ink-soft">
                            {s.gatePassNo} · {s.commodityName}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 font-semibold">{s.buyerName}</td>
                        <td className="px-3 py-2.5 text-right font-mono font-bold">{s.daginaSold}</td>
                        <td className="px-3 py-2.5 text-right font-mono">{s.actualWeightKg} kg</td>
                        <td className="px-3 py-2.5 text-right font-mono">{money(s.ratePer20Kg)}</td>
                        <td className="px-3 py-2.5 text-right font-mono">{money(s.commodityAmount)}</td>
                        <td className="px-3 py-2.5 text-right font-mono font-bold text-green">{money(s.grandTotal)}</td>
                        <td className="px-3 py-2.5 uppercase font-semibold">{s.paymentMode}</td>
                        <td className="px-3 py-2.5 text-ink-soft">{s.gutkaUserName}</td>
                        <td className="px-4 py-2.5 text-right">
                          <button
                            onClick={() => setBillSale(s)}
                            className="rounded-lg border border-line px-2.5 py-1 font-semibold text-ink-soft hover:border-green hover:text-green"
                          >
                            Buyer Bill
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ===================================================================== */}
          {/* 4. ACCOUNTS & P&L STATEMENT                                           */}
          {/* ===================================================================== */}
          {section === "accounting" && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-line bg-panel p-4">
                  <div className="text-xs font-semibold uppercase text-ink-soft">Buyer Sales Breakdown</div>
                  <div className="mt-1 font-mono text-2xl font-bold text-ink">{money(kpis.totalSalesVal)}</div>
                  <div className="mt-1.5 space-y-0.5 text-[11px] text-ink-soft">
                    <div>
                      Cash: <b className="text-green">{money(kpis.cashSales)}</b> · Online:{" "}
                      <b className="text-blue">{money(kpis.onlineSales)}</b>
                    </div>
                    <div>
                      Credit / Udhar: <b className="text-red">{money(kpis.udharSales)}</b>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-green/30 bg-green-soft/30 p-4">
                  <div className="text-xs font-semibold uppercase text-green">Net Agent Profit</div>
                  <div className="mt-1 font-mono text-2xl font-bold text-green">{money(kpis.netAgentProfit)}</div>
                  <div className="mt-1.5 text-[11px] text-ink-soft">
                    Comm ({money(kpis.totalCommission)}) + Hamali/Trolley ({money(kpis.totalHamaliTrolley)}) − Exp (
                    {money(kpis.totalExpenses)})
                  </div>
                </div>

                <div className="rounded-xl border border-line bg-panel p-4">
                  <div className="text-xs font-semibold uppercase text-ink-soft">APMC Market Fee Payable</div>
                  <div className="mt-1 font-mono text-2xl font-bold text-saffron">{money(kpis.totalApmcFee)}</div>
                  <div className="mt-1.5 text-[11px] text-ink-soft">
                    {feeConfig.apmcFeePercent}% on {money(kpis.totalCommodityVal)} commodity value
                  </div>
                </div>

                <div className="rounded-xl border border-line bg-panel p-4">
                  <div className="text-xs font-semibold uppercase text-ink-soft">Farmer Settlements</div>
                  <div className="mt-1 font-mono text-2xl font-bold text-ink">{money(kpis.farmerBalanceDue)}</div>
                  <div className="mt-1.5 text-[11px] text-ink-soft">
                    Due of {money(kpis.totalFarmerNetPayable)} (Paid:{" "}
                    <b className="text-green">{money(kpis.totalFarmerPaid)}</b>)
                  </div>
                </div>
              </div>

              {/* P&L Statement */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <div className="rounded-2xl border border-line bg-panel p-5 space-y-3">
                  <h3 className="text-sm font-bold text-ink">Commission Agent Income &amp; Expense (P&amp;L)</h3>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between py-1 border-b border-line">
                      <span className="text-ink-soft">Commission Earned ({feeConfig.commissionPercent}%)</span>
                      <span className="font-mono font-bold text-green">+{money(kpis.totalCommission)}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-line">
                      <span className="text-ink-soft">Hamali Collected</span>
                      <span className="font-mono font-bold text-green">+{money(kpis.totalHamali)}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-line">
                      <span className="text-ink-soft">Trolley Charges Collected</span>
                      <span className="font-mono font-bold text-green">+{money(kpis.totalTrolley)}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-line">
                      <span className="text-ink-soft">Other Misc Income</span>
                      <span className="font-mono font-bold text-green">+{money(kpis.totalOtherIncome)}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-line">
                      <span className="text-ink-soft">Less: Operating Expenses (Daybook)</span>
                      <span className="font-mono font-bold text-red">-{money(kpis.totalExpenses)}</span>
                    </div>
                    <div className="flex justify-between pt-1 text-sm font-bold">
                      <span className="text-ink">Net Agent Profit</span>
                      <span className="font-mono text-green">{money(kpis.netAgentProfit)}</span>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-line bg-panel p-5 space-y-3">
                  <h3 className="text-sm font-bold text-ink">Balance Position Summary</h3>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between py-1 border-b border-line">
                      <span className="text-ink-soft">Total Commodity Value (Col. 5)</span>
                      <span className="font-mono font-bold text-ink">{money(kpis.totalCommodityVal)}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-line">
                      <span className="text-ink-soft">Less: Freight / Carting (ભાડા / કાર્ટીંગ)</span>
                      <span className="font-mono font-bold text-red">-{money(kpis.totalFreight)}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-line">
                      <span className="text-ink-soft">Net Payable to Farmers</span>
                      <span className="font-mono font-bold text-ink">{money(kpis.totalFarmerNetPayable)}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-line">
                      <span className="text-ink-soft">Already Paid to Farmers</span>
                      <span className="font-mono font-bold text-green">{money(kpis.totalFarmerPaid)}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-line">
                      <span className="text-ink-soft">Buyer Udhar Receivable</span>
                      <span className="font-mono font-bold text-blue">{money(kpis.totalBuyerOutstanding)}</span>
                    </div>
                    <div className="flex justify-between pt-1 text-sm font-bold">
                      <span className="text-ink">APMC 1% Fee Payable</span>
                      <span className="font-mono text-saffron">{money(kpis.totalApmcFee)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ===================================================================== */}
          {/* 5. DAYBOOK / CASHBOOK (રોજમેળ)                                        */}
          {/* ===================================================================== */}
          {section === "daybook" && (
            <div className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const amt = parseFloat(expAmount) || 0;
                  if (amt <= 0 || !expDesc.trim()) return;
                  addAgentLedgerEntry({
                    commissionAgentId: agentId,
                    type: expType,
                    category: expCategory,
                    description: expDesc.trim(),
                    amount: amt,
                    mode: expMode,
                  });
                  setExpDesc("");
                  setExpAmount("");
                }}
                className="grid grid-cols-2 gap-2.5 rounded-2xl border border-line bg-panel p-4 text-xs sm:grid-cols-7"
              >
                <select
                  value={expType}
                  onChange={(e) => setExpType(e.target.value as "expense" | "income")}
                  className="rounded-xl border border-line bg-canvas px-2.5 py-2 font-semibold outline-none"
                >
                  <option value="expense">Expense (-)</option>
                  <option value="income">Income (+)</option>
                </select>
                <input
                  type="text"
                  value={expCategory}
                  onChange={(e) => setExpCategory(e.target.value)}
                  placeholder="Category"
                  className="rounded-xl border border-line bg-canvas px-2.5 py-2 outline-none"
                />
                <input
                  type="text"
                  value={expDesc}
                  onChange={(e) => setExpDesc(e.target.value)}
                  placeholder="Description (e.g. Staff salary, tea)"
                  className="col-span-2 rounded-xl border border-line bg-canvas px-2.5 py-2 outline-none"
                />
                <select
                  value={expMode}
                  onChange={(e) => setExpMode(e.target.value as any)}
                  className="rounded-xl border border-line bg-canvas px-2.5 py-2 font-semibold outline-none"
                >
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Bank Transfer">Bank</option>
                  <option value="Cheque">Cheque</option>
                </select>
                <input
                  type="number"
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                  placeholder="₹ Amount"
                  className="rounded-xl border border-line bg-canvas px-2.5 py-2 font-mono font-bold outline-none"
                />
                <button type="submit" className="rounded-xl bg-green px-3 py-2 font-bold text-white">
                  + Add Entry
                </button>
              </form>

              <div className="rounded-2xl border border-line bg-panel overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line p-4">
                  <h3 className="text-sm font-bold text-ink">Daybook Register (રોજમેળ)</h3>
                  <select
                    value={daybookFilter}
                    onChange={(e) => setDaybookFilter(e.target.value)}
                    className="rounded-xl border border-line bg-canvas px-3 py-1.5 text-xs font-semibold outline-none"
                  >
                    <option value="all">All Entries</option>
                    <option value="income">Income (+)</option>
                    <option value="buyer_recovery">Udhar Recovery (+)</option>
                    <option value="farmer_payout">Farmer Payout (-)</option>
                    <option value="expense">Expenses (-)</option>
                  </select>
                </div>
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-line bg-canvas text-left text-[10px] font-bold uppercase text-ink-soft">
                      <th className="px-4 py-3">Date</th>
                      <th className="px-3 py-3">Type</th>
                      <th className="px-3 py-3">Category</th>
                      <th className="px-3 py-3">Description</th>
                      <th className="px-3 py-3">Mode</th>
                      <th className="px-4 py-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {filteredLedger.map((le) => {
                      const isOut = le.type === "expense" || le.type === "farmer_payout";
                      return (
                        <tr key={le.id} className="hover:bg-canvas/60">
                          <td className="px-4 py-2.5 text-ink-soft">{le.date}</td>
                          <td className="px-3 py-2.5">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                isOut ? "bg-red-soft text-red" : "bg-green-soft text-green"
                              }`}
                            >
                              {le.type.replace("_", " ").toUpperCase()}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 font-semibold text-ink">{le.category}</td>
                          <td className="px-3 py-2.5 text-ink-soft">{le.description}</td>
                          <td className="px-3 py-2.5 font-medium">{le.mode}</td>
                          <td className={`px-4 py-2.5 text-right font-mono font-bold ${isOut ? "text-red" : "text-green"}`}>
                            {isOut ? "-" : "+"}
                            {money(le.amount)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ===================================================================== */}
          {/* 6. FARMER SETTLEMENT LEDGER (ખેડૂત ખાતાવહી)                          */}
          {/* ===================================================================== */}
          {section === "farmer_ledger" && (
            <div className="rounded-2xl border border-line bg-panel overflow-hidden">
              <div className="border-b border-line p-4">
                <h3 className="text-sm font-bold text-ink">Farmer Settlement Ledger (ખેડૂત ખાતાવહી)</h3>
                <p className="text-xs text-ink-soft">
                  Col. 5 Commodity Value minus ભાડા / કાર્ટીંગ = Net Cash Payable to Farmer (Maldhani)
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-line bg-canvas text-left text-[10px] font-bold uppercase text-ink-soft">
                      <th className="px-4 py-3">Gate Pass &amp; Farmer</th>
                      <th className="px-3 py-3">Commodity</th>
                      <th className="px-3 py-3 text-right">Col. 5 Value</th>
                      <th className="px-3 py-3 text-right">ભાડા / કાર્ટીંગ</th>
                      <th className="px-3 py-3 text-right">Net Farmer</th>
                      <th className="px-3 py-3 text-right">Paid</th>
                      <th className="px-3 py-3 text-right">Balance Due</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {arrivals.map((a) => {
                      const gross = round2(
                        sales.filter((s) => s.arrivalId === a.id).reduce((sum, s) => sum + s.commodityAmount, 0)
                      );
                      const freight = round2(a.freightCarting || 0);
                      const net = round2(Math.max(0, gross - freight));
                      const paid = round2(a.farmerPaidAmount || 0);
                      const bal = round2(Math.max(0, net - paid));
                      return (
                        <tr key={a.id} className="hover:bg-canvas/60">
                          <td className="px-4 py-2.5">
                            <div className="font-mono font-bold text-green">{a.gatePassNo}</div>
                            <div className="font-semibold text-ink">{a.farmerName}</div>
                          </td>
                          <td className="px-3 py-2.5 text-ink-soft">{a.commodityName}</td>
                          <td className="px-3 py-2.5 text-right font-mono">{money(gross)}</td>
                          <td className="px-3 py-2.5 text-right font-mono text-red">-{money(freight)}</td>
                          <td className="px-3 py-2.5 text-right font-mono font-bold text-ink">{money(net)}</td>
                          <td className="px-3 py-2.5 text-right font-mono text-green">{money(paid)}</td>
                          <td className="px-3 py-2.5 text-right font-mono font-bold text-saffron">{money(bal)}</td>
                          <td className="px-4 py-2.5 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                onClick={() => setFarmerBillArrival(a)}
                                className="rounded-lg border border-line px-2.5 py-1 font-semibold text-ink-soft hover:border-green hover:text-green"
                              >
                                Farmer Bill
                              </button>
                              {bal > 0 && (
                                <button
                                  onClick={() =>
                                    recordFarmerSettlement({ arrivalId: a.id, amount: bal, mode: "Cash" })
                                  }
                                  className="rounded-lg bg-green px-2.5 py-1 font-bold text-white"
                                >
                                  Pay {money(bal)}
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ===================================================================== */}
          {/* 7. BUYER UDHAR LEDGER (ગ્રાહક ઉધાર ખાતા)                              */}
          {/* ===================================================================== */}
          {section === "buyer_ledger" && (
            <div className="rounded-2xl border border-line bg-panel overflow-hidden">
              <div className="flex items-center justify-between border-b border-line p-4">
                <div>
                  <h3 className="text-sm font-bold text-ink">Buyer Udhar Ledger (ગ્રાહક ઉધાર ખાતા)</h3>
                  <p className="text-xs text-ink-soft">
                    Total Outstanding: <b className="font-mono text-red">{money(kpis.totalBuyerOutstanding)}</b>
                  </p>
                </div>
              </div>
              <div className="divide-y divide-line">
                {buyers.map((b) => {
                  const buyerSalesCount = sales.filter((s) => s.buyerId === b.id).length;
                  return (
                    <div key={b.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="font-bold text-ink text-sm">{b.name[lang]}</div>
                        <div className="text-xs text-ink-soft">
                          {buyerSalesCount} Bills · Last: {b.last}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <div className="text-[10px] uppercase text-ink-soft">Udhar Balance</div>
                          <div className={`font-mono text-base font-bold ${b.outstanding > 0 ? "text-red" : "text-green"}`}>
                            {money(b.outstanding)}
                          </div>
                        </div>
                        {b.outstanding > 0 && (
                          <button
                            onClick={() => {
                              setUdharCollectBuyerId(b.id);
                              setUdharCollectAmt(String(b.outstanding));
                            }}
                            className="rounded-xl bg-blue-soft px-3 py-2 text-xs font-bold text-blue hover:bg-blue hover:text-white"
                          >
                            Collect Payment
                          </button>
                        )}
                      </div>

                      {udharCollectBuyerId === b.id && (
                        <div className="w-full flex flex-wrap items-center gap-2 rounded-xl bg-canvas p-3 text-xs">
                          <span className="font-semibold text-ink">Collect from {b.name[lang]}:</span>
                          <input
                            type="number"
                            value={udharCollectAmt}
                            onChange={(e) => setUdharCollectAmt(e.target.value)}
                            className="w-28 rounded-lg border border-line bg-panel px-2.5 py-1.5 font-mono font-bold outline-none"
                          />
                          <select
                            value={udharCollectMode}
                            onChange={(e) => setUdharCollectMode(e.target.value as any)}
                            className="rounded-lg border border-line bg-panel px-2.5 py-1.5 outline-none"
                          >
                            <option value="Cash">Cash</option>
                            <option value="UPI">UPI</option>
                            <option value="Bank Transfer">Bank Transfer</option>
                          </select>
                          <button
                            onClick={() => {
                              collectBuyerUdhar({
                                buyerId: b.id,
                                commissionAgentId: agentId,
                                amount: parseFloat(udharCollectAmt) || 0,
                                mode: udharCollectMode,
                              });
                              setUdharCollectBuyerId(null);
                            }}
                            className="rounded-lg bg-green px-3 py-1.5 font-bold text-white"
                          >
                            Confirm Receipt
                          </button>
                          <button
                            onClick={() => setUdharCollectBuyerId(null)}
                            className="rounded-lg border border-line px-3 py-1.5 text-ink-soft"
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ===================================================================== */}
          {/* 8. GUTKA USERS                                                        */}
          {/* ===================================================================== */}
          {section === "gutka_users" && (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="lg:col-span-8 rounded-2xl border border-line bg-panel overflow-hidden">
                <div className="border-b border-line p-4">
                  <h3 className="text-sm font-bold text-ink">Gutka Users under {currentAgent.name[lang]}</h3>
                  <p className="text-xs text-ink-soft">
                    Sub-users authorized to record digital vegetable sales in the Gutka register
                  </p>
                </div>
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-line bg-canvas text-left text-[10px] font-bold uppercase text-ink-soft">
                      <th className="px-4 py-3">User Code</th>
                      <th className="px-3 py-3">Name</th>
                      <th className="px-3 py-3">Phone</th>
                      <th className="px-3 py-3 text-right">Sales Entries</th>
                      <th className="px-3 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {gutkaUsers.map((u) => {
                      const userSales = sales.filter((s) => s.gutkaUserId === u.id).length;
                      return (
                        <tr key={u.id}>
                          <td className="px-4 py-3 font-mono font-bold text-green">{u.code}</td>
                          <td className="px-3 py-3 font-semibold text-ink">{u.name}</td>
                          <td className="px-3 py-3 text-ink-soft">{u.phone || "—"}</td>
                          <td className="px-3 py-3 text-right font-mono font-bold">{userSales}</td>
                          <td className="px-3 py-3">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                u.active ? "bg-green-soft text-green" : "bg-line text-ink-soft"
                              }`}
                            >
                              {u.active ? "Active" : "Disabled"}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              onClick={() => toggleGutkaUserActive(u.id)}
                              className="rounded-lg border border-line px-2.5 py-1 font-semibold text-ink-soft hover:text-ink"
                            >
                              {u.active ? "Disable" : "Activate"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <form
                onSubmit={handleAddGutkaUser}
                className="lg:col-span-4 rounded-2xl border border-line bg-panel p-4 space-y-3 h-fit"
              >
                <h3 className="text-sm font-bold text-ink">+ Add New Gutka User</h3>
                <div>
                  <label className="block text-xs font-semibold text-ink-soft">Full Name *</label>
                  <input
                    type="text"
                    value={newGuName}
                    onChange={(e) => setNewGuName(e.target.value)}
                    placeholder="e.g. Maheshbhai Parmar"
                    className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm outline-none focus:border-green"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-soft">Mobile Number</label>
                  <input
                    type="text"
                    value={newGuPhone}
                    onChange={(e) => setNewGuPhone(e.target.value)}
                    placeholder="e.g. 98250 99887"
                    className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm outline-none focus:border-green"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-green py-2.5 text-sm font-bold text-white shadow-sm hover:opacity-95"
                >
                  Create Gutka User
                </button>
              </form>
            </div>
          )}

          {/* ===================================================================== */}
          {/* 9. RENT, VERA & FEE SETTINGS                                          */}
          {/* ===================================================================== */}
          {section === "settings" && (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <div className="rounded-2xl border border-line bg-panel p-5 space-y-4">
                <h3 className="text-base font-bold text-ink">APMC Fee &amp; Commission Configuration</h3>
                <p className="text-xs text-ink-soft">
                  Both percentages are calculated independently on the original Commodity Amount.
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-ink-soft">APMC Market Fee (%)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={apmcPct}
                      onChange={(e) => setApmcPct(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 font-mono text-sm font-bold outline-none focus:border-green"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-ink-soft">Commission Agent Charge (%)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={commPct}
                      onChange={(e) => setCommPct(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 font-mono text-sm font-bold outline-none focus:border-green"
                    />
                  </div>
                </div>
                {savedCfgMsg && <div className="text-xs font-semibold text-green">{savedCfgMsg}</div>}
                <button
                  onClick={() => {
                    updateApmcFeeConfig({
                      apmcFeePercent: Math.max(0, parseFloat(apmcPct) || 0),
                      commissionPercent: Math.max(0, parseFloat(commPct) || 0),
                    });
                    setSavedCfgMsg("Fee percentages updated for all new Gutka sales!");
                  }}
                  className="rounded-xl bg-green px-4 py-2 text-xs font-bold text-white"
                >
                  Save Fee Configuration
                </button>
              </div>

              <div className="rounded-2xl border border-line bg-panel p-5 space-y-3">
                <h3 className="text-base font-bold text-ink">Stall Rent &amp; Vera Tax Summary</h3>
                <div className="space-y-2 text-xs">
                  {agentRentBills.map((r) => (
                    <div key={r.id} className="flex items-center justify-between rounded-xl bg-canvas p-3">
                      <div>
                        <div className="font-bold text-ink">
                          {r.monthLabel[lang]} · Shop {r.shopNo}
                        </div>
                        <div className="text-ink-soft">Due: {r.dueDate}</div>
                      </div>
                      <div className="text-right font-mono font-bold text-ink">{money(r.totalPayable)}</div>
                    </div>
                  ))}
                  {agentVeraShares.map((v) => (
                    <div key={v.id} className="flex items-center justify-between rounded-xl bg-canvas p-3">
                      <div>
                        <div className="font-bold text-ink">
                          Vera Tax ({v.sharePercent}%) · Shop {v.shopNo}
                        </div>
                        <div className="text-ink-soft">Due: {v.dueDate}</div>
                      </div>
                      <div className="text-right font-mono font-bold text-blue">{money(v.shareAmount)}</div>
                    </div>
                  ))}
                  {agentRentBills.length === 0 && agentVeraShares.length === 0 && (
                    <div className="text-ink-soft">No pending rent or Vera bills for Stall {currentAgent.stall}.</div>
                  )}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {pattiArrival && <PattiModal arrival={pattiArrival} sales={sales} onClose={() => setPattiArrival(null)} />}
      {farmerBillArrival && (
        <FarmerBillModal arrival={farmerBillArrival} sales={sales} onClose={() => setFarmerBillArrival(null)} />
      )}
      {billSale && <BuyerBillModal sale={billSale} onClose={() => setBillSale(null)} />}
    </div>
  );
}

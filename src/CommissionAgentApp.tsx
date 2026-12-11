import { useMemo, useState } from "react";
import { useI18n, money } from "./i18n";
import { traderRows } from "./data";
import { initialRentBills, initialVeraShares } from "./rentData";
import {
  useApmcWorkflow,
  addGutkaUser,
  toggleGutkaUserActive,
  updateApmcFeeConfig,
  round2,
  type ArrivalRecord,
  type GutkaSaleEntry,
} from "./apmcStore";
import { BuyerBillModal, PattiModal } from "./GutkaApp";

type Tab = "arrivals" | "patti" | "gutka_users" | "settings";

export default function CommissionAgentApp() {
  const { lang } = useI18n();
  const [agentId, setAgentId] = useState("t7");
  const [tab, setTab] = useState<Tab>("arrivals");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const { arrivals, sales, gutkaUsers, feeConfig, buyers } = useApmcWorkflow(agentId);
  const currentAgent = traderRows.find((t) => t.id === agentId) || traderRows[0];

  // Modals
  const [pattiArrival, setPattiArrival] = useState<ArrivalRecord | null>(null);
  const [billSale, setBillSale] = useState<GutkaSaleEntry | null>(null);

  // Add Gutka User form
  const [newGuName, setNewGuName] = useState("");
  const [newGuPhone, setNewGuPhone] = useState("");

  // Fee config edit
  const [apmcPct, setApmcPct] = useState(String(feeConfig.apmcFeePercent));
  const [commPct, setCommPct] = useState(String(feeConfig.commissionPercent));
  const [savedCfgMsg, setSavedCfgMsg] = useState("");

  const kpis = useMemo(() => {
    const received = arrivals.reduce((s, a) => s + a.receivedDagina, 0);
    const sold = arrivals.reduce((s, a) => s + a.soldDagina, 0);
    const remaining = arrivals.reduce((s, a) => s + a.remainingDagina, 0);
    const totalSalesVal = round2(sales.reduce((s, x) => s + x.grandTotal, 0));
    const totalCommission = round2(sales.reduce((s, x) => s + x.commissionCharge, 0));
    return { received, sold, remaining, totalSalesVal, totalCommission };
  }, [arrivals, sales]);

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

  const agentRentBills = initialRentBills.filter((b) => b.traderId === agentId);
  const agentVeraShares = initialVeraShares.filter((v) => v.traderId === agentId);

  const handleAddGutkaUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGuName.trim()) return;
    addGutkaUser({ name: newGuName, phone: newGuPhone, commissionAgentId: agentId });
    setNewGuName("");
    setNewGuPhone("");
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6 pb-24">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-panel p-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-green-soft px-2.5 py-0.5 text-[11px] font-bold text-green">
              COMMISSION AGENT · કમિશન એજન્ટ / આડતિયા
            </span>
            <span className="rounded-lg bg-saffron-soft px-2.5 py-0.5 font-mono text-[11px] font-bold text-saffron">
              Stall {currentAgent.stall}
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-ink">{currentAgent.name[lang]}</h1>
          <p className="text-xs text-ink-soft">
            Automatic Gate Pass arrivals, Dagina inventory tracking, Gutka Users &amp; Farmer Patti (પટ્ટી)
          </p>
        </div>

        <div>
          <label className="block text-[10px] font-semibold uppercase text-ink-soft">Switch Commission Agent Account</label>
          <select
            value={agentId}
            onChange={(e) => setAgentId(e.target.value)}
            className="mt-1 rounded-xl border border-line bg-canvas px-3.5 py-2 text-sm font-semibold text-ink outline-none focus:border-green"
          >
            {traderRows.map((tr) => (
              <option key={tr.id} value={tr.id}>
                {tr.name[lang]} (Stall {tr.stall})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-line bg-panel p-4">
          <div className="text-xs font-semibold uppercase text-ink-soft">Total Received Dagina</div>
          <div className="mt-1 font-mono text-2xl font-bold text-ink">{kpis.received}</div>
          <div className="mt-1 text-xs text-ink-soft">{arrivals.length} Gate Pass consignments</div>
        </div>
        <div className="rounded-xl border border-line bg-panel p-4">
          <div className="text-xs font-semibold uppercase text-ink-soft">Sold / Remaining Dagina</div>
          <div className="mt-1 font-mono text-2xl font-bold text-green">
            {kpis.sold} <span className="text-base text-saffron">/ {kpis.remaining} left</span>
          </div>
          <div className="mt-1 text-xs text-ink-soft">Real-time Gutka deduction</div>
        </div>
        <div className="rounded-xl border border-line bg-panel p-4">
          <div className="text-xs font-semibold uppercase text-ink-soft">Total Sales Billed</div>
          <div className="mt-1 font-mono text-2xl font-bold text-ink">{money(kpis.totalSalesVal)}</div>
          <div className="mt-1 text-xs text-ink-soft">{sales.length} Gutka sales entries</div>
        </div>
        <div className="rounded-xl border border-line bg-panel p-4">
          <div className="text-xs font-semibold uppercase text-ink-soft">Commission Earned ({feeConfig.commissionPercent}%)</div>
          <div className="mt-1 font-mono text-2xl font-bold text-blue">{money(kpis.totalCommission)}</div>
          <div className="mt-1 text-xs text-ink-soft">{gutkaUsers.filter((u) => u.active).length} active Gutka Users</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap border-b border-line">
        {(
          [
            { id: "arrivals", label: "Arrivals & Dagina (માલની આવક)" },
            { id: "patti", label: "Digital Patti & Bills (પટ્ટી)" },
            { id: "gutka_users", label: `Gutka Users (${gutkaUsers.length})` },
            { id: "settings", label: "Rent, Vera & Fee Rules" },
          ] as { id: Tab; label: string }[]
        ).map((tb) => (
          <button
            key={tb.id}
            onClick={() => setTab(tb.id)}
            className={`border-b-2 px-5 py-3 text-sm font-semibold transition-colors ${
              tab === tb.id ? "border-green text-green" : "border-transparent text-ink-soft hover:text-ink"
            }`}
          >
            {tb.label}
          </button>
        ))}
      </div>

      {/* TAB 1: ARRIVAL MANAGEMENT TABLE + FARMER SUMMARY CARDS */}
      {tab === "arrivals" && (
        <div className="space-y-5">
          {/* Farmer-wise Arrival Summary Cards */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {arrivals.slice(0, 4).map((arr) => {
              const arrSales = sales.filter((s) => s.arrivalId === arr.id);
              const pctSold = arr.receivedDagina > 0 ? Math.round((arr.soldDagina / arr.receivedDagina) * 100) : 0;
              return (
                <div key={arr.id} className="rounded-2xl border border-line bg-panel p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-bold text-ink">
                        {arr.farmerName} · <span className="text-green">{arr.commodityName}</span> ·{" "}
                        <span className="font-mono text-xs text-ink-soft">{arr.gatePassNo}</span>
                      </div>
                      <div className="text-xs text-ink-soft">
                        {arr.farmerAddress} · Vehicle: {arr.vehicleNo}
                      </div>
                    </div>
                    <button
                      onClick={() => setPattiArrival(arr)}
                      className="rounded-xl bg-blue-soft px-3 py-1.5 text-xs font-bold text-blue hover:bg-blue hover:text-white"
                    >
                      View Patti
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-canvas p-2.5 text-center text-xs">
                    <div>
                      <div className="text-[10px] text-ink-soft">Received</div>
                      <div className="font-mono text-base font-bold text-ink">{arr.receivedDagina} Dagina</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-ink-soft">Sold</div>
                      <div className="font-mono text-base font-bold text-green">{arr.soldDagina} Dagina</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-ink-soft">Remaining</div>
                      <div className="font-mono text-base font-bold text-saffron">{arr.remainingDagina} Dagina</div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-semibold">
                      <span className="text-green">{pctSold}% sold</span>
                      <span className="text-saffron">{100 - pctSold}% remaining</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-line">
                      <div className="h-full rounded-full bg-green" style={{ width: `${pctSold}%` }} />
                    </div>
                  </div>

                  {arrSales.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {arrSales.map((s) => (
                        <span key={s.id} className="rounded-lg border border-line bg-canvas px-2 py-0.5 text-[11px]">
                          {s.buyerName}: <b>{s.daginaSold} Dagina</b>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Filter Bar */}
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

          {/* Full Arrival Management Table */}
          <div className="rounded-2xl border border-line bg-panel overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-line bg-canvas text-left text-[10px] font-bold uppercase tracking-wider text-ink-soft">
                    <th className="px-4 py-3">Gate Pass No</th>
                    <th className="px-3 py-3">Arrival Date &amp; Time</th>
                    <th className="px-3 py-3">Farmer / Supplier</th>
                    <th className="px-3 py-3">Village / Address</th>
                    <th className="px-3 py-3">Commodity</th>
                    <th className="px-3 py-3">Vehicle No</th>
                    <th className="px-3 py-3 text-right">Received</th>
                    <th className="px-3 py-3 text-right">Sold</th>
                    <th className="px-3 py-3 text-right">Remaining</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Patti</th>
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
                        <button
                          onClick={() => setPattiArrival(a)}
                          className="rounded-lg border border-line px-2.5 py-1 font-semibold text-blue hover:bg-blue-soft"
                        >
                          Open Patti
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: DIGITAL PATTI & BUYER BILLS */}
      {tab === "patti" && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-line bg-panel overflow-hidden">
            <div className="border-b border-line p-4">
              <h3 className="text-sm font-bold text-ink">All Gutka Sales &amp; Buyer Bills ({sales.length})</h3>
              <p className="text-xs text-ink-soft">
                Individual buyer bills and consolidated farmer-wise Patti (પટ્ટી)
              </p>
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
                    <th className="px-3 py-3 text-right">Commodity Amt</th>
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
                        <div className="font-mono text-[10px] text-ink-soft">{s.gatePassNo} · {s.commodityName}</div>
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

          {/* Buyer Udhar Summary */}
          <div className="rounded-2xl border border-line bg-panel p-4">
            <h3 className="text-sm font-bold text-ink">Registered Buyers · Outstanding (Udhar)</h3>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {buyers.map((b) => (
                <div key={b.id} className="rounded-xl border border-line bg-canvas p-3 text-xs">
                  <div className="font-bold text-ink">{b.name[lang]}</div>
                  <div className="mt-1 font-mono text-base font-bold text-red">{money(b.outstanding)}</div>
                  <div className="mt-0.5 text-[10px] text-ink-soft">Last: {b.last}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: GUTKA USERS MANAGEMENT */}
      {tab === "gutka_users" && (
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

          <form onSubmit={handleAddGutkaUser} className="lg:col-span-4 rounded-2xl border border-line bg-panel p-4 space-y-3 h-fit">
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

      {/* TAB 4: RENT, VERA & CONFIGURABLE FEE RULES */}
      {tab === "settings" && (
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
                    <div className="font-bold text-ink">{r.monthLabel[lang]} · Shop {r.shopNo}</div>
                    <div className="text-ink-soft">Due: {r.dueDate}</div>
                  </div>
                  <div className="text-right font-mono font-bold text-ink">{money(r.totalPayable)}</div>
                </div>
              ))}
              {agentVeraShares.map((v) => (
                <div key={v.id} className="flex items-center justify-between rounded-xl bg-canvas p-3">
                  <div>
                    <div className="font-bold text-ink">Vera Tax ({v.sharePercent}%) · Shop {v.shopNo}</div>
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

      {pattiArrival && <PattiModal arrival={pattiArrival} sales={sales} onClose={() => setPattiArrival(null)} />}
      {billSale && <BuyerBillModal sale={billSale} onClose={() => setBillSale(null)} />}
    </div>
  );
}

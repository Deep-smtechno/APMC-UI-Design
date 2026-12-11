import { useMemo, useRef, useState } from "react";
import { useI18n, LANGS, money } from "./i18n";
import { traderRows } from "./data";
import {
  useApmcWorkflow,
  calculateSaleFromLines,
  recordGutkaSale,
  markOnlineSaleReceived,
  round2,
  type ArrivalRecord,
  type GutkaSaleEntry,
  type PaymentMode,
  type OnlinePaymentStatus,
} from "./apmcStore";

type GutkaScreen = "arrivals" | "sale" | "register" | "more";

const inputCls =
  "w-full rounded-xl border border-line bg-canvas px-3 py-2.5 text-sm outline-none transition-colors focus:border-green focus:bg-panel";
const labelCls = "mb-1 block text-[11px] font-semibold text-ink-soft";

/* ---------- Individual Buyer Bill Modal ---------- */
export function BuyerBillModal({ sale, onClose }: { sale: GutkaSaleEntry; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-line bg-panel p-5 shadow-2xl">
        <div className="border-b-2 border-dashed border-line pb-3 text-center">
          <div className="text-[11px] font-bold uppercase tracking-wider text-green">
            {sale.commissionAgentName} · Stall {sale.stallNo}
          </div>
          <h3 className="mt-0.5 text-base font-bold text-ink">DIGITAL SALES BILL · વેચાણ બિલ</h3>
          <div className="mt-1 flex items-center justify-center gap-2 text-xs">
            <span className="rounded-full bg-green-soft px-2.5 py-0.5 font-mono font-bold text-green">{sale.billNo}</span>
            <span className="rounded-full bg-canvas px-2.5 py-0.5 font-mono text-ink-soft">GP: {sale.gatePassNo}</span>
          </div>
        </div>

        <div className="mt-3 space-y-2 text-xs">
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-canvas p-2.5">
            <div>
              <span className="block text-[10px] text-ink-soft">Buyer (ખરીદનાર)</span>
              <span className="font-bold text-ink">{sale.buyerName}</span>
            </div>
            <div className="text-right">
              <span className="block text-[10px] text-ink-soft">Date &amp; Time</span>
              <span className="font-medium text-ink">
                {sale.createdAtDate} · {sale.createdAtTime}
              </span>
            </div>
          </div>

          <div className="flex justify-between text-ink-soft">
            <span>
              Farmer (ખેડૂત): <b className="text-ink">{sale.farmerName}</b>
            </span>
            <span>
              Produce: <b className="text-ink">{sale.commodityName}</b>
            </span>
          </div>

          <div className="rounded-xl border border-line bg-canvas p-3 space-y-1.5">
            <div className="flex justify-between">
              <span className="text-ink-soft">Dagina Sold (દાગીના):</span>
              <span className="font-mono font-bold text-ink">{sale.daginaSold} Dagina</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-soft">Actual Weight (વજન):</span>
              <span className="font-mono font-bold text-ink">{sale.actualWeightKg} kg</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-soft">Rate per 20 kg (ભાવ / ૨૦ કિ.ગ્રા.):</span>
              <span className="font-mono font-bold text-ink">{money(sale.ratePer20Kg)}</span>
            </div>
            <div className="border-t border-line pt-1.5 flex justify-between font-semibold">
              <span className="text-ink">
                Commodity Amount ({sale.actualWeightKg} ÷ 20 × {sale.ratePer20Kg}):
              </span>
              <span className="font-mono text-ink">{money(sale.commodityAmount)}</span>
            </div>
            <div className="flex justify-between text-ink-soft">
              <span>APMC Market Fee ({sale.apmcFeePercent}%):</span>
              <span className="font-mono">+{money(sale.apmcMarketFee)}</span>
            </div>
            <div className="flex justify-between text-ink-soft">
              <span>Commission Agent Charges ({sale.commissionPercent}%):</span>
              <span className="font-mono">+{money(sale.commissionCharge)}</span>
            </div>
            <div className="flex justify-between text-ink-soft">
              <span>Trolley Charges:</span>
              <span className="font-mono">+{money(sale.trolleyCharge)}</span>
            </div>
            <div className="flex justify-between text-ink-soft">
              <span>Hamali Charges (હમાલી):</span>
              <span className="font-mono">+{money(sale.hamaliCharge)}</span>
            </div>
            <div className="border-t border-line pt-2 flex justify-between text-sm font-bold">
              <span className="text-ink">Grand Total Payable:</span>
              <span className="font-mono text-base text-green">{money(sale.grandTotal)}</span>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-ink-soft">
              Mode:{" "}
              <b className="uppercase text-ink">
                {sale.paymentMode === "udhar"
                  ? "Credit / Udhar (ઉધાર)"
                  : sale.paymentMode === "online"
                    ? "Online (ઓનલાઇન)"
                    : "Cash (રોકડ)"}
              </b>
            </span>
            <span className="text-[11px] text-ink-soft">By: {sale.gutkaUserName}</span>
          </div>
          {sale.onlineRef && (
            <div className="text-[11px] text-ink-soft">
              Online Ref: <span className="font-mono font-semibold text-ink">{sale.onlineRef}</span> (
              {sale.onlineStatus === "received" ? "Confirmed" : "Pending Confirmation"})
            </div>
          )}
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
            Print / PDF Bill
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- Consolidated Farmer-wise Patti (પટ્ટી) Modal ---------- */
export function PattiModal({
  arrival,
  sales,
  onClose,
}: {
  arrival: ArrivalRecord;
  sales: GutkaSaleEntry[];
  onClose: () => void;
}) {
  const arrivalSales = sales.filter((s) => s.arrivalId === arrival.id);
  const totals = arrivalSales.reduce(
    (acc, s) => ({
      dagina: acc.dagina + s.daginaSold,
      weight: round2(acc.weight + s.actualWeightKg),
      commodityAmt: round2(acc.commodityAmt + s.commodityAmount),
      marketFee: round2(acc.marketFee + s.apmcMarketFee),
      commission: round2(acc.commission + s.commissionCharge),
      hamali: round2(acc.hamali + s.hamaliCharge),
      trolley: round2(acc.trolley + s.trolleyCharge),
      grandTotal: round2(acc.grandTotal + s.grandTotal),
    }),
    { dagina: 0, weight: 0, commodityAmt: 0, marketFee: 0, commission: 0, hamali: 0, trolley: 0, grandTotal: 0 }
  );

  const pattiNo = `PT-${arrival.gatePassNo.replace("GP-", "")}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-2xl border border-line bg-panel p-6 shadow-2xl">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-line pb-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-green">
              CONSOLIDATED FARMER PATTI · ખેડૂત વેચાણ પટ્ટી
            </div>
            <h2 className="mt-0.5 text-xl font-bold text-ink">
              {arrival.commissionAgentName}{" "}
              <span className="ml-2 rounded-lg bg-saffron-soft px-2.5 py-0.5 font-mono text-sm text-saffron">
                Stall {arrival.stallNo}
              </span>
            </h2>
            <p className="mt-1 text-xs text-ink-soft">
              Patti No: <b className="font-mono text-ink">{pattiNo}</b> · Gate Pass:{" "}
              <b className="font-mono text-ink">{arrival.gatePassNo}</b> · Date: <b>{arrival.arrivalDate}</b>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-xl bg-green px-4 py-2 text-xs font-bold text-white shadow-sm"
            >
              Print / Download PDF Patti
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-line px-3 py-2 text-xs font-semibold text-ink-soft hover:bg-canvas"
            >
              Close
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-line bg-canvas p-3.5 text-xs sm:grid-cols-6">
          <div>
            <span className="block text-[10px] text-ink-soft">Farmer / Supplier</span>
            <span className="font-bold text-ink">{arrival.farmerName}</span>
          </div>
          <div>
            <span className="block text-[10px] text-ink-soft">Address / Village</span>
            <span className="font-medium text-ink">{arrival.farmerAddress || "—"}</span>
          </div>
          <div>
            <span className="block text-[10px] text-ink-soft">Vehicle No</span>
            <span className="font-mono font-semibold text-ink">{arrival.vehicleNo}</span>
          </div>
          <div>
            <span className="block text-[10px] text-ink-soft">Commodity</span>
            <span className="font-bold text-green">{arrival.commodityName}</span>
          </div>
          <div>
            <span className="block text-[10px] text-ink-soft">Received / Sold</span>
            <span className="font-mono font-bold text-ink">
              {arrival.receivedDagina} / {arrival.soldDagina} Dagina
            </span>
          </div>
          <div>
            <span className="block text-[10px] text-ink-soft">Remaining Dagina</span>
            <span className={`font-mono font-bold ${arrival.remainingDagina > 0 ? "text-saffron" : "text-green"}`}>
              {arrival.remainingDagina} Dagina
            </span>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto rounded-xl border border-line">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-line bg-canvas text-left text-[10px] font-bold uppercase tracking-wider text-ink-soft">
                <th className="px-3 py-2.5">Sr.</th>
                <th className="px-3 py-2.5">Buyer Name</th>
                <th className="px-3 py-2.5">Commodity</th>
                <th className="px-3 py-2.5 text-right">Dagina</th>
                <th className="px-3 py-2.5 text-right">Weight (kg)</th>
                <th className="px-3 py-2.5 text-right">Rate/20kg</th>
                <th className="px-3 py-2.5 text-right">Commodity Amt</th>
                <th className="px-3 py-2.5 text-right">Mkt Fee</th>
                <th className="px-3 py-2.5 text-right">Comm.</th>
                <th className="px-3 py-2.5 text-right">Hamali</th>
                <th className="px-3 py-2.5 text-right">Trolley</th>
                <th className="px-3 py-2.5 text-right">Total Amt</th>
                <th className="px-3 py-2.5">Mode</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {arrivalSales.map((s, idx) => (
                <tr key={s.id} className="hover:bg-canvas/60">
                  <td className="px-3 py-2 font-mono">{idx + 1}</td>
                  <td className="px-3 py-2 font-semibold text-ink">{s.buyerName}</td>
                  <td className="px-3 py-2 text-ink-soft">{s.commodityName}</td>
                  <td className="px-3 py-2 text-right font-mono font-bold">{s.daginaSold}</td>
                  <td className="px-3 py-2 text-right font-mono">{s.actualWeightKg}</td>
                  <td className="px-3 py-2 text-right font-mono">{money(s.ratePer20Kg)}</td>
                  <td className="px-3 py-2 text-right font-mono font-semibold text-ink">{money(s.commodityAmount)}</td>
                  <td className="px-3 py-2 text-right font-mono text-ink-soft">{money(s.apmcMarketFee)}</td>
                  <td className="px-3 py-2 text-right font-mono text-ink-soft">{money(s.commissionCharge)}</td>
                  <td className="px-3 py-2 text-right font-mono text-ink-soft">{money(s.hamaliCharge)}</td>
                  <td className="px-3 py-2 text-right font-mono text-ink-soft">{money(s.trolleyCharge)}</td>
                  <td className="px-3 py-2 text-right font-mono font-bold text-green">{money(s.grandTotal)}</td>
                  <td className="px-3 py-2 uppercase font-semibold">{s.paymentMode}</td>
                </tr>
              ))}
              {arrivalSales.length === 0 && (
                <tr>
                  <td colSpan={13} className="py-8 text-center text-ink-soft">
                    No sales recorded yet against this arrival.
                  </td>
                </tr>
              )}
            </tbody>
            {arrivalSales.length > 0 && (
              <tfoot>
                <tr className="border-t-2 border-line bg-green-soft/40 font-bold text-ink">
                  <td colSpan={3} className="px-3 py-2.5">
                    TOTAL ({arrivalSales.length} Bills)
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono">{totals.dagina}</td>
                  <td className="px-3 py-2.5 text-right font-mono">{totals.weight} kg</td>
                  <td className="px-3 py-2.5 text-right">—</td>
                  <td className="px-3 py-2.5 text-right font-mono text-ink">{money(totals.commodityAmt)}</td>
                  <td className="px-3 py-2.5 text-right font-mono">{money(totals.marketFee)}</td>
                  <td className="px-3 py-2.5 text-right font-mono">{money(totals.commission)}</td>
                  <td className="px-3 py-2.5 text-right font-mono">{money(totals.hamali)}</td>
                  <td className="px-3 py-2.5 text-right font-mono">{money(totals.trolley)}</td>
                  <td className="px-3 py-2.5 text-right font-mono text-green">{money(totals.grandTotal)}</td>
                  <td className="px-3 py-2.5"></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-green/25 bg-green-soft/40 p-3 text-xs">
            <div className="font-bold text-green">Farmer Produce Value (Separate for Farmer Settlement)</div>
            <div className="mt-1 flex justify-between font-mono text-sm font-bold text-ink">
              <span>Gross Commodity Value:</span>
              <span>{money(totals.commodityAmt)}</span>
            </div>
          </div>
          <div className="rounded-xl border border-line bg-canvas p-3 text-xs">
            <div className="font-bold text-ink-soft">Buyer-Side Fees &amp; Charges Receivable</div>
            <div className="mt-1 flex justify-between font-mono text-sm font-bold text-ink">
              <span>Total Receivable from Buyers:</span>
              <span className="text-green">{money(totals.grandTotal)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Mobile Phone Shell for Gutka User ---------- */
export default function GutkaApp() {
  return (
    <div className="grid min-h-full place-items-center bg-[radial-gradient(circle_at_20%_10%,#eaf4ec,transparent_55%),radial-gradient(circle_at_85%_85%,#fff3e0,transparent_50%)] p-3 sm:p-6">
      <div className="relative aspect-[390/800] h-[min(800px,calc(100dvh-6rem))] max-h-[800px] w-full max-w-[min(440px,95vw)] overflow-hidden rounded-[2.5rem] border-[8px] border-ink bg-canvas shadow-2xl sm:border-[10px] sm:rounded-[2.8rem]">
        <div className="absolute left-1/2 top-0 z-30 h-5 w-28 -translate-x-1/2 rounded-b-2xl bg-ink sm:h-6 sm:w-32" />
        <GutkaPhone />
      </div>
    </div>
  );
}

function GutkaPhone() {
  const { lang } = useI18n();
  const [screen, setScreen] = useState<GutkaScreen>("sale");
  const [selectedAgentId, setSelectedAgentId] = useState("t7");
  const { arrivals, sales, gutkaUsers, feeConfig, buyers } = useApmcWorkflow(selectedAgentId);

  const activeUsers = gutkaUsers.filter((u) => u.active);
  const [selectedGutkaUserId, setSelectedGutkaUserId] = useState<string>(activeUsers[0]?.id || "gu-1");
  const currentGutkaUser =
    activeUsers.find((u) => u.id === selectedGutkaUserId) || activeUsers[0] || gutkaUsers[0];

  const availableArrivals = useMemo(() => arrivals.filter((a) => a.remainingDagina > 0), [arrivals]);
  const [selectedArrivalId, setSelectedArrivalId] = useState<string>(availableArrivals[0]?.id || arrivals[0]?.id || "");
  const currentArrival =
    arrivals.find((a) => a.id === selectedArrivalId) || availableArrivals[0] || arrivals[0];

  const [viewBill, setViewBill] = useState<GutkaSaleEntry | null>(null);
  const [viewPattiArrival, setViewPattiArrival] = useState<ArrivalRecord | null>(null);

  const currentAgent = traderRows.find((t) => t.id === selectedAgentId);

  const tabs: { id: GutkaScreen; icon: string; label: string; primary?: boolean }[] = [
    {
      id: "arrivals",
      icon: "M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10",
      label: `Arrivals (${availableArrivals.length})`,
    },
    { id: "sale", icon: "M12 5v14M5 12h14", label: "Gutka Sale", primary: true },
    {
      id: "register",
      icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2",
      label: `Bills (${sales.length})`,
    },
    { id: "more", icon: "M5 12h.01M12 12h.01M19 12h.01", label: "Account" },
  ];

  return (
    <div className="flex h-full flex-col">
      {/* Phone Status Header */}
      <div className="flex shrink-0 items-center justify-between bg-panel px-4 pb-2 pt-7 text-[11px] font-semibold border-b border-line">
        <div className="min-w-0 truncate">
          <span className="text-saffron font-bold">ગુટકા</span> · {currentAgent?.name[lang]} ({currentAgent?.stall})
        </div>
        <span className="shrink-0 flex items-center gap-1 text-green">
          <span className="size-1.5 rounded-full bg-green" />
          {currentGutkaUser?.code || "GU"}
        </span>
      </div>

      {/* Scrollable Screen Body */}
      <div className="min-h-0 flex-1 overflow-y-auto px-3.5 pb-4 pt-2.5">
        {screen === "sale" && (
          <GutkaSaleScreen
            arrivals={arrivals}
            currentArrival={currentArrival}
            onSelectArrival={setSelectedArrivalId}
            buyers={buyers}
            feeConfig={feeConfig}
            currentGutkaUser={currentGutkaUser}
            lang={lang}
            onSaleSaved={(sale) => setViewBill(sale)}
            onOpenPatti={(arr) => setViewPattiArrival(arr)}
          />
        )}

        {screen === "arrivals" && (
          <GutkaArrivalsScreen
            arrivals={arrivals}
            onSell={(arr) => {
              setSelectedArrivalId(arr.id);
              setScreen("sale");
            }}
            onOpenPatti={(arr) => setViewPattiArrival(arr)}
          />
        )}

        {screen === "register" && (
          <GutkaRegisterScreen sales={sales} onViewBill={(s) => setViewBill(s)} />
        )}

        {screen === "more" && (
          <GutkaAccountScreen
            selectedAgentId={selectedAgentId}
            onChangeAgent={(id) => setSelectedAgentId(id)}
            gutkaUsers={activeUsers}
            selectedUserId={currentGutkaUser?.id || ""}
            onChangeUser={(uid) => setSelectedGutkaUserId(uid)}
            sales={sales}
          />
        )}
      </div>

      {/* Bottom Mobile Navigation */}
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

      {viewBill && <BuyerBillModal sale={viewBill} onClose={() => setViewBill(null)} />}
      {viewPattiArrival && (
        <PattiModal arrival={viewPattiArrival} sales={sales} onClose={() => setViewPattiArrival(null)} />
      )}
    </div>
  );
}

/* ---------- Screen 1: Fast Mobile Gutka Sales Entry ---------- */
type WeightLineInput = { id: number; weight: string; rate: string };

function GutkaSaleScreen({
  arrivals,
  currentArrival,
  onSelectArrival,
  buyers,
  feeConfig,
  currentGutkaUser,
  lang,
  onSaleSaved,
  onOpenPatti,
}: {
  arrivals: ArrivalRecord[];
  currentArrival?: ArrivalRecord;
  onSelectArrival: (id: string) => void;
  buyers: ReturnType<typeof useApmcWorkflow>["buyers"];
  feeConfig: ReturnType<typeof useApmcWorkflow>["feeConfig"];
  currentGutkaUser?: ReturnType<typeof useApmcWorkflow>["gutkaUsers"][0];
  lang: "en" | "hi" | "gu";
  onSaleSaved: (sale: GutkaSaleEntry) => void;
  onOpenPatti: (arr: ArrivalRecord) => void;
}) {
  const [buyerType, setBuyerType] = useState<"registered" | "cash_sale">("registered");
  const [buyerId, setBuyerId] = useState<string>(buyers[0]?.id || "b1");
  const [buyerSearch, setBuyerSearch] = useState("");

  // Auto-expanding Weight & Rate lines (1 filled line = 1 Dagina)
  const nextLineId = useRef(2);
  const [lines, setLines] = useState<WeightLineInput[]>([{ id: 1, weight: "20", rate: "260" }, { id: 2, weight: "", rate: "260" }]);

  // Tick-box toggles for Trolley (₹5/dagina) & Hamali (₹3/dagina)
  const [applyTrolley, setApplyTrolley] = useState(true);
  const [applyHamali, setApplyHamali] = useState(true);

  const [paymentMode, setPaymentMode] = useState<PaymentMode>("cash");
  const [onlineRef, setOnlineRef] = useState("");
  const [onlineStatus, setOnlineStatus] = useState<OnlinePaymentStatus>("pending_confirmation");
  const [errorMsg, setErrorMsg] = useState("");

  const filledCount = useMemo(
    () => lines.filter((l) => (parseFloat(l.weight) || 0) > 0 && (parseFloat(l.rate) || 0) > 0).length,
    [lines]
  );

  const trolleyCharge = applyTrolley ? filledCount * feeConfig.defaultTrolleyPerDagina : 0;
  const hamaliCharge = applyHamali ? filledCount * feeConfig.defaultHamaliPerDagina : 0;

  const calc = useMemo(
    () =>
      calculateSaleFromLines({
        lines: lines.map((l) => ({
          weightKg: parseFloat(l.weight) || 0,
          ratePer20Kg: parseFloat(l.rate) || 0,
        })),
        apmcFeePercent: feeConfig.apmcFeePercent,
        commissionPercent: feeConfig.commissionPercent,
        trolleyCharge,
        hamaliCharge,
      }),
    [lines, feeConfig, trolleyCharge, hamaliCharge]
  );

  const filteredBuyers = useMemo(() => {
    if (!buyerSearch.trim()) return buyers;
    const q = buyerSearch.toLowerCase();
    return buyers.filter((b) => b.name.en.toLowerCase().includes(q) || b.name.gu.includes(buyerSearch));
  }, [buyers, buyerSearch]);

  const handleLineChange = (id: number, field: "weight" | "rate", val: string) => {
    setLines((prev) => {
      const updated = prev.map((l) => (l.id === id ? { ...l, [field]: val } : l));
      const last = updated[updated.length - 1];
      // Auto-add a new blank row when the last row has both weight and rate entered
      if (last && (parseFloat(last.weight) || 0) > 0 && (parseFloat(last.rate) || 0) > 0) {
        nextLineId.current += 1;
        return [...updated, { id: nextLineId.current, weight: "", rate: last.rate }];
      }
      return updated;
    });
  };

  const removeLine = (id: number) => {
    setLines((prev) => {
      const next = prev.filter((l) => l.id !== id);
      return next.length ? next : [{ id: ++nextLineId.current, weight: "", rate: "260" }];
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!currentArrival) {
      setErrorMsg("No arrival / gate pass selected.");
      return;
    }
    if (!currentGutkaUser) {
      setErrorMsg("No active Gutka User.");
      return;
    }
    if (calc.daginaCount <= 0) {
      setErrorMsg("Enter at least one Weight (kg) and Rate / 20kg.");
      return;
    }

    const res = recordGutkaSale({
      arrivalId: currentArrival.id,
      buyerType,
      buyerId: buyerType === "registered" ? buyerId : undefined,
      daginaSold: calc.daginaCount,
      actualWeightKg: calc.totalWeightKg,
      ratePer20Kg: calc.avgRatePer20Kg,
      lineItems: calc.validLines,
      trolleyCharge,
      hamaliCharge,
      paymentMode,
      onlineRef,
      onlineStatus,
      gutkaUser: currentGutkaUser,
      lang,
    });

    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }

    onSaleSaved(res.sale);
    nextLineId.current += 1;
    setLines([{ id: nextLineId.current, weight: "", rate: lines[0]?.rate || "260" }]);
    setOnlineRef("");
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-2.5">
      {/* Farmer / Arrival Selector */}
      <div className="rounded-2xl border border-green/25 bg-green-soft/50 p-3 space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-green">
            1. Farmer Arrival (કોનો માલ વેચ્યો?)
          </span>
          {currentArrival && (
            <button
              type="button"
              onClick={() => onOpenPatti(currentArrival)}
              className="text-[10px] font-bold text-blue underline"
            >
              View Patti
            </button>
          )}
        </div>
        <select
          value={currentArrival?.id || ""}
          onChange={(e) => onSelectArrival(e.target.value)}
          className="w-full rounded-xl border border-line bg-panel px-2.5 py-2 text-xs font-semibold text-ink outline-none focus:border-green"
        >
          {arrivals.map((a) => (
            <option key={a.id} value={a.id}>
              {a.gatePassNo} · {a.farmerName} · {a.commodityName} ({a.remainingDagina}/{a.receivedDagina} left)
            </option>
          ))}
        </select>
        {currentArrival && (
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-ink">{currentArrival.commodityName}</span>
            <span className="rounded-full bg-saffron-soft px-2 py-0.5 font-mono font-bold text-saffron">
              {currentArrival.remainingDagina} Dagina Available
            </span>
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red/30 bg-red-soft px-3 py-2 text-xs font-semibold text-red">
          {errorMsg}
        </div>
      )}

      {/* Buyer Selection */}
      <div className="rounded-2xl border border-line bg-panel p-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-ink-soft">
            2. Buyer (કોને વેચ્યો?)
          </span>
          <div className="inline-flex rounded-lg border border-line bg-canvas p-0.5 text-[10px] font-bold">
            <button
              type="button"
              onClick={() => setBuyerType("registered")}
              className={`rounded-md px-2 py-1 ${buyerType === "registered" ? "bg-green text-white" : "text-ink-soft"}`}
            >
              Registered
            </button>
            <button
              type="button"
              onClick={() => {
                setBuyerType("cash_sale");
                if (paymentMode === "udhar") setPaymentMode("cash");
              }}
              className={`rounded-md px-2 py-1 ${buyerType === "cash_sale" ? "bg-saffron text-white" : "text-ink-soft"}`}
            >
              Cash Sale (રોકડ)
            </button>
          </div>
        </div>

        {buyerType === "registered" ? (
          <div className="space-y-1.5">
            <input
              type="text"
              value={buyerSearch}
              onChange={(e) => setBuyerSearch(e.target.value)}
              placeholder="Search buyer..."
              className="w-full rounded-xl border border-line bg-canvas px-2.5 py-1.5 text-xs outline-none focus:border-green"
            />
            <select
              value={buyerId}
              onChange={(e) => setBuyerId(e.target.value)}
              className="w-full rounded-xl border border-line bg-canvas px-2.5 py-2 text-xs font-semibold text-ink outline-none focus:border-green"
            >
              {filteredBuyers.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name[lang]} (Udhar: {money(b.outstanding)})
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div className="rounded-xl bg-canvas px-2.5 py-2 text-[11px] text-ink-soft">
            Buyer set to <b className="text-ink">&quot;Cash Sale&quot;</b> (no credit balance created).
          </div>
        )}
      </div>

      {/* Auto-Expanding Weight & Rate Lines (1 filled line = 1 Dagina) */}
      <div className="rounded-2xl border border-line bg-panel p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-ink-soft">
            3. Weight &amp; Rate / 20kg (1 Line = 1 Dagina)
          </span>
          <span className="rounded-full bg-green-soft px-2.5 py-0.5 font-mono text-[11px] font-bold text-green">
            {calc.daginaCount} Dagina · {calc.totalWeightKg} kg
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="grid grid-cols-12 gap-1.5 px-1 text-[10px] font-semibold text-ink-soft">
            <span className="col-span-1">#</span>
            <span className="col-span-4">Weight (kg)</span>
            <span className="col-span-4">Rate / 20kg</span>
            <span className="col-span-3 text-right">Amt</span>
          </div>

          {lines.map((l, idx) => {
            const w = parseFloat(l.weight) || 0;
            const r = parseFloat(l.rate) || 0;
            const lineAmt = w > 0 && r > 0 ? round2((w / 20) * r) : 0;
            const isFilled = w > 0 && r > 0;
            return (
              <div key={l.id} className="grid grid-cols-12 items-center gap-1.5">
                <span className="col-span-1 font-mono text-[11px] font-bold text-ink-soft">{idx + 1}</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={l.weight}
                  onChange={(e) => handleLineChange(l.id, "weight", e.target.value)}
                  placeholder="kg"
                  className="col-span-4 rounded-xl border border-line bg-canvas px-2 py-2 font-mono text-xs font-bold text-ink outline-none focus:border-green"
                />
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={l.rate}
                  onChange={(e) => handleLineChange(l.id, "rate", e.target.value)}
                  placeholder="₹/20kg"
                  className="col-span-4 rounded-xl border border-line bg-canvas px-2 py-2 font-mono text-xs font-bold text-green outline-none focus:border-green"
                />
                <div className="col-span-3 flex items-center justify-end gap-1">
                  <span className="font-mono text-[11px] font-bold text-ink">
                    {lineAmt > 0 ? money(lineAmt) : "—"}
                  </span>
                  {lines.length > 1 && isFilled && (
                    <button
                      type="button"
                      onClick={() => removeLine(l.id)}
                      className="text-[11px] font-bold text-red hover:opacity-80"
                      title="Remove line"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Trolley & Hamali Tick Boxes */}
        <div className="grid grid-cols-2 gap-2 pt-1 border-t border-line">
          <label className="flex items-center gap-2 rounded-xl border border-line bg-canvas px-2.5 py-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={applyTrolley}
              onChange={(e) => setApplyTrolley(e.target.checked)}
              className="size-4 rounded accent-green"
            />
            <span className="min-w-0 truncate">
              Trolley <span className="text-[10px] text-ink-soft">(₹{feeConfig.defaultTrolleyPerDagina}/dag)</span>
            </span>
          </label>
          <label className="flex items-center gap-2 rounded-xl border border-line bg-canvas px-2.5 py-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={applyHamali}
              onChange={(e) => setApplyHamali(e.target.checked)}
              className="size-4 rounded accent-green"
            />
            <span className="min-w-0 truncate">
              Hamali <span className="text-[10px] text-ink-soft">(₹{feeConfig.defaultHamaliPerDagina}/dag)</span>
            </span>
          </label>
        </div>

        {/* Separate Line-by-Line Calculation Breakdown */}
        <div className="rounded-xl bg-green-soft/45 p-2.5 text-[11px] space-y-1">
          <div className="flex justify-between">
            <span className="text-ink-soft">
              Commodity ({calc.daginaCount} Dagina · {calc.totalWeightKg} kg):
            </span>
            <span className="font-mono font-bold text-ink">{money(calc.commodityAmount)}</span>
          </div>
          <div className="flex justify-between text-ink-soft">
            <span>APMC Market Fee ({feeConfig.apmcFeePercent}%):</span>
            <span className="font-mono">+{money(calc.apmcMarketFee)}</span>
          </div>
          <div className="flex justify-between text-ink-soft">
            <span>Commission ({feeConfig.commissionPercent}%):</span>
            <span className="font-mono">+{money(calc.commissionCharge)}</span>
          </div>
          {applyTrolley && (
            <div className="flex justify-between text-ink-soft">
              <span>
                Trolley (₹{feeConfig.defaultTrolleyPerDagina} × {calc.daginaCount}):
              </span>
              <span className="font-mono">+{money(calc.trolley)}</span>
            </div>
          )}
          {applyHamali && (
            <div className="flex justify-between text-ink-soft">
              <span>
                Hamali (₹{feeConfig.defaultHamaliPerDagina} × {calc.daginaCount}):
              </span>
              <span className="font-mono">+{money(calc.hamali)}</span>
            </div>
          )}
          <div className="border-t border-green/25 pt-1.5 flex justify-between text-xs font-bold">
            <span className="text-ink">Grand Total:</span>
            <span className="font-mono text-sm text-green">{money(calc.grandTotal)}</span>
          </div>
        </div>
      </div>

      {/* Payment Mode */}
      <div className="rounded-2xl border border-line bg-panel p-3 space-y-2">
        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              { id: "cash", label: "Cash (રોકડ)" },
              { id: "online", label: "Online" },
              { id: "udhar", label: "Udhar (ઉધાર)" },
            ] as { id: PaymentMode; label: string }[]
          ).map((m) => {
            const disabled = m.id === "udhar" && buyerType !== "registered";
            return (
              <button
                key={m.id}
                type="button"
                disabled={disabled}
                onClick={() => setPaymentMode(m.id)}
                className={`rounded-xl border py-2 text-[11px] font-bold transition-all ${
                  paymentMode === m.id
                    ? "border-green bg-green text-white"
                    : disabled
                      ? "cursor-not-allowed border-line bg-canvas text-ink-soft/40"
                      : "border-line bg-canvas text-ink-soft"
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        {paymentMode === "online" && (
          <div className="space-y-1.5">
            <input
              type="text"
              value={onlineRef}
              onChange={(e) => setOnlineRef(e.target.value)}
              placeholder="UPI / Transaction Ref No"
              className="w-full rounded-xl border border-line bg-canvas px-2.5 py-1.5 text-xs outline-none focus:border-green"
            />
            <select
              value={onlineStatus}
              onChange={(e) => setOnlineStatus(e.target.value as OnlinePaymentStatus)}
              className="w-full rounded-xl border border-line bg-canvas px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-green"
            >
              <option value="pending_confirmation">Pending Confirmation</option>
              <option value="received">Payment Received</option>
            </select>
          </div>
        )}
      </div>

      <button
        type="submit"
        disabled={!currentArrival || currentArrival.remainingDagina <= 0}
        className="w-full rounded-2xl bg-green py-3 text-sm font-bold text-white shadow-lg shadow-green/25 transition-all active:scale-[0.99] disabled:opacity-50"
      >
        Save Sale &amp; Print Bill ({money(calc.grandTotal)})
      </button>
    </form>
  );
}

/* ---------- Screen 2: Agent Arrivals & Dagina Balance ---------- */
function GutkaArrivalsScreen({
  arrivals,
  onSell,
  onOpenPatti,
}: {
  arrivals: ArrivalRecord[];
  onSell: (arr: ArrivalRecord) => void;
  onOpenPatti: (arr: ArrivalRecord) => void;
}) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-ink">Agent Arrivals ({arrivals.length})</h2>
        <span className="text-[11px] text-ink-soft">Tap Sell to enter Gutka</span>
      </div>

      {arrivals.map((arr) => {
        const pct = arr.receivedDagina > 0 ? Math.round((arr.soldDagina / arr.receivedDagina) * 100) : 0;
        return (
          <div key={arr.id} className="rounded-2xl border border-line bg-panel p-3 space-y-2">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-xs font-bold text-green">{arr.gatePassNo}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${
                      arr.status === "fully_sold"
                        ? "bg-green-soft text-green"
                        : arr.status === "partially_sold"
                          ? "bg-saffron-soft text-saffron"
                          : "bg-blue-soft text-blue"
                    }`}
                  >
                    {arr.status === "fully_sold"
                      ? "Fully Sold"
                      : arr.status === "partially_sold"
                        ? "Partially Sold"
                        : "Pending"}
                  </span>
                </div>
                <div className="mt-0.5 text-sm font-bold text-ink">{arr.farmerName}</div>
                <div className="text-xs font-semibold text-green">{arr.commodityName}</div>
              </div>
              <div className="text-right font-mono">
                <div className="text-base font-bold text-saffron">{arr.remainingDagina} left</div>
                <div className="text-[10px] text-ink-soft">of {arr.receivedDagina} Dagina</div>
              </div>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-line">
              <div className="h-full rounded-full bg-green" style={{ width: `${pct}%` }} />
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => onOpenPatti(arr)}
                className="rounded-lg border border-line px-2.5 py-1 text-[11px] font-semibold text-blue hover:bg-blue-soft"
              >
                Patti (પટ્ટી)
              </button>
              <button
                type="button"
                disabled={arr.remainingDagina <= 0}
                onClick={() => onSell(arr)}
                className="rounded-lg bg-green px-3 py-1 text-[11px] font-bold text-white disabled:opacity-40"
              >
                Sell Now →
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ---------- Screen 3: Digital Gutka Register (Sales Bills) ---------- */
function GutkaRegisterScreen({
  sales,
  onViewBill,
}: {
  sales: GutkaSaleEntry[];
  onViewBill: (s: GutkaSaleEntry) => void;
}) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-ink">Gutka Sales Register ({sales.length})</h2>
        <span className="text-[11px] font-semibold text-green">Live Audit</span>
      </div>

      {sales.map((s) => (
        <div key={s.id} className="rounded-2xl border border-line bg-panel p-3 space-y-1.5">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-xs font-bold text-green">{s.billNo}</span>
                <span className="rounded bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-ink-soft">
                  {s.gatePassNo}
                </span>
              </div>
              <div className="mt-0.5 text-xs font-bold text-ink">
                {s.buyerName} <span className="font-normal text-ink-soft">← {s.farmerName}</span>
              </div>
              <div className="text-[11px] text-ink-soft">
                {s.commodityName} · {s.daginaSold} Dagina · {s.actualWeightKg} kg @ {money(s.ratePer20Kg)}/20kg
              </div>
            </div>
            <div className="text-right">
              <div className="font-mono text-sm font-bold text-green">{money(s.grandTotal)}</div>
              <span className="rounded-full bg-canvas px-2 py-0.5 text-[9px] font-bold uppercase text-ink">
                {s.paymentMode}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-line pt-1.5 text-[10px] text-ink-soft">
            <span>
              By {s.gutkaUserName} · {s.createdAtTime}
            </span>
            <div className="flex items-center gap-1.5">
              {s.paymentMode === "online" && s.onlineStatus === "pending_confirmation" && (
                <button
                  type="button"
                  onClick={() => markOnlineSaleReceived(s.id)}
                  className="rounded bg-saffron-soft px-2 py-0.5 font-bold text-saffron"
                >
                  Confirm Online
                </button>
              )}
              <button
                type="button"
                onClick={() => onViewBill(s)}
                className="rounded-lg border border-line px-2 py-0.5 font-semibold text-green"
              >
                Print Bill
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------- Screen 4: Gutka User Account, Stall & Language ---------- */
function GutkaAccountScreen({
  selectedAgentId,
  onChangeAgent,
  gutkaUsers,
  selectedUserId,
  onChangeUser,
  sales,
}: {
  selectedAgentId: string;
  onChangeAgent: (id: string) => void;
  gutkaUsers: ReturnType<typeof useApmcWorkflow>["gutkaUsers"];
  selectedUserId: string;
  onChangeUser: (id: string) => void;
  sales: GutkaSaleEntry[];
}) {
  const { lang, setLang } = useI18n();
  const userSales = sales.filter((s) => s.gutkaUserId === selectedUserId);
  const userTotal = round2(userSales.reduce((sum, s) => sum + s.grandTotal, 0));

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-line bg-panel p-3.5 space-y-2.5">
        <div className="text-xs font-bold uppercase tracking-wider text-ink-soft">Switch Commission Agent</div>
        <select
          value={selectedAgentId}
          onChange={(e) => onChangeAgent(e.target.value)}
          className={inputCls}
        >
          {traderRows.map((tr) => (
            <option key={tr.id} value={tr.id}>
              {tr.name[lang]} (Stall {tr.stall})
            </option>
          ))}
        </select>

        <div className="text-xs font-bold uppercase tracking-wider text-ink-soft pt-1">Logged-in Gutka User</div>
        <select
          value={selectedUserId}
          onChange={(e) => onChangeUser(e.target.value)}
          className={inputCls}
        >
          {gutkaUsers.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name} ({u.code})
            </option>
          ))}
        </select>

        <div className="grid grid-cols-2 gap-2 rounded-xl bg-canvas p-2.5 text-center text-xs">
          <div>
            <div className="text-[10px] text-ink-soft">My Entries Today</div>
            <div className="font-mono text-base font-bold text-ink">{userSales.length}</div>
          </div>
          <div>
            <div className="text-[10px] text-ink-soft">My Billed Value</div>
            <div className="font-mono text-base font-bold text-green">{money(userTotal)}</div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-line bg-panel p-3.5">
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
    </div>
  );
}

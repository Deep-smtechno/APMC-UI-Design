import { useMemo, useRef, useState } from "react";
import { useI18n, LANGS, money } from "./i18n";
import { traderRows } from "./data";
import {
  useApmcWorkflow,
  calculateSaleFromLines,
  recordMultiFarmerBuyerSale,
  markOnlineSaleReceived,
  updateArrivalPattiMeta,
  recordFarmerSettlement,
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

/* ---------- Combined Multi-Farmer Buyer Bill Modal ---------- */
export function BuyerCombinedBillModal({
  sales,
  combinedBillNo,
  onClose,
}: {
  sales: GutkaSaleEntry[];
  combinedBillNo: string;
  onClose: () => void;
}) {
  if (!sales.length) return null;
  const first = sales[0];
  const totals = sales.reduce(
    (acc, s) => ({
      dagina: acc.dagina + s.daginaSold,
      weight: round2(acc.weight + s.actualWeightKg),
      commodityAmt: round2(acc.commodityAmt + s.commodityAmount),
      fee: round2(acc.fee + s.apmcMarketFee),
      comm: round2(acc.comm + s.commissionCharge),
      trolley: round2(acc.trolley + s.trolleyCharge),
      hamali: round2(acc.hamali + s.hamaliCharge),
      grandTotal: round2(acc.grandTotal + s.grandTotal),
    }),
    { dagina: 0, weight: 0, commodityAmt: 0, fee: 0, comm: 0, trolley: 0, hamali: 0, grandTotal: 0 }
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-line bg-panel p-5 shadow-2xl">
        <div className="border-b-2 border-dashed border-line pb-3 text-center">
          <div className="text-[11px] font-bold uppercase tracking-wider text-green">
            {first.commissionAgentName} · Stall {first.stallNo}
          </div>
          <h3 className="mt-0.5 text-base font-bold text-ink">COMBINED BUYER BILL · સંયુક્ત વેચાણ બિલ</h3>
          <div className="mt-1 flex items-center justify-center gap-2 text-xs">
            <span className="rounded-full bg-green-soft px-2.5 py-0.5 font-mono font-bold text-green">
              {combinedBillNo}
            </span>
            <span className="rounded-full bg-canvas px-2.5 py-0.5 text-ink-soft">{sales.length} Farmer Lots</span>
          </div>
        </div>

        <div className="mt-3 space-y-2.5 text-xs">
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-canvas p-2.5">
            <div>
              <span className="block text-[10px] text-ink-soft">Buyer (ખરીદનાર)</span>
              <span className="font-bold text-ink">{first.buyerName}</span>
            </div>
            <div className="text-right">
              <span className="block text-[10px] text-ink-soft">Date &amp; Time</span>
              <span className="font-medium text-ink">
                {first.createdAtDate} · {first.createdAtTime}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-line overflow-hidden">
            <table className="w-full text-[11px]">
              <thead className="bg-canvas text-[10px] text-ink-soft">
                <tr>
                  <th className="px-2.5 py-1.5 text-left">Farmer / Produce</th>
                  <th className="px-2 py-1.5 text-right">Dagina</th>
                  <th className="px-2 py-1.5 text-right">Weight</th>
                  <th className="px-2.5 py-1.5 text-right">Amt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {sales.map((s) => (
                  <tr key={s.id}>
                    <td className="px-2.5 py-1.5">
                      <div className="font-semibold text-ink">{s.farmerName}</div>
                      <div className="text-[10px] text-ink-soft">
                        {s.commodityName} · {s.gatePassNo}
                      </div>
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono font-bold">{s.daginaSold}</td>
                    <td className="px-2 py-1.5 text-right font-mono">{s.actualWeightKg} kg</td>
                    <td className="px-2.5 py-1.5 text-right font-mono font-semibold">{money(s.commodityAmount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-xl border border-line bg-canvas p-3 space-y-1">
            <div className="flex justify-between font-semibold">
              <span className="text-ink">
                Total Commodity ({totals.dagina} Dagina · {totals.weight} kg):
              </span>
              <span className="font-mono text-ink">{money(totals.commodityAmt)}</span>
            </div>
            <div className="flex justify-between text-ink-soft">
              <span>APMC Market Fee ({first.apmcFeePercent}%):</span>
              <span className="font-mono">+{money(totals.fee)}</span>
            </div>
            <div className="flex justify-between text-ink-soft">
              <span>Commission ({first.commissionPercent}%):</span>
              <span className="font-mono">+{money(totals.comm)}</span>
            </div>
            {totals.trolley > 0 && (
              <div className="flex justify-between text-ink-soft">
                <span>Trolley Charges:</span>
                <span className="font-mono">+{money(totals.trolley)}</span>
              </div>
            )}
            {totals.hamali > 0 && (
              <div className="flex justify-between text-ink-soft">
                <span>Hamali Charges:</span>
                <span className="font-mono">+{money(totals.hamali)}</span>
              </div>
            )}
            <div className="border-t border-line pt-1.5 flex justify-between text-sm font-bold">
              <span className="text-ink">Grand Total Payable:</span>
              <span className="font-mono text-base text-green">{money(totals.grandTotal)}</span>
            </div>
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
            Print / PDF Combined Bill
          </button>
        </div>
      </div>
    </div>
  );
}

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

/* ---------- Farmer Settlement Bill Modal (Cols 1-5 ONLY, No Buyer Fees/Comm/Hamali/Trolley) ---------- */
export function FarmerBillModal({
  arrival,
  sales,
  onClose,
}: {
  arrival: ArrivalRecord;
  sales: GutkaSaleEntry[];
  onClose: () => void;
}) {
  const [freightInput, setFreightInput] = useState(String(arrival.freightCarting ?? 0));
  const [remarkInput, setRemarkInput] = useState(arrival.remark ?? "");
  const [payMode, setPayMode] = useState<"Cash" | "UPI" | "Bank Transfer" | "Cheque">("Cash");

  const arrivalSales = sales.filter((s) => s.arrivalId === arrival.id);
  const totals = arrivalSales.reduce(
    (acc, s) => ({
      dagina: acc.dagina + s.daginaSold,
      weight: round2(acc.weight + s.actualWeightKg),
      commodityAmt: round2(acc.commodityAmt + s.commodityAmount),
    }),
    { dagina: 0, weight: 0, commodityAmt: 0 }
  );

  const freightVal = Math.max(0, round2(parseFloat(freightInput) || 0));
  const netPayableToFarmer = round2(totals.commodityAmt - freightVal);
  const paidSoFar = round2(arrival.farmerPaidAmount || 0);
  const balanceDue = round2(Math.max(0, netPayableToFarmer - paidSoFar));
  const pattiNo = `FB-${arrival.gatePassNo.replace("GP-", "")}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-3 sm:p-4 backdrop-blur-sm">
      <div className="w-full max-w-4xl max-h-[94vh] overflow-y-auto rounded-2xl border border-line bg-panel p-5 sm:p-6 shadow-2xl">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-line">
          <span className="text-[11px] font-bold uppercase tracking-wider text-green">
            ખેડૂત વેચાણ બિલ (FARMER SETTLEMENT BILL) · APMC Surat
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-xl bg-green px-4 py-1.5 text-xs font-bold text-white shadow-sm"
            >
              Print / PDF Farmer Bill
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-line px-3 py-1.5 text-xs font-semibold text-ink-soft hover:bg-canvas"
            >
              Close
            </button>
          </div>
        </div>

        {/* Company & Stall Banner */}
        <div className="mt-3 flex flex-wrap items-start justify-between gap-3 border-b-2 border-green/30 pb-3">
          <div className="text-xs space-y-0.5">
            <div className="text-ink-soft">
              SHOP NO: <b className="font-mono text-saffron">{arrival.stallNo}</b>
            </div>
          </div>
          <div className="text-center">
            <h2 className="text-xl font-bold tracking-tight text-green">{arrival.commissionAgentName}</h2>
            <div className="text-[11px] text-ink-soft">
              સ્ટોલ નં. <b className="text-ink">{arrival.stallNo}</b>, ન્યૂ સરદાર માર્કેટ, સુરત (ગુજરાત)
            </div>
          </div>
          <div className="text-right text-xs">
            <div className="text-ink-soft">Farmer Bill No:</div>
            <div className="font-mono text-sm font-bold text-ink">{pattiNo}</div>
          </div>
        </div>

        {/* Header Fields */}
        <div className="mt-3 grid grid-cols-1 gap-3 rounded-xl border border-green/25 bg-canvas p-3 text-xs sm:grid-cols-3">
          <div className="space-y-1">
            <div className="flex justify-between gap-2">
              <span className="text-ink-soft">નામ શ્રી (Farmer):</span>
              <span className="font-bold text-ink text-right">{arrival.farmerName}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-ink-soft">ગાંવ અને પતા (Address):</span>
              <span className="font-medium text-ink text-right">{arrival.farmerAddress || "—"}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-ink-soft">ગાડી નંબર (Vehicle):</span>
              <span className="font-mono font-bold text-ink text-right">{arrival.vehicleNo}</span>
            </div>
          </div>

          <div className="space-y-1.5 sm:border-x sm:border-line sm:px-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-ink-soft shrink-0">રિમાર્ક (Remark):</span>
              <input
                type="text"
                value={remarkInput}
                onChange={(e) => {
                  setRemarkInput(e.target.value);
                  updateArrivalPattiMeta(arrival.id, { remark: e.target.value });
                }}
                placeholder="e.g. BNG"
                className="w-28 rounded-lg border border-line bg-panel px-2 py-0.5 text-right text-xs font-semibold outline-none focus:border-green"
              />
            </div>
            <div className="pt-1 text-center">
              <div className="text-[10px] font-bold uppercase text-ink-soft">Avak - Sale - Bal. (વક્કલ)</div>
              <div className="mt-0.5 font-mono text-sm font-bold text-ink">
                {arrival.receivedDagina}.00 / {arrival.soldDagina}.00 /{" "}
                <span className={arrival.remainingDagina > 0 ? "text-saffron" : "text-green"}>
                  {arrival.remainingDagina}.00
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between gap-2">
              <span className="text-ink-soft">દિનાંક (Date):</span>
              <span className="font-mono font-semibold text-ink">{arrival.arrivalDate}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-ink-soft">ગેટપાસ નં. (Gate Pass):</span>
              <span className="font-mono font-bold text-green">{arrival.gatePassNo}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-ink-soft">માલ કી જાત (Commodity):</span>
              <span className="font-bold text-ink text-right">{arrival.commodityName}</span>
            </div>
          </div>
        </div>

        {/* Farmer Bill Table: Columns (1) to (5) ONLY */}
        <div className="mt-3 overflow-x-auto rounded-xl border border-green/30">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-green/30 bg-green-soft/45 text-left text-[10px] font-bold text-ink">
                <th className="px-3 py-2.5">
                  (૧) ગ્રાહક કા નામ
                  <div className="font-normal text-[9px] text-ink-soft">Buyer Name &amp; Mode</div>
                </th>
                <th className="px-3 py-2.5 text-center">
                  (૨) દાગીના
                  <div className="font-normal text-[9px] text-ink-soft">Dagina</div>
                </th>
                <th className="px-3 py-2.5 text-right">
                  (૩) વજન (kg)
                  <div className="font-normal text-[9px] text-ink-soft">Weight</div>
                </th>
                <th className="px-3 py-2.5 text-right">
                  (૪) ૨૦ કિ. ભાવ
                  <div className="font-normal text-[9px] text-ink-soft">Rate/20kg</div>
                </th>
                <th className="px-3 py-2.5 text-right">
                  (૫) માલ કી કિમત
                  <div className="font-normal text-[9px] text-ink-soft">Commodity Amt</div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {arrivalSales.map((s) => (
                <tr key={s.id} className="hover:bg-canvas/60">
                  <td className="px-3 py-2">
                    <div className="font-semibold text-ink">{s.buyerName}</div>
                    <div className="text-[10px] uppercase text-ink-soft">
                      {s.billNo} · {s.paymentMode}
                    </div>
                  </td>
                  <td className="px-3 py-2 text-center font-mono font-bold">{s.daginaSold}</td>
                  <td className="px-3 py-2 text-right font-mono">{s.actualWeightKg.toFixed(3)}</td>
                  <td className="px-3 py-2 text-right font-mono">{s.ratePer20Kg.toFixed(2)}</td>
                  <td className="px-3 py-2 text-right font-mono font-bold text-ink">
                    {s.commodityAmount.toFixed(2)}
                  </td>
                </tr>
              ))}
              {arrivalSales.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-ink-soft">
                    No sales recorded yet against this Gate Pass.
                  </td>
                </tr>
              )}
            </tbody>
            {arrivalSales.length > 0 && (
              <tfoot>
                <tr className="border-t-2 border-green/30 bg-green-soft/30 font-mono font-bold text-ink">
                  <td className="px-3 py-2.5 font-sans">TOTAL ({arrivalSales.length} Entries)</td>
                  <td className="px-3 py-2.5 text-center">{totals.dagina}</td>
                  <td className="px-3 py-2.5 text-right">{totals.weight.toFixed(3)}</td>
                  <td className="px-3 py-2.5 text-right">—</td>
                  <td className="px-3 py-2.5 text-right text-green">{totals.commodityAmt.toFixed(2)}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        {/* Below-Table Settlement */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-4 rounded-xl border border-line bg-canvas p-3 space-y-1.5 text-xs">
            <label className="block font-bold text-ink">ભાડા / કાર્ટીંગ (Freight / Carting ₹)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={freightInput}
              onChange={(e) => {
                setFreightInput(e.target.value);
                updateArrivalPattiMeta(arrival.id, { freightCarting: parseFloat(e.target.value) || 0 });
              }}
              placeholder="0.00"
              className="w-full rounded-lg border border-line bg-panel px-2.5 py-1.5 font-mono text-sm font-bold text-red outline-none focus:border-green"
            />
            <p className="text-[10px] text-ink-soft">Deducted from Col. 5 total for farmer cash settlement.</p>
          </div>

          <div className="sm:col-span-5 rounded-xl border border-green/30 bg-green-soft/35 p-3 text-xs space-y-1.5">
            <div className="flex justify-between">
              <span className="font-semibold text-ink-soft">ખાના નં. ૫ કા ટોટલ (Col. 5 Total):</span>
              <span className="font-mono font-bold text-ink">{money(totals.commodityAmt)}</span>
            </div>
            <div className="flex justify-between text-red">
              <span>- બાદ ટોટલ ખર્ચા (Less ભાડા/કાર્ટીંગ):</span>
              <span className="font-mono font-semibold">-{money(freightVal)}</span>
            </div>
            <div className="border-t border-green/30 pt-1.5 flex justify-between text-sm font-bold">
              <span className="text-ink">માલધની કો નકદ લેને કી રકમ (Net Farmer):</span>
              <span className="font-mono text-base text-green">{money(netPayableToFarmer)}</span>
            </div>
            {paidSoFar > 0 && (
              <div className="flex justify-between text-[11px] text-ink-soft pt-1">
                <span>Paid ({arrival.farmerPaidMode}): {money(paidSoFar)}</span>
                <span className="font-bold text-saffron">Balance: {money(balanceDue)}</span>
              </div>
            )}
          </div>

          <div className="sm:col-span-3 rounded-xl border border-line bg-canvas p-3 flex flex-col justify-between text-xs space-y-2">
            {balanceDue > 0 ? (
              <>
                <select
                  value={payMode}
                  onChange={(e) => setPayMode(e.target.value as "Cash" | "UPI" | "Bank Transfer" | "Cheque")}
                  className="w-full rounded-lg border border-line bg-panel px-2 py-1 text-xs font-semibold outline-none"
                >
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Cheque">Cheque</option>
                </select>
                <button
                  type="button"
                  onClick={() =>
                    recordFarmerSettlement({ arrivalId: arrival.id, amount: balanceDue, mode: payMode })
                  }
                  className="w-full rounded-xl bg-green py-2 text-xs font-bold text-white shadow-sm hover:opacity-95"
                >
                  Pay Farmer {money(balanceDue)}
                </button>
              </>
            ) : (
              <div className="grid h-full place-items-center text-center font-bold text-green">
                ✓ Farmer Settled
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Consolidated Farmer-wise Patti (પટ્ટી) Modal — Matched to Surat APMC Physical Patti ---------- */
export function PattiModal({
  arrival,
  sales,
  onClose,
}: {
  arrival: ArrivalRecord;
  sales: GutkaSaleEntry[];
  onClose: () => void;
}) {
  const [freightInput, setFreightInput] = useState(String(arrival.freightCarting ?? 0));
  const [remarkInput, setRemarkInput] = useState(arrival.remark ?? "");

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

  const freightVal = Math.max(0, round2(parseFloat(freightInput) || 0));
  const netPayableToFarmer = round2(totals.commodityAmt - freightVal);
  const pattiNo = `PT-${arrival.gatePassNo.replace("GP-", "")}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-3 sm:p-4 backdrop-blur-sm">
      <div className="w-full max-w-5xl max-h-[94vh] overflow-y-auto rounded-2xl border border-line bg-panel p-5 sm:p-6 shadow-2xl">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-line">
          <span className="text-[11px] font-bold uppercase tracking-wider text-green">
            બિક્રી અંક કી નકદ પરચી · કૃષિ ઉત્પન્ન બજાર સમિતિ, સુરત (APMC Surat)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-xl bg-green px-4 py-1.5 text-xs font-bold text-white shadow-sm"
            >
              Print / PDF Patti
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-line px-3 py-1.5 text-xs font-semibold text-ink-soft hover:bg-canvas"
            >
              Close
            </button>
          </div>
        </div>

        {/* Company & Stall Banner */}
        <div className="mt-3 flex flex-wrap items-start justify-between gap-3 border-b-2 border-blue/30 pb-3">
          <div className="text-xs space-y-0.5">
            <div className="text-ink-soft">Page: <b className="font-mono text-ink">1</b></div>
            <div className="text-ink-soft">
              SHOP NO: <b className="font-mono text-saffron">{arrival.stallNo}</b>
            </div>
          </div>
          <div className="text-center">
            <h2 className="text-xl font-bold tracking-tight text-blue">{arrival.commissionAgentName}</h2>
            <div className="text-[11px] text-ink-soft">
              સ્ટોલ નં. <b className="text-ink">{arrival.stallNo}</b>, ન્યૂ સરદાર માર્કેટ, સુરત (ગુજરાત)
            </div>
          </div>
          <div className="text-right text-xs">
            <div className="text-ink-soft">નંબર (Patti No):</div>
            <div className="font-mono text-sm font-bold text-ink">{pattiNo}</div>
          </div>
        </div>

        {/* 3-Column Patti Header Fields (Matching Physical Patti) */}
        <div className="mt-3 grid grid-cols-1 gap-3 rounded-xl border border-blue/25 bg-canvas p-3 text-xs sm:grid-cols-3">
          {/* Left: Khedut Name, Address, Vehicle No */}
          <div className="space-y-1">
            <div className="flex justify-between gap-2">
              <span className="text-ink-soft">નામ શ્રી (Farmer):</span>
              <span className="font-bold text-ink text-right">{arrival.farmerName}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-ink-soft">ગાંવ અને પતા (Address):</span>
              <span className="font-medium text-ink text-right">{arrival.farmerAddress || "—"}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-ink-soft">ગાડી નંબર (Vehicle):</span>
              <span className="font-mono font-bold text-ink text-right">{arrival.vehicleNo}</span>
            </div>
          </div>

          {/* Middle: Remark & Avak - Sale - Bal (Dagina) */}
          <div className="space-y-1.5 sm:border-x sm:border-line sm:px-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-ink-soft shrink-0">રિમાર્ક (Remark):</span>
              <input
                type="text"
                value={remarkInput}
                onChange={(e) => {
                  setRemarkInput(e.target.value);
                  updateArrivalPattiMeta(arrival.id, { remark: e.target.value });
                }}
                placeholder="e.g. BNG / Grade A"
                className="w-32 rounded-lg border border-line bg-panel px-2 py-0.5 text-right text-xs font-semibold outline-none focus:border-green"
              />
            </div>
            <div className="pt-1 text-center">
              <div className="text-[10px] font-bold uppercase text-ink-soft">Avak - Sale - Bal. (વક્કલ)</div>
              <div className="mt-0.5 font-mono text-sm font-bold text-ink">
                {arrival.receivedDagina}.00 / {arrival.soldDagina}.00 /{" "}
                <span className={arrival.remainingDagina > 0 ? "text-saffron" : "text-green"}>
                  {arrival.remainingDagina}.00
                </span>
              </div>
            </div>
          </div>

          {/* Right: Date, Gate Pass No, Maal ki Jaat */}
          <div className="space-y-1">
            <div className="flex justify-between gap-2">
              <span className="text-ink-soft">દિનાંક (Date):</span>
              <span className="font-mono font-semibold text-ink">{arrival.arrivalDate}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-ink-soft">ગેટપાસ નં. (Gate Pass):</span>
              <span className="font-mono font-bold text-green">{arrival.gatePassNo}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-ink-soft">માલ કી જાત (Commodity):</span>
              <span className="font-bold text-ink text-right">{arrival.commodityName}</span>
            </div>
          </div>
        </div>

        {/* 10-Column Physical Patti Table (૧ to ૧૦) */}
        <div className="mt-3 overflow-x-auto rounded-xl border border-blue/30">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-blue/30 bg-blue-soft/40 text-left text-[10px] font-bold text-ink">
                <th className="px-2.5 py-2">
                  (૧) ગ્રાહક કા નામ
                  <div className="font-normal text-[9px] text-ink-soft">Buyer Name &amp; Mode</div>
                </th>
                <th className="px-2 py-2 text-center">
                  (૨) દાગીના
                  <div className="font-normal text-[9px] text-ink-soft">Dagina</div>
                </th>
                <th className="px-2 py-2 text-right">
                  (૩) વજન (kg)
                  <div className="font-normal text-[9px] text-ink-soft">Weight</div>
                </th>
                <th className="px-2 py-2 text-right">
                  (૪) ૨૦ કિ. ભાવ
                  <div className="font-normal text-[9px] text-ink-soft">Rate/20kg</div>
                </th>
                <th className="px-2 py-2 text-right">
                  (૫) માલ કી કિમત
                  <div className="font-normal text-[9px] text-ink-soft">Commodity Amt</div>
                </th>
                <th className="px-2 py-2 text-right">
                  (૬) માર્કેટ ફી
                  <div className="font-normal text-[9px] text-ink-soft">Mkt Fee</div>
                </th>
                <th className="px-2 py-2 text-right">
                  (૭) કમીશન
                  <div className="font-normal text-[9px] text-ink-soft">Commission</div>
                </th>
                <th className="px-2 py-2 text-right">
                  (૮) હમાલી
                  <div className="font-normal text-[9px] text-ink-soft">Hamali</div>
                </th>
                <th className="px-2 py-2 text-right">
                  (૯) ઈતર / ટ્રોલી
                  <div className="font-normal text-[9px] text-ink-soft">Trolley/Other</div>
                </th>
                <th className="px-2.5 py-2 text-right">
                  (૧૦) ટોટલ
                  <div className="font-normal text-[9px] text-ink-soft">Total</div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {arrivalSales.map((s) => (
                <tr key={s.id} className="hover:bg-canvas/60">
                  <td className="px-2.5 py-2">
                    <div className="font-semibold text-ink">{s.buyerName}</div>
                    <div className="text-[10px] uppercase text-ink-soft">
                      {s.billNo} · {s.paymentMode}
                    </div>
                  </td>
                  <td className="px-2 py-2 text-center font-mono font-bold">{s.daginaSold}</td>
                  <td className="px-2 py-2 text-right font-mono">{s.actualWeightKg.toFixed(3)}</td>
                  <td className="px-2 py-2 text-right font-mono">{s.ratePer20Kg.toFixed(2)}</td>
                  <td className="px-2 py-2 text-right font-mono font-semibold text-ink">
                    {s.commodityAmount.toFixed(2)}
                  </td>
                  <td className="px-2 py-2 text-right font-mono text-ink-soft">{s.apmcMarketFee.toFixed(2)}</td>
                  <td className="px-2 py-2 text-right font-mono text-ink-soft">{s.commissionCharge.toFixed(2)}</td>
                  <td className="px-2 py-2 text-right font-mono text-ink-soft">{s.hamaliCharge.toFixed(2)}</td>
                  <td className="px-2 py-2 text-right font-mono text-ink-soft">{s.trolleyCharge.toFixed(2)}</td>
                  <td className="px-2.5 py-2 text-right font-mono font-bold text-green">
                    {s.grandTotal.toFixed(2)}
                  </td>
                </tr>
              ))}
              {arrivalSales.length === 0 && (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-ink-soft">
                    No sales recorded yet against this Gate Pass.
                  </td>
                </tr>
              )}
            </tbody>
            {arrivalSales.length > 0 && (
              <tfoot>
                <tr className="border-t-2 border-blue/30 bg-blue-soft/25 font-mono font-bold text-ink">
                  <td className="px-2.5 py-2.5 font-sans">TOTAL ({arrivalSales.length} Bills)</td>
                  <td className="px-2 py-2.5 text-center">{totals.dagina}</td>
                  <td className="px-2 py-2.5 text-right">{totals.weight.toFixed(3)}</td>
                  <td className="px-2 py-2.5 text-right">—</td>
                  <td className="px-2 py-2.5 text-right text-ink">{totals.commodityAmt.toFixed(2)}</td>
                  <td className="px-2 py-2.5 text-right">{totals.marketFee.toFixed(2)}</td>
                  <td className="px-2 py-2.5 text-right">{totals.commission.toFixed(2)}</td>
                  <td className="px-2 py-2.5 text-right">{totals.hamali.toFixed(2)}</td>
                  <td className="px-2 py-2.5 text-right">{totals.trolley.toFixed(2)}</td>
                  <td className="px-2.5 py-2.5 text-right text-green">{totals.grandTotal.toFixed(2)}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        {/* Below-Table Footer: ભાડા / કાર્ટીંગ + Col 5 Net Farmer Settlement + Signatures */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
          {/* Left: Freight / Carting (ભાડા / કાર્ટીંગ) */}
          <div className="sm:col-span-4 rounded-xl border border-line bg-canvas p-3 space-y-1.5 text-xs">
            <label className="block font-bold text-ink">ભાડા / કાર્ટીંગ (Freight / Carting ₹)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={freightInput}
              onChange={(e) => {
                setFreightInput(e.target.value);
                updateArrivalPattiMeta(arrival.id, { freightCarting: parseFloat(e.target.value) || 0 });
              }}
              placeholder="0.00"
              className="w-full rounded-lg border border-line bg-panel px-2.5 py-1.5 font-mono text-sm font-bold text-red outline-none focus:border-green"
            />
            <p className="text-[10px] text-ink-soft">Deducted from Col. 5 total for farmer cash settlement.</p>
          </div>

          {/* Center: Col 5 Total - Expenses = Net Payable to Maldhani (Farmer) */}
          <div className="sm:col-span-5 rounded-xl border border-green/30 bg-green-soft/35 p-3 text-xs space-y-1.5">
            <div className="flex justify-between">
              <span className="font-semibold text-ink-soft">ખાના નં. ૫ કા ટોટલ (Col. 5 Total):</span>
              <span className="font-mono font-bold text-ink">{money(totals.commodityAmt)}</span>
            </div>
            <div className="flex justify-between text-red">
              <span>- બાદ ટોટલ ખર્ચા (Less ભાડા/કાર્ટીંગ):</span>
              <span className="font-mono font-semibold">-{money(freightVal)}</span>
            </div>
            <div className="border-t border-green/30 pt-1.5 flex justify-between text-sm font-bold">
              <span className="text-ink">માલધની કો નકદ લેને કી રકમ (Net Farmer):</span>
              <span className="font-mono text-base text-green">{money(netPayableToFarmer)}</span>
            </div>
          </div>

          {/* Right: Signatures */}
          <div className="sm:col-span-3 rounded-xl border border-line bg-canvas p-3 flex flex-col justify-between text-[10px] text-ink-soft">
            <div className="flex justify-between border-b border-dashed border-line pb-2">
              <span>બેચનેવાલે કી સહી</span>
              <span>તોલાટ કી સહી</span>
            </div>
            <div className="pt-2 text-right font-bold text-ink">અ. ક. એજન્ટ કી સહી ({arrival.stallNo})</div>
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
  const [viewCombinedBill, setViewCombinedBill] = useState<{ sales: GutkaSaleEntry[]; combinedBillNo: string } | null>(
    null
  );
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
            onSaleSaved={(savedSales, combinedNo) => {
              if (savedSales.length > 1) {
                setViewCombinedBill({ sales: savedSales, combinedBillNo: combinedNo });
              } else if (savedSales[0]) {
                setViewBill(savedSales[0]);
              }
            }}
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
      {viewCombinedBill && (
        <BuyerCombinedBillModal
          sales={viewCombinedBill.sales}
          combinedBillNo={viewCombinedBill.combinedBillNo}
          onClose={() => setViewCombinedBill(null)}
        />
      )}
      {viewPattiArrival && (
        <PattiModal arrival={viewPattiArrival} sales={sales} onClose={() => setViewPattiArrival(null)} />
      )}
    </div>
  );
}

/* ---------- Screen 1: Fast Mobile Gutka Sales Entry (Supports Multi-Farmer Cart per Buyer) ---------- */
type WeightLineInput = { id: number; weight: string; rate: string };
type QueuedFarmerLot = {
  id: number;
  arrival: ArrivalRecord;
  lineItems: { weightKg: number; ratePer20Kg: number }[];
  daginaCount: number;
  totalWeightKg: number;
  commodityAmount: number;
  trolleyCharge: number;
  hamaliCharge: number;
  grandTotal: number;
};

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
  onSaleSaved: (sales: GutkaSaleEntry[], combinedBillNo: string) => void;
  onOpenPatti: (arr: ArrivalRecord) => void;
}) {
  const [buyerType, setBuyerType] = useState<"registered" | "cash_sale">("registered");
  const [buyerId, setBuyerId] = useState<string>(buyers[0]?.id || "b1");
  const [buyerSearch, setBuyerSearch] = useState("");

  // Multi-farmer cart for the same buyer
  const nextLotId = useRef(1);
  const [buyerCart, setBuyerCart] = useState<QueuedFarmerLot[]>([]);

  // Auto-expanding Weight & Rate lines (1 filled line = 1 Dagina)
  const nextLineId = useRef(2);
  const [lines, setLines] = useState<WeightLineInput[]>([
    { id: 1, weight: "20", rate: "260" },
    { id: 2, weight: "", rate: "260" },
  ]);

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

  const handleAddLotToBuyerCart = () => {
    setErrorMsg("");
    if (!currentArrival) {
      setErrorMsg("Please select a Farmer Arrival first.");
      return;
    }
    if (calc.daginaCount <= 0) {
      setErrorMsg("Enter at least one Weight (kg) and Rate / 20kg before adding to bill.");
      return;
    }
    const alreadyQueuedForArrival = buyerCart
      .filter((c) => c.arrival.id === currentArrival.id)
      .reduce((s, c) => s + c.daginaCount, 0);
    if (alreadyQueuedForArrival + calc.daginaCount > currentArrival.remainingDagina) {
      setErrorMsg(
        `Only ${currentArrival.remainingDagina - alreadyQueuedForArrival} Dagina left for ${currentArrival.farmerName}.`
      );
      return;
    }

    setBuyerCart((prev) => [
      ...prev,
      {
        id: nextLotId.current++,
        arrival: currentArrival,
        lineItems: calc.validLines,
        daginaCount: calc.daginaCount,
        totalWeightKg: calc.totalWeightKg,
        commodityAmount: calc.commodityAmount,
        trolleyCharge,
        hamaliCharge,
        grandTotal: calc.grandTotal,
      },
    ]);

    nextLineId.current += 1;
    setLines([{ id: nextLineId.current, weight: "", rate: lines[0]?.rate || "260" }]);

    // Auto-select next available arrival if another farmer is available
    const other = arrivals.find((a) => a.id !== currentArrival.id && a.remainingDagina > 0);
    if (other) onSelectArrival(other.id);
  };

  const totalCombinedGrand = round2(
    buyerCart.reduce((s, l) => s + l.grandTotal, 0) + (calc.daginaCount > 0 ? calc.grandTotal : 0)
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!currentGutkaUser) {
      setErrorMsg("No active Gutka User.");
      return;
    }

    const lotsToSave = buyerCart.map((c) => ({
      arrivalId: c.arrival.id,
      lineItems: c.lineItems,
      trolleyCharge: c.trolleyCharge,
      hamaliCharge: c.hamaliCharge,
    }));

    if (calc.daginaCount > 0 && currentArrival) {
      lotsToSave.push({
        arrivalId: currentArrival.id,
        lineItems: calc.validLines,
        trolleyCharge,
        hamaliCharge,
      });
    }

    if (!lotsToSave.length) {
      setErrorMsg("Enter at least one Weight (kg) and Rate / 20kg.");
      return;
    }

    const res = recordMultiFarmerBuyerSale({
      lots: lotsToSave,
      buyerType,
      buyerId: buyerType === "registered" ? buyerId : undefined,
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

    onSaleSaved(res.sales, res.combinedBillNo);
    setBuyerCart([]);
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
            <span className="text-ink">This Farmer Lot Total:</span>
            <span className="font-mono text-sm text-green">{money(calc.grandTotal)}</span>
          </div>
        </div>

        {/* Add Another Farmer Lot for Same Buyer */}
        <button
          type="button"
          onClick={handleAddLotToBuyerCart}
          disabled={!currentArrival || calc.daginaCount <= 0}
          className="w-full rounded-xl border border-blue/40 bg-blue-soft/60 py-2 text-xs font-bold text-blue transition-colors hover:bg-blue hover:text-white disabled:opacity-40"
        >
          + Add Another Farmer Lot for This Buyer
        </button>
      </div>

      {/* Queued Farmer Lots in Buyer Cart */}
      {buyerCart.length > 0 && (
        <div className="rounded-2xl border border-blue/30 bg-blue-soft/25 p-3 space-y-2">
          <div className="flex items-center justify-between text-[11px] font-bold text-blue">
            <span>Buyer Cart ({buyerCart.length} Farmer Lot{buyerCart.length > 1 ? "s" : ""} Added)</span>
            <button
              type="button"
              onClick={() => setBuyerCart([])}
              className="text-[10px] text-red hover:underline"
            >
              Clear Cart
            </button>
          </div>
          <div className="space-y-1.5">
            {buyerCart.map((lot, idx) => (
              <div
                key={lot.id}
                className="flex items-center justify-between rounded-xl border border-line bg-panel px-2.5 py-2 text-[11px]"
              >
                <div className="min-w-0 truncate">
                  <div className="font-bold text-ink">
                    #{idx + 1} {lot.arrival.farmerName} · {lot.arrival.commodityName}
                  </div>
                  <div className="text-[10px] text-ink-soft">
                    {lot.daginaCount} Dagina · {lot.totalWeightKg} kg
                  </div>
                </div>
                <div className="shrink-0 flex items-center gap-2">
                  <span className="font-mono font-bold text-green">{money(lot.grandTotal)}</span>
                  <button
                    type="button"
                    onClick={() => setBuyerCart((prev) => prev.filter((x) => x.id !== lot.id))}
                    className="text-red font-bold"
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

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
        disabled={totalCombinedGrand <= 0}
        className="w-full rounded-2xl bg-green py-3 text-sm font-bold text-white shadow-lg shadow-green/25 transition-all active:scale-[0.99] disabled:opacity-50"
      >
        {buyerCart.length > 0
          ? `Save ${buyerCart.length + (calc.daginaCount > 0 ? 1 : 0)} Farmer Lots & Print Combined Bill (${money(totalCombinedGrand)})`
          : `Save Sale & Print Bill (${money(totalCombinedGrand)})`}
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

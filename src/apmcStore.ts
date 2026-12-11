import { useEffect, useState } from "react";
import { buyers as seedBuyers, traderRows, type Buyer } from "./data";
import type { Lang } from "./i18n";

export type VehicleType = "Tempo" | "Tractor" | "Truck" | "Pickup" | "Rickshaw" | "Other";

export type GatePassItem = {
  id: string;
  farmerName: string;
  farmerAddress: string;
  commodityId: string;
  commodityName: string;
  dagina: number;
  commissionAgentId: string;
  commissionAgentName: string;
  stallNo: string;
};

export type DigitalGatePass = {
  id: string;
  gatePassNo: string; // e.g. GP-000123
  arrivalDate: string;
  arrivalTime: string;
  items: GatePassItem[];
  totalDagina: number;
  vehicleType: VehicleType;
  vehicleNo: string;
  createdBy: string;
  createdAtIso: string;
};

export type ArrivalStatus = "pending_sale" | "partially_sold" | "fully_sold";

export type ArrivalRecord = {
  id: string;
  gatePassNo: string;
  arrivalDate: string;
  arrivalTime: string;
  farmerName: string;
  farmerAddress: string;
  commodityId: string;
  commodityName: string;
  vehicleNo: string;
  commissionAgentId: string;
  commissionAgentName: string;
  stallNo: string;
  receivedDagina: number;
  soldDagina: number;
  remainingDagina: number;
  status: ArrivalStatus;
};

export type GutkaUser = {
  id: string;
  name: string;
  code: string; // e.g. GU-101
  phone: string;
  commissionAgentId: string;
  active: boolean;
  createdAt: string;
};

export type PaymentMode = "cash" | "online" | "udhar";
export type OnlinePaymentStatus = "received" | "pending_confirmation";

export type GutkaWeightLine = {
  weightKg: number;
  ratePer20Kg: number;
  amount: number;
};

export type GutkaSaleEntry = {
  id: string;
  billNo: string; // e.g. GT-2609-001
  pattiNo: string; // e.g. PT-GP-000123
  arrivalId: string;
  gatePassNo: string;
  farmerName: string;
  farmerAddress: string;
  commodityId: string;
  commodityName: string;
  commissionAgentId: string;
  commissionAgentName: string;
  stallNo: string;
  buyerType: "registered" | "cash_sale";
  buyerId?: string;
  buyerName: string;
  daginaSold: number;
  actualWeightKg: number;
  ratePer20Kg: number;
  lineItems?: GutkaWeightLine[];
  commodityAmount: number;
  apmcFeePercent: number;
  apmcMarketFee: number;
  commissionPercent: number;
  commissionCharge: number;
  trolleyCharge: number;
  hamaliCharge: number;
  grandTotal: number;
  paymentMode: PaymentMode;
  onlineRef?: string;
  onlineStatus?: OnlinePaymentStatus;
  gutkaUserId: string;
  gutkaUserName: string;
  createdAtDate: string;
  createdAtTime: string;
  createdAtIso: string;
};

export type ApmcFeeConfig = {
  apmcFeePercent: number; // default 1%
  commissionPercent: number; // default 5%
  defaultTrolleyPerDagina: number;
  defaultHamaliPerDagina: number;
};

export type DynamicBuyer = Buyer & {
  phone?: string;
};

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export function calculateSaleFromLines(params: {
  lines: { weightKg: number; ratePer20Kg: number }[];
  apmcFeePercent: number;
  commissionPercent: number;
  trolleyCharge: number;
  hamaliCharge: number;
}) {
  const validLines: GutkaWeightLine[] = params.lines
    .filter((l) => (Number(l.weightKg) || 0) > 0 && (Number(l.ratePer20Kg) || 0) > 0)
    .map((l) => {
      const w = round2(Number(l.weightKg));
      const r = round2(Number(l.ratePer20Kg));
      return { weightKg: w, ratePer20Kg: r, amount: round2((w / 20) * r) };
    });

  const daginaCount = validLines.length;
  const totalWeightKg = round2(validLines.reduce((s, l) => s + l.weightKg, 0));
  const commodityAmount = round2(validLines.reduce((s, l) => s + l.amount, 0));
  const avgRatePer20Kg = totalWeightKg > 0 ? round2((commodityAmount * 20) / totalWeightKg) : 0;

  const apmcMarketFee = round2((commodityAmount * (Number(params.apmcFeePercent) || 0)) / 100);
  const commissionCharge = round2((commodityAmount * (Number(params.commissionPercent) || 0)) / 100);
  const trolley = round2(Math.max(0, Number(params.trolleyCharge) || 0));
  const hamali = round2(Math.max(0, Number(params.hamaliCharge) || 0));
  const grandTotal = round2(commodityAmount + apmcMarketFee + commissionCharge + trolley + hamali);

  return {
    validLines,
    daginaCount,
    totalWeightKg,
    avgRatePer20Kg,
    commodityAmount,
    apmcMarketFee,
    commissionCharge,
    trolley,
    hamali,
    grandTotal,
  };
}

export function calculateSaleAmounts(params: {
  actualWeightKg: number;
  ratePer20Kg: number;
  apmcFeePercent: number;
  commissionPercent: number;
  trolleyCharge: number;
  hamaliCharge: number;
}) {
  const w = Math.max(0, Number(params.actualWeightKg) || 0);
  const r = Math.max(0, Number(params.ratePer20Kg) || 0);
  const commodityAmount = round2((w / 20) * r);
  const apmcMarketFee = round2((commodityAmount * (Number(params.apmcFeePercent) || 0)) / 100);
  const commissionCharge = round2((commodityAmount * (Number(params.commissionPercent) || 0)) / 100);
  const trolley = round2(Math.max(0, Number(params.trolleyCharge) || 0));
  const hamali = round2(Math.max(0, Number(params.hamaliCharge) || 0));
  const grandTotal = round2(commodityAmount + apmcMarketFee + commissionCharge + trolley + hamali);
  return { commodityAmount, apmcMarketFee, commissionCharge, trolley, hamali, grandTotal };
}

const STORAGE_KEY = "apmc_surat_workflow_v2";

type ApmcWorkflowState = {
  gatePasses: DigitalGatePass[];
  arrivals: ArrivalRecord[];
  gutkaUsers: GutkaUser[];
  sales: GutkaSaleEntry[];
  feeConfig: ApmcFeeConfig;
  buyers: DynamicBuyer[];
  lastGatePassSeq: number;
  lastBillSeq: number;
};

const initialGatePasses: DigitalGatePass[] = [
  {
    id: "GP-000123",
    gatePassNo: "GP-000123",
    arrivalDate: "11 Dec 2026",
    arrivalTime: "06:15 AM",
    items: [
      {
        id: "gpi-1",
        farmerName: "ABC Farmer (Rameshbhai)",
        farmerAddress: "Kamrej, Surat",
        commodityId: "c5",
        commodityName: "Brinjal (Ringan)",
        dagina: 20,
        commissionAgentId: "t7",
        commissionAgentName: "XYZ Vegetable Company",
        stallNo: "D-36",
      },
    ],
    totalDagina: 20,
    vehicleType: "Tempo",
    vehicleNo: "GJ-05-BT-4102",
    createdBy: "K. Parmar (Gate-1)",
    createdAtIso: "2026-12-11T06:15:00.000Z",
  },
  {
    id: "GP-000124",
    gatePassNo: "GP-000124",
    arrivalDate: "11 Dec 2026",
    arrivalTime: "06:40 AM",
    items: [
      {
        id: "gpi-2",
        farmerName: "Bhupatbhai Rathod",
        farmerAddress: "Bardoli, Surat",
        commodityId: "c1",
        commodityName: "Potato (Batata)",
        dagina: 30,
        commissionAgentId: "t1",
        commissionAgentName: "Bharat Vegetable Co.",
        stallNo: "A-12",
      },
      {
        id: "gpi-3",
        farmerName: "Kantibhai Gohil",
        farmerAddress: "Mahuva, Surat",
        commodityId: "c2",
        commodityName: "Onion (Kanda)",
        dagina: 15,
        commissionAgentId: "t2",
        commissionAgentName: "Shakti Traders",
        stallNo: "B-03",
      },
    ],
    totalDagina: 45,
    vehicleType: "Tractor",
    vehicleNo: "GJ-05-AB-9012",
    createdBy: "K. Parmar (Gate-1)",
    createdAtIso: "2026-12-11T06:40:00.000Z",
  },
  {
    id: "GP-000125",
    gatePassNo: "GP-000125",
    arrivalDate: "11 Dec 2026",
    arrivalTime: "07:05 AM",
    items: [
      {
        id: "gpi-4",
        farmerName: "Sureshbhai Patel",
        farmerAddress: "Olpad, Surat",
        commodityId: "c4",
        commodityName: "Tomato (Tameta)",
        dagina: 24,
        commissionAgentId: "t7",
        commissionAgentName: "XYZ Vegetable Company",
        stallNo: "D-36",
      },
    ],
    totalDagina: 24,
    vehicleType: "Pickup",
    vehicleNo: "GJ-05-CD-5678",
    createdBy: "M. Jadeja (Gate-2)",
    createdAtIso: "2026-12-11T07:05:00.000Z",
  },
];

const initialArrivals: ArrivalRecord[] = [
  {
    id: "ARR-GP-000123-c5",
    gatePassNo: "GP-000123",
    arrivalDate: "11 Dec 2026",
    arrivalTime: "06:15 AM",
    farmerName: "ABC Farmer (Rameshbhai)",
    farmerAddress: "Kamrej, Surat",
    commodityId: "c5",
    commodityName: "Brinjal (Ringan)",
    vehicleNo: "GJ-05-BT-4102",
    commissionAgentId: "t7",
    commissionAgentName: "XYZ Vegetable Company",
    stallNo: "D-36",
    receivedDagina: 20,
    soldDagina: 15,
    remainingDagina: 5,
    status: "partially_sold",
  },
  {
    id: "ARR-GP-000124-c1",
    gatePassNo: "GP-000124",
    arrivalDate: "11 Dec 2026",
    arrivalTime: "06:40 AM",
    farmerName: "Bhupatbhai Rathod",
    farmerAddress: "Bardoli, Surat",
    commodityId: "c1",
    commodityName: "Potato (Batata)",
    vehicleNo: "GJ-05-AB-9012",
    commissionAgentId: "t1",
    commissionAgentName: "Bharat Vegetable Co.",
    stallNo: "A-12",
    receivedDagina: 30,
    soldDagina: 0,
    remainingDagina: 30,
    status: "pending_sale",
  },
  {
    id: "ARR-GP-000124-c2",
    gatePassNo: "GP-000124",
    arrivalDate: "11 Dec 2026",
    arrivalTime: "06:40 AM",
    farmerName: "Kantibhai Gohil",
    farmerAddress: "Mahuva, Surat",
    commodityId: "c2",
    commodityName: "Onion (Kanda)",
    vehicleNo: "GJ-05-AB-9012",
    commissionAgentId: "t2",
    commissionAgentName: "Shakti Traders",
    stallNo: "B-03",
    receivedDagina: 15,
    soldDagina: 0,
    remainingDagina: 15,
    status: "pending_sale",
  },
  {
    id: "ARR-GP-000125-c4",
    gatePassNo: "GP-000125",
    arrivalDate: "11 Dec 2026",
    arrivalTime: "07:05 AM",
    farmerName: "Sureshbhai Patel",
    farmerAddress: "Olpad, Surat",
    commodityId: "c4",
    commodityName: "Tomato (Tameta)",
    vehicleNo: "GJ-05-CD-5678",
    commissionAgentId: "t7",
    commissionAgentName: "XYZ Vegetable Company",
    stallNo: "D-36",
    receivedDagina: 24,
    soldDagina: 0,
    remainingDagina: 24,
    status: "pending_sale",
  },
];

const initialGutkaUsers: GutkaUser[] = [
  { id: "gu-1", name: "Rameshbhai Patel", code: "GU-101", phone: "98250 44110", commissionAgentId: "t7", active: true, createdAt: "01 Apr 2026" },
  { id: "gu-2", name: "Vikram Chauhan", code: "GU-102", phone: "98251 77220", commissionAgentId: "t7", active: true, createdAt: "15 May 2026" },
  { id: "gu-3", name: "Harishbhai Solanki", code: "GU-201", phone: "97240 11900", commissionAgentId: "t1", active: true, createdAt: "10 Apr 2026" },
  { id: "gu-4", name: "Nilesh Desai", code: "GU-202", phone: "99090 55112", commissionAgentId: "t2", active: true, createdAt: "20 Jun 2026" },
];

const initialSales: GutkaSaleEntry[] = [
  {
    id: "SALE-001",
    billNo: "GT-2612-001",
    pattiNo: "PT-000123",
    arrivalId: "ARR-GP-000123-c5",
    gatePassNo: "GP-000123",
    farmerName: "ABC Farmer (Rameshbhai)",
    farmerAddress: "Kamrej, Surat",
    commodityId: "c5",
    commodityName: "Brinjal (Ringan)",
    commissionAgentId: "t7",
    commissionAgentName: "XYZ Vegetable Company",
    stallNo: "D-36",
    buyerType: "registered",
    buyerId: "b1",
    buyerName: "Ramesh Retail",
    daginaSold: 5,
    actualWeightKg: 112.5,
    ratePer20Kg: 260,
    commodityAmount: 1462.5,
    apmcFeePercent: 1,
    apmcMarketFee: 14.63,
    commissionPercent: 5,
    commissionCharge: 73.13,
    trolleyCharge: 25,
    hamaliCharge: 15,
    grandTotal: 1590.26,
    paymentMode: "cash",
    gutkaUserId: "gu-1",
    gutkaUserName: "Rameshbhai Patel (GU-101)",
    createdAtDate: "11 Dec 2026",
    createdAtTime: "07:20 AM",
    createdAtIso: "2026-12-11T07:20:00.000Z",
  },
  {
    id: "SALE-002",
    billNo: "GT-2612-002",
    pattiNo: "PT-000123",
    arrivalId: "ARR-GP-000123-c5",
    gatePassNo: "GP-000123",
    farmerName: "ABC Farmer (Rameshbhai)",
    farmerAddress: "Kamrej, Surat",
    commodityId: "c5",
    commodityName: "Brinjal (Ringan)",
    commissionAgentId: "t7",
    commissionAgentName: "XYZ Vegetable Company",
    stallNo: "D-36",
    buyerType: "registered",
    buyerId: "b2",
    buyerName: "Suresh Hotel",
    daginaSold: 7,
    actualWeightKg: 164,
    ratePer20Kg: 280,
    commodityAmount: 2296,
    apmcFeePercent: 1,
    apmcMarketFee: 22.96,
    commissionPercent: 5,
    commissionCharge: 114.8,
    trolleyCharge: 35,
    hamaliCharge: 21,
    grandTotal: 2489.76,
    paymentMode: "udhar",
    gutkaUserId: "gu-1",
    gutkaUserName: "Rameshbhai Patel (GU-101)",
    createdAtDate: "11 Dec 2026",
    createdAtTime: "07:35 AM",
    createdAtIso: "2026-12-11T07:35:00.000Z",
  },
  {
    id: "SALE-003",
    billNo: "GT-2612-003",
    pattiNo: "PT-000123",
    arrivalId: "ARR-GP-000123-c5",
    gatePassNo: "GP-000123",
    farmerName: "ABC Farmer (Rameshbhai)",
    farmerAddress: "Kamrej, Surat",
    commodityId: "c5",
    commodityName: "Brinjal (Ringan)",
    commissionAgentId: "t7",
    commissionAgentName: "XYZ Vegetable Company",
    stallNo: "D-36",
    buyerType: "cash_sale",
    buyerName: "Cash Sale",
    daginaSold: 3,
    actualWeightKg: 60,
    ratePer20Kg: 260,
    commodityAmount: 780,
    apmcFeePercent: 1,
    apmcMarketFee: 7.8,
    commissionPercent: 5,
    commissionCharge: 39,
    trolleyCharge: 15,
    hamaliCharge: 9,
    grandTotal: 850.8,
    paymentMode: "cash",
    gutkaUserId: "gu-2",
    gutkaUserName: "Vikram Chauhan (GU-102)",
    createdAtDate: "11 Dec 2026",
    createdAtTime: "07:48 AM",
    createdAtIso: "2026-12-11T07:48:00.000Z",
  },
];

const initialState: ApmcWorkflowState = {
  gatePasses: initialGatePasses,
  arrivals: initialArrivals,
  gutkaUsers: initialGutkaUsers,
  sales: initialSales,
  feeConfig: {
    apmcFeePercent: 1,
    commissionPercent: 5,
    defaultTrolleyPerDagina: 5,
    defaultHamaliPerDagina: 3,
  },
  buyers: seedBuyers.map((b) => ({ ...b })),
  lastGatePassSeq: 125,
  lastBillSeq: 3,
};

function loadState(): ApmcWorkflowState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.gatePasses) && Array.isArray(parsed.arrivals)) {
        return parsed;
      }
    }
  } catch {}
  return initialState;
}

let memoryState: ApmcWorkflowState = loadState();
const listeners = new Set<() => void>();

function commit(next: ApmcWorkflowState) {
  memoryState = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryState));
  } catch {}
  listeners.forEach((l) => l());
}

export function getNextGatePassNo(): string {
  return `GP-${String(memoryState.lastGatePassSeq + 1).padStart(6, "0")}`;
}

export function createDigitalGatePass(input: {
  gatePassNo?: string;
  items: {
    farmerName: string;
    farmerAddress: string;
    commodityId: string;
    commodityName: string;
    dagina: number;
    commissionAgentId: string;
  }[];
  vehicleType: VehicleType;
  vehicleNo: string;
  createdBy: string;
}): { ok: true; pass: DigitalGatePass; arrivals: ArrivalRecord[] } | { ok: false; error: string } {
  const gpNo = (input.gatePassNo || getNextGatePassNo()).trim().toUpperCase();

  // Duplicate gate pass prevention
  if (memoryState.gatePasses.some((g) => g.gatePassNo.toUpperCase() === gpNo)) {
    return { ok: false, error: `Duplicate Gate Pass Number: ${gpNo} already exists.` };
  }

  const validItems = input.items.filter((it) => it.commodityId && it.dagina > 0 && it.farmerName.trim());
  if (!validItems.length) {
    return { ok: false, error: "Please add at least one lot with Farmer Name, Commodity, and Dagina > 0." };
  }

  const resolvedItems: GatePassItem[] = [];
  for (let idx = 0; idx < validItems.length; idx++) {
    const it = validItems[idx];
    const agent = traderRows.find((t) => t.id === it.commissionAgentId);
    if (!agent) {
      return { ok: false, error: `Lot #${idx + 1}: Please select a valid Commission Agent / Stall Holder.` };
    }
    resolvedItems.push({
      id: `gpi-${Date.now()}-${idx}`,
      farmerName: it.farmerName.trim(),
      farmerAddress: it.farmerAddress.trim(),
      commodityId: it.commodityId,
      commodityName: it.commodityName,
      dagina: it.dagina,
      commissionAgentId: agent.id,
      commissionAgentName: agent.name.en,
      stallNo: agent.stall,
    });
  }

  const now = new Date();
  const arrivalDate = now.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  const arrivalTime = now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
  const totalDagina = resolvedItems.reduce((s, it) => s + it.dagina, 0);

  const pass: DigitalGatePass = {
    id: gpNo,
    gatePassNo: gpNo,
    arrivalDate,
    arrivalTime,
    items: resolvedItems,
    totalDagina,
    vehicleType: input.vehicleType,
    vehicleNo: input.vehicleNo.trim().toUpperCase(),
    createdBy: input.createdBy,
    createdAtIso: now.toISOString(),
  };

  // Automatically create farmer-wise, commodity-wise, stall-wise arrival records in each Commission Agent's account
  const newArrivals: ArrivalRecord[] = pass.items.map((item) => ({
    id: `ARR-${pass.gatePassNo}-${item.commodityId}-${item.id}`,
    gatePassNo: pass.gatePassNo,
    arrivalDate,
    arrivalTime,
    farmerName: item.farmerName,
    farmerAddress: item.farmerAddress,
    commodityId: item.commodityId,
    commodityName: item.commodityName,
    vehicleNo: pass.vehicleNo,
    commissionAgentId: item.commissionAgentId,
    commissionAgentName: item.commissionAgentName,
    stallNo: item.stallNo,
    receivedDagina: item.dagina,
    soldDagina: 0,
    remainingDagina: item.dagina,
    status: "pending_sale",
  }));

  commit({
    ...memoryState,
    gatePasses: [pass, ...memoryState.gatePasses],
    arrivals: [...newArrivals, ...memoryState.arrivals],
    lastGatePassSeq: memoryState.lastGatePassSeq + 1,
  });

  return { ok: true, pass, arrivals: newArrivals };
}

export function recordGutkaSale(input: {
  arrivalId: string;
  buyerType: "registered" | "cash_sale";
  buyerId?: string;
  daginaSold: number;
  actualWeightKg: number;
  ratePer20Kg: number;
  lineItems?: { weightKg: number; ratePer20Kg: number }[];
  trolleyCharge: number;
  hamaliCharge: number;
  paymentMode: PaymentMode;
  onlineRef?: string;
  onlineStatus?: OnlinePaymentStatus;
  gutkaUser: GutkaUser;
  lang?: Lang;
}): { ok: true; sale: GutkaSaleEntry } | { ok: false; error: string } {
  const arrival = memoryState.arrivals.find((a) => a.id === input.arrivalId);
  if (!arrival) {
    return { ok: false, error: "Selected arrival / gate pass record not found." };
  }

  if (arrival.commissionAgentId !== input.gutkaUser.commissionAgentId) {
    return { ok: false, error: "Access denied: Arrival belongs to a different Commission Agent." };
  }

  const daginaSold = Math.floor(Number(input.daginaSold) || 0);
  if (daginaSold <= 0) {
    return { ok: false, error: "Dagina sold must be at least 1." };
  }
  if (daginaSold > arrival.remainingDagina) {
    return {
      ok: false,
      error: `Cannot sell ${daginaSold} Dagina. Only ${arrival.remainingDagina} Dagina remaining for ${arrival.gatePassNo}.`,
    };
  }

  const weight = Number(input.actualWeightKg) || 0;
  const rate = Number(input.ratePer20Kg) || 0;
  if (weight <= 0 || rate <= 0) {
    return { ok: false, error: "Actual weight (kg) and rate per 20 kg must be greater than 0." };
  }

  if (input.paymentMode === "udhar" && input.buyerType !== "registered") {
    return { ok: false, error: "Credit / Udhar sales require selecting a Registered Buyer." };
  }

  let resolvedBuyerName = "Cash Sale";
  let resolvedBuyerId: string | undefined = undefined;
  if (input.buyerType === "registered") {
    const buyer = memoryState.buyers.find((b) => b.id === input.buyerId);
    if (!buyer) {
      return { ok: false, error: "Please select a Registered Buyer." };
    }
    resolvedBuyerId = buyer.id;
    resolvedBuyerName = buyer.name[input.lang || "en"];
  }

  const calc = input.lineItems?.length
    ? calculateSaleFromLines({
        lines: input.lineItems,
        apmcFeePercent: memoryState.feeConfig.apmcFeePercent,
        commissionPercent: memoryState.feeConfig.commissionPercent,
        trolleyCharge: input.trolleyCharge,
        hamaliCharge: input.hamaliCharge,
      })
    : {
        ...calculateSaleAmounts({
          actualWeightKg: weight,
          ratePer20Kg: rate,
          apmcFeePercent: memoryState.feeConfig.apmcFeePercent,
          commissionPercent: memoryState.feeConfig.commissionPercent,
          trolleyCharge: input.trolleyCharge,
          hamaliCharge: input.hamaliCharge,
        }),
        validLines: undefined,
        totalWeightKg: round2(weight),
        avgRatePer20Kg: round2(rate),
      };

  const now = new Date();
  const nextSeq = memoryState.lastBillSeq + 1;
  const billNo = `GT-2612-${String(nextSeq).padStart(3, "0")}`;
  const pattiNo = `PT-${arrival.gatePassNo.replace("GP-", "")}`;

  const sale: GutkaSaleEntry = {
    id: `SALE-${Date.now()}`,
    billNo,
    pattiNo,
    arrivalId: arrival.id,
    gatePassNo: arrival.gatePassNo,
    farmerName: arrival.farmerName,
    farmerAddress: arrival.farmerAddress,
    commodityId: arrival.commodityId,
    commodityName: arrival.commodityName,
    commissionAgentId: arrival.commissionAgentId,
    commissionAgentName: arrival.commissionAgentName,
    stallNo: arrival.stallNo,
    buyerType: input.buyerType,
    buyerId: resolvedBuyerId,
    buyerName: resolvedBuyerName,
    daginaSold,
    actualWeightKg: calc.totalWeightKg,
    ratePer20Kg: calc.avgRatePer20Kg,
    lineItems: calc.validLines,
    commodityAmount: calc.commodityAmount,
    apmcFeePercent: memoryState.feeConfig.apmcFeePercent,
    apmcMarketFee: calc.apmcMarketFee,
    commissionPercent: memoryState.feeConfig.commissionPercent,
    commissionCharge: calc.commissionCharge,
    trolleyCharge: calc.trolley,
    hamaliCharge: calc.hamali,
    grandTotal: calc.grandTotal,
    paymentMode: input.paymentMode,
    onlineRef: input.paymentMode === "online" ? input.onlineRef?.trim() : undefined,
    onlineStatus: input.paymentMode === "online" ? input.onlineStatus || "pending_confirmation" : undefined,
    gutkaUserId: input.gutkaUser.id,
    gutkaUserName: `${input.gutkaUser.name} (${input.gutkaUser.code})`,
    createdAtDate: now.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }),
    createdAtTime: now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true }),
    createdAtIso: now.toISOString(),
  };

  // Atomic update: Arrival Dagina balance + Buyer outstanding (if Udhar) + Sale entry
  const updatedArrivals = memoryState.arrivals.map((a) => {
    if (a.id !== arrival.id) return a;
    const sold = a.soldDagina + daginaSold;
    const rem = Math.max(0, a.receivedDagina - sold);
    const status: ArrivalStatus = rem === 0 ? "fully_sold" : sold > 0 ? "partially_sold" : "pending_sale";
    return { ...a, soldDagina: sold, remainingDagina: rem, status };
  });

  const updatedBuyers =
    input.paymentMode === "udhar" && resolvedBuyerId
      ? memoryState.buyers.map((b) =>
          b.id === resolvedBuyerId
            ? {
                ...b,
                outstanding: round2(b.outstanding + calc.grandTotal),
                last: `${arrival.commodityName.split(" ")[0]} ${round2(weight)}kg`,
              }
            : b
        )
      : memoryState.buyers;

  commit({
    ...memoryState,
    arrivals: updatedArrivals,
    buyers: updatedBuyers,
    sales: [sale, ...memoryState.sales],
    lastBillSeq: nextSeq,
  });

  return { ok: true, sale };
}

export function markOnlineSaleReceived(saleId: string) {
  commit({
    ...memoryState,
    sales: memoryState.sales.map((s) => (s.id === saleId ? { ...s, onlineStatus: "received" } : s)),
  });
}

export function addGutkaUser(input: { name: string; phone: string; commissionAgentId: string }) {
  const agentUsers = memoryState.gutkaUsers.filter((u) => u.commissionAgentId === input.commissionAgentId);
  const code = `GU-${100 + memoryState.gutkaUsers.length + 1}`;
  const newUser: GutkaUser = {
    id: `gu-${Date.now()}`,
    name: input.name.trim(),
    code,
    phone: input.phone.trim(),
    commissionAgentId: input.commissionAgentId,
    active: true,
    createdAt: new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }),
  };
  commit({
    ...memoryState,
    gutkaUsers: [...memoryState.gutkaUsers, newUser],
  });
  return { newUser, count: agentUsers.length + 1 };
}

export function toggleGutkaUserActive(userId: string) {
  commit({
    ...memoryState,
    gutkaUsers: memoryState.gutkaUsers.map((u) => (u.id === userId ? { ...u, active: !u.active } : u)),
  });
}

export function updateApmcFeeConfig(cfg: Partial<ApmcFeeConfig>) {
  commit({
    ...memoryState,
    feeConfig: { ...memoryState.feeConfig, ...cfg },
  });
}

export function useApmcWorkflow(commissionAgentId?: string) {
  const [state, setState] = useState<ApmcWorkflowState>(memoryState);

  useEffect(() => {
    const listener = () => setState({ ...memoryState });
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  const agentArrivals = commissionAgentId
    ? state.arrivals.filter((a) => a.commissionAgentId === commissionAgentId)
    : state.arrivals;
  const agentSales = commissionAgentId
    ? state.sales.filter((s) => s.commissionAgentId === commissionAgentId)
    : state.sales;
  const agentGutkaUsers = commissionAgentId
    ? state.gutkaUsers.filter((u) => u.commissionAgentId === commissionAgentId)
    : state.gutkaUsers;

  return {
    ...state,
    arrivals: agentArrivals,
    allArrivals: state.arrivals,
    sales: agentSales,
    allSales: state.sales,
    gutkaUsers: agentGutkaUsers,
    allGutkaUsers: state.gutkaUsers,
    nextGatePassNo: `GP-${String(state.lastGatePassSeq + 1).padStart(6, "0")}`,
  };
}

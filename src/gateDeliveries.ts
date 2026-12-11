import { useState, useEffect } from "react";

export type GateDeliveryStatus = "pending" | "received" | "rejected";

export type GateDelivery = {
  id: string;
  slipNo: string;
  date: string;
  time: string;
  type: "farmer" | "trader" | "truck";
  seller: string;
  vehicle: string;
  commodityId: string;
  commodityName: string;
  bags: number;
  netKg: number;
  rateType?: "bag" | "kg";
  rate?: number;
  totalValue?: number;
  traderId: string;
  traderName: string;
  traderStall: string;
  charge: number;
  mode?: "itemized" | "overall";
  status: GateDeliveryStatus;
  receivedAt?: string;
  notes?: string;
};

const STORAGE_KEY = "apmc_gate_deliveries_v1";

const initialDeliveries: GateDelivery[] = [
  {
    id: "GP-0091",
    slipNo: "GP-0091",
    date: "Today",
    time: "06:42 AM",
    type: "truck",
    seller: "Ramesh Patel",
    vehicle: "GJ-03-AB1234",
    commodityId: "c1",
    commodityName: "Potato (Batata)",
    bags: 40,
    netKg: 2000,
    rateType: "kg",
    rate: 18,
    totalValue: 36000,
    traderId: "t1",
    traderName: "Bharat Vegetable Co.",
    traderStall: "A-12",
    charge: 50,
    mode: "itemized",
    status: "pending",
  },
  {
    id: "GP-0090",
    slipNo: "GP-0090",
    date: "Today",
    time: "06:18 AM",
    type: "farmer",
    seller: "Suresh Yadav",
    vehicle: "GJ-05-CD5678",
    commodityId: "c4",
    commodityName: "Tomato (Tameta)",
    bags: 16,
    netKg: 800,
    rateType: "bag",
    rate: 700,
    totalValue: 11200,
    traderId: "t3",
    traderName: "Umiya Kanda Agency",
    traderStall: "B-08",
    charge: 50,
    mode: "itemized",
    status: "pending",
  },
  {
    id: "GP-0089",
    slipNo: "GP-0089",
    date: "Today",
    time: "05:55 AM",
    type: "truck",
    seller: "Bhupat Rathod",
    vehicle: "GJ-03-EF9012",
    commodityId: "c1",
    commodityName: "Potato (Batata)",
    bags: 30,
    netKg: 1500,
    rateType: "kg",
    rate: 18,
    totalValue: 27000,
    traderId: "t1",
    traderName: "Bharat Vegetable Co.",
    traderStall: "A-12",
    charge: 50,
    mode: "overall",
    status: "received",
    receivedAt: "06:10 AM",
  },
  {
    id: "GP-0088",
    slipNo: "GP-0088",
    date: "Yesterday",
    time: "07:10 AM",
    type: "trader",
    seller: "Kiran Shah",
    vehicle: "GJ-01-GH3456",
    commodityId: "c3",
    commodityName: "Garlic (Lasan)",
    bags: 10,
    netKg: 300,
    rateType: "kg",
    rate: 120,
    totalValue: 36000,
    traderId: "t5",
    traderName: "Krishna Agro",
    traderStall: "A-05",
    charge: 50,
    mode: "itemized",
    status: "received",
    receivedAt: "07:35 AM",
  },
  {
    id: "GP-0087",
    slipNo: "GP-0087",
    date: "Yesterday",
    time: "06:30 AM",
    type: "farmer",
    seller: "Arvind Thakor",
    vehicle: "GJ-18-IJ7890",
    commodityId: "c2",
    commodityName: "Onion (Kanda)",
    bags: 24,
    netKg: 1200,
    rateType: "bag",
    rate: 650,
    totalValue: 15600,
    traderId: "t2",
    traderName: "Shakti Traders",
    traderStall: "B-03",
    charge: 50,
    mode: "overall",
    status: "received",
    receivedAt: "07:00 AM",
  },
];

function loadDeliveries(): GateDelivery[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return initialDeliveries;
}

let memoryDeliveries: GateDelivery[] = loadDeliveries();
const listeners = new Set<() => void>();

function notify() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryDeliveries));
  } catch {}
  listeners.forEach((l) => l());
}

export function getGateDeliveries(): GateDelivery[] {
  return memoryDeliveries;
}

export function addGateDelivery(
  del: Omit<GateDelivery, "id" | "status"> & { id?: string; status?: GateDeliveryStatus }
): GateDelivery {
  const newDelivery: GateDelivery = {
    ...del,
    id: del.id || del.slipNo,
    status: del.status || "pending",
  };
  memoryDeliveries = [newDelivery, ...memoryDeliveries.filter((d) => d.slipNo !== newDelivery.slipNo)];
  notify();
  return newDelivery;
}

export function confirmDeliveryReceipt(slipNo: string): GateDelivery | null {
  const now = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  let updated: GateDelivery | null = null;
  memoryDeliveries = memoryDeliveries.map((d) => {
    if (d.slipNo === slipNo) {
      updated = { ...d, status: "received", receivedAt: now };
      return updated;
    }
    return d;
  });
  if (updated) notify();
  return updated;
}

export function rejectDelivery(slipNo: string): GateDelivery | null {
  let updated: GateDelivery | null = null;
  memoryDeliveries = memoryDeliveries.map((d) => {
    if (d.slipNo === slipNo) {
      updated = { ...d, status: "rejected" };
      return updated;
    }
    return d;
  });
  if (updated) notify();
  return updated;
}

export function useGateDeliveries(traderId?: string) {
  const [deliveries, setDeliveries] = useState<GateDelivery[]>(memoryDeliveries);

  useEffect(() => {
    const listener = () => setDeliveries([...memoryDeliveries]);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  const filtered = traderId ? deliveries.filter((d) => d.traderId === traderId) : deliveries;
  const pending = filtered.filter((d) => d.status === "pending");
  const received = filtered.filter((d) => d.status === "received");

  return {
    allDeliveries: deliveries,
    deliveries: filtered,
    pendingDeliveries: pending,
    receivedDeliveries: received,
    confirmReceipt: confirmDeliveryReceipt,
    rejectDelivery,
    addDelivery: addGateDelivery,
  };
}

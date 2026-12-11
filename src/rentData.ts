import type { Lang } from "./i18n";

export type ShopType = "open_stall" | "covered_shop" | "godown";

export type Shop = {
  shopNo: string;
  block: string;
  areaSqFt: number;
  shopType: ShopType;
  baseRent: number;
  meterNo: string;
  traderId: string | null; // t1, t2, etc., or null if vacant
  leaseStartDate: string;
  status: "occupied" | "vacant" | "maintenance";
};

export type RentBill = {
  id: string;
  month: string; // e.g. "2026-09"
  monthLabel: Record<Lang, string>;
  traderId: string;
  shopNo: string;
  baseRent: number;
  dueDate: string;
  dueDay: number;
  status: "paid" | "due" | "overdue";
  overdueDays: number;
  penaltyAmount: number;
  penaltyWaived: boolean;
  waiverReason?: string;
  totalPayable: number;
  paidAmount?: number;
  paidDate?: string;
  paymentMode?: "Cash" | "Cheque" | "UPI" | "Bank Transfer";
  receiptNo?: string;
  remarks?: string;
};

export type VeraBillType = "property_tax" | "water_drainage" | "yard_cleanliness" | "composite_tax";

export type VeraMasterBill = {
  id: string;
  billNo: string;
  title: Record<Lang, string>;
  authority: Record<Lang, string>;
  billType: VeraBillType;
  totalAmount: number;
  billingPeriod: string;
  dueDate: string;
  receivedDate: string;
  bifurcated: boolean;
  bifurcationMethod?: "area" | "equal" | "rent_ratio";
  notes: string;
  paidToGovt: boolean;
  govtReceiptNo?: string;
};

export type VeraTraderShare = {
  id: string;
  veraBillId: string;
  traderId: string;
  shopNo: string;
  areaSqFt: number;
  sharePercent: number; // e.g. 16.5
  shareAmount: number;
  dueDate: string;
  status: "paid" | "due" | "overdue";
  paidDate?: string;
  paymentMode?: "Cash" | "Cheque" | "UPI" | "Bank Transfer";
  receiptNo?: string;
};

export type RentConfig = {
  dueDayOfMonth: number; // e.g. 10th
  graceDays: number; // e.g. 5 days
  penaltyType: "flat" | "percentage";
  flatPenalty: number; // e.g. ₹500
  percentagePenalty: number; // e.g. 5%
};

export const defaultRentConfig: RentConfig = {
  dueDayOfMonth: 10,
  graceDays: 5,
  penaltyType: "flat",
  flatPenalty: 500,
  percentagePenalty: 5,
};

// Initial master shops in the APMC yard
export const initialShops: Shop[] = [
  { shopNo: "A-12", block: "Block A (Vegetable Yard)", areaSqFt: 120, shopType: "open_stall",   baseRent: 6000, meterNo: "MTR-A12-88", traderId: "t1", leaseStartDate: "01 Apr 2021", status: "occupied" },
  { shopNo: "B-03", block: "Block B (Onion & Potato)", areaSqFt: 180, shopType: "covered_shop", baseRent: 8500, meterNo: "MTR-B03-14", traderId: "t2", leaseStartDate: "01 Apr 2019", status: "occupied" },
  { shopNo: "B-08", block: "Block B (Onion & Potato)", areaSqFt: 100, shopType: "open_stall",   baseRent: 5000, meterNo: "MTR-B08-92", traderId: "t3", leaseStartDate: "01 Apr 2020", status: "occupied" },
  { shopNo: "C-01", block: "Block C (Spice & Chili)",   areaSqFt: 200, shopType: "covered_shop", baseRent: 9500, meterNo: "MTR-C01-50", traderId: "t4", leaseStartDate: "01 Apr 2022", status: "occupied" },
  { shopNo: "A-05", block: "Block A (Vegetable Yard)", areaSqFt: 90,  shopType: "open_stall",   baseRent: 4500, meterNo: "MTR-A05-22", traderId: "t5", leaseStartDate: "01 Apr 2023", status: "occupied" },
  { shopNo: "D-11", block: "Block D (Godown / Storage)", areaSqFt: 250, shopType: "godown",      baseRent: 11000, meterNo: "MTR-D11-73", traderId: "t6", leaseStartDate: "01 Apr 2021", status: "occupied" },
  { shopNo: "A-15", block: "Block A (Vegetable Yard)", areaSqFt: 110, shopType: "open_stall",   baseRent: 5500, meterNo: "MTR-A15-09", traderId: null, leaseStartDate: "—",           status: "vacant" },
  { shopNo: "C-04", block: "Block C (Spice & Chili)",   areaSqFt: 190, shopType: "covered_shop", baseRent: 9000, meterNo: "MTR-C04-44", traderId: null, leaseStartDate: "—",           status: "vacant" },
];

// Seed Rent Bills (Monthly Rent Register)
export const initialRentBills: RentBill[] = [
  // September 2026
  {
    id: "RNT-2026-09-T1",
    month: "2026-09",
    monthLabel: { en: "September 2026", hi: "सितंबर 2026", gu: "સપ્ટેમ્બર ૨૦૨૬" },
    traderId: "t1",
    shopNo: "A-12",
    baseRent: 6000,
    dueDate: "10 Sep 2026",
    dueDay: 10,
    status: "overdue",
    overdueDays: 19,
    penaltyAmount: 500,
    penaltyWaived: false,
    totalPayable: 6500,
    paidAmount: 0,
    remarks: "Rent overdue by 19 days. Late fee penalty applied.",
  },
  {
    id: "RNT-2026-09-T2",
    month: "2026-09",
    monthLabel: { en: "September 2026", hi: "सितंबर 2026", gu: "સપ્ટેમ્બર ૨૦૨૬" },
    traderId: "t2",
    shopNo: "B-03",
    baseRent: 8500,
    dueDate: "10 Sep 2026",
    dueDay: 10,
    status: "paid",
    overdueDays: 0,
    penaltyAmount: 0,
    penaltyWaived: false,
    totalPayable: 8500,
    paidAmount: 8500,
    paidDate: "06 Sep 2026",
    paymentMode: "UPI",
    receiptNo: "APMC/RNT/2609-001",
    remarks: "Paid on time via UPI",
  },
  {
    id: "RNT-2026-09-T3",
    month: "2026-09",
    monthLabel: { en: "September 2026", hi: "सितंबर 2026", gu: "સપ્ટેમ્બર ૨૦૨૬" },
    traderId: "t3",
    shopNo: "B-08",
    baseRent: 5000,
    dueDate: "10 Sep 2026",
    dueDay: 10,
    status: "overdue",
    overdueDays: 19,
    penaltyAmount: 500,
    penaltyWaived: false,
    totalPayable: 5500,
    paidAmount: 0,
    remarks: "Late fee penalty applied. Reminder SMS dispatched.",
  },
  {
    id: "RNT-2026-09-T4",
    month: "2026-09",
    monthLabel: { en: "September 2026", hi: "सितंबर 2026", gu: "સપ્ટેમ્બર ૨૦૨૬" },
    traderId: "t4",
    shopNo: "C-01",
    baseRent: 9500,
    dueDate: "10 Sep 2026",
    dueDay: 10,
    status: "paid",
    overdueDays: 0,
    penaltyAmount: 0,
    penaltyWaived: false,
    totalPayable: 9500,
    paidAmount: 9500,
    paidDate: "08 Sep 2026",
    paymentMode: "Bank Transfer",
    receiptNo: "APMC/RNT/2609-002",
    remarks: "NEFT ref: HDFC9938120",
  },
  {
    id: "RNT-2026-09-T5",
    month: "2026-09",
    monthLabel: { en: "September 2026", hi: "सितंबर 2026", gu: "સપ્ટેમ્બર ૨૦૨૬" },
    traderId: "t5",
    shopNo: "A-05",
    baseRent: 4500,
    dueDate: "10 Sep 2026",
    dueDay: 10,
    status: "paid",
    overdueDays: 0,
    penaltyAmount: 0,
    penaltyWaived: false,
    totalPayable: 4500,
    paidAmount: 4500,
    paidDate: "09 Sep 2026",
    paymentMode: "Cash",
    receiptNo: "APMC/RNT/2609-003",
    remarks: "Paid cash at APMC counter",
  },
  {
    id: "RNT-2026-09-T6",
    month: "2026-09",
    monthLabel: { en: "September 2026", hi: "सितंबर 2026", gu: "સપ્ટેમ્બર ૨૦૨૬" },
    traderId: "t6",
    shopNo: "D-11",
    baseRent: 11000,
    dueDate: "10 Sep 2026",
    dueDay: 10,
    status: "overdue",
    overdueDays: 19,
    penaltyAmount: 500,
    penaltyWaived: false,
    totalPayable: 11500,
    paidAmount: 0,
    remarks: "Godown rent pending. Notice served.",
  },

  // August 2026 (Previous Month - All Paid)
  {
    id: "RNT-2026-08-T1",
    month: "2026-08",
    monthLabel: { en: "August 2026", hi: "अगस्त 2026", gu: "ઓગસ્ટ ૨૦૨૬" },
    traderId: "t1",
    shopNo: "A-12",
    baseRent: 6000,
    dueDate: "10 Aug 2026",
    dueDay: 10,
    status: "paid",
    overdueDays: 0,
    penaltyAmount: 0,
    penaltyWaived: false,
    totalPayable: 6000,
    paidAmount: 6000,
    paidDate: "09 Aug 2026",
    paymentMode: "UPI",
    receiptNo: "APMC/RNT/2608-011",
  },
  {
    id: "RNT-2026-08-T2",
    month: "2026-08",
    monthLabel: { en: "August 2026", hi: "अगस्त 2026", gu: "ઓગસ્ટ ૨૦૨૬" },
    traderId: "t2",
    shopNo: "B-03",
    baseRent: 8500,
    dueDate: "10 Aug 2026",
    dueDay: 10,
    status: "paid",
    overdueDays: 0,
    penaltyAmount: 0,
    penaltyWaived: false,
    totalPayable: 8500,
    paidAmount: 8500,
    paidDate: "07 Aug 2026",
    paymentMode: "UPI",
    receiptNo: "APMC/RNT/2608-012",
  },
  {
    id: "RNT-2026-08-T3",
    month: "2026-08",
    monthLabel: { en: "August 2026", hi: "अगस्त 2026", gu: "ઓગસ્ટ ૨૦૨૬" },
    traderId: "t3",
    shopNo: "B-08",
    baseRent: 5000,
    dueDate: "10 Aug 2026",
    dueDay: 10,
    status: "paid",
    overdueDays: 6,
    penaltyAmount: 500,
    penaltyWaived: false,
    totalPayable: 5500,
    paidAmount: 5500,
    paidDate: "16 Aug 2026",
    paymentMode: "Cash",
    receiptNo: "APMC/RNT/2608-013",
    remarks: "Collected with ₹500 late penalty",
  },
  {
    id: "RNT-2026-08-T4",
    month: "2026-08",
    monthLabel: { en: "August 2026", hi: "अगस्त 2026", gu: "ઓગસ્ટ ૨૦૨૬" },
    traderId: "t4",
    shopNo: "C-01",
    baseRent: 9500,
    dueDate: "10 Aug 2026",
    dueDay: 10,
    status: "paid",
    overdueDays: 0,
    penaltyAmount: 0,
    penaltyWaived: false,
    totalPayable: 9500,
    paidAmount: 9500,
    paidDate: "08 Aug 2026",
    paymentMode: "Bank Transfer",
    receiptNo: "APMC/RNT/2608-014",
  },
  {
    id: "RNT-2026-08-T5",
    month: "2026-08",
    monthLabel: { en: "August 2026", hi: "अगस्त 2026", gu: "ઓગસ્ટ ૨૦૨૬" },
    traderId: "t5",
    shopNo: "A-05",
    baseRent: 4500,
    dueDate: "10 Aug 2026",
    dueDay: 10,
    status: "paid",
    overdueDays: 0,
    penaltyAmount: 0,
    penaltyWaived: false,
    totalPayable: 4500,
    paidAmount: 4500,
    paidDate: "10 Aug 2026",
    paymentMode: "Cash",
    receiptNo: "APMC/RNT/2608-015",
  },
  {
    id: "RNT-2026-08-T6",
    month: "2026-08",
    monthLabel: { en: "August 2026", hi: "अगस्त 2026", gu: "ઓગસ્ટ ૨૦૨૬" },
    traderId: "t6",
    shopNo: "D-11",
    baseRent: 11000,
    dueDate: "10 Aug 2026",
    dueDay: 10,
    status: "paid",
    overdueDays: 0,
    penaltyAmount: 0,
    penaltyWaived: false,
    totalPayable: 11000,
    paidAmount: 11000,
    paidDate: "05 Aug 2026",
    paymentMode: "Cheque",
    receiptNo: "APMC/RNT/2608-016",
  },
];

// Initial Vera Bills (Master bills received by APMC from Municipality / Authority)
export const initialVeraMasterBills: VeraMasterBill[] = [
  {
    id: "VERA-2026-Q2",
    billNo: "SMC/PT/2026-27/0942",
    title: {
      en: "SMC Commercial Property Tax - Quarter 2",
      hi: "सूरत नगर निगम वाणिज्यिक संपत्ति कर - Q2",
      gu: "સુરત મહાનગરપાલિકા વાણિજ્યિક મિલકત વેરો - ક્વાર્ટર ૨",
    },
    authority: {
      en: "Surat Municipal Corporation (SMC)",
      hi: "सूरत नगर निगम (SMC)",
      gu: "સુરત મહાનગરપાલિકા (SMC)",
    },
    billType: "property_tax",
    totalAmount: 64000,
    billingPeriod: "Jul – Sep 2026",
    dueDate: "30 Sep 2026",
    receivedDate: "28 Aug 2026",
    bifurcated: true,
    bifurcationMethod: "area",
    notes: "Consolidated commercial yard tax assessed on built-up shop premises. Bifurcated pro-rata by carpet area (sq ft) to active traders.",
    paidToGovt: true,
    govtReceiptNo: "SMC-REC-773910",
  },
  {
    id: "VERA-2026-ENV",
    billNo: "GWSSB/WT/2026/0411",
    title: {
      en: "Mandi Yard Water, Drainage & Sanitation Cess",
      hi: "मंडी यार्ड जल, जल निकासी और स्वच्छता उपकर",
      gu: "માર્કેટ યાર્ડ પાણી, ગટર અને સ્વચ્છતા વેરો",
    },
    authority: {
      en: "Gujarat Water Supply & Sewerage Board",
      hi: "गुजरात जल आपूर्ति और सीवरेज बोर्ड",
      gu: "ગુજરાત પાણી પુરવઠા અને ગટર વ્યવસ્થા બોર્ડ",
    },
    billType: "water_drainage",
    totalAmount: 36000,
    billingPeriod: "Aug – Oct 2026",
    dueDate: "15 Oct 2026",
    receivedDate: "05 Sep 2026",
    bifurcated: false,
    bifurcationMethod: "equal",
    notes: "Common mandi yard water infrastructure and drainage maintenance charges. Ready for bifurcation.",
    paidToGovt: false,
  },
  {
    id: "VERA-2026-ANNUAL-YARD",
    billNo: "APMC/ENG/YARD-MAINT/2026-1",
    title: {
      en: "Yard Common Area Lighting & Security Cess",
      hi: "यार्ड सामान्य क्षेत्र प्रकाश व सुरक्षा उपकर",
      gu: "યાર્ડ કોમન એરિયા લાઈટીંગ અને સિક્યુરિટી સેસ",
    },
    authority: {
      en: "APMC Infrastructure & Maintenance Cell",
      hi: "एपीएमसी अवसंरचना व रखरखाव प्रकोष्ठ",
      gu: "એપીએમસી ઈન્ફ્રાસ્ટ્રક્ચર અને જાળવણી વિભાગ",
    },
    billType: "yard_cleanliness",
    totalAmount: 24000,
    billingPeriod: "Jul – Sep 2026",
    dueDate: "25 Sep 2026",
    receivedDate: "01 Sep 2026",
    bifurcated: true,
    bifurcationMethod: "equal",
    notes: "Bifurcated equally among all 6 active traders (₹4,000 each).",
    paidToGovt: true,
    govtReceiptNo: "APMC-VOUCH-0914",
  },
];

// Seed Bifurcated Vera Shares for traders
// For VERA-2026-Q2 (Total: ₹64,000, distributed pro-rata by Sq Ft among 6 shops, total area: 840 sq ft)
// t1: 120 / 840 = 14.28% -> ₹9,143
// t2: 180 / 840 = 21.43% -> ₹13,714
// t3: 100 / 840 = 11.90% -> ₹7,619
// t4: 200 / 840 = 23.81% -> ₹15,238
// t5: 90 / 840  = 10.71% -> ₹6,857
// t6: 150 / 840 = 17.86% -> ₹11,429
export const initialVeraShares: VeraTraderShare[] = [
  // VERA-2026-Q2 (Property Tax)
  {
    id: "VTS-Q2-T1",
    veraBillId: "VERA-2026-Q2",
    traderId: "t1",
    shopNo: "A-12",
    areaSqFt: 120,
    sharePercent: 14.3,
    shareAmount: 9140,
    dueDate: "30 Sep 2026",
    status: "due",
  },
  {
    id: "VTS-Q2-T2",
    veraBillId: "VERA-2026-Q2",
    traderId: "t2",
    shopNo: "B-03",
    areaSqFt: 180,
    sharePercent: 21.4,
    shareAmount: 13710,
    dueDate: "30 Sep 2026",
    status: "paid",
    paidDate: "12 Sep 2026",
    paymentMode: "UPI",
    receiptNo: "APMC/VERA/2609-01",
  },
  {
    id: "VTS-Q2-T3",
    veraBillId: "VERA-2026-Q2",
    traderId: "t3",
    shopNo: "B-08",
    areaSqFt: 100,
    sharePercent: 11.9,
    shareAmount: 7620,
    dueDate: "30 Sep 2026",
    status: "due",
  },
  {
    id: "VTS-Q2-T4",
    veraBillId: "VERA-2026-Q2",
    traderId: "t4",
    shopNo: "C-01",
    areaSqFt: 200,
    sharePercent: 23.8,
    shareAmount: 15240,
    dueDate: "30 Sep 2026",
    status: "paid",
    paidDate: "15 Sep 2026",
    paymentMode: "Bank Transfer",
    receiptNo: "APMC/VERA/2609-02",
  },
  {
    id: "VTS-Q2-T5",
    veraBillId: "VERA-2026-Q2",
    traderId: "t5",
    shopNo: "A-05",
    areaSqFt: 90,
    sharePercent: 10.7,
    shareAmount: 6860,
    dueDate: "30 Sep 2026",
    status: "paid",
    paidDate: "14 Sep 2026",
    paymentMode: "Cash",
    receiptNo: "APMC/VERA/2609-03",
  },
  {
    id: "VTS-Q2-T6",
    veraBillId: "VERA-2026-Q2",
    traderId: "t6",
    shopNo: "D-11",
    areaSqFt: 150,
    sharePercent: 17.9,
    shareAmount: 11430,
    dueDate: "30 Sep 2026",
    status: "due",
  },

  // VERA-2026-ANNUAL-YARD (Equal Split: ₹24,000 / 6 = ₹4,000 each)
  {
    id: "VTS-YARD-T1",
    veraBillId: "VERA-2026-ANNUAL-YARD",
    traderId: "t1",
    shopNo: "A-12",
    areaSqFt: 120,
    sharePercent: 16.67,
    shareAmount: 4000,
    dueDate: "25 Sep 2026",
    status: "paid",
    paidDate: "10 Sep 2026",
    paymentMode: "UPI",
    receiptNo: "APMC/VERA/2609-04",
  },
  {
    id: "VTS-YARD-T2",
    veraBillId: "VERA-2026-ANNUAL-YARD",
    traderId: "t2",
    shopNo: "B-03",
    areaSqFt: 180,
    sharePercent: 16.67,
    shareAmount: 4000,
    dueDate: "25 Sep 2026",
    status: "paid",
    paidDate: "09 Sep 2026",
    paymentMode: "UPI",
    receiptNo: "APMC/VERA/2609-05",
  },
  {
    id: "VTS-YARD-T3",
    veraBillId: "VERA-2026-ANNUAL-YARD",
    traderId: "t3",
    shopNo: "B-08",
    areaSqFt: 100,
    sharePercent: 16.67,
    shareAmount: 4000,
    dueDate: "25 Sep 2026",
    status: "due",
  },
  {
    id: "VTS-YARD-T4",
    veraBillId: "VERA-2026-ANNUAL-YARD",
    traderId: "t4",
    shopNo: "C-01",
    areaSqFt: 200,
    sharePercent: 16.67,
    shareAmount: 4000,
    dueDate: "25 Sep 2026",
    status: "paid",
    paidDate: "08 Sep 2026",
    paymentMode: "Bank Transfer",
    receiptNo: "APMC/VERA/2609-06",
  },
  {
    id: "VTS-YARD-T5",
    veraBillId: "VERA-2026-ANNUAL-YARD",
    traderId: "t5",
    shopNo: "A-05",
    areaSqFt: 90,
    sharePercent: 16.67,
    shareAmount: 4000,
    dueDate: "25 Sep 2026",
    status: "paid",
    paidDate: "11 Sep 2026",
    paymentMode: "Cash",
    receiptNo: "APMC/VERA/2609-07",
  },
  {
    id: "VTS-YARD-T6",
    veraBillId: "VERA-2026-ANNUAL-YARD",
    traderId: "t6",
    shopNo: "D-11",
    areaSqFt: 150,
    sharePercent: 16.67,
    shareAmount: 4000,
    dueDate: "25 Sep 2026",
    status: "due",
  },
];

// Calculation Helpers
export function calculateBifurcation(
  totalAmount: number,
  targetShops: Shop[],
  method: "area" | "equal" | "rent_ratio"
): { shopNo: string; traderId: string; areaSqFt: number; sharePercent: number; shareAmount: number }[] {
  const activeShops = targetShops.filter((s) => s.traderId !== null);
  if (!activeShops.length) return [];

  if (method === "equal") {
    const eachAmount = Math.round(totalAmount / activeShops.length);
    const eachPercent = +(100 / activeShops.length).toFixed(2);
    return activeShops.map((s, idx) => {
      // adjust rounding difference on the last item
      const amt = idx === activeShops.length - 1 ? totalAmount - eachAmount * (activeShops.length - 1) : eachAmount;
      return {
        shopNo: s.shopNo,
        traderId: s.traderId!,
        areaSqFt: s.areaSqFt,
        sharePercent: eachPercent,
        shareAmount: amt,
      };
    });
  }

  if (method === "rent_ratio") {
    const totalRent = activeShops.reduce((sum, s) => sum + s.baseRent, 0);
    return activeShops.map((s) => {
      const pct = +( (s.baseRent / totalRent) * 100 ).toFixed(2);
      const amt = Math.round((s.baseRent / totalRent) * totalAmount);
      return {
        shopNo: s.shopNo,
        traderId: s.traderId!,
        areaSqFt: s.areaSqFt,
        sharePercent: pct,
        shareAmount: amt,
      };
    });
  }

  // default: by carpet area (sq ft)
  const totalArea = activeShops.reduce((sum, s) => sum + s.areaSqFt, 0);
  return activeShops.map((s) => {
    const pct = +( (s.areaSqFt / totalArea) * 100 ).toFixed(2);
    const amt = Math.round((s.areaSqFt / totalArea) * totalAmount);
    return {
      shopNo: s.shopNo,
      traderId: s.traderId!,
      areaSqFt: s.areaSqFt,
      sharePercent: pct,
      shareAmount: amt,
    };
  });
}

// ============================================================================
// CUSTOMER & TRADER RULE VIOLATION PENALTY / FINE MODULE
// ============================================================================

export type PenaltyOffenderType = "trader" | "customer" | "transporter" | "vendor";

export type PenaltyRuleCategory =
  | "encroachment"
  | "hygiene"
  | "illegal_parking"
  | "unlicensed_trading"
  | "weighing_tamper"
  | "gate_violation"
  | "other_rule";

export type PenaltyChallan = {
  id: string;
  challanNo: string;
  offenderType: PenaltyOffenderType;
  traderId?: string;
  offenderName: string;
  offenderPhone?: string;
  shopOrVehicleNo: string;
  ruleCategory: PenaltyRuleCategory;
  ruleTitle: string;
  description: string;
  location: string;
  issuedDate: string;
  issuedBy: string;
  amount: number;
  status: "pending" | "paid" | "waived";
  paidDate?: string;
  paymentMode?: "Cash" | "Cheque" | "UPI" | "Bank Transfer";
  paymentRef?: string;
  receiptNo?: string;
  waiverReason?: string;
};

export const penaltyRulePresets: {
  id: PenaltyRuleCategory;
  ruleCode: string;
  label: Record<Lang, string>;
  defaultFine: number;
}[] = [
  {
    id: "encroachment",
    ruleCode: "Rule 14(b)",
    label: {
      en: "Passage Encroachment / Extra Space",
      hi: "रास्ते पर अतिक्रमण / अतिरिक्त स्थान",
      gu: "રસ્તા પર દબાણ / વધારાની જગ્યા",
    },
    defaultFine: 1000,
  },
  {
    id: "hygiene",
    ruleCode: "Rule 19(a)",
    label: {
      en: "Waste Dumping / Yard Littering",
      hi: "कचरा फेंकना / यार्ड में गंदगी",
      gu: "કચરો નાખવો / યાર્ડમાં ગંદકી",
    },
    defaultFine: 500,
  },
  {
    id: "illegal_parking",
    ruleCode: "Rule 22(c)",
    label: {
      en: "Wrong Parking / Gate Blockage",
      hi: "गलत पार्किंग / गेट अवरोध",
      gu: "ખોટું પાર્કિંગ / ગેટ બ્લોક કરવો",
    },
    defaultFine: 750,
  },
  {
    id: "unlicensed_trading",
    ruleCode: "Rule 08(a)",
    label: {
      en: "Unlicensed Trading / Market Fee Evasion",
      hi: "बिना लाइसेंस व्यापार / शुल्क चोरी",
      gu: "લાયસન્સ વગર વેપાર / ફી ચોરી",
    },
    defaultFine: 2500,
  },
  {
    id: "weighing_tamper",
    ruleCode: "Rule 31(d)",
    label: {
      en: "Weighing Scale / Quality Violation",
      hi: "तौल कांटा / गुणवत्ता उल्लंघन",
      gu: "તોલ-માપ / ગુણવત્તા નિયમ ભંગ",
    },
    defaultFine: 1500,
  },
  {
    id: "gate_violation",
    ruleCode: "Rule 11(f)",
    label: {
      en: "Gate Pass / Overstay Violation",
      hi: "गेट पास / समय सीमा उल्लंघन",
      gu: "ગેટ પાસ / સમય મર્યાદા ભંગ",
    },
    defaultFine: 500,
  },
  {
    id: "other_rule",
    ruleCode: "Custom Rule",
    label: {
      en: "Other APMC Rule Violation (Custom)",
      hi: "अन्य APMC नियम उल्लंघन",
      gu: "અન્ય APMC નિયમ ભંગ (કસ્ટમ)",
    },
    defaultFine: 500,
  },
];

export const initialPenaltyChallans: PenaltyChallan[] = [
  {
    id: "PEN-001",
    challanNo: "APMC/PEN/2609-001",
    offenderType: "trader",
    traderId: "t1",
    offenderName: "Patel Agro Traders",
    offenderPhone: "98250 11223",
    shopOrVehicleNo: "Shop A-12",
    ruleCategory: "encroachment",
    ruleTitle: "Rule 14(b) · Passage Encroachment / Extra Space",
    description: "Stacked 40 potato crates in the common auction walkway blocking tractor movement.",
    location: "Block A Common Passage",
    issuedDate: "18 Sep 2026",
    issuedBy: "Yard Inspector R. Jadeja",
    amount: 1000,
    status: "pending",
  },
  {
    id: "PEN-002",
    challanNo: "APMC/PEN/2609-002",
    offenderType: "transporter",
    offenderName: "Maheshbhai Solanki (Tempo Driver)",
    offenderPhone: "97240 88412",
    shopOrVehicleNo: "GJ-05-BT-4821",
    ruleCategory: "illegal_parking",
    ruleTitle: "Rule 22(c) · Wrong Parking / Gate Blockage",
    description: "Parked empty tempo inside Gate 1 weighbridge exit lane for over 2 hours.",
    location: "Main Gate 1 Weighbridge",
    issuedDate: "16 Sep 2026",
    issuedBy: "Gate Supervisor K. Parmar",
    amount: 750,
    status: "paid",
    paidDate: "16 Sep 2026",
    paymentMode: "UPI",
    paymentRef: "UPI-6259810421",
    receiptNo: "APMC/PEN/REC-4012",
  },
  {
    id: "PEN-003",
    challanNo: "APMC/PEN/2609-003",
    offenderType: "customer",
    offenderName: "Rameshbhai Chauhan (Walk-in Buyer)",
    offenderPhone: "99091 33410",
    shopOrVehicleNo: "Walk-in / Retail",
    ruleCategory: "hygiene",
    ruleTitle: "Rule 19(a) · Waste Dumping / Yard Littering",
    description: "Dumped rotten vegetable waste and plastic crates near drinking water station.",
    location: "Block B Shed Corner",
    issuedDate: "15 Sep 2026",
    issuedBy: "Sanitation Officer M. Desai",
    amount: 500,
    status: "paid",
    paidDate: "15 Sep 2026",
    paymentMode: "Cash",
    receiptNo: "APMC/PEN/REC-4008",
  },
  {
    id: "PEN-004",
    challanNo: "APMC/PEN/2609-004",
    offenderType: "vendor",
    offenderName: "Suresh Kumar (Unauthorized Hawker)",
    offenderPhone: "98981 55201",
    shopOrVehicleNo: "Handcart #14",
    ruleCategory: "unlicensed_trading",
    ruleTitle: "Rule 08(a) · Unlicensed Trading / Market Fee Evasion",
    description: "Conducting direct retail auction outside Shed C without APMC vendor pass.",
    location: "Shed C South Gate",
    issuedDate: "14 Sep 2026",
    issuedBy: "Yard Inspector R. Jadeja",
    amount: 2500,
    status: "pending",
  },
  {
    id: "PEN-005",
    challanNo: "APMC/PEN/2609-005",
    offenderType: "trader",
    traderId: "t3",
    offenderName: "Kisan Onion & Potato Co.",
    offenderPhone: "98251 77604",
    shopOrVehicleNo: "Shop B-08",
    ruleCategory: "gate_violation",
    ruleTitle: "Rule 11(f) · Gate Pass / Overstay Violation",
    description: "Delayed exit pass submission after yard closing hours.",
    location: "Gate 2 Exit",
    issuedDate: "10 Sep 2026",
    issuedBy: "Gate Supervisor K. Parmar",
    amount: 500,
    status: "waived",
    waiverReason: "First-time delay due to heavy rain; warning issued by Secretary.",
  },
];

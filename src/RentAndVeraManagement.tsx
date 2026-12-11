import { useMemo, useState } from "react";
import { useI18n, money, type Lang } from "./i18n";
import {
  type Shop,
  type RentBill,
  type VeraMasterBill,
  type VeraTraderShare,
  type RentConfig,
  type PenaltyChallan,
  type PenaltyOffenderType,
  type PenaltyRuleCategory,
  initialShops,
  initialRentBills,
  initialVeraMasterBills,
  initialVeraShares,
  defaultRentConfig,
  calculateBifurcation,
  penaltyRulePresets,
  initialPenaltyChallans,
} from "./rentData";
import { traderRows, type TraderRow } from "./data";

function Chip({ tone, children }: { tone: string; children: React.ReactNode }) {
  const map: Record<string, string> = {
    green: "bg-green-soft text-green",
    saffron: "bg-saffron-soft text-saffron",
    blue: "bg-blue-soft text-blue",
    red: "bg-red-soft text-red",
    gray: "bg-line text-ink-soft",
  };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${map[tone] || map.gray}`}>
      <span className="size-1.5 rounded-full bg-current opacity-80" />
      {children}
    </span>
  );
}

function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-xl border border-line bg-panel ${className}`}>{children}</div>;
}

export default function RentAndVeraManagement({
  onRentCollected,
}: {
  onRentCollected?: (amount: number, penalty: number) => void;
}) {
  const { t, lang } = useI18n();

  // State
  const [shops, setShops] = useState<Shop[]>(initialShops);
  const [rentBills, setRentBills] = useState<RentBill[]>(initialRentBills);
  const [veraBills, setVeraBills] = useState<VeraMasterBill[]>(initialVeraMasterBills);
  const [veraShares, setVeraShares] = useState<VeraTraderShare[]>(initialVeraShares);
  const [rentConfig, setRentConfig] = useState<RentConfig>(defaultRentConfig);
  const [penalties, setPenalties] = useState<PenaltyChallan[]>(initialPenaltyChallans);

  // Filters & Tabs
  const [activeTab, setActiveTab] = useState<"monthly" | "vera" | "penalties" | "shops" | "receipts">("monthly");
  const [monthFilter, setMonthFilter] = useState<string>("2026-09");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [selectedVeraId, setSelectedVeraId] = useState<string>("VERA-2026-Q2");
  const [penaltyStatusFilter, setPenaltyStatusFilter] = useState<string>("all");
  const [penaltyRuleFilter, setPenaltyRuleFilter] = useState<string>("all");
  const [penaltySearch, setPenaltySearch] = useState("");

  // Modals
  const [collectRentModal, setCollectRentModal] = useState<RentBill | null>(null);
  const [collectPaymentMode, setCollectPaymentMode] = useState<"Cash" | "Cheque" | "UPI" | "Bank Transfer">("UPI");
  const [waivePenaltyCheck, setWaivePenaltyCheck] = useState(false);
  const [waiverReasonInput, setWaiverReasonInput] = useState("");
  const [paymentRefInput, setPaymentRefInput] = useState("");

  const [bifurcateModalBill, setBifurcateModalBill] = useState<VeraMasterBill | null>(null);
  const [bifurcationStrategy, setBifurcationStrategy] = useState<"area" | "equal" | "rent_ratio">("area");

  const [newVeraModalOpen, setNewVeraModalOpen] = useState(false);
  const [newVeraData, setNewVeraData] = useState({
    billNo: "",
    titleEn: "",
    titleGu: "",
    titleHi: "",
    authority: "Surat Municipal Corporation (SMC)",
    billType: "property_tax" as VeraMasterBill["billType"],
    totalAmount: 50000,
    billingPeriod: "Jul – Sep 2026",
    dueDate: "15 Oct 2026",
    notes: "",
  });

  const [collectVeraModal, setCollectVeraModal] = useState<VeraTraderShare | null>(null);
  const [collectVeraMode, setCollectVeraMode] = useState<"Cash" | "Cheque" | "UPI" | "Bank Transfer">("UPI");

  const [configModalOpen, setConfigModalOpen] = useState(false);
  const [tempConfig, setTempConfig] = useState<RentConfig>(rentConfig);

  const [receiptVoucherModal, setReceiptVoucherModal] = useState<{
    receiptNo: string;
    type: "Rent" | "Vera" | "Penalty";
    title: string;
    date: string;
    traderName: string;
    shopNo: string;
    baseAmount: number;
    penalty: number;
    totalAmount: number;
    mode: string;
    ref?: string;
  } | null>(null);

  // Penalty & Fine Modals State
  const [issuePenaltyModalOpen, setIssuePenaltyModalOpen] = useState(false);
  const [newPenaltyForm, setNewPenaltyForm] = useState<{
    offenderType: PenaltyOffenderType;
    traderId: string;
    offenderName: string;
    offenderPhone: string;
    shopOrVehicleNo: string;
    ruleCategory: PenaltyRuleCategory;
    customRuleTitle: string;
    description: string;
    location: string;
    amount: number;
    collectNow: boolean;
    paymentMode: "Cash" | "Cheque" | "UPI" | "Bank Transfer";
    paymentRef: string;
  }>({
    offenderType: "customer",
    traderId: "t1",
    offenderName: "",
    offenderPhone: "",
    shopOrVehicleNo: "",
    ruleCategory: "encroachment",
    customRuleTitle: "Rule 14(b) · Passage Encroachment / Extra Space",
    description: "",
    location: "Main Yard",
    amount: 1000,
    collectNow: true,
    paymentMode: "Cash",
    paymentRef: "",
  });

  const [collectPenaltyModal, setCollectPenaltyModal] = useState<PenaltyChallan | null>(null);
  const [collectPenaltyMode, setCollectPenaltyMode] = useState<"Cash" | "Cheque" | "UPI" | "Bank Transfer">("UPI");
  const [collectPenaltyRef, setCollectPenaltyRef] = useState("");
  const [waiveFineCheck, setWaiveFineCheck] = useState(false);
  const [waiveFineReason, setWaiveFineReason] = useState("");

  // Helper to resolve trader row info
  const getTraderInfo = (traderId: string): TraderRow | undefined => {
    return traderRows.find((tr) => tr.id === traderId);
  };

  // KPIs calculation for active month (e.g. 2026-09)
  const currentMonthBills = useMemo(() => {
    return rentBills.filter((b) => b.month === "2026-09");
  }, [rentBills]);

  const totalMonthlyBaseRent = currentMonthBills.reduce((acc, b) => acc + b.baseRent, 0);
  const totalRentCollected = currentMonthBills.filter((b) => b.status === "paid").reduce((acc, b) => acc + (b.paidAmount || b.baseRent), 0);
  const overdueBills = currentMonthBills.filter((b) => b.status === "overdue");
  const totalOverdueBase = overdueBills.reduce((acc, b) => acc + b.baseRent, 0);
  const totalOverduePenalty = overdueBills.reduce((acc, b) => acc + (b.penaltyWaived ? 0 : b.penaltyAmount), 0);

  const totalVeraBifurcatedAmount = veraShares.reduce((acc, s) => acc + s.shareAmount, 0);
  const totalVeraCollected = veraShares.filter((s) => s.status === "paid").reduce((acc, s) => acc + s.shareAmount, 0);

  const totalShops = shops.length;
  const occupiedShops = shops.filter((s) => s.status === "occupied").length;

  // Filtered monthly rent bills
  const filteredRentBills = useMemo(() => {
    return rentBills.filter((b) => {
      if (monthFilter !== "all" && b.month !== monthFilter) return false;
      if (statusFilter !== "all" && b.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const trader = getTraderInfo(b.traderId);
        const name = trader ? trader.name[lang].toLowerCase() : "";
        const shop = b.shopNo.toLowerCase();
        const rec = (b.receiptNo || "").toLowerCase();
        if (!name.includes(q) && !shop.includes(q) && !rec.includes(q)) return false;
      }
      return true;
    });
  }, [rentBills, monthFilter, statusFilter, search, lang]);

  // Handle Collecting Rent
  const handleConfirmCollectRent = () => {
    if (!collectRentModal) return;

    const penaltyToApply = waivePenaltyCheck ? 0 : collectRentModal.penaltyAmount;
    const finalAmount = collectRentModal.baseRent + penaltyToApply;
    const newReceiptNo = `APMC/RNT/REC-${Math.floor(1000 + Math.random() * 9000)}`;
    const today = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

    setRentBills((prev) =>
      prev.map((b) => {
        if (b.id === collectRentModal.id) {
          return {
            ...b,
            status: "paid",
            overdueDays: 0,
            penaltyWaived: waivePenaltyCheck,
            waiverReason: waivePenaltyCheck ? waiverReasonInput || "Discretionary officer waiver" : undefined,
            paidAmount: finalAmount,
            paidDate: today,
            paymentMode: collectPaymentMode,
            receiptNo: newReceiptNo,
          };
        }
        return b;
      })
    );

    if (onRentCollected) {
      onRentCollected(collectRentModal.baseRent, penaltyToApply);
    }

    const tr = getTraderInfo(collectRentModal.traderId);
    setReceiptVoucherModal({
      receiptNo: newReceiptNo,
      type: "Rent",
      title: `${collectRentModal.monthLabel[lang]} Shop Rent Receipt`,
      date: today,
      traderName: tr ? tr.name[lang] : collectRentModal.traderId,
      shopNo: collectRentModal.shopNo,
      baseAmount: collectRentModal.baseRent,
      penalty: penaltyToApply,
      totalAmount: finalAmount,
      mode: collectPaymentMode,
      ref: paymentRefInput || "Direct Mandi Cash/UPI Desk",
    });

    setCollectRentModal(null);
    setWaivePenaltyCheck(false);
    setWaiverReasonInput("");
    setPaymentRefInput("");
  };

  // Handle Bifurcating Vera Bill
  const handleExecuteBifurcation = () => {
    if (!bifurcateModalBill) return;

    const calculated = calculateBifurcation(bifurcateModalBill.totalAmount, shops, bifurcationStrategy);
    const newShares: VeraTraderShare[] = calculated.map((item, idx) => ({
      id: `VTS-${bifurcateModalBill.id}-${item.traderId}-${idx}`,
      veraBillId: bifurcateModalBill.id,
      traderId: item.traderId,
      shopNo: item.shopNo,
      areaSqFt: item.areaSqFt,
      sharePercent: item.sharePercent,
      shareAmount: item.shareAmount,
      dueDate: bifurcateModalBill.dueDate,
      status: "due",
    }));

    // Update master bill
    setVeraBills((prev) =>
      prev.map((vb) => {
        if (vb.id === bifurcateModalBill.id) {
          return {
            ...vb,
            bifurcated: true,
            bifurcationMethod: bifurcationStrategy,
          };
        }
        return vb;
      })
    );

    // Merge or set shares
    setVeraShares((prev) => [...prev.filter((s) => s.veraBillId !== bifurcateModalBill.id), ...newShares]);
    setSelectedVeraId(bifurcateModalBill.id);
    setBifurcateModalBill(null);
  };

  // Handle Collecting Vera Share
  const handleConfirmCollectVera = () => {
    if (!collectVeraModal) return;

    const newReceiptNo = `APMC/VERA/REC-${Math.floor(1000 + Math.random() * 9000)}`;
    const today = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

    setVeraShares((prev) =>
      prev.map((s) => {
        if (s.id === collectVeraModal.id) {
          return {
            ...s,
            status: "paid",
            paidDate: today,
            paymentMode: collectVeraMode,
            receiptNo: newReceiptNo,
          };
        }
        return s;
      })
    );

    const tr = getTraderInfo(collectVeraModal.traderId);
    const master = veraBills.find((v) => v.id === collectVeraModal.veraBillId);

    setReceiptVoucherModal({
      receiptNo: newReceiptNo,
      type: "Vera",
      title: master ? master.title[lang] : "Municipal Vera Tax Share",
      date: today,
      traderName: tr ? tr.name[lang] : collectVeraModal.traderId,
      shopNo: collectVeraModal.shopNo,
      baseAmount: collectVeraModal.shareAmount,
      penalty: 0,
      totalAmount: collectVeraModal.shareAmount,
      mode: collectVeraMode,
      ref: `Bifurcated Share (${collectVeraModal.sharePercent}%)`,
    });

    setCollectVeraModal(null);
  };

  // Handle Creating New Vera Bill
  const handleCreateVeraBill = () => {
    if (!newVeraData.billNo || !newVeraData.titleEn) return;
    const newId = `VERA-${Date.now().toString().slice(-4)}`;
    const newBill: VeraMasterBill = {
      id: newId,
      billNo: newVeraData.billNo,
      title: {
        en: newVeraData.titleEn,
        hi: newVeraData.titleHi || newVeraData.titleEn,
        gu: newVeraData.titleGu || newVeraData.titleEn,
      },
      authority: {
        en: newVeraData.authority,
        hi: newVeraData.authority,
        gu: newVeraData.authority,
      },
      billType: newVeraData.billType,
      totalAmount: Number(newVeraData.totalAmount),
      billingPeriod: newVeraData.billingPeriod,
      dueDate: newVeraData.dueDate,
      receivedDate: new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }),
      bifurcated: false,
      notes: newVeraData.notes || "New municipal tax assessment received by APMC.",
      paidToGovt: false,
    };

    setVeraBills((prev) => [newBill, ...prev]);
    setNewVeraModalOpen(false);
    // Directly open bifurcation modal for convenience
    setBifurcateModalBill(newBill);
  };

  // Generate Next Month Rent Cycle
  const handleGenerateNextCycle = () => {
    const nextMonth = "2026-10";
    const existing = rentBills.some((b) => b.month === nextMonth);
    if (existing) {
      alert("Billing cycle for October 2026 has already been generated!");
      return;
    }

    const occupied = shops.filter((s) => s.status === "occupied" && s.traderId);
    const newBills: RentBill[] = occupied.map((s) => ({
      id: `RNT-${nextMonth}-${s.traderId}`,
      month: nextMonth,
      monthLabel: { en: "October 2026", hi: "अक्टूबर 2026", gu: "ઓક્ટોબર ૨૦૨૬" },
      traderId: s.traderId!,
      shopNo: s.shopNo,
      baseRent: s.baseRent,
      dueDate: "10 Oct 2026",
      dueDay: 10,
      status: "due",
      overdueDays: 0,
      penaltyAmount: 0,
      penaltyWaived: false,
      totalPayable: s.baseRent,
      paidAmount: 0,
      remarks: "Generated automatically for October cycle.",
    }));

    setRentBills((prev) => [...newBills, ...prev]);
    setMonthFilter(nextMonth);
  };

  // Live preview for bifurcation modal
  const livePreviewShares = useMemo(() => {
    if (!bifurcateModalBill) return [];
    return calculateBifurcation(bifurcateModalBill.totalAmount, shops, bifurcationStrategy);
  }, [bifurcateModalBill, shops, bifurcationStrategy]);

  // Selected Vera Master Bill & its Shares
  const activeVeraBill = veraBills.find((v) => v.id === selectedVeraId) || veraBills[0];
  const activeVeraShares = useMemo(() => {
    if (!activeVeraBill) return [];
    return veraShares.filter((s) => s.veraBillId === activeVeraBill.id);
  }, [veraShares, activeVeraBill]);

  // Penalty Metrics & Filtered List
  const pendingPenalties = useMemo(() => penalties.filter((p) => p.status === "pending"), [penalties]);
  const totalPenaltyCollected = useMemo(
    () => penalties.filter((p) => p.status === "paid").reduce((acc, p) => acc + p.amount, 0),
    [penalties]
  );
  const totalPenaltyPending = useMemo(
    () => pendingPenalties.reduce((acc, p) => acc + p.amount, 0),
    [pendingPenalties]
  );

  const filteredPenalties = useMemo(() => {
    return penalties.filter((p) => {
      if (penaltyStatusFilter !== "all" && p.status !== penaltyStatusFilter) return false;
      if (penaltyRuleFilter !== "all" && p.ruleCategory !== penaltyRuleFilter) return false;
      if (penaltySearch.trim()) {
        const q = penaltySearch.toLowerCase();
        if (
          !p.challanNo.toLowerCase().includes(q) &&
          !p.offenderName.toLowerCase().includes(q) &&
          !p.shopOrVehicleNo.toLowerCase().includes(q) &&
          !p.ruleTitle.toLowerCase().includes(q) &&
          !p.description.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [penalties, penaltyStatusFilter, penaltyRuleFilter, penaltySearch]);

  const handleSelectRulePreset = (cat: PenaltyRuleCategory) => {
    const preset = penaltyRulePresets.find((r) => r.id === cat);
    if (!preset) return;
    setNewPenaltyForm((prev) => ({
      ...prev,
      ruleCategory: cat,
      customRuleTitle: cat === "other_rule" ? "" : `${preset.ruleCode} · ${preset.label[lang]}`,
      amount: preset.defaultFine,
    }));
  };

  const handleIssuePenalty = () => {
    const isTrader = newPenaltyForm.offenderType === "trader";
    const selectedTrader = isTrader ? getTraderInfo(newPenaltyForm.traderId) : undefined;
    const selectedShop = isTrader ? shops.find((s) => s.traderId === newPenaltyForm.traderId) : undefined;

    const resolvedName = isTrader
      ? selectedTrader?.name[lang] || "Registered Trader"
      : newPenaltyForm.offenderName.trim() || "Walk-in Customer";

    const resolvedShopOrVeh = isTrader
      ? `Shop ${selectedShop?.shopNo || "Yard"}`
      : newPenaltyForm.shopOrVehicleNo.trim() || "Walk-in";

    const resolvedPhone = isTrader ? "" : newPenaltyForm.offenderPhone.trim();
    const today = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
    const challanNo = `APMC/PEN/2609-${String(penalties.length + 1).padStart(3, "0")}`;
    const receiptNo = newPenaltyForm.collectNow ? `APMC/PEN/REC-${Math.floor(4100 + Math.random() * 5800)}` : undefined;

    const newChallan: PenaltyChallan = {
      id: `PEN-${Date.now()}`,
      challanNo,
      offenderType: newPenaltyForm.offenderType,
      traderId: isTrader ? newPenaltyForm.traderId : undefined,
      offenderName: resolvedName,
      offenderPhone: resolvedPhone || undefined,
      shopOrVehicleNo: resolvedShopOrVeh,
      ruleCategory: newPenaltyForm.ruleCategory,
      ruleTitle: newPenaltyForm.customRuleTitle.trim() || "APMC Yard Rule Violation",
      description: newPenaltyForm.description.trim() || "Rule violation penalty issued by APMC Market Yard Officer.",
      location: newPenaltyForm.location.trim() || "APMC Market Yard",
      issuedDate: today,
      issuedBy: "APMC Duty Officer",
      amount: Math.max(0, Number(newPenaltyForm.amount) || 0),
      status: newPenaltyForm.collectNow ? "paid" : "pending",
      paidDate: newPenaltyForm.collectNow ? today : undefined,
      paymentMode: newPenaltyForm.collectNow ? newPenaltyForm.paymentMode : undefined,
      paymentRef: newPenaltyForm.collectNow ? newPenaltyForm.paymentRef || undefined : undefined,
      receiptNo,
    };

    setPenalties((prev) => [newChallan, ...prev]);
    setIssuePenaltyModalOpen(false);
    setActiveTab("penalties");

    if (newChallan.status === "paid" && onRentCollected) {
      onRentCollected(0, newChallan.amount);
    }

    if (newChallan.status === "paid" && receiptNo) {
      setReceiptVoucherModal({
        receiptNo,
        type: "Penalty",
        title: newChallan.ruleTitle,
        date: today,
        traderName: newChallan.offenderName,
        shopNo: newChallan.shopOrVehicleNo,
        baseAmount: newChallan.amount,
        penalty: 0,
        totalAmount: newChallan.amount,
        mode: newChallan.paymentMode || "Cash",
        ref: newChallan.paymentRef || newChallan.challanNo,
      });
    }
  };

  const handleConfirmCollectPenalty = () => {
    if (!collectPenaltyModal) return;
    const today = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
    const newReceiptNo = `APMC/PEN/REC-${Math.floor(4100 + Math.random() * 5800)}`;

    setPenalties((prev) =>
      prev.map((p) => {
        if (p.id !== collectPenaltyModal.id) return p;
        if (waiveFineCheck) {
          return {
            ...p,
            status: "waived",
            waiverReason: waiveFineReason.trim() || "Waived by APMC Secretary / Officer",
          };
        }
        return {
          ...p,
          status: "paid",
          paidDate: today,
          paymentMode: collectPenaltyMode,
          paymentRef: collectPenaltyRef.trim() || undefined,
          receiptNo: newReceiptNo,
        };
      })
    );

    if (!waiveFineCheck) {
      if (onRentCollected) onRentCollected(0, collectPenaltyModal.amount);
      setReceiptVoucherModal({
        receiptNo: newReceiptNo,
        type: "Penalty",
        title: collectPenaltyModal.ruleTitle,
        date: today,
        traderName: collectPenaltyModal.offenderName,
        shopNo: collectPenaltyModal.shopOrVehicleNo,
        baseAmount: collectPenaltyModal.amount,
        penalty: 0,
        totalAmount: collectPenaltyModal.amount,
        mode: collectPenaltyMode,
        ref: collectPenaltyRef.trim() || collectPenaltyModal.challanNo,
      });
    }

    setCollectPenaltyModal(null);
    setCollectPenaltyRef("");
    setWaiveFineCheck(false);
    setWaiveFineReason("");
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">{t("rent_title")}</h1>
          <p className="mt-1 text-sm text-ink-soft">{t("rent_sub")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setConfigModalOpen(true)}
            className="flex items-center gap-2 rounded-xl border border-line bg-panel px-3.5 py-2 text-sm font-semibold text-ink-soft transition-colors hover:border-green hover:text-green"
          >
            <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z" />
            </svg>
            {t("rent_rule_btn")}
          </button>
          <button
            onClick={() => setIssuePenaltyModalOpen(true)}
            className="flex items-center gap-2 rounded-xl border border-red-soft bg-red-soft/60 px-3.5 py-2 text-sm font-semibold text-red transition-colors hover:bg-red hover:text-white"
          >
            <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 8v4M12 16h.01" />
            </svg>
            {t("issue_penalty_btn")}
          </button>
          <button
            onClick={() => setNewVeraModalOpen(true)}
            className="flex items-center gap-2 rounded-xl border border-blue-soft bg-blue-soft/50 px-3.5 py-2 text-sm font-semibold text-blue transition-colors hover:bg-blue hover:text-white"
          >
            <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 5v14M5 12h14" />
            </svg>
            {t("add_vera_bill_btn")}
          </button>
          <button
            onClick={handleGenerateNextCycle}
            className="flex items-center gap-2 rounded-xl bg-green px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:opacity-95 active:scale-95"
          >
            <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 5v14M5 12h14" />
            </svg>
            {t("gen_cycle_btn")}
          </button>
        </div>
      </div>

      {/* 4 Rich KPI Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* KPI 1: Rent Collected */}
        <Panel className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-ink-soft">{t("rent_collected_metric")}</span>
            <span className="grid size-8 place-items-center rounded-lg bg-green-soft text-green">
              <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
              </svg>
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-ink">{money(totalRentCollected)}</div>
          <div className="mt-2 flex items-center justify-between text-xs text-ink-soft">
            <span>Target: {money(totalMonthlyBaseRent)}</span>
            <span className="font-semibold text-green">
              {totalMonthlyBaseRent ? Math.round((totalRentCollected / totalMonthlyBaseRent) * 100) : 0}%
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-line">
            <div
              className="h-full bg-green rounded-full transition-all"
              style={{
                width: `${totalMonthlyBaseRent ? Math.min(100, Math.round((totalRentCollected / totalMonthlyBaseRent) * 100)) : 0}%`,
              }}
            />
          </div>
        </Panel>

        {/* KPI 2: Overdue Rent & Late Penalties */}
        <Panel className="p-4 border-red-soft bg-red-soft/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-red">{t("rent_overdue_metric")}</span>
            <span className="grid size-8 place-items-center rounded-lg bg-red text-white">
              <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 8v4M12 16h.01" />
              </svg>
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-red">{money(totalOverdueBase + totalOverduePenalty)}</div>
          <div className="mt-2 flex items-center justify-between text-xs text-ink-soft">
            <span>{overdueBills.length} Shops Overdue</span>
            <span className="font-semibold text-red">Penalty: +{money(totalOverduePenalty)}</span>
          </div>
          <div className="mt-1.5 text-[11px] font-medium text-red/80">
            Rule: ₹{rentConfig.flatPenalty} late fee after {rentConfig.dueDayOfMonth}th
          </div>
        </Panel>

        {/* KPI 3: Vera Bill Recovered */}
        <Panel className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-ink-soft">{t("vera_collected_metric")}</span>
            <span className="grid size-8 place-items-center rounded-lg bg-blue-soft text-blue">
              <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 21h18M3 7v14M21 7v14M9 21V11h6v10M9 3h6l3 4H6l3-4z" />
              </svg>
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-ink">{money(totalVeraCollected)}</div>
          <div className="mt-2 flex items-center justify-between text-xs text-ink-soft">
            <span>Bifurcated: {money(totalVeraBifurcatedAmount)}</span>
            <span className="font-semibold text-blue">
              {totalVeraBifurcatedAmount ? Math.round((totalVeraCollected / totalVeraBifurcatedAmount) * 100) : 0}%
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-line">
            <div
              className="h-full bg-blue rounded-full transition-all"
              style={{
                width: `${totalVeraBifurcatedAmount ? Math.min(100, Math.round((totalVeraCollected / totalVeraBifurcatedAmount) * 100)) : 0}%`,
              }}
            />
          </div>
        </Panel>

        {/* KPI 4: Mandi Shop Occupancy */}
        <Panel className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-ink-soft">{t("shops_leased_metric")}</span>
            <span className="grid size-8 place-items-center rounded-lg bg-saffron-soft text-saffron">
              <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
              </svg>
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-ink">
            {occupiedShops} / {totalShops}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-ink-soft">
            <span>Occupancy Rate</span>
            <span className="font-semibold text-saffron">{Math.round((occupiedShops / totalShops) * 100)}%</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-line">
            <div
              className="h-full bg-saffron rounded-full transition-all"
              style={{ width: `${Math.round((occupiedShops / totalShops) * 100)}%` }}
            />
          </div>
        </Panel>
      </div>

      {/* Tabs Switcher */}
      <div className="flex border-b border-line">
        <button
          onClick={() => setActiveTab("monthly")}
          className={`flex items-center gap-2 border-b-2 px-5 py-3 text-sm font-semibold transition-colors ${
            activeTab === "monthly" ? "border-green text-green" : "border-transparent text-ink-soft hover:text-ink"
          }`}
        >
          <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <path d="M16 2v4M8 2v4M3 10h18" />
          </svg>
          {t("rent_tab_monthly")}
          {overdueBills.length > 0 && (
            <span className="ml-1.5 rounded-full bg-red px-2 py-0.5 text-[10px] font-bold text-white">
              {overdueBills.length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab("vera")}
          className={`flex items-center gap-2 border-b-2 px-5 py-3 text-sm font-semibold transition-colors ${
            activeTab === "vera" ? "border-green text-green" : "border-transparent text-ink-soft hover:text-ink"
          }`}
        >
          <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 21h18M3 7v14M21 7v14M9 21V11h6v10M9 3h6l3 4H6l3-4z" />
          </svg>
          {t("rent_tab_vera")}
        </button>

        <button
          onClick={() => setActiveTab("penalties")}
          className={`flex items-center gap-2 border-b-2 px-5 py-3 text-sm font-semibold transition-colors ${
            activeTab === "penalties" ? "border-green text-green" : "border-transparent text-ink-soft hover:text-ink"
          }`}
        >
          <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
            <path d="M12 9v4M12 17h.01" />
          </svg>
          {t("rent_tab_penalties")}
          {pendingPenalties.length > 0 && (
            <span className="ml-1 rounded-full bg-saffron px-2 py-0.5 text-[10px] font-bold text-white">
              {pendingPenalties.length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab("shops")}
          className={`flex items-center gap-2 border-b-2 px-5 py-3 text-sm font-semibold transition-colors ${
            activeTab === "shops" ? "border-green text-green" : "border-transparent text-ink-soft hover:text-ink"
          }`}
        >
          <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
          </svg>
          {t("rent_tab_shops")}
        </button>

        <button
          onClick={() => setActiveTab("receipts")}
          className={`flex items-center gap-2 border-b-2 px-5 py-3 text-sm font-semibold transition-colors ${
            activeTab === "receipts" ? "border-green text-green" : "border-transparent text-ink-soft hover:text-ink"
          }`}
        >
          <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
            <path d="M14 2v6h6M16 13H8M16 17H8M10 9H8" />
          </svg>
          {t("rent_tab_receipts")}
        </button>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: MONTHLY SHOP RENT REGISTER                                         */}
      {/* ========================================================================= */}
      {activeTab === "monthly" && (
        <div className="space-y-4">
          {/* Controls Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Month Selector */}
              <div className="flex items-center gap-1.5 rounded-xl border border-line bg-panel p-1">
                {[
                  { id: "2026-09", label: "Sep 2026" },
                  { id: "2026-08", label: "Aug 2026" },
                  { id: "all", label: "All Months" },
                ].map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setMonthFilter(m.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      monthFilter === m.id ? "bg-green text-white shadow-sm" : "text-ink-soft hover:text-ink"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {/* Status Selector */}
              <div className="flex items-center gap-1 rounded-xl border border-line bg-panel p-1 text-xs">
                {[
                  { id: "all", label: "All Status" },
                  { id: "overdue", label: "Overdue + Penalty", tone: "text-red" },
                  { id: "paid", label: "Paid", tone: "text-green" },
                  { id: "due", label: "Due", tone: "text-saffron" },
                ].map((st) => (
                  <button
                    key={st.id}
                    onClick={() => setStatusFilter(st.id)}
                    className={`rounded-lg px-2.5 py-1.5 font-semibold transition-colors ${
                      statusFilter === st.id ? "bg-canvas text-ink shadow-sm" : st.tone || "text-ink-soft"
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Search */}
            <div className="relative min-w-[240px] flex-1 max-w-sm">
              <svg className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <path d="M21 21l-4.35-4.35" />
              </svg>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search trader, shop no, receipt…"
                className="w-full rounded-xl border border-line bg-panel py-2 pl-9 pr-3 text-sm outline-none transition-colors focus:border-green"
              />
            </div>
          </div>

          {/* Overdue Alert Banner if any overdue in view */}
          {overdueBills.length > 0 && monthFilter === "2026-09" && (
            <div className="flex items-center justify-between rounded-xl border border-red/30 bg-red-soft/40 px-4 py-3 text-sm text-red">
              <div className="flex items-center gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-red text-white">
                  <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0zM12 9v4M12 17h.01" />
                  </svg>
                </span>
                <div>
                  <span className="font-bold">Attention: {overdueBills.length} trader shops have unpaid rent past the 10th of September!</span>
                  <div className="text-xs text-red/80">
                    A late fee penalty of ₹{rentConfig.flatPenalty} per shop has been automatically calculated.
                  </div>
                </div>
              </div>
              <button
                onClick={() => setStatusFilter("overdue")}
                className="rounded-lg bg-red px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:opacity-90 active:scale-95"
              >
                View Overdue ({overdueBills.length})
              </button>
            </div>
          )}

          {/* Rent Table */}
          <Panel className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-xs font-semibold uppercase tracking-wide text-ink-soft">
                    <th className="px-5 py-3.5">Shop / Stall</th>
                    <th className="px-4 py-3.5">Trader & Owner</th>
                    <th className="px-4 py-3.5">Month</th>
                    <th className="px-4 py-3.5 text-right">{t("th_base_rent")}</th>
                    <th className="px-4 py-3.5">{t("th_due_date")}</th>
                    <th className="px-4 py-3.5 text-right">{t("th_penalty")}</th>
                    <th className="px-4 py-3.5 text-right">{t("th_total_due")}</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/60">
                  {filteredRentBills.map((b) => {
                    const tr = getTraderInfo(b.traderId);
                    const isOverdue = b.status === "overdue";
                    const isPaid = b.status === "paid";

                    return (
                      <tr key={b.id} className="transition-colors hover:bg-canvas">
                        {/* Shop No */}
                        <td className="px-5 py-3.5">
                          <div className="font-mono font-bold text-ink">{b.shopNo}</div>
                          <div className="text-[11px] text-ink-soft">
                            {shops.find((s) => s.shopNo === b.shopNo)?.areaSqFt || 120} sq ft
                          </div>
                        </td>

                        {/* Trader Name */}
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-ink">{tr ? tr.name[lang] : b.traderId}</div>
                          <div className="text-xs text-ink-soft">{tr?.stall || b.shopNo}</div>
                        </td>

                        {/* Month */}
                        <td className="px-4 py-3.5 text-xs text-ink-soft">{b.monthLabel[lang]}</td>

                        {/* Base Rent */}
                        <td className="px-4 py-3.5 text-right font-mono font-semibold text-ink">{money(b.baseRent)}</td>

                        {/* Due Date & Overdue */}
                        <td className="px-4 py-3.5">
                          <div className="text-xs font-medium text-ink">{b.dueDate}</div>
                          {isOverdue && (
                            <div className="text-[11px] font-bold text-red">
                              +{b.overdueDays} days {t("th_overdue_days").toLowerCase()}
                            </div>
                          )}
                        </td>

                        {/* Penalty */}
                        <td className="px-4 py-3.5 text-right font-mono">
                          {b.penaltyWaived ? (
                            <span className="inline-block rounded bg-line px-1.5 py-0.5 text-[11px] text-ink-soft line-through">
                              ₹{b.penaltyAmount}
                            </span>
                          ) : b.penaltyAmount > 0 ? (
                            <span className="font-bold text-red">+ {money(b.penaltyAmount)}</span>
                          ) : (
                            <span className="text-ink-soft">—</span>
                          )}
                        </td>

                        {/* Total Payable */}
                        <td className="px-4 py-3.5 text-right font-mono font-bold text-base">
                          {isPaid ? (
                            <span className="text-green">{money(b.paidAmount || b.totalPayable)}</span>
                          ) : (
                            <span className={isOverdue ? "text-red" : "text-ink"}>{money(b.totalPayable)}</span>
                          )}
                        </td>

                        {/* Status Chip */}
                        <td className="px-4 py-3.5">
                          {isPaid ? (
                            <Chip tone="green">Paid ✓</Chip>
                          ) : isOverdue ? (
                            <Chip tone="red">Overdue + Penalty</Chip>
                          ) : (
                            <Chip tone="saffron">Due</Chip>
                          )}
                          {b.penaltyWaived && (
                            <div className="mt-1 text-[10px] font-semibold text-ink-soft">Waived: {b.waiverReason}</div>
                          )}
                        </td>

                        {/* Action */}
                        <td className="px-5 py-3.5 text-right">
                          {isPaid ? (
                            <button
                              onClick={() => {
                                setReceiptVoucherModal({
                                  receiptNo: b.receiptNo || "APMC/RNT/REC-001",
                                  type: "Rent",
                                  title: `${b.monthLabel[lang]} Shop Rent Receipt`,
                                  date: b.paidDate || "10 Sep 2026",
                                  traderName: tr ? tr.name[lang] : b.traderId,
                                  shopNo: b.shopNo,
                                  baseAmount: b.baseRent,
                                  penalty: b.penaltyWaived ? 0 : b.penaltyAmount,
                                  totalAmount: b.paidAmount || b.totalPayable,
                                  mode: b.paymentMode || "UPI",
                                  ref: b.remarks,
                                });
                              }}
                              className="rounded-lg border border-line px-2.5 py-1.5 text-xs font-semibold text-ink-soft transition-colors hover:border-green hover:text-green"
                            >
                              View Receipt
                            </button>
                          ) : (
                            <button
                              onClick={() => {
                                setCollectRentModal(b);
                                setWaivePenaltyCheck(false);
                                setWaiverReasonInput("");
                                setCollectPaymentMode("UPI");
                              }}
                              className={`rounded-lg px-3 py-1.5 text-xs font-bold text-white shadow-sm transition-transform active:scale-95 ${
                                isOverdue ? "bg-red hover:bg-red/90" : "bg-green hover:bg-green/90"
                              }`}
                            >
                              {t("collect_rent_btn")}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {filteredRentBills.length === 0 && (
                <div className="py-12 text-center text-sm text-ink-soft">No rent bills match the selected filter.</div>
              )}
            </div>
          </Panel>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: VERA BILL (PROPERTY / MUNICIPAL TAX) BIFURCATION ENGINE            */}
      {/* ========================================================================= */}
      {activeTab === "vera" && (
        <div className="space-y-6">
          {/* Master Bills Received by APMC */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-ink">{t("vera_title")}</h2>
                <p className="text-xs text-ink-soft">
                  Municipal tax & common maintenance bills received by APMC to be bifurcated and recovered from traders.
                </p>
              </div>
              <button
                onClick={() => setNewVeraModalOpen(true)}
                className="flex items-center gap-1.5 rounded-lg bg-green px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:opacity-90"
              >
                + Add Master Vera Bill
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {veraBills.map((vb) => {
                const isSelected = selectedVeraId === vb.id;
                const billShares = veraShares.filter((s) => s.veraBillId === vb.id);
                const collected = billShares.filter((s) => s.status === "paid").reduce((s, x) => s + x.shareAmount, 0);

                return (
                  <div
                    key={vb.id}
                    onClick={() => setSelectedVeraId(vb.id)}
                    className={`cursor-pointer rounded-2xl border p-4 transition-all ${
                      isSelected
                        ? "border-green bg-green-soft/20 shadow-md ring-2 ring-green/20"
                        : "border-line bg-panel hover:border-green/50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-ink-soft">{vb.billNo}</span>
                      {vb.bifurcated ? (
                        <Chip tone="green">Bifurcated ✓</Chip>
                      ) : (
                        <Chip tone="saffron">Pending Bifurcation</Chip>
                      )}
                    </div>

                    <h3 className="mt-2 text-sm font-bold text-ink leading-snug">{vb.title[lang]}</h3>
                    <div className="mt-1 text-xs text-ink-soft">{vb.authority[lang]}</div>

                    <div className="mt-4 flex items-end justify-between border-t border-line/60 pt-3">
                      <div>
                        <div className="text-[11px] text-ink-soft">Total Master Bill</div>
                        <div className="font-mono text-lg font-bold text-ink">{money(vb.totalAmount)}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-[11px] text-ink-soft">Due to Govt</div>
                        <div className="text-xs font-semibold text-ink">{vb.dueDate}</div>
                      </div>
                    </div>

                    {vb.bifurcated ? (
                      <div className="mt-3">
                        <div className="flex items-center justify-between text-[11px] text-ink-soft">
                          <span>Recovery Progress</span>
                          <span className="font-bold text-green">
                            {money(collected)} / {money(vb.totalAmount)}
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-line">
                          <div
                            className="h-full bg-green rounded-full"
                            style={{ width: `${Math.min(100, Math.round((collected / vb.totalAmount) * 100))}%` }}
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="mt-3">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setBifurcateModalBill(vb);
                          }}
                          className="w-full rounded-xl bg-blue px-3 py-2 text-xs font-bold text-white shadow-sm transition-transform active:scale-95"
                        >
                          ⚡ {t("bifurcate_btn")}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Active Bill's Trader Share Breakdown */}
          {activeVeraBill && (
            <Panel className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-ink-soft">{activeVeraBill.billNo}</span>
                    <span className="text-xs font-bold text-green">· {activeVeraBill.billingPeriod}</span>
                  </div>
                  <h3 className="mt-1 text-lg font-bold text-ink">{activeVeraBill.title[lang]}</h3>
                  <p className="text-xs text-ink-soft">{activeVeraBill.notes}</p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="rounded-xl border border-line bg-canvas px-4 py-2 text-right">
                    <div className="text-[11px] text-ink-soft">Master Bill Total</div>
                    <div className="font-mono text-base font-bold text-ink">{money(activeVeraBill.totalAmount)}</div>
                  </div>

                  {!activeVeraBill.bifurcated ? (
                    <button
                      onClick={() => setBifurcateModalBill(activeVeraBill)}
                      className="rounded-xl bg-blue px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-all hover:opacity-90 active:scale-95"
                    >
                      ⚡ {t("bifurcate_btn")}
                    </button>
                  ) : (
                    <button
                      onClick={() => setBifurcateModalBill(activeVeraBill)}
                      className="rounded-xl border border-line px-3.5 py-2 text-xs font-semibold text-ink-soft hover:border-green hover:text-green"
                    >
                      Re-Calculate / Adjust Split
                    </button>
                  )}
                </div>
              </div>

              {/* Trader Shares Table */}
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-line text-left text-xs font-semibold uppercase tracking-wide text-ink-soft">
                      <th className="py-3">Shop</th>
                      <th className="py-3">Trader Name</th>
                      <th className="py-3 text-right">Carpet Area</th>
                      <th className="py-3 text-right">Allocated Share %</th>
                      <th className="py-3 text-right">Vera Amount</th>
                      <th className="py-3">Due Date</th>
                      <th className="py-3">Status</th>
                      <th className="py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/60">
                    {activeVeraShares.map((s) => {
                      const tr = getTraderInfo(s.traderId);
                      const isPaid = s.status === "paid";

                      return (
                        <tr key={s.id} className="transition-colors hover:bg-canvas">
                          <td className="py-3 font-mono font-bold text-ink">{s.shopNo}</td>
                          <td className="py-3">
                            <div className="font-semibold text-ink">{tr ? tr.name[lang] : s.traderId}</div>
                            <div className="text-xs text-ink-soft">{tr?.stall || s.shopNo}</div>
                          </td>
                          <td className="py-3 text-right font-mono text-ink-soft">{s.areaSqFt} sq ft</td>
                          <td className="py-3 text-right font-mono font-semibold text-ink">{s.sharePercent}%</td>
                          <td className="py-3 text-right font-mono font-bold text-base text-ink">
                            {money(s.shareAmount)}
                          </td>
                          <td className="py-3 text-xs text-ink-soft">{s.dueDate}</td>
                          <td className="py-3">
                            {isPaid ? (
                              <Chip tone="green">Paid ✓</Chip>
                            ) : (
                              <Chip tone="saffron">Pending</Chip>
                            )}
                          </td>
                          <td className="py-3 text-right">
                            {isPaid ? (
                              <button
                                onClick={() => {
                                  setReceiptVoucherModal({
                                    receiptNo: s.receiptNo || "APMC/VERA/REC-01",
                                    type: "Vera",
                                    title: activeVeraBill.title[lang],
                                    date: s.paidDate || "12 Sep 2026",
                                    traderName: tr ? tr.name[lang] : s.traderId,
                                    shopNo: s.shopNo,
                                    baseAmount: s.shareAmount,
                                    penalty: 0,
                                    totalAmount: s.shareAmount,
                                    mode: s.paymentMode || "UPI",
                                    ref: `Vera Share ${s.sharePercent}%`,
                                  });
                                }}
                                className="rounded-lg border border-line px-2.5 py-1 text-xs font-semibold text-ink-soft hover:border-green hover:text-green"
                              >
                                View Receipt
                              </button>
                            ) : (
                              <button
                                onClick={() => setCollectVeraModal(s)}
                                className="rounded-lg bg-green px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:opacity-90 active:scale-95"
                              >
                                {t("collect_vera_btn")}
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {activeVeraShares.length === 0 && (
                  <div className="py-10 text-center">
                    <p className="text-sm font-semibold text-ink">This bill has not been bifurcated yet.</p>
                    <p className="mt-1 text-xs text-ink-soft">
                      Click the "Bifurcate Bill" button above to split the amount among all available traders.
                    </p>
                    <button
                      onClick={() => setBifurcateModalBill(activeVeraBill)}
                      className="mt-3 inline-flex items-center gap-2 rounded-xl bg-blue px-4 py-2 text-xs font-bold text-white shadow-sm"
                    >
                      ⚡ {t("bifurcate_btn")}
                    </button>
                  </div>
                )}
              </div>
            </Panel>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: CUSTOMER & RULE VIOLATION PENALTY / FINE FEE                       */}
      {/* ========================================================================= */}
      {activeTab === "penalties" && (
        <div className="space-y-4">
          {/* Summary Strip */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Panel className="p-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-ink-soft">
                {t("penalty_collected_metric")}
              </div>
              <div className="mt-1.5 text-2xl font-bold font-mono text-green">{money(totalPenaltyCollected)}</div>
              <div className="mt-1 text-xs text-ink-soft">
                {penalties.filter((p) => p.status === "paid").length} challans settled
              </div>
            </Panel>

            <Panel className="p-4 border-red-soft bg-red-soft/15">
              <div className="text-xs font-semibold uppercase tracking-wider text-red">Pending Fine Recovery</div>
              <div className="mt-1.5 text-2xl font-bold font-mono text-red">{money(totalPenaltyPending)}</div>
              <div className="mt-1 text-xs text-ink-soft">
                {pendingPenalties.length} unpaid rule violation challans
              </div>
            </Panel>

            <Panel className="p-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-ink-soft">Total Challans Issued</div>
              <div className="mt-1.5 text-2xl font-bold font-mono text-ink">{penalties.length}</div>
              <div className="mt-1 text-xs text-ink-soft">
                Includes Traders, Customers, Transporters &amp; Vendors
              </div>
            </Panel>
          </div>

          {/* Filter & Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={penaltyStatusFilter}
                onChange={(e) => setPenaltyStatusFilter(e.target.value)}
                className="rounded-xl border border-line bg-panel px-3 py-2 text-sm font-medium text-ink outline-none focus:border-green"
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending Recovery</option>
                <option value="paid">Paid / Collected</option>
                <option value="waived">Waived</option>
              </select>

              <select
                value={penaltyRuleFilter}
                onChange={(e) => setPenaltyRuleFilter(e.target.value)}
                className="rounded-xl border border-line bg-panel px-3 py-2 text-sm font-medium text-ink outline-none focus:border-green"
              >
                <option value="all">All Rule Categories</option>
                {penaltyRulePresets.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.ruleCode} · {r.label[lang]}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <svg
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <circle cx="11" cy="11" r="8" />
                  <path d="M21 21l-4.35-4.35" />
                </svg>
                <input
                  type="text"
                  value={penaltySearch}
                  onChange={(e) => setPenaltySearch(e.target.value)}
                  placeholder="Search name, challan, rule..."
                  className="w-64 rounded-xl border border-line bg-panel pl-9 pr-3 py-2 text-sm text-ink placeholder:text-ink-soft outline-none focus:border-green"
                />
              </div>

              <button
                onClick={() => setIssuePenaltyModalOpen(true)}
                className="rounded-xl bg-red px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:opacity-95"
              >
                {t("issue_penalty_btn")}
              </button>
            </div>
          </div>

          {/* Penalties Table */}
          <Panel className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-xs font-semibold uppercase tracking-wide text-ink-soft">
                    <th className="px-5 py-3.5">Challan No</th>
                    <th className="px-4 py-3.5">Offender / Customer</th>
                    <th className="px-4 py-3.5">Rule Violated &amp; Details</th>
                    <th className="px-4 py-3.5">Location &amp; Date</th>
                    <th className="px-4 py-3.5 text-right">Fine Amount</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/60">
                  {filteredPenalties.map((p) => {
                    const typeTone =
                      p.offenderType === "trader"
                        ? "blue"
                        : p.offenderType === "transporter"
                          ? "saffron"
                          : p.offenderType === "vendor"
                            ? "red"
                            : "gray";
                    return (
                      <tr key={p.id} className="hover:bg-canvas transition-colors">
                        <td className="px-5 py-3.5 align-top">
                          <div className="font-mono text-xs font-bold text-ink">{p.challanNo}</div>
                          <div className="mt-1 text-[11px] text-ink-soft">By: {p.issuedBy}</div>
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          <div className="font-semibold text-ink">{p.offenderName}</div>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <Chip tone={typeTone}>{p.offenderType.toUpperCase()}</Chip>
                            <span className="font-mono text-xs text-ink-soft">{p.shopOrVehicleNo}</span>
                          </div>
                          {p.offenderPhone && <div className="mt-0.5 text-xs text-ink-soft">{p.offenderPhone}</div>}
                        </td>
                        <td className="px-4 py-3.5 align-top max-w-xs">
                          <div className="font-semibold text-red text-xs">{p.ruleTitle}</div>
                          <div className="mt-0.5 text-xs text-ink-soft leading-relaxed">{p.description}</div>
                          {p.waiverReason && (
                            <div className="mt-1 text-[11px] italic text-ink-soft">Waiver: {p.waiverReason}</div>
                          )}
                        </td>
                        <td className="px-4 py-3.5 align-top text-xs">
                          <div className="font-medium text-ink">{p.location}</div>
                          <div className="mt-0.5 text-ink-soft">{p.issuedDate}</div>
                        </td>
                        <td className="px-4 py-3.5 align-top text-right font-mono font-bold text-ink">
                          {money(p.amount)}
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          {p.status === "paid" ? (
                            <Chip tone="green">Paid ({p.paymentMode})</Chip>
                          ) : p.status === "waived" ? (
                            <Chip tone="gray">Waived</Chip>
                          ) : (
                            <Chip tone="red">Pending</Chip>
                          )}
                        </td>
                        <td className="px-5 py-3.5 align-top text-right">
                          {p.status === "pending" ? (
                            <button
                              onClick={() => {
                                setCollectPenaltyModal(p);
                                setCollectPenaltyMode("UPI");
                                setCollectPenaltyRef("");
                                setWaiveFineCheck(false);
                                setWaiveFineReason("");
                              }}
                              className="rounded-lg bg-green px-3 py-1.5 text-xs font-semibold text-white hover:opacity-95"
                            >
                              Collect Fine
                            </button>
                          ) : p.status === "paid" && p.receiptNo ? (
                            <button
                              onClick={() => {
                                setReceiptVoucherModal({
                                  receiptNo: p.receiptNo!,
                                  type: "Penalty",
                                  title: p.ruleTitle,
                                  date: p.paidDate || p.issuedDate,
                                  traderName: p.offenderName,
                                  shopNo: p.shopOrVehicleNo,
                                  baseAmount: p.amount,
                                  penalty: 0,
                                  totalAmount: p.amount,
                                  mode: p.paymentMode || "Cash",
                                  ref: p.paymentRef || p.challanNo,
                                });
                              }}
                              className="rounded-lg border border-line px-2.5 py-1 text-xs font-semibold text-ink-soft hover:border-green hover:text-green"
                            >
                              Receipt
                            </button>
                          ) : (
                            <span className="text-xs text-ink-soft">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {filteredPenalties.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-sm text-ink-soft">
                        No penalty challans match your filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: SHOP DIRECTORY MASTER                                              */}
      {/* ========================================================================= */}
      {activeTab === "shops" && (
        <Panel className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs font-semibold uppercase tracking-wide text-ink-soft">
                  <th className="px-5 py-3.5">Shop No</th>
                  <th className="px-4 py-3.5">Block / Location</th>
                  <th className="px-4 py-3.5">Type</th>
                  <th className="px-4 py-3.5 text-right">Carpet Area</th>
                  <th className="px-4 py-3.5 text-right">Monthly Rent</th>
                  <th className="px-4 py-3.5">Electricity Meter</th>
                  <th className="px-4 py-3.5">Assigned Trader</th>
                  <th className="px-5 py-3.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {shops.map((s) => {
                  const tr = s.traderId ? getTraderInfo(s.traderId) : null;
                  const isOccupied = s.status === "occupied";

                  return (
                    <tr key={s.shopNo} className="transition-colors hover:bg-canvas">
                      <td className="px-5 py-3.5 font-mono font-bold text-ink">{s.shopNo}</td>
                      <td className="px-4 py-3.5 text-xs text-ink-soft">{s.block}</td>
                      <td className="px-4 py-3.5 text-xs capitalize text-ink">
                        {s.shopType.replace("_", " ")}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-medium text-ink">{s.areaSqFt} sq ft</td>
                      <td className="px-4 py-3.5 text-right font-mono font-bold text-ink">{money(s.baseRent)}</td>
                      <td className="px-4 py-3.5 font-mono text-xs text-ink-soft">{s.meterNo}</td>
                      <td className="px-4 py-3.5">
                        {tr ? (
                          <div>
                            <div className="font-semibold text-ink">{tr.name[lang]}</div>
                            <div className="text-[11px] text-ink-soft">Lease: {s.leaseStartDate}</div>
                          </div>
                        ) : (
                          <span className="text-xs text-ink-soft">Unassigned / Vacant</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {isOccupied ? (
                          <Chip tone="green">Occupied</Chip>
                        ) : (
                          <Chip tone="gray">Vacant</Chip>
                        )}
                      </td>
                    </tr>
                  );
                })}
                  {/* Penalty Receipts */}
                {penalties
                  .filter((p) => p.status === "paid" && p.receiptNo)
                  .map((p) => (
                    <tr key={p.receiptNo} className="hover:bg-canvas">
                      <td className="px-5 py-3 font-mono text-xs font-bold text-red">{p.receiptNo}</td>
                      <td className="px-4 py-3 text-xs">
                        <Chip tone="red">Rule Penalty</Chip>
                      </td>
                      <td className="px-4 py-3 font-semibold text-ink">{p.offenderName}</td>
                      <td className="px-4 py-3 font-mono text-xs">{p.shopOrVehicleNo}</td>
                      <td className="px-4 py-3 text-xs text-ink-soft">{p.paidDate || p.issuedDate}</td>
                      <td className="px-4 py-3 text-xs font-medium text-ink">{p.paymentMode || "Cash"}</td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-ink">{money(p.amount)}</td>
                      <td className="px-5 py-3 text-right">
                        <button
                          onClick={() => {
                            setReceiptVoucherModal({
                              receiptNo: p.receiptNo!,
                              type: "Penalty",
                              title: p.ruleTitle,
                              date: p.paidDate || p.issuedDate,
                              traderName: p.offenderName,
                              shopNo: p.shopOrVehicleNo,
                              baseAmount: p.amount,
                              penalty: 0,
                              totalAmount: p.amount,
                              mode: p.paymentMode || "Cash",
                              ref: p.paymentRef || p.challanNo,
                            });
                          }}
                          className="rounded-lg border border-line px-2.5 py-1 text-xs font-semibold text-ink-soft hover:border-green hover:text-green"
                        >
                          Print Receipt
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: RECEIPTS REGISTER                                                  */}
      {/* ========================================================================= */}
      {activeTab === "receipts" && (
        <Panel className="overflow-hidden">
          <div className="p-4 border-b border-line flex items-center justify-between">
            <h3 className="text-sm font-bold text-ink">Audit Log & Official Payment Receipts</h3>
            <span className="text-xs text-ink-soft">All Rent & Vera collections recorded with tamper-proof receipt IDs</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs font-semibold uppercase tracking-wide text-ink-soft">
                  <th className="px-5 py-3.5">Receipt No</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Trader</th>
                  <th className="px-4 py-3.5">Shop</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5">Payment Mode</th>
                  <th className="px-4 py-3.5 text-right">Amount</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {/* Rent Receipts */}
                {rentBills
                  .filter((b) => b.status === "paid" && b.receiptNo)
                  .map((b) => {
                    const tr = getTraderInfo(b.traderId);
                    return (
                      <tr key={b.receiptNo} className="hover:bg-canvas">
                        <td className="px-5 py-3 font-mono text-xs font-bold text-green">{b.receiptNo}</td>
                        <td className="px-4 py-3 text-xs">
                          <Chip tone="blue">Shop Rent</Chip>
                        </td>
                        <td className="px-4 py-3 font-semibold text-ink">{tr ? tr.name[lang] : b.traderId}</td>
                        <td className="px-4 py-3 font-mono text-xs">{b.shopNo}</td>
                        <td className="px-4 py-3 text-xs text-ink-soft">{b.paidDate || "08 Sep 2026"}</td>
                        <td className="px-4 py-3 text-xs font-medium text-ink">{b.paymentMode || "UPI"}</td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-ink">
                          {money(b.paidAmount || b.totalPayable)}
                        </td>
                        <td className="px-5 py-3 text-right">
                          <button
                            onClick={() => {
                              setReceiptVoucherModal({
                                receiptNo: b.receiptNo!,
                                type: "Rent",
                                title: `${b.monthLabel[lang]} Shop Rent Receipt`,
                                date: b.paidDate || "08 Sep 2026",
                                traderName: tr ? tr.name[lang] : b.traderId,
                                shopNo: b.shopNo,
                                baseAmount: b.baseRent,
                                penalty: b.penaltyWaived ? 0 : b.penaltyAmount,
                                totalAmount: b.paidAmount || b.totalPayable,
                                mode: b.paymentMode || "UPI",
                                ref: b.remarks,
                              });
                            }}
                            className="rounded-lg border border-line px-2.5 py-1 text-xs font-semibold text-ink-soft hover:border-green hover:text-green"
                          >
                            Print Receipt
                          </button>
                        </td>
                      </tr>
                    );
                  })}

                {/* Vera Receipts */}
                {veraShares
                  .filter((s) => s.status === "paid" && s.receiptNo)
                  .map((s) => {
                    const tr = getTraderInfo(s.traderId);
                    const master = veraBills.find((v) => v.id === s.veraBillId);
                    return (
                      <tr key={s.receiptNo} className="hover:bg-canvas">
                        <td className="px-5 py-3 font-mono text-xs font-bold text-blue">{s.receiptNo}</td>
                        <td className="px-4 py-3 text-xs">
                          <Chip tone="saffron">Vera Tax</Chip>
                        </td>
                        <td className="px-4 py-3 font-semibold text-ink">{tr ? tr.name[lang] : s.traderId}</td>
                        <td className="px-4 py-3 font-mono text-xs">{s.shopNo}</td>
                        <td className="px-4 py-3 text-xs text-ink-soft">{s.paidDate || "12 Sep 2026"}</td>
                        <td className="px-4 py-3 text-xs font-medium text-ink">{s.paymentMode || "UPI"}</td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-ink">{money(s.shareAmount)}</td>
                        <td className="px-5 py-3 text-right">
                          <button
                            onClick={() => {
                              setReceiptVoucherModal({
                                receiptNo: s.receiptNo!,
                                type: "Vera",
                                title: master ? master.title[lang] : "Municipal Vera Tax Share",
                                date: s.paidDate || "12 Sep 2026",
                                traderName: tr ? tr.name[lang] : s.traderId,
                                shopNo: s.shopNo,
                                baseAmount: s.shareAmount,
                                penalty: 0,
                                totalAmount: s.shareAmount,
                                mode: s.paymentMode || "UPI",
                                ref: `Share: ${s.sharePercent}%`,
                              });
                            }}
                            className="rounded-lg border border-line px-2.5 py-1 text-xs font-semibold text-ink-soft hover:border-green hover:text-green"
                          >
                            Print Receipt
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {/* Penalty Receipts */}
                {penalties
                  .filter((p) => p.status === "paid" && p.receiptNo)
                  .map((p) => (
                    <tr key={p.receiptNo} className="hover:bg-canvas">
                      <td className="px-5 py-3 font-mono text-xs font-bold text-red">{p.receiptNo}</td>
                      <td className="px-4 py-3 text-xs">
                        <Chip tone="red">Rule Penalty</Chip>
                      </td>
                      <td className="px-4 py-3 font-semibold text-ink">{p.offenderName}</td>
                      <td className="px-4 py-3 font-mono text-xs">{p.shopOrVehicleNo}</td>
                      <td className="px-4 py-3 text-xs text-ink-soft">{p.paidDate || p.issuedDate}</td>
                      <td className="px-4 py-3 text-xs font-medium text-ink">{p.paymentMode || "Cash"}</td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-ink">{money(p.amount)}</td>
                      <td className="px-5 py-3 text-right">
                        <button
                          onClick={() => {
                            setReceiptVoucherModal({
                              receiptNo: p.receiptNo!,
                              type: "Penalty",
                              title: p.ruleTitle,
                              date: p.paidDate || p.issuedDate,
                              traderName: p.offenderName,
                              shopNo: p.shopOrVehicleNo,
                              baseAmount: p.amount,
                              penalty: 0,
                              totalAmount: p.amount,
                              mode: p.paymentMode || "Cash",
                              ref: p.paymentRef || p.challanNo,
                            });
                          }}
                          className="rounded-lg border border-line px-2.5 py-1 text-xs font-semibold text-ink-soft hover:border-green hover:text-green"
                        >
                          Print Receipt
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {/* ========================================================================= */}
      {/* MODAL: COLLECT RENT & PENALTY                                             */}
      {/* ========================================================================= */}
      {collectRentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-line bg-panel p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-line pb-4">
              <div>
                <h3 className="text-lg font-bold text-ink">Collect Shop Rent</h3>
                <p className="text-xs text-ink-soft">
                  {collectRentModal.monthLabel[lang]} · Shop {collectRentModal.shopNo}
                </p>
              </div>
              <button
                onClick={() => setCollectRentModal(null)}
                className="grid size-8 place-items-center rounded-lg text-ink-soft hover:bg-canvas hover:text-ink"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {/* Trader details card */}
              <div className="rounded-xl border border-line bg-canvas p-3.5">
                <div className="flex justify-between text-sm">
                  <span className="text-ink-soft">Trader:</span>
                  <span className="font-bold text-ink">
                    {getTraderInfo(collectRentModal.traderId)?.name[lang]}
                  </span>
                </div>
                <div className="mt-1 flex justify-between text-sm">
                  <span className="text-ink-soft">Shop & Area:</span>
                  <span className="font-semibold text-ink">
                    Shop {collectRentModal.shopNo} (120 sq ft)
                  </span>
                </div>
                <div className="mt-1 flex justify-between text-sm">
                  <span className="text-ink-soft">Due Date:</span>
                  <span className="font-semibold text-ink">{collectRentModal.dueDate}</span>
                </div>
              </div>

              {/* Amount Breakdown */}
              <div className="rounded-xl border border-line p-4 space-y-2.5">
                <div className="flex justify-between text-sm">
                  <span className="text-ink-soft">Base Monthly Rent:</span>
                  <span className="font-mono font-semibold text-ink">{money(collectRentModal.baseRent)}</span>
                </div>

                {collectRentModal.penaltyAmount > 0 && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-red">
                      Late Penalty ({collectRentModal.overdueDays} days overdue):
                    </span>
                    <span className="font-mono font-bold text-red">
                      {waivePenaltyCheck ? (
                        <span className="line-through text-ink-soft">+{money(collectRentModal.penaltyAmount)}</span>
                      ) : (
                        `+ ${money(collectRentModal.penaltyAmount)}`
                      )}
                    </span>
                  </div>
                )}

                {/* Waive penalty toggle */}
                {collectRentModal.penaltyAmount > 0 && (
                  <div className="border-t border-dashed border-line pt-2.5">
                    <label className="flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer">
                      <input
                        type="checkbox"
                        checked={waivePenaltyCheck}
                        onChange={(e) => setWaivePenaltyCheck(e.target.checked)}
                        className="rounded border-line text-green focus:ring-green"
                      />
                      {t("waive_penalty")} (Authorized Officer Discretion)
                    </label>

                    {waivePenaltyCheck && (
                      <input
                        value={waiverReasonInput}
                        onChange={(e) => setWaiverReasonInput(e.target.value)}
                        placeholder="Reason for waiver (e.g. medical leave, yard maintenance holiday)"
                        className="mt-2 w-full rounded-lg border border-line bg-canvas px-3 py-1.5 text-xs outline-none focus:border-green"
                      />
                    )}
                  </div>
                )}

                <div className="border-t border-line pt-2.5 flex justify-between text-base font-bold">
                  <span className="text-ink">Total Amount to Collect:</span>
                  <span className="font-mono text-xl text-green">
                    {money(collectRentModal.baseRent + (waivePenaltyCheck ? 0 : collectRentModal.penaltyAmount))}
                  </span>
                </div>
              </div>

              {/* Payment Mode */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-soft">
                  {t("payment_mode")}
                </label>
                <div className="mt-1.5 grid grid-cols-4 gap-2">
                  {(["UPI", "Cash", "Bank Transfer", "Cheque"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setCollectPaymentMode(m)}
                      className={`rounded-xl border py-2 text-xs font-semibold transition-all ${
                        collectPaymentMode === m
                          ? "border-green bg-green text-white shadow-sm"
                          : "border-line bg-panel text-ink hover:bg-canvas"
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {/* Ref / Notes */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-soft">
                  Transaction / Cheque / UTR Ref
                </label>
                <input
                  value={paymentRefInput}
                  onChange={(e) => setPaymentRefInput(e.target.value)}
                  placeholder="e.g. UPI Ref / Cheque No / Counter Slip #"
                  className="mt-1.5 w-full rounded-xl border border-line bg-canvas px-3.5 py-2 text-sm outline-none focus:border-green"
                />
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3 border-t border-line pt-4">
              <button
                onClick={() => setCollectRentModal(null)}
                className="rounded-xl border border-line px-4 py-2 text-sm font-semibold text-ink-soft hover:bg-canvas hover:text-ink"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmCollectRent}
                className="rounded-xl bg-green px-5 py-2 text-sm font-bold text-white shadow-md transition-transform active:scale-95"
              >
                Confirm Collection & Issue Receipt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: BIFURCATE VERA BILL ENGINE                                         */}
      {/* ========================================================================= */}
      {bifurcateModalBill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-2xl border border-line bg-panel p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-line pb-4">
              <div>
                <h3 className="text-lg font-bold text-ink">{t("bifurcate_modal_title")}</h3>
                <p className="text-xs text-ink-soft">
                  {bifurcateModalBill.billNo} · Total Amount:{" "}
                  <span className="font-mono font-bold text-ink">{money(bifurcateModalBill.totalAmount)}</span>
                </p>
              </div>
              <button
                onClick={() => setBifurcateModalBill(null)}
                className="grid size-8 place-items-center rounded-lg text-ink-soft hover:bg-canvas hover:text-ink"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {/* Method Selector */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-soft">
                  {t("bifurcation_method")}
                </label>
                <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => setBifurcationStrategy("area")}
                    className={`rounded-xl border p-3 text-left transition-all ${
                      bifurcationStrategy === "area"
                        ? "border-green bg-green-soft/40 shadow-sm ring-2 ring-green/20"
                        : "border-line bg-canvas hover:border-green/40"
                    }`}
                  >
                    <div className="text-xs font-bold text-ink">{t("method_area")}</div>
                    <div className="mt-1 text-[11px] text-ink-soft">Fair pro-rata based on shop sq. footage</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBifurcationStrategy("equal")}
                    className={`rounded-xl border p-3 text-left transition-all ${
                      bifurcationStrategy === "equal"
                        ? "border-green bg-green-soft/40 shadow-sm ring-2 ring-green/20"
                        : "border-line bg-canvas hover:border-green/40"
                    }`}
                  >
                    <div className="text-xs font-bold text-ink">{t("method_equal")}</div>
                    <div className="mt-1 text-[11px] text-ink-soft">Exact split divided equally by 6 traders</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBifurcationStrategy("rent_ratio")}
                    className={`rounded-xl border p-3 text-left transition-all ${
                      bifurcationStrategy === "rent_ratio"
                        ? "border-green bg-green-soft/40 shadow-sm ring-2 ring-green/20"
                        : "border-line bg-canvas hover:border-green/40"
                    }`}
                  >
                    <div className="text-xs font-bold text-ink">{t("method_rent_ratio")}</div>
                    <div className="mt-1 text-[11px] text-ink-soft">Proportional to current monthly rent</div>
                  </button>
                </div>
              </div>

              {/* Live Preview Table */}
              <div>
                <div className="mb-2 flex items-center justify-between text-xs font-semibold text-ink-soft">
                  <span>Live Preview of Distributed Shares:</span>
                  <span className="text-ink">
                    Total: <span className="font-mono font-bold text-green">{money(bifurcateModalBill.totalAmount)}</span>
                  </span>
                </div>

                <div className="max-h-60 overflow-y-auto rounded-xl border border-line">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-canvas border-b border-line text-left text-ink-soft">
                        <th className="px-3 py-2">Shop</th>
                        <th className="px-3 py-2">Trader</th>
                        <th className="px-3 py-2 text-right">Carpet Area</th>
                        <th className="px-3 py-2 text-right">Share %</th>
                        <th className="px-3 py-2 text-right">Bifurcated Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line/60">
                      {livePreviewShares.map((item) => {
                        const tr = getTraderInfo(item.traderId);
                        return (
                          <tr key={item.shopNo} className="hover:bg-canvas/50">
                            <td className="px-3 py-2 font-mono font-bold text-ink">{item.shopNo}</td>
                            <td className="px-3 py-2 font-semibold text-ink">{tr ? tr.name[lang] : item.traderId}</td>
                            <td className="px-3 py-2 text-right font-mono text-ink-soft">{item.areaSqFt} sq ft</td>
                            <td className="px-3 py-2 text-right font-mono text-ink-soft">{item.sharePercent}%</td>
                            <td className="px-3 py-2 text-right font-mono font-bold text-green">
                              {money(item.shareAmount)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3 border-t border-line pt-4">
              <button
                onClick={() => setBifurcateModalBill(null)}
                className="rounded-xl border border-line px-4 py-2 text-sm font-semibold text-ink-soft hover:bg-canvas hover:text-ink"
              >
                Cancel
              </button>
              <button
                onClick={handleExecuteBifurcation}
                className="rounded-xl bg-green px-5 py-2 text-sm font-bold text-white shadow-md transition-transform active:scale-95"
              >
                ⚡ {t("execute_bifurcation")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: COLLECT VERA SHARE                                                 */}
      {/* ========================================================================= */}
      {collectVeraModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-line bg-panel p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-line pb-4">
              <div>
                <h3 className="text-lg font-bold text-ink">Collect Vera Tax Share</h3>
                <p className="text-xs text-ink-soft">Shop {collectVeraModal.shopNo}</p>
              </div>
              <button
                onClick={() => setCollectVeraModal(null)}
                className="grid size-8 place-items-center rounded-lg text-ink-soft hover:bg-canvas hover:text-ink"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="rounded-xl border border-line bg-canvas p-3.5 space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-ink-soft">Trader:</span>
                  <span className="font-bold text-ink">
                    {getTraderInfo(collectVeraModal.traderId)?.name[lang]}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-soft">Carpet Area:</span>
                  <span className="font-semibold text-ink">{collectVeraModal.areaSqFt} sq ft ({collectVeraModal.sharePercent}%)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-soft">Due Date:</span>
                  <span className="font-semibold text-ink">{collectVeraModal.dueDate}</span>
                </div>
                <div className="border-t border-line pt-2 flex justify-between font-bold">
                  <span className="text-ink">Vera Tax Payable:</span>
                  <span className="font-mono text-lg text-blue">{money(collectVeraModal.shareAmount)}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-soft">
                  {t("payment_mode")}
                </label>
                <div className="mt-1.5 grid grid-cols-4 gap-2">
                  {(["UPI", "Cash", "Bank Transfer", "Cheque"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setCollectVeraMode(m)}
                      className={`rounded-xl border py-2 text-xs font-semibold transition-all ${
                        collectVeraMode === m
                          ? "border-green bg-green text-white shadow-sm"
                          : "border-line bg-panel text-ink hover:bg-canvas"
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3 border-t border-line pt-4">
              <button
                onClick={() => setCollectVeraModal(null)}
                className="rounded-xl border border-line px-4 py-2 text-sm font-semibold text-ink-soft hover:bg-canvas hover:text-ink"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmCollectVera}
                className="rounded-xl bg-green px-5 py-2 text-sm font-bold text-white shadow-md transition-transform active:scale-95"
              >
                Confirm Collection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: ADD NEW MASTER VERA BILL                                           */}
      {/* ========================================================================= */}
      {newVeraModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-line bg-panel p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-line pb-4">
              <div>
                <h3 className="text-lg font-bold text-ink">Record Incoming Master Vera Bill</h3>
                <p className="text-xs text-ink-soft">Property tax or utility assessment received from Govt / Municipality</p>
              </div>
              <button
                onClick={() => setNewVeraModalOpen(false)}
                className="grid size-8 place-items-center rounded-lg text-ink-soft hover:bg-canvas hover:text-ink"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-ink-soft">Bill Number / Ref</label>
                  <input
                    value={newVeraData.billNo}
                    onChange={(e) => setNewVeraData((p) => ({ ...p, billNo: e.target.value }))}
                    placeholder="e.g. SMC/TAX/2026/102"
                    className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm outline-none focus:border-green"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-soft">Total Bill Amount (₹)</label>
                  <input
                    type="number"
                    value={newVeraData.totalAmount}
                    onChange={(e) => setNewVeraData((p) => ({ ...p, totalAmount: Number(e.target.value) }))}
                    className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm font-mono outline-none focus:border-green"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-soft">Bill Title (English)</label>
                <input
                  value={newVeraData.titleEn}
                  onChange={(e) => setNewVeraData((p) => ({ ...p, titleEn: e.target.value }))}
                  placeholder="e.g. SMC Annual Commercial Property Assessment"
                  className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm outline-none focus:border-green"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-ink-soft">Title (Gujarati - વૈકલ્પિક)</label>
                  <input
                    value={newVeraData.titleGu}
                    onChange={(e) => setNewVeraData((p) => ({ ...p, titleGu: e.target.value }))}
                    placeholder="દા.ત. સુરત મનપા વાર્ષિક મિલકત વેરો"
                    className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm outline-none focus:border-green"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-soft">Billing Period</label>
                  <input
                    value={newVeraData.billingPeriod}
                    onChange={(e) => setNewVeraData((p) => ({ ...p, billingPeriod: e.target.value }))}
                    placeholder="e.g. Oct – Dec 2026"
                    className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm outline-none focus:border-green"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-ink-soft">Issuing Authority</label>
                  <input
                    value={newVeraData.authority}
                    onChange={(e) => setNewVeraData((p) => ({ ...p, authority: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm outline-none focus:border-green"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-soft">Due Date to Municipality</label>
                  <input
                    value={newVeraData.dueDate}
                    onChange={(e) => setNewVeraData((p) => ({ ...p, dueDate: e.target.value }))}
                    placeholder="e.g. 15 Nov 2026"
                    className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm outline-none focus:border-green"
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3 border-t border-line pt-4">
              <button
                onClick={() => setNewVeraModalOpen(false)}
                className="rounded-xl border border-line px-4 py-2 text-sm font-semibold text-ink-soft hover:bg-canvas hover:text-ink"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateVeraBill}
                disabled={!newVeraData.billNo || !newVeraData.titleEn}
                className="rounded-xl bg-green px-5 py-2 text-sm font-bold text-white shadow-md disabled:opacity-50"
              >
                Save & Proceed to Bifurcate
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: PENALTY & RENT CONFIGURATION                                       */}
      {/* ========================================================================= */}
      {configModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-line bg-panel p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-line pb-4">
              <div>
                <h3 className="text-lg font-bold text-ink">Rent & Late Penalty Rules</h3>
                <p className="text-xs text-ink-soft">Automated rules for due dates, grace days & overdue charges</p>
              </div>
              <button
                onClick={() => setConfigModalOpen(false)}
                className="grid size-8 place-items-center rounded-lg text-ink-soft hover:bg-canvas hover:text-ink"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-ink-soft">Rent Due Day of Each Month</label>
                <div className="mt-1 flex items-center gap-2">
                  <input
                    type="number"
                    min="1"
                    max="28"
                    value={tempConfig.dueDayOfMonth}
                    onChange={(e) => setTempConfig((p) => ({ ...p, dueDayOfMonth: Number(e.target.value) }))}
                    className="w-24 rounded-xl border border-line bg-canvas px-3 py-2 text-sm font-mono outline-none focus:border-green"
                  />
                  <span className="text-xs text-ink-soft">th of every month (Default: 10th)</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-soft">Grace Period Days</label>
                <div className="mt-1 flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    max="15"
                    value={tempConfig.graceDays}
                    onChange={(e) => setTempConfig((p) => ({ ...p, graceDays: Number(e.target.value) }))}
                    className="w-24 rounded-xl border border-line bg-canvas px-3 py-2 text-sm font-mono outline-none focus:border-green"
                  />
                  <span className="text-xs text-ink-soft">days after due date before penalty starts</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-soft">Penalty Type</label>
                <div className="mt-2 flex gap-3">
                  <label className="flex items-center gap-2 text-sm font-medium text-ink cursor-pointer">
                    <input
                      type="radio"
                      name="penaltyType"
                      checked={tempConfig.penaltyType === "flat"}
                      onChange={() => setTempConfig((p) => ({ ...p, penaltyType: "flat" }))}
                    />
                    Flat Amount (₹500 / month)
                  </label>
                  <label className="flex items-center gap-2 text-sm font-medium text-ink cursor-pointer">
                    <input
                      type="radio"
                      name="penaltyType"
                      checked={tempConfig.penaltyType === "percentage"}
                      onChange={() => setTempConfig((p) => ({ ...p, penaltyType: "percentage" }))}
                    />
                    Percentage (5% of rent)
                  </label>
                </div>
              </div>

              {tempConfig.penaltyType === "flat" ? (
                <div>
                  <label className="block text-xs font-semibold text-ink-soft">Flat Penalty Amount (₹)</label>
                  <input
                    type="number"
                    value={tempConfig.flatPenalty}
                    onChange={(e) => setTempConfig((p) => ({ ...p, flatPenalty: Number(e.target.value) }))}
                    className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm font-mono outline-none focus:border-green"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-ink-soft">Percentage Penalty (%)</label>
                  <input
                    type="number"
                    value={tempConfig.percentagePenalty}
                    onChange={(e) => setTempConfig((p) => ({ ...p, percentagePenalty: Number(e.target.value) }))}
                    className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm font-mono outline-none focus:border-green"
                  />
                </div>
              )}
            </div>

            <div className="mt-6 flex items-center justify-end gap-3 border-t border-line pt-4">
              <button
                onClick={() => setConfigModalOpen(false)}
                className="rounded-xl border border-line px-4 py-2 text-sm font-semibold text-ink-soft hover:bg-canvas hover:text-ink"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setRentConfig(tempConfig);
                  setConfigModalOpen(false);
                }}
                className="rounded-xl bg-green px-5 py-2 text-sm font-bold text-white shadow-md"
              >
                Save Rules
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: ISSUE NEW PENALTY / FINE CHALLAN                                   */}
      {/* ========================================================================= */}
      {issuePenaltyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-line bg-panel p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-line pb-4">
              <div>
                <h3 className="text-lg font-bold text-ink">Issue Rule Violation Penalty / Fine</h3>
                <p className="text-xs text-ink-soft">
                  Charge a penalty fee to any customer, trader, transporter, or vendor for breaking APMC rules.
                </p>
              </div>
              <button
                onClick={() => setIssuePenaltyModalOpen(false)}
                className="grid size-8 place-items-center rounded-lg text-ink-soft hover:bg-canvas hover:text-ink"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {/* Offender Type */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-soft">
                  Who Broke the Rule?
                </label>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {(["customer", "trader", "transporter", "vendor"] as PenaltyOffenderType[]).map((otype) => (
                    <button
                      key={otype}
                      type="button"
                      onClick={() => setNewPenaltyForm((p) => ({ ...p, offenderType: otype }))}
                      className={`rounded-xl border py-2 text-xs font-semibold capitalize transition-all ${
                        newPenaltyForm.offenderType === otype
                          ? "border-red bg-red-soft/50 text-red"
                          : "border-line bg-canvas text-ink-soft hover:text-ink"
                      }`}
                    >
                      {otype}
                    </button>
                  ))}
                </div>
              </div>

              {/* Offender Details */}
              {newPenaltyForm.offenderType === "trader" ? (
                <div>
                  <label className="block text-xs font-semibold text-ink-soft">Select Registered Trader / Shop</label>
                  <select
                    value={newPenaltyForm.traderId}
                    onChange={(e) => setNewPenaltyForm((p) => ({ ...p, traderId: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-green"
                  >
                    {traderRows.map((tr) => {
                      const sh = shops.find((s) => s.traderId === tr.id);
                      return (
                        <option key={tr.id} value={tr.id}>
                          {tr.name[lang]} {sh ? `(Shop ${sh.shopNo})` : ""}
                        </option>
                      );
                    })}
                  </select>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-1">
                    <label className="block text-xs font-semibold text-ink-soft">Customer / Person Name *</label>
                    <input
                      type="text"
                      value={newPenaltyForm.offenderName}
                      onChange={(e) => setNewPenaltyForm((p) => ({ ...p, offenderName: e.target.value }))}
                      placeholder="e.g. Ramesh Patel"
                      className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm outline-none focus:border-green"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-ink-soft">Mobile Number</label>
                    <input
                      type="text"
                      value={newPenaltyForm.offenderPhone}
                      onChange={(e) => setNewPenaltyForm((p) => ({ ...p, offenderPhone: e.target.value }))}
                      placeholder="e.g. 98250 12345"
                      className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm outline-none focus:border-green"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-ink-soft">Vehicle / ID / Pass No</label>
                    <input
                      type="text"
                      value={newPenaltyForm.shopOrVehicleNo}
                      onChange={(e) => setNewPenaltyForm((p) => ({ ...p, shopOrVehicleNo: e.target.value }))}
                      placeholder="e.g. GJ-05-XX-1234"
                      className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm outline-none focus:border-green"
                    />
                  </div>
                </div>
              )}

              {/* Rule Selection & Fine Amount */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-ink-soft">Rule Category</label>
                  <select
                    value={newPenaltyForm.ruleCategory}
                    onChange={(e) => handleSelectRulePreset(e.target.value as PenaltyRuleCategory)}
                    className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-green"
                  >
                    {penaltyRulePresets.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.ruleCode} · {r.label[lang]} (Default ₹{r.defaultFine})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-soft">Penalty Amount (₹) *</label>
                  <input
                    type="number"
                    value={newPenaltyForm.amount}
                    onChange={(e) => setNewPenaltyForm((p) => ({ ...p, amount: Number(e.target.value) }))}
                    className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm font-mono font-bold text-red outline-none focus:border-green"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-ink-soft">Rule Title / XYZ Rule Name</label>
                  <input
                    type="text"
                    value={newPenaltyForm.customRuleTitle}
                    onChange={(e) => setNewPenaltyForm((p) => ({ ...p, customRuleTitle: e.target.value }))}
                    placeholder="e.g. Rule 14(b) - XYZ Rule Violation"
                    className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm outline-none focus:border-green"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-soft">Yard Location</label>
                  <input
                    type="text"
                    value={newPenaltyForm.location}
                    onChange={(e) => setNewPenaltyForm((p) => ({ ...p, location: e.target.value }))}
                    placeholder="e.g. Gate 1 / Block A"
                    className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm outline-none focus:border-green"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-soft">Violation Description / Remarks</label>
                <textarea
                  rows={2}
                  value={newPenaltyForm.description}
                  onChange={(e) => setNewPenaltyForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Describe what rule was broken..."
                  className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm outline-none focus:border-green"
                />
              </div>

              {/* Collect Immediately Toggle */}
              <div className="rounded-xl border border-line bg-canvas p-3.5 space-y-3">
                <label className="flex items-center gap-2.5 cursor-pointer text-sm font-semibold text-ink">
                  <input
                    type="checkbox"
                    checked={newPenaltyForm.collectNow}
                    onChange={(e) => setNewPenaltyForm((p) => ({ ...p, collectNow: e.target.checked }))}
                    className="size-4 rounded accent-green"
                  />
                  Collect Fine Payment Immediately &amp; Generate Receipt
                </label>

                {newPenaltyForm.collectNow && (
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-xs font-semibold text-ink-soft">Payment Mode</label>
                      <select
                        value={newPenaltyForm.paymentMode}
                        onChange={(e) =>
                          setNewPenaltyForm((p) => ({
                            ...p,
                            paymentMode: e.target.value as "Cash" | "Cheque" | "UPI" | "Bank Transfer",
                          }))
                        }
                        className="mt-1 w-full rounded-xl border border-line bg-panel px-3 py-2 text-xs font-semibold text-ink outline-none focus:border-green"
                      >
                        <option value="Cash">Cash</option>
                        <option value="UPI">UPI</option>
                        <option value="Cheque">Cheque</option>
                        <option value="Bank Transfer">Bank Transfer</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-ink-soft">Reference / UTR (Optional)</label>
                      <input
                        type="text"
                        value={newPenaltyForm.paymentRef}
                        onChange={(e) => setNewPenaltyForm((p) => ({ ...p, paymentRef: e.target.value }))}
                        placeholder="UPI / Receipt ref"
                        className="mt-1 w-full rounded-xl border border-line bg-panel px-3 py-2 text-xs outline-none focus:border-green"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3 border-t border-line pt-4">
              <button
                onClick={() => setIssuePenaltyModalOpen(false)}
                className="rounded-xl border border-line px-4 py-2 text-sm font-semibold text-ink-soft hover:bg-canvas hover:text-ink"
              >
                Cancel
              </button>
              <button
                onClick={handleIssuePenalty}
                className="rounded-xl bg-red px-5 py-2 text-sm font-bold text-white shadow-md hover:opacity-95"
              >
                {newPenaltyForm.collectNow ? "Issue & Collect Fine" : "Issue Pending Challan"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: COLLECT OR WAIVE PENDING PENALTY                                   */}
      {/* ========================================================================= */}
      {collectPenaltyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-line bg-panel p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-line pb-4">
              <div>
                <h3 className="text-lg font-bold text-ink">Settle Rule Penalty Challan</h3>
                <p className="text-xs text-ink-soft">
                  {collectPenaltyModal.challanNo} · {collectPenaltyModal.offenderName}
                </p>
              </div>
              <button
                onClick={() => setCollectPenaltyModal(null)}
                className="grid size-8 place-items-center rounded-lg text-ink-soft hover:bg-canvas hover:text-ink"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="rounded-xl border border-line bg-canvas p-3.5 text-xs space-y-1.5">
                <div className="font-bold text-red">{collectPenaltyModal.ruleTitle}</div>
                <div className="text-ink-soft">{collectPenaltyModal.description}</div>
                <div className="pt-2 flex justify-between border-t border-line text-sm font-bold">
                  <span className="text-ink">Fine Payable:</span>
                  <span className="font-mono text-red">{money(collectPenaltyModal.amount)}</span>
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-saffron">
                <input
                  type="checkbox"
                  checked={waiveFineCheck}
                  onChange={(e) => setWaiveFineCheck(e.target.checked)}
                  className="size-4 rounded accent-saffron"
                />
                Waive this penalty (Secretary / Officer approval)
              </label>

              {waiveFineCheck ? (
                <div>
                  <label className="block text-xs font-semibold text-ink-soft">Waiver Reason *</label>
                  <input
                    type="text"
                    value={waiveFineReason}
                    onChange={(e) => setWaiveFineReason(e.target.value)}
                    placeholder="Reason for waiving fine..."
                    className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm outline-none focus:border-green"
                  />
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-ink-soft">Payment Mode</label>
                    <div className="mt-1.5 grid grid-cols-4 gap-2">
                      {(["UPI", "Cash", "Cheque", "Bank Transfer"] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setCollectPenaltyMode(m)}
                          className={`rounded-xl border py-2 text-xs font-semibold transition-all ${
                            collectPenaltyMode === m
                              ? "border-green bg-green-soft text-green"
                              : "border-line bg-canvas text-ink-soft hover:text-ink"
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-ink-soft">Transaction / Reference No (Optional)</label>
                    <input
                      type="text"
                      value={collectPenaltyRef}
                      onChange={(e) => setCollectPenaltyRef(e.target.value)}
                      placeholder="e.g. UPI Ref / Cheque No"
                      className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm outline-none focus:border-green"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 flex items-center justify-end gap-3 border-t border-line pt-4">
              <button
                onClick={() => setCollectPenaltyModal(null)}
                className="rounded-xl border border-line px-4 py-2 text-sm font-semibold text-ink-soft hover:bg-canvas hover:text-ink"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmCollectPenalty}
                className={`rounded-xl px-5 py-2 text-sm font-bold text-white shadow-md ${
                  waiveFineCheck ? "bg-saffron" : "bg-green"
                }`}
              >
                {waiveFineCheck ? "Confirm Waiver" : `Collect ${money(collectPenaltyModal.amount)}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: OFFICIAL APMC RECEIPT VOUCHER                                      */}
      {/* ========================================================================= */}
      {receiptVoucherModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-line bg-panel p-6 shadow-2xl">
            {/* Header */}
            <div className="text-center border-b border-line pb-4">
              <div className="inline-grid size-12 place-items-center rounded-xl bg-green text-xl font-bold text-white mb-2">
                कृ
              </div>
              <h2 className="text-base font-bold text-ink">AGRICULTURE PRODUCE MARKET COMMITTEE</h2>
              <div className="text-xs font-semibold text-ink-soft">APMC Market Yard · Gujarat State</div>
              <div className="mt-2 inline-block rounded-full bg-green-soft px-3 py-0.5 text-xs font-bold text-green">
                {receiptVoucherModal.type === "Rent"
                  ? "Shop Rent Receipt"
                  : receiptVoucherModal.type === "Penalty"
                    ? "Rule Violation Penalty Receipt"
                    : "Vera Tax Receipt"}
              </div>
            </div>

            {/* Receipt Details */}
            <div className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between border-b border-dashed border-line pb-2">
                <span className="text-ink-soft">Receipt No:</span>
                <span className="font-mono font-bold text-ink">{receiptVoucherModal.receiptNo}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-soft">Date:</span>
                <span className="font-medium text-ink">{receiptVoucherModal.date}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-soft">
                  {receiptVoucherModal.type === "Penalty" ? "Offender / Payer:" : "Trader Name:"}
                </span>
                <span className="font-bold text-ink">{receiptVoucherModal.traderName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-soft">
                  {receiptVoucherModal.type === "Penalty" ? "Shop / Vehicle / ID:" : "Shop / Stall:"}
                </span>
                <span className="font-mono font-bold text-ink">{receiptVoucherModal.shopNo}</span>
              </div>

              {/* Itemized Table */}
              <div className="my-3 rounded-xl border border-line bg-canvas p-3 space-y-1.5">
                <div className="flex justify-between text-xs gap-2">
                  <span className="text-ink-soft">
                    {receiptVoucherModal.type === "Rent"
                      ? "Base Rent"
                      : receiptVoucherModal.type === "Penalty"
                        ? receiptVoucherModal.title
                        : "Vera Share"}
                    :
                  </span>
                  <span className="font-mono font-semibold text-ink shrink-0">{money(receiptVoucherModal.baseAmount)}</span>
                </div>
                {receiptVoucherModal.penalty > 0 && (
                  <div className="flex justify-between text-xs text-red">
                    <span>Late Fee Penalty:</span>
                    <span className="font-mono font-bold">+{money(receiptVoucherModal.penalty)}</span>
                  </div>
                )}
                <div className="border-t border-line pt-1.5 flex justify-between font-bold text-sm">
                  <span className="text-ink">Total Paid:</span>
                  <span className="font-mono text-base text-green">{money(receiptVoucherModal.totalAmount)}</span>
                </div>
              </div>

              <div className="flex justify-between text-xs">
                <span className="text-ink-soft">Payment Mode:</span>
                <span className="font-semibold text-ink">{receiptVoucherModal.mode}</span>
              </div>
              {receiptVoucherModal.ref && (
                <div className="flex justify-between text-xs">
                  <span className="text-ink-soft">Reference:</span>
                  <span className="font-mono text-ink-soft">{receiptVoucherModal.ref}</span>
                </div>
              )}
            </div>

            {/* Seal / Signature */}
            <div className="mt-6 flex items-center justify-between border-t border-line pt-4 text-xs text-ink-soft">
              <div className="text-center">
                <div className="size-8 rounded-full border border-green text-green grid place-items-center font-bold text-[10px] mx-auto mb-1">
                  SEAL
                </div>
                <span>APMC Verified</span>
              </div>
              <div className="text-right">
                <div className="font-semibold text-ink">Authorized Officer</div>
                <div className="text-[10px]">Market Yard Revenue Desk</div>
              </div>
            </div>

            <div className="mt-6 flex gap-2">
              <button
                onClick={() => setReceiptVoucherModal(null)}
                className="flex-1 rounded-xl border border-line py-2 text-sm font-semibold text-ink-soft hover:bg-canvas hover:text-ink"
              >
                Close
              </button>
              <button
                onClick={() => {
                  window.print();
                }}
                className="flex-1 rounded-xl bg-green py-2 text-sm font-bold text-white shadow-md"
              >
                Print / Download
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

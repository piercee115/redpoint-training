"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  X,
  Zap,
  RotateCcw,
  Snowflake,
  CreditCard,
  UserX,
  Gift,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  FileText,
  MessageSquare,
} from "lucide-react";
import { useAiSettings } from "@/lib/use-ai-settings";
import { useSession } from "@/lib/auth-client";
import { useRolePermissions } from "@/lib/use-permissions";

interface QuickCheatSheetsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: string;
  onOpenGemini?: (prompt: string) => void;
}

interface CheatSheetItem {
  id: string;
  categoryId: string;
  title: string;
  badge: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  summary: string;
  steps: { title: string; desc: string; tip?: string }[];
  warning?: string;
  fullGuideSlug: string;
}

const CHEAT_SHEETS: CheatSheetItem[] = [
  {
    id: "refunds",
    categoryId: "front-desk",
    title: "How to Process a Refund / Return",
    badge: "Most Common",
    icon: RotateCcw,
    color: "from-red-500 to-amber-500",
    summary: "Refunding payments back to the original credit card or issuing partial refunds.",
    steps: [
      {
        title: "1. Locate Customer & Invoices",
        desc: "Go to Customer Profile > Invoices & Payments tab. Find the invoice containing the payment.",
        tip: "Ensure the invoice status is 'Paid' before attempting refund.",
      },
      {
        title: "2. Open 3-Dot Invoice Action Menu",
        desc: "Click the 3 dots on the right of the invoice row and select 'Refund Transaction' or 'Return Item'.",
      },
      {
        title: "3. Choose Refund Target & Amount",
        desc: "Select 'Original Credit Card' (auto-filled with tokenized card). Enter exact full or partial refund amount.",
      },
      {
        title: "4. Confirm & Email Receipt",
        desc: "Click Process Refund. The gateway returns a confirmation code immediately and updates balance to $0.00.",
      },
    ],
    warning:
      "To void a same-day mistake before daily settlement, use 'Void Payment' instead of 'Refund' to prevent gateway transaction fees.",
    fullGuideSlug: "front-desk-refund-a-transaction-to-the-same-credit-card-used",
  },
  {
    id: "freeze-terminate",
    categoryId: "customers",
    title: "Freeze or Terminate a Membership",
    badge: "Desk Priority",
    icon: Snowflake,
    color: "from-blue-500 to-cyan-500",
    summary: "Changing customer contract status, setting backdates, and configuring freeze fees.",
    steps: [
      {
        title: "1. Open Contract Details",
        desc: "Navigate to Customer > Contracts tab. Expand the active recurring contract.",
      },
      {
        title: "2. Select 'Manual Status Change'",
        desc: "Click the 3-dot contract menu > 'Manual Status Change'.",
      },
      {
        title: "3. Choose Status & Effective Date",
        desc: "Select 'Freeze' or 'Terminate'. Choose whether the change is 'Immediate / Backdated' or 'Effective Next Cycle'.",
      },
      {
        title: "4. Set Freeze Fee ($0 or Custom)",
        desc: "Under enrollment terms, verify the monthly freeze fee (e.g. $10/mo or $0 promotion) before saving.",
      },
    ],
    warning:
      "Terminated contracts cannot be reactivated directly. If a member changes their mind later, you must create a new contract enrollment.",
    fullGuideSlug: "contracts-manual-status-change-freeze-terminate",
  },
  {
    id: "card-reader",
    categoryId: "payments",
    title: "BBPOS WisePOS E Terminal Setup & PIN Pairing",
    badge: "Hardware",
    icon: CreditCard,
    color: "from-emerald-500 to-teal-500",
    summary: "Pairing the physical smart counter terminal with your front desk browser register.",
    steps: [
      {
        title: "1. Generate Pairing Code on Terminal",
        desc: "Swipe down from top of terminal screen > Settings (Admin PIN: 07139) > Generate Pairing Code.",
        tip: "A 3-word passphrase will display on the screen (e.g., 'cactus-river-sunset').",
      },
      {
        title: "2. Open System Hardware Settings",
        desc: "In the Redpoint application: Go to System > Hardware Integrations > Terminals.",
      },
      {
        title: "3. Enter Code & Register Station",
        desc: "Click 'Pair Reader', enter the 3-word code and assign it to 'Station 1 Register'.",
      },
      {
        title: "4. Verify Online Status",
        desc: "Terminal screen will chime and show the Redpoint branded welcome logo with a green connectivity badge.",
      },
    ],
    warning:
      "Ensure both the front desk POS computer and the WisePOS reader are on the exact same Wi-Fi subnet (GymStaff_5G).",
    fullGuideSlug: "payments-bbpos-wisepos-e-setup-pairing-and-troubleshooting",
  },
  {
    id: "duplicate-accounts",
    categoryId: "customers",
    title: "Merge Duplicate Customer Accounts",
    badge: "Account Fix",
    icon: UserX,
    color: "from-purple-500 to-pink-500",
    summary: "Consolidating multiple profiles for the same member into a single master account.",
    steps: [
      {
        title: "1. Identify the Master Profile",
        desc: "Find the profile containing the active membership, billing card, or most complete waiver history.",
      },
      {
        title: "2. Open Secondary Profile",
        desc: "Navigate to the duplicate profile created by mistake > Customer Options > 'Merge Into Another Profile'.",
      },
      {
        title: "3. Search & Select Master Target",
        desc: "Type the master profile name or email. Confirm the match by verifying DOB or phone number.",
      },
      {
        title: "4. Execute Merge",
        desc: "Confirm merge. All check-in logs, purchase history, and signed waivers migrate permanently to the master.",
      },
    ],
    warning:
      "Merges are permanent and cannot be automatically undone. Double-check profile names before confirming.",
    fullGuideSlug: "customers-merging-duplicate-customer-profiles",
  },
  {
    id: "gift-cards",
    categoryId: "front-desk",
    title: "Sell & Redeem Physical / Digital Gift Cards",
    badge: "Sales",
    icon: Gift,
    color: "from-amber-500 to-orange-500",
    summary: "Selling custom balance gift cards and applying stored gift card balances at checkout.",
    steps: [
      {
        title: "1. Add Gift Card in POS",
        desc: "In Front Desk POS > Products > Gift Cards. Select preset amount or type custom dollar amount.",
      },
      {
        title: "2. Assign Card Number / Recipient",
        desc: "Scan magnetic stripe / barcode of plastic card, or enter recipient email for instant digital delivery.",
      },
      {
        title: "3. Redeem at Checkout",
        desc: "When customer wants to pay: In cart payment options, click 'Gift Card' and scan/type card code.",
      },
    ],
    fullGuideSlug: "front-desk-selling-and-redeeming-gift-cards",
  },
];

export function QuickCheatSheetsModal({
  isOpen,
  onClose,
  initialTab = "refunds",
  onOpenGemini,
}: QuickCheatSheetsModalProps) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const { isAiDisabled } = useAiSettings();
  const { data: session } = useSession();
  const { canAccessStation } = useRolePermissions();

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const userRole = (session?.user as { role?: string })?.role;
  const visibleSheets = CHEAT_SHEETS.filter((sheet) => canAccessStation(userRole, sheet.categoryId));

  if (!isOpen) return null;

  const currentSheet = visibleSheets.find((s) => s.id === activeTab) || visibleSheets[0];

  return (
    <div
      className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4 cursor-pointer"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-3xl shadow-2xl shadow-zinc-950/20 dark:shadow-black overflow-hidden flex flex-col h-[85vh] max-h-[780px] min-h-[520px] animate-in fade-in zoom-in-95 duration-200 cursor-default"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 bg-gradient-to-r from-zinc-50 via-zinc-100 to-zinc-50 dark:from-zinc-900 dark:via-black dark:to-zinc-950 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-red-600 to-amber-500 flex items-center justify-center text-white shadow-lg shadow-red-950/30 dark:shadow-red-950/60">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-extrabold text-zinc-900 dark:text-zinc-100 text-lg tracking-tight">
                Front Desk Quick SOPs
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Step-by-step procedures for common front desk transactions.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-white hover:bg-zinc-200 dark:hover:bg-zinc-800 active:scale-95 transition-all cursor-pointer"
            aria-label="Close Quick SOPs"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Layout: Left Tab Selector, Right Step Guide */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-3 overflow-hidden">
          {/* Left Tab List */}
          <div className="h-full p-3 bg-zinc-50/70 dark:bg-black/50 border-r border-zinc-200 dark:border-zinc-800/80 overflow-y-auto space-y-1.5">
            <div className="px-3 py-1.5 text-[11px] font-bold text-zinc-500 uppercase tracking-wider">
              Select Front Desk Situation
            </div>
            {visibleSheets.length === 0 ? (
              <div className="p-4 text-center text-xs text-zinc-400 dark:text-zinc-500">
                No quick SOPs accessible for your role.
              </div>
            ) : (
              visibleSheets.map((sheet) => {
                const Icon = sheet.icon;
                const isActive = (currentSheet?.id || visibleSheets[0]?.id) === sheet.id;

                return (
                  <button
                    key={sheet.id}
                    onClick={() => setActiveTab(sheet.id)}
                    className={`w-full text-left p-3 rounded-2xl transition-all duration-150 active:scale-[0.98] flex items-start gap-3 cursor-pointer group ${
                      isActive
                        ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 shadow-sm"
                        : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 hover:bg-zinc-200/50 dark:hover:bg-zinc-900/50 hover:translate-x-0.5 border border-transparent"
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 transition-transform duration-150 group-hover:scale-105 ${
                        isActive
                          ? "bg-gradient-to-tr " + sheet.color + " text-white shadow-md"
                          : "bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-zinc-200"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-xs truncate leading-tight">
                          {sheet.title}
                        </span>
                      </div>
                      <span className="text-[10px] text-zinc-500 mt-0.5 block line-clamp-1">
                        {sheet.summary}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Right Content Pane - Full Height with Internal Scroll */}
          <div className="h-full md:col-span-2 p-6 overflow-y-auto space-y-6 bg-white dark:bg-zinc-950 flex flex-col justify-between">
            {currentSheet ? (
              <div className="space-y-6">
                {/* Sheet Title & Summary */}
                <div className="space-y-2 pb-4 border-b border-zinc-200 dark:border-zinc-900">
                  <div className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-zinc-900 text-amber-800 dark:text-amber-400 text-xs font-bold border border-amber-200 dark:border-zinc-800">
                    <span>{currentSheet.badge}</span>
                  </div>
                  <h3 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-100 tracking-tight">
                    {currentSheet.title}
                  </h3>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">{currentSheet.summary}</p>
                </div>

                {/* Warning Box if any */}
                {currentSheet.warning && (
                  <div className="p-3.5 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 rounded-2xl flex items-start gap-3 text-amber-800 dark:text-amber-300 text-xs animate-in fade-in duration-200">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                    <span className="leading-relaxed">{currentSheet.warning}</span>
                  </div>
                )}

                {/* Step-by-Step List */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
                    Follow These Quick Steps:
                  </h4>

                  <div className="space-y-3">
                    {currentSheet.steps.map((step, idx) => (
                      <div
                        key={idx}
                        className="p-4 bg-zinc-50 dark:bg-black/60 border border-zinc-200 dark:border-zinc-900 rounded-2xl space-y-1.5 hover:border-zinc-300 dark:hover:border-zinc-800 transition-all duration-150 shadow-xs"
                      >
                        <div className="font-bold text-zinc-900 dark:text-zinc-100 text-xs flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <span>{step.title}</span>
                        </div>
                        <p className="text-xs text-zinc-600 dark:text-zinc-400 pl-6 leading-relaxed">{step.desc}</p>
                        {step.tip && (
                          <div className="ml-6 mt-2 text-[11px] text-amber-800 dark:text-amber-400/90 bg-amber-100/70 dark:bg-amber-950/20 px-2.5 py-1 rounded-lg border border-amber-200 dark:border-amber-900/30">
                            <strong>Staff Tip:</strong> {step.tip}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-full flex items-center justify-center p-8 text-center text-xs text-zinc-400 dark:text-zinc-500">
                No quick SOPs available for your role clearance.
              </div>
            )}

            {/* Full Guide & Assistant Inquiry Footer */}
            {currentSheet && (
              <div className="pt-4 border-t border-zinc-200 dark:border-zinc-900 flex flex-wrap items-center justify-between gap-2 shrink-0">
                {onOpenGemini && !isAiDisabled ? (
                  <button
                    onClick={() => {
                      onClose();
                      onOpenGemini(
                        `Give me detailed step-by-step instructions and common pitfalls for "${currentSheet.title}".`
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-850 active:scale-95 border border-zinc-300 hover:border-amber-500/40 dark:border-zinc-800 text-amber-800 dark:text-amber-300 text-xs font-semibold rounded-xl transition-all duration-150 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    <span>Ask Staff Assistant</span>
                  </button>
                ) : (
                  <span className="text-xs text-zinc-500">Need detailed edge-cases?</span>
                )}

                <Link
                  href={`/modules/${currentSheet.fullGuideSlug}`}
                  onClick={onClose}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 active:scale-95 text-white text-xs font-semibold rounded-xl transition-all duration-150 shadow-md shadow-red-950/30 dark:shadow-red-950/40 group"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Open Full Guide</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform duration-150" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

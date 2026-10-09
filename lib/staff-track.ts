/**
 * Official Front Desk Staff Training Track
 * As specified in the client requirements backlog:
 * 6 Sections, 23 Required Procedures in exact pedagogical sequence.
 */

export interface StaffTrackSection {
  id: string;
  name: string;
  description: string;
  moduleSlugs: string[];
}

export const STAFF_TRACK_SECTIONS: StaffTrackSection[] = [
  {
    id: "intro",
    name: "Intro & Core Concepts",
    description: "Foundational terminology, video overview, Point of Sale distinctions, and invoice workflows.",
    moduleSlugs: [
      "onboarding-key-terms-and-concepts",
      "onboarding-intro-video-and-station-primer",
      "front-desk-product-search-vs-contract-buttons-at-pos",
      "front-desk-invoices-and-payments",
    ],
  },
  {
    id: "contracts",
    name: "Contracts & Memberships",
    description: "Creating drafts, modifying plans, adjusting billing cycle dates, and verifying attachments.",
    moduleSlugs: [
      "front-desk-draft-contracts",
      "customers-alter-contract-plan",
      "contracts-modify-billing-cycle-day-for-a-contract-with-rolling-contract-billing",
      "customers-change-contract-holder-and-move-payment-method",
      "contracts-attachments-pending-validation",
    ],
  },
  {
    id: "front-desk",
    name: "Front Desk & POS",
    description: "In-cart price adjustments, credit card refunds, partial enrollment returns, and register reconciliation.",
    moduleSlugs: [
      "front-desk-product-price-adjustment-within-the-cart",
      "front-desk-refund-a-transaction-to-the-same-credit-card-used",
      "contracts-refund-1-of-2-enrollments-on-a-day-pass-contract",
      "contracts-return-a-guest-pass-or-share-a-punch",
      "front-desk-closing-the-register-reconcile-at-close",
    ],
  },
  {
    id: "customers",
    name: "Customer Accounts & Online Profile",
    description: "Online profile verification, customer portal status changes, payment methods, friends & family, and deduplication.",
    moduleSlugs: [
      "customers-online-profiles",
      "customers-customer-portal-status-changes-for-recurring-billed-contracts",
      "customers-adding-stored-payment-methods",
      "customers-friends-and-family",
      "customers-transfer-delete-attach-and-detach-profiles",
      "customers-duplicate-accounts",
    ],
  },
  {
    id: "calendar",
    name: "Calendar & Bookings",
    description: "Managing program plans, class schedules, and moving participants from booking to check-in.",
    moduleSlugs: [
      "calendar-program-plans-from-booking-to-check-in",
    ],
  },
  {
    id: "tickets",
    name: "Ticket System",
    description: "Daily helpdesk ticket workflows, customer communication, and managing ticket statuses.",
    moduleSlugs: [
      "tickets-using-the-ticket-system",
      "tickets-manging-ticket-status",
    ],
  },
];

export const STAFF_TRACK_SLUGS: string[] = STAFF_TRACK_SECTIONS.flatMap(
  (s) => s.moduleSlugs
);

export const STAFF_TRACK_TOTAL_COUNT = STAFF_TRACK_SLUGS.length; // 23

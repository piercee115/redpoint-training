export interface TrainingModule {
  slug: string;
  title: string;
  category: string;
  categoryId: string;
  categoryIcon: string;
  categoryColor: string;
  subcategory?: string;
  filePath?: string;
  content: string;
  excerpt: string;
  readTime: string;
  difficulty: "Quick Guide" | "Desk Priority" | "Advanced";
  headings: { level: number; text: string; slug: string }[];
  prevModule?: { slug: string; title: string };
  nextModule?: { slug: string; title: string };
  staffTrackStep?: number;
  hasVideo?: boolean;
}

export interface StaffTrackGroup {
  id: string;
  name: string;
  description: string;
  modules: TrainingModule[];
}

export interface CategoryGroup {
  id: string;
  category: string;
  icon: string;
  color: string;
  description: string;
  modules: TrainingModule[];
  subcategories: {
    name: string;
    modules: TrainingModule[];
  }[];
}

export const STATION_META: Record<
  string,
  { name: string; icon: string; color: string; description: string; order: number }
> = {
  "front-desk": {
    name: "Front Desk & POS",
    icon: "ShoppingCart",
    color: "emerald",
    description: "Point of sale, check-in cart, gift cards, registers, and fast customer payments.",
    order: 1,
  },
  customers: {
    name: "Customer Profiles & Accounts",
    icon: "Users",
    color: "blue",
    description: "Account lookups, merging duplicate records, stored cards, and family groups.",
    order: 2,
  },
  contracts: {
    name: "Contracts & Memberships",
    icon: "FileSignature",
    color: "violet",
    description: "Freezing, terminations, dues previews, rolling billing cycles, and waivers.",
    order: 3,
  },
  calendar: {
    name: "Calendar & Bookings",
    icon: "CalendarDays",
    color: "amber",
    description: "Class schedules, custom courses, staff plan assignments, and moving bookings.",
    order: 4,
  },
  products: {
    name: "Products & Inventory",
    icon: "Package",
    color: "orange",
    description: "Stock management, purchase orders, receiving items, and inter-gym transfers.",
    order: 5,
  },
  tickets: {
    name: "Support Tickets",
    icon: "Ticket",
    color: "rose",
    description: "Customer helpdesk tickets, canned responses, status changes, and notifications.",
    order: 6,
  },
  hardware: {
    name: "Hardware & Workstations",
    icon: "Cpu",
    color: "cyan",
    description: "Kiosk terminals, barcode scanners, receipt printers, cash drawers, and failover.",
    order: 7,
  },
  payments: {
    name: "Payment Processing",
    icon: "CreditCard",
    color: "red",
    description: "WisePOS card reader pairing, Stripe, Fiserv, and Windcave terminal configs.",
    order: 8,
  },
  onboarding: {
    name: "Staff Onboarding",
    icon: "GraduationCap",
    color: "teal",
    description: "Full staff syllabus, core Redpoint terminology, and system transition overview.",
    order: 9,
  },
};

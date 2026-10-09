import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { TrainingModule, CategoryGroup, StaffTrackGroup, STATION_META } from "./types";
import { STAFF_TRACK_SECTIONS, STAFF_TRACK_SLUGS } from "./staff-track";

export type { TrainingModule, CategoryGroup, StaffTrackGroup };
export { STATION_META, STAFF_TRACK_SECTIONS, STAFF_TRACK_SLUGS };

const MODULES_DIRS = [
  path.join(/*turbopackIgnore: true*/ process.cwd(), "Training Modules"),
  path.join(/*turbopackIgnore: true*/ process.cwd(), "training_modules"),
];

function getValidModulesDirectory(): string | null {
  for (const dir of MODULES_DIRS) {
    if (fs.existsSync(dir)) {
      return dir;
    }
  }
  return null;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function formatModuleTitle(rawFilename: string): string {
  let title = rawFilename.trim();

  // Known cleanups & fixes
  const customMap: Record<string, string> = {
    "Manging Ticket Status": "Managing Ticket Status",
    "What if two staff attempt to make changes on a custome record at the same time":
      "Handling Simultaneous Staff Edits on a Customer Record",
    "EXAMPLE Create New Register": "Creating a New POS Register",
    "Overview and Set Up": "Ticket System Overview & Setup",
    "Products Module": "Products Module Overview & Catalog",
    "Intro Video and Station Primer": "Intro Video & Station Primer",
    "Key Terms and Concepts": "Key Terms & Core Concepts",
    "Onboarding Syllabus": "Staff Onboarding Syllabus",
    "Workstations and Hardware": "Workstations & Hardware Setup",
    "Receipt Printer and Cash Drawer Settings": "Receipt Printer & Cash Drawer Setup",
    "Membership & Gift Cards Barcode Setup and Ordering": "Barcodes & Membership Cards Setup",
    "Network Failover Procedure": "Emergency Offline / Network Failover Procedure",
    "Set Default Browser": "Setting Default Browser for Redpoint",
    "Kiosks": "Check-In Kiosks Setup & Config",
    "WisePOS E Credit Card Reader Pairing": "WisePOS E Reader Pairing Guide",
    "Windcave Integration Setting Up Credentials (INTERNATIONAL CUSTOMERS ONLY)":
      "Windcave Credentials & Setup (International)",
    "Stripe Payments Integration (INTERNATIONAL CUSTOMERS ONLY) Getting Started":
      "Stripe Payments Integration (International)",
    "Fiserv Cardpoint Integration (US ONLY) Getting Started":
      "Fiserv Cardpoint Integration (US Only)",
    "Payment Processing and Payment Sources": "Payment Sources & Card Gateway Overview",
    "Customer Payments Made in Advance (Pre-payment to Account)":
      "Advance Customer Payments (Pre-Payments)",
    "Closing the Register (Reconcile at Close)": "Closing & Reconciling the POS Register",
    "Draft Contracts": "Creating and Managing Draft Contracts",
    "Edit Draft Contract within the Cart": "Editing Draft Contracts in the Cart",
    "Product Price Adjustment within the Cart": "Adjusting Product Prices in the Cart",
    "Product Search vs. Contract Buttons at POS": "Product Search vs. Contract Quick Buttons",
    "Refund a Transaction to the Same Credit Card Used": "Refunding to Original Credit Card",
    "Refund 1 of 2 Enrollments on a Day Pass Contract": "Partial Refund: 1 of 2 Day Pass Enrollments",
    "Back Date Status Change and Issue a Full or Partial Credit or Refund":
      "Backdated Status Change with Refund / Credit",
    "Modify Billing Cycle Day for a Contract with Rolling (Contract) Billing":
      "Modifying Rolling Billing Cycle Dates",
    "Preview Dues Button on Recurring Contract": "Previewing Recurring Membership Dues",
    "Manual Status Changes Freeze, Terminate, and Active Statuses":
      "Manual Status Changes: Freeze, Terminate & Active",
    "Customer Portal & Status Changes for Recurring Billed Contracts":
      "Customer Portal & Recurring Status Changes",
    "Purge a Customer Record from your Database": "Purging Customer Records (Permanent Delete)",
    "Unable to Merge Duplicate or Transfer Records": "Troubleshooting Duplicate & Merge Errors",
    "Transfer, Delete, Attach, and Detach Profiles": "Transfer, Delete, Attach & Detach Profiles",
    "Transfer Stored Payment Method to Another Customer": "Transferring Stored Payment Methods",
    "Change Contract Holder and Move Payment Method": "Change Contract Holder & Move Payment Method",
    "Adding Stored Payment Methods": "Adding & Updating Stored Payment Methods",
    "Tax Exempting Products and Contracts": "Tax-Exempt Products & Contracts",
    "Selling and Redeeming Gift Cards": "Selling & Redeeming Physical/Digital Gift Cards",
    "Manually Enter a Credit Card": "Manually Keying In a Credit Card",
    "Program Plans - From Booking to Check in": "Program Plans: From Booking to Check-In",
    "Move a Booking Contract to a Different Date or Time": "Rescheduling Bookings to Different Dates/Times",
    "Move a Booking From One Course Type to Another": "Moving Bookings Between Course Types",
    "Cancelling Courses and Sessions": "Cancelling Courses & Individual Sessions",
    "Assigning Staff to Plans": "Assigning Staff Instructors to Plans",
    "Contract End Dates Must Match Error": "Fixing 'Contract End Dates Must Match' Error",
    "Attachments Pending Validation": "Validating Pending Contract Attachments",
    "Return a Guest Pass or Share a Punch": "Returning Guest Passes & Shared Punches",
    "Transfers Between Locations": "Inventory Transfers Between Gym Locations",
    "Item Receipts": "Receiving Inventory & Item Receipts",
    "Inventory Counts": "Performing Inventory Stock Counts",
    "Purchase Orders": "Creating & Tracking Purchase Orders",
    "Predefined Ticket Comments": "Setting Up Canned / Predefined Ticket Comments",
    "Using the Ticket System": "Daily Ticket Helpdesk Workflows",
  };

  if (customMap[title]) {
    return customMap[title];
  }

  // Remove redundant endings
  title = title
    .replace(/\s*\(INTERNATIONAL CUSTOMERS ONLY\)/i, " (International)")
    .replace(/\s*\(US ONLY\)/i, " (US)")
    .replace(/\s*Getting Started$/i, " Setup Guide");

  return title;
}

function determineCategoryId(parts: string[]): string {
  const normalized = parts.map((p) => p.toLowerCase());

  if (normalized.includes("front desk")) return "front-desk";
  if (normalized.includes("customers")) return "customers";
  if (normalized.includes("contracts")) return "contracts";
  if (normalized.includes("calendar")) return "calendar";
  if (normalized.includes("products")) return "products";
  if (normalized.includes("tickets")) return "tickets";
  if (normalized.includes("hardware")) return "hardware";
  if (normalized.includes("payment processing")) return "payments";
  if (normalized.includes("implementation guide")) return "onboarding";

  return "onboarding";
}

function calculateDifficulty(title: string, content: string): "Quick Guide" | "Desk Priority" | "Advanced" {
  const lower = `${title} ${content}`.toLowerCase();

  if (
    lower.includes("purge") ||
    lower.includes("failover") ||
    lower.includes("integration") ||
    lower.includes("credentials") ||
    lower.includes("write off") ||
    lower.includes("syllabus")
  ) {
    return "Advanced";
  }

  if (
    lower.includes("void") ||
    lower.includes("refund") ||
    lower.includes("freeze") ||
    lower.includes("terminate") ||
    lower.includes("register") ||
    lower.includes("duplicate") ||
    lower.includes("card reader")
  ) {
    return "Desk Priority";
  }

  return "Quick Guide";
}

function checkForVideo(content: string): boolean {
  // Check for Google Drive video link (exclude PDFs)
  const driveMatches = content.match(/\[([^\]]*)\]\((https:\/\/drive\.google\.com\/file\/d\/[^\)]+)\)/g);
  if (driveMatches) {
    const hasDriveVideo = driveMatches.some((m) => !m.toLowerCase().includes(".pdf"));
    if (hasDriveVideo) return true;
  }
  // Check for embedded youtube, vimeo, or direct iframes
  if (/youtube\.com\/embed|youtu\.be\/|player\.vimeo\.com/i.test(content)) {
    return true;
  }
  return false;
}

function extractHeadings(content: string): { level: number; text: string; slug: string }[] {
  const headingRegex = /^(#{1,6})\s+(.+)$/gm;
  const headings = [];
  let match;

  while ((match = headingRegex.exec(content)) !== null) {
    const level = match[1].length;
    const text = match[2].trim();
    if (text.toLowerCase() !== "overview") {
      headings.push({
        level,
        text,
        slug: slugify(text),
      });
    }
  }

  const lines = content.split("\n");
  for (let i = 0; i < lines.length - 1; i++) {
    const line = lines[i].trim();
    const nextLine = lines[i + 1].trim();

    if (line && /^=+$|^--+$/.test(nextLine)) {
      if (line.toLowerCase() !== "overview" && line.toLowerCase() !== "in this article") {
        const level = nextLine.startsWith("=") ? 1 : 2;
        headings.push({
          level,
          text: line,
          slug: slugify(line),
        });
      }
    }
  }

  return headings;
}

function getAllMdFiles(dir: string, baseDir: string = dir): string[] {
  let results: string[] = [];
  if (!fs.existsSync(dir)) return results;

  const list = fs.readdirSync(dir);
  list.forEach((file) => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat && stat.isDirectory()) {
      results = results.concat(getAllMdFiles(filePath, baseDir));
    } else if (file.endsWith(".md") && file !== "README.md") {
      results.push(filePath);
    }
  });

  return results;
}

export function getAllModules(): TrainingModule[] {
  const baseDir = getValidModulesDirectory();
  if (!baseDir) return [];

  const filePaths = getAllMdFiles(baseDir);

  const rawModules = filePaths.map((filePath) => {
    const fileContent = fs.readFileSync(filePath, "utf-8");
    const { data: frontmatter, content } = matter(fileContent);

    const relativePath = path.relative(baseDir, filePath);
    const parts = relativePath.split(path.sep);

    const filenameWithoutExt = path.basename(filePath, ".md");
    const categoryId = determineCategoryId(parts);
    const stationMeta = STATION_META[categoryId] || STATION_META["onboarding"];

    let title = frontmatter.title;
    if (!title || title.trim().toLowerCase() === "overview" || title.trim().toLowerCase() === "in this article") {
      title = formatModuleTitle(filenameWithoutExt);
    }

    const uniqueSlug = slugify(`${categoryId}-${filenameWithoutExt}`);

    const wordCount = content.trim().split(/\s+/).length;
    const readMinutes = Math.max(1, Math.ceil(wordCount / 160));
    const readTime = `${readMinutes} min read`;

    const difficulty = calculateDifficulty(title, content);

    const excerpt =
      frontmatter.excerpt ||
      content
        .replace(/^#+\s+.*/gm, "")
        .replace(/^[=-]+$/gm, "")
        .replace(/!\[.*?\]\(.*?\)/g, "")
        .replace(/\[(.*?)\]\(.*?\)/g, "$1")
        .replace(/[*_`#]/g, "")
        .trim()
        .slice(0, 160) + "...";

    return {
      slug: uniqueSlug,
      title,
      category: stationMeta.name,
      categoryId,
      categoryIcon: stationMeta.icon,
      categoryColor: stationMeta.color,
      subcategory: parts.length > 2 ? parts[1] : undefined,
      filePath,
      content,
      excerpt,
      readTime,
      difficulty,
      headings: extractHeadings(content),
      hasVideo: checkForVideo(content),
    };
  });

  rawModules.sort((a, b) => {
    if (a.categoryId !== b.categoryId) {
      const orderA = STATION_META[a.categoryId]?.order ?? 99;
      const orderB = STATION_META[b.categoryId]?.order ?? 99;
      return orderA - orderB;
    }
    return a.title.localeCompare(b.title);
  });

  const finalModules: TrainingModule[] = rawModules.map((mod, index, arr) => {
    const staffTrackIndex = STAFF_TRACK_SLUGS.indexOf(mod.slug);
    const isStaffTrack = staffTrackIndex !== -1;

    let prev: { slug: string; title: string } | undefined = undefined;
    let next: { slug: string; title: string } | undefined = undefined;

    if (isStaffTrack) {
      if (staffTrackIndex > 0) {
        const prevSlug = STAFF_TRACK_SLUGS[staffTrackIndex - 1];
        const prevMod = arr.find((m) => m.slug === prevSlug);
        if (prevMod) {
          prev = { slug: prevMod.slug, title: `Step ${staffTrackIndex}: ${prevMod.title}` };
        }
      }
      if (staffTrackIndex < STAFF_TRACK_SLUGS.length - 1) {
        const nextSlug = STAFF_TRACK_SLUGS[staffTrackIndex + 1];
        const nextMod = arr.find((m) => m.slug === nextSlug);
        if (nextMod) {
          next = { slug: nextMod.slug, title: `Step ${staffTrackIndex + 2}: ${nextMod.title}` };
        }
      }
    } else {
      const sameCatModules = arr.filter((m) => m.categoryId === mod.categoryId);
      const catIndex = sameCatModules.findIndex((m) => m.slug === mod.slug);

      prev = catIndex > 0 ? { slug: sameCatModules[catIndex - 1].slug, title: sameCatModules[catIndex - 1].title } : undefined;
      next = catIndex < sameCatModules.length - 1 ? { slug: sameCatModules[catIndex + 1].slug, title: sameCatModules[catIndex + 1].title } : undefined;
    }

    return {
      ...mod,
      staffTrackStep: isStaffTrack ? staffTrackIndex + 1 : undefined,
      prevModule: prev,
      nextModule: next,
    };
  });

  return finalModules;
}

export function getGroupedModules(): CategoryGroup[] {
  const modules = getAllModules();
  const stationMap = new Map<string, TrainingModule[]>();

  modules.forEach((mod) => {
    if (!stationMap.has(mod.categoryId)) {
      stationMap.set(mod.categoryId, []);
    }
    stationMap.get(mod.categoryId)!.push(mod);
  });

  const result: CategoryGroup[] = [];

  Object.entries(STATION_META)
    .sort((a, b) => a[1].order - b[1].order)
    .forEach(([id, meta]) => {
      const catModules = stationMap.get(id) || [];
      if (catModules.length === 0) return;

      result.push({
        id,
        category: meta.name,
        icon: meta.icon,
        color: meta.color,
        description: meta.description,
        modules: catModules,
        subcategories: [
          {
            name: meta.name,
            modules: catModules,
          },
        ],
      });
    });

  return result;
}

export function getStaffTrackGroups(): StaffTrackGroup[] {
  const allModules = getAllModules();
  const moduleMap = new Map(allModules.map((m) => [m.slug, m]));

  return STAFF_TRACK_SECTIONS.map((sec) => ({
    id: sec.id,
    name: sec.name,
    description: sec.description,
    modules: sec.moduleSlugs
      .map((slug) => moduleMap.get(slug))
      .filter((m): m is TrainingModule => Boolean(m)),
  }));
}

export function getModuleBySlug(slug: string): TrainingModule | undefined {
  const modules = getAllModules();
  return modules.find((m) => m.slug === slug);
}

let cachedCorpus: string | null = null;

/**
 * Returns the entire 65-module Redpoint SOP library combined into a single, clean in-memory text block (~66k tokens).
 * Strips raw image base64 data to keep payload lean and fast for Gemini.
 */
export function getFullKnowledgeBaseCorpus(): string {
  if (cachedCorpus) return cachedCorpus;

  const modules = getAllModules();
  let corpus = "# OFFICIAL REDPOINT CLIMBING GYM SOFTWARE - STANDARD OPERATING PROCEDURES (SOP) LIBRARY\n\n";

  for (const mod of modules) {
    const cleanContent = mod.content
      .replace(/!\[.*?\]\(data:image\/[^;]+;base64,[^\)]+\)/g, "")
      .replace(/data:image\/[^;]+;base64,[a-zA-Z0-9+/=]+/g, "")
      .trim();

    corpus += `\n\n==================================================\n`;
    corpus += `DOCUMENT: "${mod.title}"\n`;
    corpus += `STATION / CATEGORY: ${mod.category}\n`;
    corpus += `SLUG: ${mod.slug}\n`;
    corpus += `DIFFICULTY: ${mod.difficulty}\n`;
    corpus += `CONTENT:\n${cleanContent}\n`;
    corpus += `==================================================\n`;
  }

  cachedCorpus = corpus;
  return corpus;
}


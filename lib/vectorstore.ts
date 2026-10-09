import { getAllModules, TrainingModule } from "./modules";

export interface Chunk {
  id: string;
  moduleTitle: string;
  moduleSlug: string;
  category: string;
  sectionTitle: string;
  content: string;
  fullModuleContent?: string;
  tokens: string[];
}

let cachedChunks: Chunk[] | null = null;

// Domain-specific synonym mappings for climbing gym front desk queries
const SYNONYM_MAP: Record<string, string[]> = {
  refund: ["return", "void", "credit", "chargeback", "pos history", "tender", "money back"],
  return: ["refund", "void", "credit", "pos history"],
  void: ["refund", "cancel payment", "reverse", "pos history"],
  freeze: ["pause", "hold", "status change", "manual status", "fee", "custom freeze", "thaw"],
  terminate: ["cancel", "end membership", "cancellation", "manual status", "edit membership", "prorate"],
  cancel: ["terminate", "refund", "freeze", "override cancellation"],
  wisepos: ["card reader", "terminal", "bbpos", "stripe", "pairing", "pin", "07139", "admin", "reader"],
  reader: ["wisepos", "card reader", "terminal", "bbpos", "stripe", "payment processing"],
  pin: ["07139", "wisepos", "admin pin", "terminal"],
  duplicate: ["merge", "two accounts", "transfer", "detach", "purge", "profiles", "multiple"],
  merge: ["duplicate", "transfer records", "combine accounts"],
  register: ["closing", "reconcile", "drawer", "cash", "open register", "pos"],
  drawer: ["register", "closing", "reconcile", "cash", "printer"],
  close: ["closing", "reconcile", "register", "end of day"],
  reconcile: ["closing the register", "drawer", "cash"],
  discount: ["price adjustment", "cart", "tax exempt", "override"],
  price: ["price adjustment", "cart", "item advanced fields"],
  gift: ["gift card", "redeem", "selling and redeeming"],
  waiver: ["kiosks", "online profiles", "attachments pending validation", "check in"],
  family: ["friends and family", "customer portal", "online profiles", "multi-person"],
  contract: ["membership", "enrollment", "plan", "billing", "dues"],
  advance: ["pre-payment", "customer payments made in advance", "credit on account"],
};

const STOP_WORDS = new Set([
  "the", "and", "what", "how", "why", "when", "where", "who", "which", "with",
  "from", "into", "that", "this", "these", "those", "does", "done", "will",
  "can", "could", "should", "would", "about", "between", "difference", "their",
  "there", "then", "than", "for", "are", "was", "were", "been", "being", "have",
  "has", "had", "out", "over", "under", "again", "further", "each", "other"
]);

function stemWord(word: string): string {
  if (word.length <= 3) return word;
  return word
    .toLowerCase()
    .replace(/(ing|tion|tions|ed|es|s|ly|ment)$/i, "");
}

function tokenize(text: string): string[] {
  const words = text
    .toLowerCase()
    .replace(/[^\w\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));

  const tokenSet = new Set<string>();

  words.forEach((w) => {
    tokenSet.add(w);
    const stemmed = stemWord(w);
    if (stemmed.length > 2) tokenSet.add(stemmed);

    // Expand with synonyms for both raw and stemmed forms
    const synList = SYNONYM_MAP[w] || SYNONYM_MAP[stemmed];
    if (synList) {
      synList.forEach((syn) => {
        syn.split(/\s+/).forEach((sw) => {
          if (sw.length > 2 && !STOP_WORDS.has(sw)) {
            tokenSet.add(sw);
            tokenSet.add(stemWord(sw));
          }
        });
      });
    }
  });

  return Array.from(tokenSet);
}

function chunkMarkdown(module: TrainingModule): Chunk[] {
  const chunks: Chunk[] = [];
  const lines = module.content.split("\n");

  let currentSection = module.title;
  let currentLines: string[] = [];

  const flushChunk = () => {
    if (currentLines.length === 0) return;
    const content = currentLines.join("\n").trim();
    if (content.length > 20) {
      chunks.push({
        id: `${module.slug}-${chunks.length}`,
        moduleTitle: module.title,
        moduleSlug: module.slug,
        category: module.category,
        sectionTitle: currentSection,
        content,
        fullModuleContent: module.content,
        tokens: tokenize(`${module.title} ${module.category} ${currentSection} ${content}`),
      });
    }
    currentLines = [];
  };

  for (const line of lines) {
    // Break on significant section headers (#, ##, ===, ---)
    if (
      line.startsWith("#") ||
      line.startsWith("##") ||
      line.startsWith("###") ||
      /^=+$|^--+$/.test(line.trim())
    ) {
      flushChunk();
      if (line.startsWith("#")) {
        currentSection = line.replace(/^#+\s*/, "").trim();
      }
    } else {
      currentLines.push(line);
      // Keep entire procedures intact (up to 3000 chars)
      if (currentLines.join("\n").length > 3000) {
        flushChunk();
      }
    }
  }

  flushChunk();

  // Also include a full module overview chunk
  chunks.push({
    id: `${module.slug}-full`,
    moduleTitle: module.title,
    moduleSlug: module.slug,
    category: module.category,
    sectionTitle: "Full SOP Guide",
    content: module.content,
    fullModuleContent: module.content,
    tokens: tokenize(`${module.title} ${module.category} ${module.content}`),
  });

  return chunks;
}

export function buildVectorStore(): Chunk[] {
  if (cachedChunks) return cachedChunks;

  const modules = getAllModules();
  const allChunks: Chunk[] = [];

  for (const mod of modules) {
    const modChunks = chunkMarkdown(mod);
    allChunks.push(...modChunks);
  }

  cachedChunks = allChunks;
  return allChunks;
}

export function searchVectorStore(
  query: string,
  topK: number = 6
): { chunk: Chunk; score: number }[] {
  const store = buildVectorStore();
  const cleanQuery = query.toLowerCase().trim();
  const queryTokens = tokenize(query);

  if (queryTokens.length === 0) {
    return store.slice(0, topK).map((chunk) => ({ chunk, score: 1 }));
  }

  const scores = store.map((chunk) => {
    let score = 0;
    const chunkTokensSet = new Set(chunk.tokens);
    const chunkLower = chunk.content.toLowerCase();
    const titleLower = chunk.moduleTitle.toLowerCase();
    const sectionLower = chunk.sectionTitle.toLowerCase();
    const categoryLower = chunk.category.toLowerCase();

    // Exact full query substring matching (huge boost)
    if (titleLower.includes(cleanQuery)) {
      score += 30;
    }
    if (sectionLower.includes(cleanQuery)) {
      score += 20;
    }
    if (chunkLower.includes(cleanQuery)) {
      score += 15;
    }

    queryTokens.forEach((qt) => {
      // Exact token match in tokens list
      if (chunkTokensSet.has(qt)) {
        score += 4;
      }

      // Title & section bonuses
      if (titleLower.includes(qt)) {
        score += 8;
      }
      if (sectionLower.includes(qt)) {
        score += 6;
      }
      if (categoryLower.includes(qt)) {
        score += 3;
      }

      // Procedure step bonus (if section contains numbers or UI paths)
      if (chunkLower.includes("1.") || chunkLower.includes("step") || chunkLower.includes("navigate to")) {
        score += 2;
      }
    });

    return { chunk, score };
  });

  // Deduplicate results by moduleSlug, keeping highest scored chunk per module
  const seenModules = new Set<string>();
  const results: { chunk: Chunk; score: number }[] = [];

  const sorted = scores.filter((s) => s.score > 0).sort((a, b) => b.score - a.score);

  for (const item of sorted) {
    if (!seenModules.has(item.chunk.moduleSlug)) {
      seenModules.add(item.chunk.moduleSlug);
      results.push(item);
      if (results.length >= topK) break;
    }
  }

  return results;
}


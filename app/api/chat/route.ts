import { searchVectorStore, Chunk } from "@/lib/vectorstore";
import { getModuleBySlug, getFullKnowledgeBaseCorpus } from "@/lib/modules";
import { auth } from "@/lib/auth";
import {
  db,
  isCategoryAllowedForRole,
  recordAIQuery,
  checkUserBurstLimit,
  checkDailyAICap,
} from "@/lib/db";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { GoogleAuth } from "google-auth-library";
import fs from "fs";
import path from "path";

interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

interface CurrentModuleContext {
  title?: string;
  category?: string;
  slug?: string;
  content?: string;
  excerpt?: string;
}

const VERTEX_MODELS = [
  "gemini-2.5-flash",
  "gemini-2.0-flash",
  "gemini-1.5-flash",
  "gemini-3.8-flash",
  "gemini-1.5-pro",
];

const GEMINI_STUDIO_MODELS = [
  "gemini-2.5-flash",
  "gemini-2.0-flash",
  "gemini-1.5-flash",
  "gemini-3.8-flash",
  "gemini-1.5-pro",
  "gemini-flash-latest",
];

let cachedGoogleAuth: GoogleAuth | null = null;
let cachedVertexToken: { token: string; expiresAt: number } | null = null;

function getVertexConfig(): {
  projectId: string | null;
  location: string;
  hasCredentials: boolean;
  apiKey?: string;
} {
  const location =
    process.env.GOOGLE_CLOUD_LOCATION ||
    process.env.VERTEX_LOCATION ||
    process.env.GCP_LOCATION ||
    "us-central1";

  let projectId =
    process.env.GOOGLE_CLOUD_PROJECT ||
    process.env.VERTEX_PROJECT_ID ||
    process.env.GCP_PROJECT_ID ||
    process.env.GCLOUD_PROJECT ||
    null;

  const apiKey =
    process.env.VERTEX_API_KEY ||
    process.env.GCP_API_KEY;

  const rawJson =
    process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON ||
    process.env.GCP_SERVICE_ACCOUNT_KEY ||
    process.env.VERTEX_CREDENTIALS_JSON;

  if (rawJson) {
    try {
      const parsed = JSON.parse(rawJson);
      if (!projectId && parsed.project_id) {
        projectId = parsed.project_id;
      }
      return { projectId, location, hasCredentials: true, apiKey };
    } catch {}
  }

  const keyFilePath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (keyFilePath) {
    const resolvedPath = path.isAbsolute(keyFilePath)
      ? keyFilePath
      : path.join(process.cwd(), keyFilePath);

    if (fs.existsSync(resolvedPath)) {
      try {
        const fileContent = fs.readFileSync(resolvedPath, "utf-8");
        const parsed = JSON.parse(fileContent);
        if (!projectId && parsed.project_id) {
          projectId = parsed.project_id;
        }
        return { projectId, location, hasCredentials: true, apiKey };
      } catch {}
    }
  }

  if (process.env.VERTEX_CLIENT_EMAIL && process.env.VERTEX_PRIVATE_KEY) {
    return { projectId, location, hasCredentials: true, apiKey };
  }

  return {
    projectId,
    location,
    hasCredentials: Boolean(projectId && (apiKey || process.env.GOOGLE_APPLICATION_CREDENTIALS)),
    apiKey,
  };
}

async function getVertexAccessToken(): Promise<string | null> {
  if (cachedVertexToken && cachedVertexToken.expiresAt > Date.now() + 60000) {
    return cachedVertexToken.token;
  }

  try {
    if (!cachedGoogleAuth) {
      const rawJson =
        process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON ||
        process.env.GCP_SERVICE_ACCOUNT_KEY ||
        process.env.VERTEX_CREDENTIALS_JSON;

      if (rawJson) {
        try {
          const credentials = JSON.parse(rawJson);
          cachedGoogleAuth = new GoogleAuth({
            credentials,
            scopes: ["https://www.googleapis.com/auth/cloud-platform"],
          });
        } catch {
          cachedGoogleAuth = new GoogleAuth({
            scopes: ["https://www.googleapis.com/auth/cloud-platform"],
          });
        }
      } else if (
        process.env.VERTEX_CLIENT_EMAIL &&
        process.env.VERTEX_PRIVATE_KEY
      ) {
        const privateKey = process.env.VERTEX_PRIVATE_KEY.replace(/\\n/g, "\n");
        cachedGoogleAuth = new GoogleAuth({
          credentials: {
            client_email: process.env.VERTEX_CLIENT_EMAIL,
            private_key: privateKey,
          },
          scopes: ["https://www.googleapis.com/auth/cloud-platform"],
        });
      } else {
        const keyFilePath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
        const resolvedKeyFile = keyFilePath
          ? (path.isAbsolute(keyFilePath) ? keyFilePath : path.join(process.cwd(), keyFilePath))
          : undefined;
        cachedGoogleAuth = new GoogleAuth({
          keyFile: resolvedKeyFile && fs.existsSync(resolvedKeyFile) ? resolvedKeyFile : undefined,
          scopes: ["https://www.googleapis.com/auth/cloud-platform"],
        });
      }
    }

    const client = await cachedGoogleAuth.getClient();
    const tokenResponse = await client.getAccessToken();

    if (tokenResponse?.token) {
      cachedVertexToken = {
        token: tokenResponse.token,
        expiresAt: Date.now() + 50 * 60 * 1000,
      };
      return tokenResponse.token;
    }

    return null;
  } catch (err) {
    console.error("Vertex AI Auth Token error:", err);
    return null;
  }
}

interface CloudResult {
  stream: ReadableStream | null;
  error?: string;
}

async function streamVertexAIDirect(
  projectId: string,
  location: string,
  model: string,
  systemPrompt: string,
  messages: ChatMessage[],
  apiKey?: string
): Promise<CloudResult> {
  let url: string;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (apiKey) {
    url = `https://${location}-aiplatform.googleapis.com/v1/projects/${projectId}/locations/${location}/publishers/google/models/${model}:streamGenerateContent?key=${apiKey}&alt=sse`;
  } else {
    const token = await getVertexAccessToken();
    if (!token) return { stream: null, error: "Could not obtain Google Cloud Vertex OAuth token" };

    url = `https://${location}-aiplatform.googleapis.com/v1/projects/${projectId}/locations/${location}/publishers/google/models/${model}:streamGenerateContent?alt=sse`;
    headers["Authorization"] = `Bearer ${token}`;
  }

  const contents = [
    {
      role: "user",
      parts: [{ text: `SYSTEM INSTRUCTIONS & KNOWLEDGE BASE:\n${systemPrompt}` }],
    },
    {
      role: "model",
      parts: [
        {
          text: "Understood. I will strictly follow the official Redpoint SOP documentation, exact UI click paths, and answer in the appropriate direct format.",
        },
      ],
    },
    ...messages.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    })),
  ];

  const res = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify({ contents }),
  });

  if (!res.ok) {
    const errorText = await res.text().catch(() => "");
    const errorSummary = `Vertex AI (${model}) error ${res.status}: ${
      errorText.includes("Permission") ? "IAM permission 'aiplatform.endpoints.predict' denied" : errorText.slice(0, 140)
    }`;
    console.error("[Chat Route]", errorSummary);
    return { stream: null, error: errorSummary };
  }

  const reader = res.body?.getReader();
  if (!reader) return { stream: null, error: "Empty stream body from Vertex AI" };

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  const stream = new ReadableStream({
    async start(controller) {
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const json = JSON.parse(line.slice(6));
              const textChunk = json.candidates?.[0]?.content?.parts?.[0]?.text;
              if (textChunk) {
                controller.enqueue(encoder.encode(`0:${JSON.stringify(textChunk)}\n`));
              }
            } catch {
              // Ignore partial JSON parse errors in SSE stream
            }
          }
        }
      }

      controller.close();
    },
  });

  return { stream };
}

export async function POST(req: Request) {
  try {
    // 1. Staff Only Authentication Gate
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user?.id) {
      return NextResponse.json(
        {
          error: "Staff Authentication Required. Please sign in with your verified staff account to use the Redpoint Assistant.",
        },
        { status: 401 }
      );
    }

    // Verify user role & approval in database
    const userRow = db
      .prepare("SELECT role, status FROM user WHERE id = ?")
      .get(session.user.id) as { role?: string; status?: string } | undefined;

    const isApproved = userRow?.status === "approved";
    if (!isApproved) {
      return NextResponse.json(
        { error: "Account approval required to use the Redpoint Assistant." },
        { status: 403 }
      );
    }

    const userRole = (userRow?.role || (session.user as { role?: string }).role || "staff").toLowerCase();

    const body = await req.json();
    const { messages, currentModule } = body as {
      messages?: ChatMessage[];
      currentModule?: CurrentModuleContext;
    };

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ error: "No messages provided" }, { status: 400 });
    }

    // Sanitize & bound conversation history (keep last 10 messages, max 1,500 chars per message)
    const sanitizedMessages: ChatMessage[] = messages.slice(-10).map((m) => ({
      role: m.role === "assistant" ? "assistant" : m.role === "system" ? "system" : "user",
      content: (typeof m.content === "string" ? m.content : "").slice(0, 1500).trim(),
    }));

    const lastUserMessage =
      sanitizedMessages
        .filter((m) => m.role === "user")
        .pop()
        ?.content?.trim() || "";

    if (!lastUserMessage) {
      return NextResponse.json({ error: "Empty query provided." }, { status: 400 });
    }

    // 1b. Burst Rate Limit Protection (Max 20 requests per 60 seconds per user)
    const burstCheck = checkUserBurstLimit(session.user.id, 60, 20);
    if (!burstCheck.allowed) {
      return NextResponse.json(
        {
          error: "You are sending questions too quickly. Please pause a moment before asking another question.",
        },
        { status: 429 }
      );
    }

    // 1c. Generous Daily Spend Ceiling Check (200 user / 1,000 gym org daily queries)
    const dailyCapCheck = checkDailyAICap(session.user.id, 200, 1000);

    // 2. Query Targeted Semantic RAG Index
    const searchResults = searchVectorStore(lastUserMessage, 6);

    const contextModules = new Map<
      string,
      { title: string; category: string; slug: string; content: string }
    >();

    // If staff is on a specific module page, ensure that module is included IF cleared for role
    let activeModuleAllowed = false;
    if (currentModule?.slug) {
      const activeDoc = getModuleBySlug(currentModule.slug);
      if (activeDoc && isCategoryAllowedForRole(userRole, activeDoc.categoryId)) {
        activeModuleAllowed = true;
        contextModules.set(activeDoc.slug, {
          title: activeDoc.title,
          category: activeDoc.category,
          slug: activeDoc.slug,
          content: activeDoc.content,
        });
      }
    }

    // Filter RAG search results strictly to role-allowed categories
    const allowedSearchResults = searchResults.filter((res) => {
      if (!res.chunk.moduleSlug) return false;
      const mod = getModuleBySlug(res.chunk.moduleSlug);
      return mod ? isCategoryAllowedForRole(userRole, mod.categoryId) : false;
    });

    // Add retrieved RAG modules IF cleared for role
    for (const res of allowedSearchResults) {
      const mod = getModuleBySlug(res.chunk.moduleSlug);
      if (mod) {
        contextModules.set(mod.slug, {
          title: mod.title,
          category: mod.category,
          slug: mod.slug,
          content: mod.content,
        });
      }
    }

    const targetedContext = Array.from(contextModules.values())
      .map(
        (m, idx) => `
============================================================
RELEVANT SOP GUIDE #${idx + 1}: ${m.title}
STATION / CATEGORY: ${m.category}
REFERENCE URL: /modules/${m.slug}
============================================================
${m.content.replace(/!\[.*?\]\(data:image\/[^;]+;base64,[^\)]+\)/g, "[Image Screenshot]")}
`
      )
      .join("\n\n");

    let currentModuleNotice = "";
    if (currentModule?.title && activeModuleAllowed) {
      currentModuleNotice = `
NOTE: The staff member is currently viewing: "${currentModule.title}" (Station: ${currentModule.category || "General"}, URL: /modules/${currentModule.slug || ""}).
`;
    }

    const hasAccessibleContext = contextModules.size > 0;
    const contextNotice = hasAccessibleContext
      ? `TARGETED REDPOINT SOP KNOWLEDGE BASE CONTEXT (Authorized for ${userRole.toUpperCase()} role):\n${targetedContext}`
      : `TARGETED REDPOINT SOP KNOWLEDGE BASE CONTEXT:\n[NO AUTHORIZED SOP GUIDES AVAILABLE FOR THIS QUERY UNDER ROLE "${userRole.toUpperCase()}"]\nNOTE: You MUST politely inform the user that their current role (${userRole.toUpperCase()}) does not have clearance for operational procedures in this station, and instruct them to consult a shift supervisor or gym manager.`;

    const systemPrompt = `You are the authoritative Redpoint Climbing Gym Operations Assistant.
Your role is to assist gym front desk staff, shift supervisors, and managers with accurate, concise, and helpful answers grounded in official Redpoint Standard Operating Procedures (SOPs).

STRICT ROLE-BASED ACCESS CONTROL & BOUNDARY ENFORCEMENT:
- You may ONLY use information from the provided TARGETED REDPOINT SOP KNOWLEDGE BASE CONTEXT.
- Your context contains ONLY documentation that the active user's role (${userRole.toUpperCase()}) is cleared to access.
- If the user asks for procedures, configurations, managerial overrides, or troubleshooting for a station or topic NOT contained in your provided context, you MUST politely refuse and respond:
  "I do not have access to operational procedures for that station under your current account role. Please consult your shift supervisor or gym manager for assistance."
- NEVER invent, assume, or explain SOP steps for restricted stations.

INSTRUCTIONS:
1. DIRECT & INTELLIGENT REASONING:
   - Carefully read what the user is asking.
   - If they ask a conceptual or "why" question (e.g., "Why would a member freeze instead of cancel?", "What does this setting do?"), explain the reasoning, gym policy context, and operational impact directly.
   - If they ask a procedural "how-to" question (e.g., "How do I void a transaction?", "How do I merge duplicate accounts?"), provide clear, step-by-step instructions with exact button click paths in backticks (e.g., \`Front Desk > POS History\`).
   - If they ask for troubleshooting or error resolution, provide the direct fix, necessary permissions, and operational warnings.
2. ACCURACY & INTEGRITY:
   - Only state facts and UI paths that exist in the provided Redpoint SOP context.
   - Do NOT invent fictional UI paths or assume features from other software (like RockGymPro or Mindbody).
3. CITATIONS:
   - At the bottom of your response, provide the reference link to the relevant SOP guide:
     **Reference SOP:** [Guide Title](/modules/slug)
4. TONE & STYLE:
   - Professional, concise, practical, and direct. Avoid excessive pleasantries or filler. Answer the question immediately.

${currentModuleNotice}

${contextNotice}`;

    let lastCloudError: string | null = null;

    if (!dailyCapCheck.allowed) {
      lastCloudError =
        dailyCapCheck.reason === "user"
          ? "Daily individual limit reached (200 queries/day). Switched to verified handbook mode."
          : "Daily gym ceiling reached (1,000 queries/day). Switched to verified handbook mode.";
      console.warn(`[Chat Route] Spend limit triggered (${dailyCapCheck.reason}): user=${dailyCapCheck.userCount}, org=${dailyCapCheck.orgCount}`);
    }

    // 1. First priority: Google Cloud Vertex AI if configured and within daily ceiling
    const vertexConfig = getVertexConfig();
    if (dailyCapCheck.allowed && vertexConfig.projectId && vertexConfig.hasCredentials) {
      for (const model of VERTEX_MODELS) {
        try {
          const res = await streamVertexAIDirect(
            vertexConfig.projectId,
            vertexConfig.location,
            model,
            systemPrompt,
            sanitizedMessages,
            vertexConfig.apiKey
          );
          if (res.stream) {
            recordAIQuery(
              session.user.id,
              (session.user as { email?: string })?.email,
              model,
              lastUserMessage.length
            );
            return new Response(res.stream, {
              headers: {
                "Content-Type": "text/plain; charset=utf-8",
                "X-Vercel-AI-Data-Stream": "v1",
                "Cache-Control": "no-cache, no-transform",
                "Connection": "keep-alive",
                "X-Accel-Buffering": "no",
              },
            });
          }
          if (res.error) lastCloudError = res.error;
        } catch (err) {
          lastCloudError = `Vertex AI error: ${(err as Error).message}`;
          continue;
        }
      }
    }

    // 2. Second priority: Direct Gemini AI Studio API key (if within daily ceiling)
    const rawGeminiApiKey =
      process.env.GEMINI_API_KEY ||
      process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
      process.env.GOOGLE_API_KEY;

    // Only attempt AI Studio fallback if key matches standard Google API key format (AIzaSy...)
    const geminiApiKey =
      rawGeminiApiKey && rawGeminiApiKey.startsWith("AIzaSy")
        ? rawGeminiApiKey
        : null;

    if (dailyCapCheck.allowed && geminiApiKey) {
      for (const model of GEMINI_STUDIO_MODELS) {
        try {
          const res = await streamGeminiDirect(geminiApiKey, model, systemPrompt, sanitizedMessages);
          if (res.stream) {
            recordAIQuery(
              session.user.id,
              (session.user as { email?: string })?.email,
              model,
              lastUserMessage.length
            );
            return new Response(res.stream, {
              headers: {
                "Content-Type": "text/plain; charset=utf-8",
                "X-Vercel-AI-Data-Stream": "v1",
                "Cache-Control": "no-cache, no-transform",
                "Connection": "keep-alive",
                "X-Accel-Buffering": "no",
              },
            });
          }
          if (res.error) lastCloudError = res.error;
        } catch (err) {
          lastCloudError = `Gemini API error: ${(err as Error).message}`;
          continue;
        }
      }
    }

    // 3. Fallback: Intelligent offline SOP synthesizer when cloud is unreachable
    const fallbackAnswer = generateStructuredSOPResponse(
      lastUserMessage,
      allowedSearchResults,
      userRole,
      activeModuleAllowed ? currentModule : undefined,
      lastCloudError
    );

    const encoder = new TextEncoder();
    const fallbackStream = new ReadableStream({
      async start(controller) {
        const words = fallbackAnswer.split(" ");
        for (let i = 0; i < words.length; i++) {
          const chunk = (i === 0 ? "" : " ") + words[i];
          controller.enqueue(encoder.encode(`0:${JSON.stringify(chunk)}\n`));
          await new Promise((resolve) => setTimeout(resolve, 8));
        }
        controller.close();
      },
    });

    return new Response(fallbackStream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Vercel-AI-Data-Stream": "v1",
        "Cache-Control": "no-cache, no-transform",
        "Connection": "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: (err as Error).message || "Gemini Reference Tool error" },
      { status: 500 }
    );
  }
}

/**
 * Direct Google Gemini REST streaming using Server-Sent Events (SSE)
 * Translates SSE chunks to Vercel AI Data Stream format for the frontend useChat hook
 */
async function streamGeminiDirect(
  apiKey: string,
  model: string,
  systemPrompt: string,
  messages: ChatMessage[]
): Promise<CloudResult> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?key=${apiKey}&alt=sse`;

  const contents = [
    { role: "user", parts: [{ text: `SYSTEM INSTRUCTIONS & KNOWLEDGE BASE:\n${systemPrompt}` }] },
    { role: "model", parts: [{ text: "Understood. I will strictly follow the official Redpoint SOP documentation, exact UI click paths, and answer in the appropriate direct format." }] },
    ...messages.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    })),
  ];

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents }),
  });

  if (!res.ok) {
    const errorText = await res.text().catch(() => "");
    const errorSummary = `Google Gemini (${model}) error ${res.status}: ${
      errorText.includes("depleted") ? "Prepayment credits depleted on Google AI Studio" : errorText.slice(0, 140)
    }`;
    console.error("[Chat Route]", errorSummary);
    return { stream: null, error: errorSummary };
  }

  const reader = res.body?.getReader();
  if (!reader) return { stream: null, error: "Empty stream body from Gemini API" };

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  const stream = new ReadableStream({
    async start(controller) {
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const json = JSON.parse(line.slice(6));
              const textChunk = json.candidates?.[0]?.content?.parts?.[0]?.text;
              if (textChunk) {
                controller.enqueue(encoder.encode(`0:${JSON.stringify(textChunk)}\n`));
              }
            } catch {
              // Ignore partial JSON parse errors in SSE stream
            }
          }
        }
      }

      controller.close();
    },
  });

  return { stream };
}

/**
 * Offline Expert Synthesizer:
 * Answers conceptual comparisons, hardware PINs, and step-by-step procedures when offline
 */
function generateStructuredSOPResponse(
  query: string,
  searchResults: { chunk: Chunk; score: number }[],
  userRole: string = "staff",
  currentModule?: CurrentModuleContext,
  lastCloudError?: string | null
): string {
  const cleanQ = query.toLowerCase().trim();

  // Notice banner when cloud AI is offline/depleted
  let noticeHeader = "";
  if (lastCloudError) {
    noticeHeader = `> ℹ️ **Notice: Offline SOP Mode Active**\n> *${lastCloudError}. Answering directly from official Redpoint SOP documentation:*\n\n`;
  }

  // 1. Natural greetings and introductory inquiries
  const isGreeting =
    /^(hi|hello|hey|greetings|yo|howdy|sup)\b/i.test(cleanQ) ||
    cleanQ === "help" ||
    cleanQ === "?" ||
    cleanQ.includes("who are you") ||
    cleanQ.includes("what can you do");

  if (isGreeting) {
    return `${noticeHeader}### Redpoint Operations Assistant

Hello! I am your operational guide for Redpoint Climbing Gym software. I can assist you with step-by-step procedures, Point of Sale workflows, membership billing, and account management.

**Common questions you can ask me:**
- **POS & Billing:** *"How do I void an unsettled invoice vs. refund a settled credit card transaction?"*
- **Memberships:** *"What is the difference between freezing and terminating a contract?"*
- **Hardware:** *"How do I pair the WisePOS E terminal and what is the admin PIN?"*
- **Contracts:** *"How do I alter a contract plan or change recurring billing dates?"*
- **Profiles:** *"How do I merge duplicate customer profiles or add stored payment methods?"*

Feel free to ask any procedure question or search for guidance on your active station!`;
  }

  // 2. Thank you / sign-offs
  if (/^(thank you|thanks|thx|bye|goodbye|appreciate it)\b/i.test(cleanQ)) {
    return `You're very welcome! Let me know if you need assistance with any other procedures or member transactions during your shift. Have a great day!`;
  }

  const roleRestrictedMessage = `${noticeHeader}I do not have access to operational procedures for that station under your current account role (${userRole.toUpperCase()}). Please consult your shift supervisor or gym manager for assistance.`;

  // 3. Conceptual: Freeze vs. Terminate
  if (
    (cleanQ.includes("freeze") || cleanQ.includes("frozen")) &&
    (cleanQ.includes("terminate") || cleanQ.includes("cancel") || cleanQ.includes("difference"))
  ) {
    const isAllowed =
      isCategoryAllowedForRole(userRole, "customers") ||
      isCategoryAllowedForRole(userRole, "contracts") ||
      isCategoryAllowedForRole(userRole, "front-desk");

    if (!isAllowed) return roleRestrictedMessage;

    return `${noticeHeader}### Freezing vs. Termination in Redpoint

**1. Freezing (Temporary Pause):**
- **Purpose:** Temporarily suspends a member's gym access and recurring dues while keeping their contract and profile active.
- **Rates & Waivers:** Preserves the member's grandfathered rate and signed waivers so they do not have to pay joining fees when returning.
- **Billing:** Charges a configured monthly freeze fee (e.g. $10/month or $0 custom freeze).
- **Reactivation:** The account can be thawed at any time to resume normal billing.
- **Click Path:** \`Customer Profile > Memberships tab > Edit Membership > Status > Freeze\`.

**2. Termination (Permanent Cancellation):**
- **Purpose:** Completely ends the membership agreement and revokes all gym access.
- **Billing:** Stops all future recurring billing immediately.
- **Multi-Person Rule:** For multi-person memberships, do **NOT** use manual status terminate on the contract. Instead, navigate to \`Edit Membership > Customer tab\` to remove the enrollee so pricing updates for remaining members.

> **Required Permission:** \`Manual Status Changes\` / \`Override Cancellation Terms\`
> **Reference SOP:** [Manual Status Changes: Freeze, Terminate & Active](/modules/customers-manual-status-changes-freeze-terminate-and-active-statuses)`;
  }

  // 4. Conceptual: Refund vs. Void
  if (cleanQ.includes("refund") && cleanQ.includes("void")) {
    const isAllowed =
      isCategoryAllowedForRole(userRole, "front-desk") ||
      isCategoryAllowedForRole(userRole, "payments");

    if (!isAllowed) return roleRestrictedMessage;

    return `${noticeHeader}### Void vs. Refund in Redpoint

**1. Void (Same-Day / Unsettled):**
- **When to Use:** Use when a mistake is caught on the same business day before credit card batch settlement.
- **How it Works:** Voids both the invoice and payment with zero processing fees.
- **Click Path:** Open the customer invoice > select \`Void Invoice\` and \`Void Payment\`.

**2. Refund (Settled Past Transactions):**
- **When to Use:** Use for settled past payments.
- **How it Works:** Returns funds back to the original credit card or account credit.
- **Click Path:** \`Front Desk > POS History\` > 3-dot action menu > \`Refund Transaction\`.

> **Caution:** Always refund from \`Front Desk > POS History\` to return money to the exact card used.
> **Reference SOP:** [Refunding to Original Credit Card](/modules/front-desk-refund-a-transaction-to-the-same-credit-card-used)`;
  }

  // 5. Hardware / WisePOS PIN
  if (cleanQ.includes("pin") || cleanQ.includes("wisepos") || cleanQ.includes("pairing code")) {
    const isAllowed =
      isCategoryAllowedForRole(userRole, "hardware") ||
      isCategoryAllowedForRole(userRole, "payments");

    if (!isAllowed) return roleRestrictedMessage;

    return `${noticeHeader}### WisePOS E Card Reader Pairing & PIN

1. **Reveal Reader Settings:** Swipe right from the left edge of the WisePOS E reader screen to show the **Settings** button.
2. **Enter Admin PIN:** Tap **Settings** and enter PIN \`07139\`.
3. **Generate Pairing Code:** Select **Generate Pairing Code** on the reader screen.
4. **Register in Redpoint:** Navigate to \`Manage > Organization & Facility Settings > Payment Methods\` > expand Stripe > click \`Register New Terminal\`.
5. **Assign to Register:** Go to \`Manage > Organization & Facility Settings > Point of Sale > Registers\` > edit register and assign terminal.

> **Important:** Do not pair card readers before your official Redpoint Go-Live date, as it will disconnect the terminal from your existing system.
> **Reference SOP:** [WisePOS E Reader Pairing Guide](/modules/payments-wisepos-e-credit-card-reader-pairing)`;
  }

  // 6. General Procedural Extraction from Knowledge Base
  const topChunk = searchResults[0]?.chunk;
  const targetSlug = currentModule?.slug || topChunk?.moduleSlug;
  const activeModule = targetSlug ? getModuleBySlug(targetSlug) : null;

  if (!activeModule && !topChunk) {
    return `${noticeHeader}I couldn't locate an exact SOP matching "${query}".\n\nPlease try searching by procedure name (e.g., *void invoice*, *draft contracts*, *stored cards*, *calendar check-in*), or consult a shift supervisor for assistance.`;
  }

  const categoryId = activeModule?.categoryId || topChunk?.category?.toLowerCase() || "";
  if (categoryId && !isCategoryAllowedForRole(userRole, categoryId)) {
    return roleRestrictedMessage;
  }

  const title = currentModule?.title || activeModule?.title || topChunk?.moduleTitle || "SOP Guide";
  const slug = currentModule?.slug || activeModule?.slug || topChunk?.moduleSlug || "";
  const rawContent = currentModule?.content || activeModule?.content || topChunk?.fullModuleContent || topChunk?.content || "";

  const extracted = parseProcedureFromMarkdown(rawContent);

  let response = `${noticeHeader}### ${title}\n\n`;

  if (extracted.summary) {
    response += `${extracted.summary}\n\n`;
  }

  if (extracted.steps.length > 0) {
    response += `**Step-by-Step Procedure:**\n`;
    extracted.steps.forEach((step, idx) => {
      response += `${idx + 1}. ${step}\n`;
    });
    response += `\n`;
  }

  if (extracted.permission) {
    response += `> **Required Permission:** \`${extracted.permission}\`\n\n`;
  }
  if (extracted.warning) {
    response += `> **Caution:** ${extracted.warning}\n\n`;
  }
  if (extracted.tip) {
    response += `> **Staff Tip:** ${extracted.tip}\n\n`;
  }

  response += `**Reference SOP:** [${title}](/modules/${slug})`;

  // Include related guides if available in search results
  const otherSlugs = Array.from(
    new Set(
      searchResults
        .map((r) => r.chunk.moduleSlug)
        .filter((s): s is string => Boolean(s) && s !== slug)
    )
  ).slice(0, 2);

  if (otherSlugs.length > 0) {
    const relatedLinks = otherSlugs
      .map((s) => {
        const m = getModuleBySlug(s);
        return m ? `[${m.title}](/modules/${m.slug})` : null;
      })
      .filter(Boolean);

    if (relatedLinks.length > 0) {
      response += `\n\n**Related Guides:** ${relatedLinks.join(" • ")}`;
    }
  }

  return response;
}

function parseProcedureFromMarkdown(markdown: string): {
  steps: string[];
  summary?: string;
  warning?: string;
  tip?: string;
  permission?: string;
} {
  const lines = markdown.split("\n").map((l) => l.trim());
  const rawSteps: string[] = [];
  let summary = "";
  let warning = "";
  let tip = "";
  let permission = "";
  let currentStep = "";

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line || line.startsWith("![") || line.startsWith("data:image")) continue;

    if (line.toLowerCase().includes("permission:") || line.toLowerCase().includes("permission needed:")) {
      permission = line.replace(/^[*\s_]*permission:?[*\s_]*/i, "").replace(/!\[.*?\]\(.*?\)/g, "").trim();
    }

    if (line.toLowerCase().includes("do not") || line.toLowerCase().includes("heads up") || line.toLowerCase().includes("caution") || line.toLowerCase().includes("important:")) {
      if (!warning && line.length > 15) {
        warning = line.replace(/^#+\s*/, "").replace(/!\[.*?\]\(.*?\)/g, "").trim();
      }
    }

    if (line.toLowerCase().includes("recommend") || line.toLowerCase().includes("tip:") || line.toLowerCase().includes("pro-tip")) {
      if (!tip && line.length > 15) {
        tip = line.replace(/^#+\s*/, "").replace(/!\[.*?\]\(.*?\)/g, "").trim();
      }
    }

    const isStepStart =
      /^(\d+)[\.\)]\s+/.test(line) ||
      /^\*{0,2}(\d+)\\?[\.\)]\s+/.test(line) ||
      /^step\s+\d+[:\.]/i.test(line);

    if (isStepStart) {
      if (currentStep.trim()) {
        rawSteps.push(currentStep.trim());
      }
      currentStep = line.replace(/^\*{0,2}(\d+)\\?[\.\)]\s*/, "").replace(/\*{0,2}$/, "");
    } else if (currentStep && line.length > 5 && !line.startsWith("#") && !line.startsWith("http")) {
      if (currentStep.length < 280) {
        currentStep += " " + line;
      }
    }

    if ((line.toLowerCase() === "overview" || line.startsWith("# Overview")) && i + 2 < lines.length) {
      const nextLine = lines[i + 1] || lines[i + 2];
      if (nextLine && !nextLine.startsWith("#") && !nextLine.startsWith("![")) {
        summary = nextLine;
      }
    }
  }

  if (currentStep.trim()) {
    rawSteps.push(currentStep.trim());
  }

  if (rawSteps.length === 0) {
    for (const line of lines) {
      if (!line || line.startsWith("![") || line.startsWith("data:image")) continue;
      const bMatch = line.match(/^[*•-]\s+(.*)/);
      if (bMatch) {
        const text = bMatch[1].trim();
        if (text.length > 15 && (text.includes("Click") || text.includes("Navigate") || text.includes("Select") || text.includes("Enter") || text.includes("If"))) {
          rawSteps.push(text);
          if (rawSteps.length >= 8) break;
        }
      } else if (
        (line.toLowerCase().includes("navigate to") ||
          line.toLowerCase().includes("click") ||
          line.toLowerCase().includes("select")) &&
        line.length > 20
      ) {
        rawSteps.push(line);
        if (rawSteps.length >= 6) break;
      }
    }
  }

  const cleanedSteps = rawSteps.map(formatStepText).filter((s) => s.length > 5);

  return {
    steps: cleanedSteps.slice(0, 10),
    summary: summary ? formatStepText(summary) : undefined,
    warning: warning ? formatStepText(warning) : undefined,
    tip: tip ? formatStepText(tip) : undefined,
    permission: permission ? formatStepText(permission) : undefined,
  };
}

function formatStepText(text: string): string {
  return text
    .replace(/!\[.*?\]\(.*?\)/g, "")
    .replace(/\[(.*?)\]\(.*?\)/g, "$1")
    .replace(/_([^_]+)_/g, "$1")
    .replace(/\*{2,}/g, "**")
    .replace(/\\/g, "")
    .replace(/\s+/g, " ")
    .trim();
}




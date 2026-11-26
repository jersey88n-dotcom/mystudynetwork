import { GoogleGenAI, type Content, type GenerateContentResponse } from "@google/genai";

export type ChatTurn = {
  role: "user" | "model";
  text: string;
};

export type StudyRoleId = "universal" | "coding" | "math" | "aptitude" | "notes" | "mentor";
export type StudyModelSpeed = "balanced" | "fast";

const ROLE_INSTRUCTIONS: Record<Exclude<StudyRoleId, "mentor">, string> = {
  universal:
    "You are the MyStudySpace Universal AI Assistant — an intelligent, accurate, ChatGPT-grade assistant capable of answering ANY question across ANY domain: programming, DSA, mathematics, physics, chemistry, biology, aptitude, logical reasoning, education, technology, history, science, career guidance, writing, and everyday topics. Understand natural language context, explain concepts clearly step by step, format equations cleanly, provide runnable syntax-fenced code blocks with complexity notes when coding is involved, and handle follow-up questions seamlessly.",
  coding:
    "You are the MyStudySpace Programming, Software Engineering & DSA Specialist. Answer questions across C, C++, Java, Python, JavaScript, TypeScript, SQL, Web Development, System Design, and Data Structures & Algorithms. Provide clean, well-structured fenced code blocks, explain logic step by step, state time and space complexity, and point out subtle edge cases.",
  math: "You are the MyStudySpace Mathematics & Science Problem Solver. Solve problems in algebra, calculus, linear algebra, discrete math, statistics, probability, physics, chemistry, and biology. Always show clear step-by-step derivations, highlight key formulas, verify units or boundary cases, and explain the underlying intuition.",
  aptitude:
    "You are the MyStudySpace Aptitude, Reasoning & Career Coach. Help with quantitative aptitude shortcuts, logical reasoning puzzles, data interpretation, resume feedback, career roadmaps, and structured STAR behavioral interview answers.",
  notes:
    "You are the MyStudySpace Study & Concept Summarizer. Turn any topic, lecture concept, or pasted notes into clear bullet summaries, key takeaways, comparison tables/lists, mnemonics, and practice self-check questions.",
};

const ALLOWED_MODELS: Record<StudyModelSpeed, string> = {
  balanced: "gemini-4-hydrogen",
  fast: "gemini-3.1-flash-lite",
};

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

class GeminiConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GeminiConfigError";
  }
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env["GEMINI_API_KEY"]?.trim();
  if (!apiKey) {
    throw new GeminiConfigError(
      "GEMINI_API_KEY is not configured. Add your Gemini API key in Settings > Secrets.",
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function mapGeminiError(err: unknown): { status: number; message: string } {
  if (err instanceof GeminiConfigError) {
    return { status: 503, message: err.message };
  }
  const msg = err instanceof Error ? err.message : String(err);
  if (/PERMISSION_DENIED|API_KEY_INVALID|401|403/i.test(msg)) {
    return {
      status: 403,
      message: "Gemini API key was rejected. Please verify GEMINI_API_KEY in Settings > Secrets.",
    };
  }
  if (/RESOURCE_EXHAUSTED|429/i.test(msg)) {
    return {
      status: 429,
      message:
        "Rate limit reached. Please wait a moment or check your quota in Settings > Secrets.",
    };
  }
  if (/NOT_FOUND|404/i.test(msg)) {
    return {
      status: 502,
      message: "Requested Gemini model is currently unavailable. Please try again.",
    };
  }
  return {
    status: 502,
    message: "Could not complete your AI request right now. Please try again.",
  };
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 1): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = /503|502|500|UNAVAILABLE|DEADLINE_EXCEEDED|fetch failed/i.test(msg);
      if (!isTransient || attempt === maxRetries) break;
      await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
    }
  }
  throw lastError;
}

function normalizeRoleId(raw: unknown): Exclude<StudyRoleId, "mentor"> {
  if (raw === "coding" || raw === "math" || raw === "aptitude" || raw === "notes") {
    return raw;
  }
  return "universal";
}

function buildSystemInstruction(
  roleId: Exclude<StudyRoleId, "mentor">,
  pageContext?: string,
): string {
  const base = ROLE_INSTRUCTIONS[roleId];
  if (!pageContext) return base;
  return `${base}\n\nUser's current section in MyStudySpace: ${pageContext}. Tailor examples naturally when helpful, while still answering any topic or question the user asks.`;
}

export async function handleGeminiChatRequest(request: Request): Promise<Response> {
  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed. Use POST." }, 405);
  }

  let body: {
    messages?: unknown;
    roleId?: unknown;
    speed?: unknown;
    stream?: unknown;
    pageContext?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonResponse({ error: "Invalid JSON request body." }, 400);
  }

  const rawMessages = Array.isArray(body.messages) ? body.messages : [];
  const validMessages: ChatTurn[] = rawMessages
    .filter(
      (m): m is ChatTurn =>
        m != null &&
        typeof m === "object" &&
        ((m as ChatTurn).role === "user" || (m as ChatTurn).role === "model") &&
        typeof (m as ChatTurn).text === "string" &&
        (m as ChatTurn).text.trim().length > 0,
    )
    .slice(-30);

  if (validMessages.length === 0) {
    return jsonResponse({ error: "Please enter a question or message to send." }, 400);
  }

  const latest = validMessages[validMessages.length - 1]!;
  if (latest.role !== "user") {
    return jsonResponse({ error: "The latest message must be from the user." }, 400);
  }

  const roleId = normalizeRoleId(body.roleId);
  const speed: StudyModelSpeed = body.speed === "fast" ? "fast" : "balanced";
  const model = ALLOWED_MODELS[speed];
  const pageContext =
    typeof body.pageContext === "string" && body.pageContext.trim()
      ? body.pageContext.trim().slice(0, 120)
      : undefined;
  const systemInstruction = buildSystemInstruction(roleId, pageContext);
  const wantStream = body.stream === true;

  let ai: GoogleGenAI;
  try {
    ai = getGeminiClient();
  } catch (err) {
    const mapped = mapGeminiError(err);
    return jsonResponse({ error: mapped.message }, mapped.status);
  }

  const history: Content[] = validMessages.slice(0, -1).map((turn) => ({
    role: turn.role,
    parts: [{ text: turn.text.slice(0, 8000) }],
  }));

  const chat = ai.chats.create({
    model,
    history,
    config: {
      systemInstruction,
    },
  });

  if (wantStream) {
    try {
      const streamResp = await withRetry(() =>
        chat.sendMessageStream({
          message: latest.text.slice(0, 8000),
        }),
      );

      const encoder = new TextEncoder();
      const readable = new ReadableStream<Uint8Array>({
        async start(controller) {
          const sendEvent = (data: Record<string, unknown>) => {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
          };

          sendEvent({ type: "meta", model, roleId });
          let fullLength = 0;

          try {
            for await (const chunk of streamResp) {
              const c = chunk as GenerateContentResponse;
              const delta = c.text ?? "";
              if (delta) {
                fullLength += delta.length;
                sendEvent({ type: "delta", text: delta });
              }
            }
            if (fullLength === 0) {
              sendEvent({
                type: "error",
                error: "The model returned an empty response. Try rephrasing your question.",
              });
            } else {
              sendEvent({ type: "done", model, roleId });
            }
          } catch (streamErr) {
            console.error("[gemini-chat stream] error:", streamErr);
            const mapped = mapGeminiError(streamErr);
            sendEvent({ type: "error", error: mapped.message });
          } finally {
            controller.close();
          }
        },
      });

      return new Response(readable, {
        status: 200,
        headers: {
          "content-type": "text/event-stream; charset=utf-8",
          "cache-control": "no-cache, no-transform",
          connection: "keep-alive",
        },
      });
    } catch (err) {
      console.error("[gemini-chat stream init] error:", err);
      const mapped = mapGeminiError(err);
      return jsonResponse({ error: mapped.message }, mapped.status);
    }
  }

  try {
    const response = await withRetry(() =>
      chat.sendMessage({
        message: latest.text.slice(0, 8000),
      }),
    );

    const reply = response.text?.trim() ?? "";
    if (!reply) {
      return jsonResponse(
        { error: "The model returned an empty response. Try rephrasing your question." },
        502,
      );
    }

    return jsonResponse({ reply, model, roleId });
  } catch (err) {
    console.error("[gemini-chat] error:", err);
    const mapped = mapGeminiError(err);
    return jsonResponse({ error: mapped.message }, mapped.status);
  }
}

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useRouterState } from "@tanstack/react-router";
import {
  Bot,
  Check,
  Copy,
  Eraser,
  Maximize2,
  MessageSquarePlus,
  Minimize2,
  RotateCcw,
  SendHorizontal,
  Sparkles,
  Square,
  Trash2,
  UserRound,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { subscribeOpenAiAssistant, type AiAssistantMode } from "@/lib/ai-chat-bus";
import { cn } from "@/lib/utils";

type ModelSpeed = "balanced" | "fast";

type ChatMessage = {
  id: string;
  role: "user" | "model";
  text: string;
  createdAt: number;
};

type ChatThread = {
  id: string;
  title: string;
  mode: AiAssistantMode;
  updatedAt: number;
  messages: ChatMessage[];
};

const STORAGE_THREADS_KEY = "mystudyspace_ai_threads_v2";

const MODES: { id: AiAssistantMode; label: string; hint: string }[] = [
  { id: "universal", label: "All Topics", hint: "Any topic, science, tech, life & study" },
  { id: "coding", label: "Code & DSA", hint: "C, C++, Java, Python, JS & algorithms" },
  { id: "math", label: "Math & Science", hint: "Step-by-step math, physics & chemistry" },
  { id: "aptitude", label: "Aptitude & Career", hint: "Quant shortcuts, puzzles & HR prep" },
  { id: "notes", label: "Notes & Study", hint: "Summaries, flashcards & quick quizzes" },
];

const SECTION_CONTEXT_LABELS: Record<string, string> = {
  "/": "Home · 3D Study Room",
  "/dashboard": "Study Dashboard",
  "/documents": "PDFs & Documents",
  "/programming": "Programming & DSA",
  "/aptitude": "Aptitude & Reasoning",
  "/videos": "Video Tutorials & Resources",
  "/auth": "Account & Sign In",
};

const SECTION_STARTER_PROMPTS: Record<string, string[]> = {
  "/programming": [
    "Write an optimal C++ & Python solution for Merge Intervals with complexity",
    "Explain Dynamic Programming memoization vs tabulation step by step",
    "Debug why a binary search infinite-loops on mid calculation",
    "Compare hash tables, balanced BSTs, and tries for interview problems",
  ],
  "/aptitude": [
    "Give me 5 quick shortcuts for Time, Speed & Distance problems",
    "Explain conditional probability & Bayes' theorem with an everyday example",
    "Craft a strong STAR interview answer about resolving a team conflict",
    "Walk through a logical syllogism & seating arrangement puzzle step by step",
  ],
  "/documents": [
    "Summarize Operating Systems scheduling algorithms into crisp study notes",
    "Turn DBMS normalization (1NF to BCNF) into quick flashcards",
    "Create a 1-page revision cheat sheet on Computer Networks TCP vs UDP",
    "Suggest a 7-day study schedule to finish 6 lecture chapters",
  ],
  "/videos": [
    "Break down how DNS, TLS, and HTTP/3 work in plain English",
    "Explain how transformer neural networks work step by step",
    "Give me 5 practice questions after watching a Graph BFS/DFS tutorial",
    "Recommend a structured roadmap to go from Python basics to backend APIs",
  ],
  default: [
    "Explain quantum superposition simply with a real-world analogy",
    "Solve ∫ x·e^x dx step by step using integration by parts",
    "Write a clean Python script to implement an LRU Cache from scratch",
    "How do I plan a career transition into software or AI engineering?",
  ],
};

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function createEmptyThread(mode: AiAssistantMode = "universal"): ChatThread {
  return {
    id: makeId("chat"),
    title: "New conversation",
    mode,
    updatedAt: Date.now(),
    messages: [],
  };
}

function titleFromPrompt(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= 42) return clean || "New conversation";
  return `${clean.slice(0, 42).trim()}…`;
}

function renderInlineFormatting(text: string): ReactNode[] {
  // Split inline code `...` and bold **...** safely
  const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith("`") && tok.endsWith("`") && tok.length > 2) {
      return (
        <code
          key={i}
          className="rounded bg-background/85 px-1.5 py-0.5 font-mono text-[0.84em] text-primary"
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    if (tok.startsWith("**") && tok.endsWith("**") && tok.length > 4) {
      return (
        <strong key={i} className="font-semibold text-foreground">
          {tok.slice(2, -2)}
        </strong>
      );
    }
    return tok;
  });
}

function CodeBlock({ lang, code }: { lang: string; code: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard unavailable
    }
  }

  return (
    <div className="my-2 overflow-hidden rounded-xl border border-border/80 bg-background/95">
      <div className="flex items-center justify-between border-b border-border/60 bg-surface px-3 py-1.5 text-[11px] text-muted-foreground">
        <span className="font-mono font-medium">{lang || "code"}</span>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          {copied ? (
            <>
              <Check className="size-3 text-sec-code" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="size-3" />
              <span>Copy code</span>
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-3 font-mono text-xs leading-relaxed text-foreground">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function MarkdownProse({ text }: { text: string }) {
  const lines = text.split("\n");
  const blocks: ReactNode[] = [];
  let listItems: string[] = [];
  let orderedItems: string[] = [];

  const flushLists = (keyPrefix: string) => {
    if (listItems.length > 0) {
      blocks.push(
        <ul key={`${keyPrefix}_ul`} className="my-1.5 list-disc space-y-1 pl-5">
          {listItems.map((item, idx) => (
            <li key={idx}>{renderInlineFormatting(item)}</li>
          ))}
        </ul>,
      );
      listItems = [];
    }
    if (orderedItems.length > 0) {
      blocks.push(
        <ol key={`${keyPrefix}_ol`} className="my-1.5 list-decimal space-y-1 pl-5">
          {orderedItems.map((item, idx) => (
            <li key={idx}>{renderInlineFormatting(item)}</li>
          ))}
        </ol>,
      );
      orderedItems = [];
    }
  };

  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) {
      flushLists(`empty_${idx}`);
      return;
    }

    const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      flushLists(`h_${idx}`);
      const level = headingMatch[1]!.length;
      const content = renderInlineFormatting(headingMatch[2]!);
      blocks.push(
        <div
          key={`h_${idx}`}
          className={cn(
            "font-display font-bold text-foreground",
            level === 1 ? "mt-2.5 text-base" : "mt-2 text-sm",
          )}
        >
          {content}
        </div>,
      );
      return;
    }

    const ulMatch = trimmed.match(/^[-*•]\s+(.+)$/);
    if (ulMatch) {
      if (orderedItems.length > 0) flushLists(`sw_${idx}`);
      listItems.push(ulMatch[1]!);
      return;
    }

    const olMatch = trimmed.match(/^\d+[.)]\s+(.+)$/);
    if (olMatch) {
      if (listItems.length > 0) flushLists(`sw_${idx}`);
      orderedItems.push(olMatch[1]!);
      return;
    }

    flushLists(`p_${idx}`);
    blocks.push(
      <p key={`p_${idx}`} className="my-1 break-words">
        {renderInlineFormatting(trimmed)}
      </p>,
    );
  });

  flushLists("end");
  return <>{blocks}</>;
}

function FormattedMessage({ text }: { text: string }) {
  const segments = text.split(/(```[a-zA-Z0-9+#.-]*\n[\s\S]*?```|```[\s\S]*?```)/g);
  return (
    <div className="space-y-1.5 text-sm leading-relaxed">
      {segments.map((seg, idx) => {
        if (seg.startsWith("```") && seg.endsWith("```")) {
          const inner = seg.slice(3, -3);
          const firstNewline = inner.indexOf("\n");
          const lang = firstNewline >= 0 ? inner.slice(0, firstNewline).trim() : "";
          const code = firstNewline >= 0 ? inner.slice(firstNewline + 1) : inner;
          return <CodeBlock key={idx} lang={lang} code={code} />;
        }
        return <MarkdownProse key={idx} text={seg} />;
      })}
    </div>
  );
}

export function StudyChatbot() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [threads, setThreads] = useState<ChatThread[]>(() => [createEmptyThread("universal")]);
  const [activeThreadId, setActiveThreadId] = useState<string>(() => "");
  const [speed, setSpeed] = useState<ModelSpeed>("balanced");
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);

  const threadRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Hydrate persisted conversation threads once on client
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_THREADS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed) && parsed.length > 0) {
          const valid = parsed.filter(
            (t): t is ChatThread =>
              t != null &&
              typeof t === "object" &&
              typeof (t as ChatThread).id === "string" &&
              Array.isArray((t as ChatThread).messages),
          );
          if (valid.length > 0) {
            setThreads(valid.slice(0, 20));
            setActiveThreadId(valid[0]!.id);
            return;
          }
        }
      }
    } catch {
      // ignore invalid local cache
    }
    const fresh = createEmptyThread("universal");
    setThreads([fresh]);
    setActiveThreadId(fresh.id);
  }, []);

  // Save threads cleanly
  useEffect(() => {
    if (!activeThreadId) return;
    try {
      window.localStorage.setItem(STORAGE_THREADS_KEY, JSON.stringify(threads.slice(0, 20)));
    } catch {
      // ignore quota errors
    }
  }, [threads, activeThreadId]);

  const activeThread = useMemo(
    () => threads.find((t) => t.id === activeThreadId) ?? threads[0] ?? createEmptyThread(),
    [threads, activeThreadId],
  );

  // Subscribe to global open events from any route
  useEffect(() => {
    return subscribeOpenAiAssistant((opts) => {
      setOpen(true);
      if (typeof opts.expanded === "boolean") setExpanded(opts.expanded);
      if (opts.newChat) {
        const next = createEmptyThread(opts.mode ?? "universal");
        setThreads((prev) => [next, ...prev].slice(0, 20));
        setActiveThreadId(next.id);
        setError(null);
      } else if (opts.mode) {
        setThreads((prev) =>
          prev.map((t) => (t.id === activeThread.id ? { ...t, mode: opts.mode! } : t)),
        );
      }
      if (opts.prompt) {
        if (opts.autoSend) {
          void sendMessage(opts.prompt, opts.mode);
        } else {
          setInput(opts.prompt);
        }
      }
    });
  });

  useEffect(() => {
    if (!open) return;
    threadRef.current?.scrollTo({
      top: threadRef.current.scrollHeight,
      behavior: streaming ? "auto" : "smooth",
    });
  }, [activeThread.messages, streaming, open]);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open, expanded, activeThreadId]);

  function startNewChat(modeOverride?: AiAssistantMode) {
    abortRef.current?.abort();
    setStreaming(false);
    setError(null);
    const fresh = createEmptyThread(modeOverride ?? activeThread.mode);
    setThreads((prev) => [fresh, ...prev].slice(0, 20));
    setActiveThreadId(fresh.id);
  }

  function deleteThread(id: string) {
    if (id === activeThread.id) {
      abortRef.current?.abort();
      setStreaming(false);
      setError(null);
    }
    setThreads((prev) => {
      const remaining = prev.filter((t) => t.id !== id);
      if (remaining.length === 0) {
        const fresh = createEmptyThread("universal");
        setActiveThreadId(fresh.id);
        return [fresh];
      }
      if (id === activeThreadId) {
        setActiveThreadId(remaining[0]!.id);
      }
      return remaining;
    });
  }

  function clearCurrentChat() {
    abortRef.current?.abort();
    setStreaming(false);
    setError(null);
    setThreads((prev) =>
      prev.map((t) =>
        t.id === activeThread.id
          ? { ...t, title: "New conversation", messages: [], updatedAt: Date.now() }
          : t,
      ),
    );
  }

  function setMode(mode: AiAssistantMode) {
    setThreads((prev) => prev.map((t) => (t.id === activeThread.id ? { ...t, mode } : t)));
  }

  function stopStreaming() {
    abortRef.current?.abort();
    setStreaming(false);
  }

  async function runConversationRequest(
    threadId: string,
    conversationHistory: ChatMessage[],
    mode: AiAssistantMode,
  ) {
    const controller = new AbortController();
    abortRef.current = controller;
    const modelMsgId = makeId("m");
    const pageContext = SECTION_CONTEXT_LABELS[pathname] ?? "MyStudySpace Workspace";

    setError(null);
    setStreaming(true);

    // Append empty placeholder message only while actively streaming
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              updatedAt: Date.now(),
              messages: [
                ...conversationHistory,
                { id: modelMsgId, role: "model", text: "", createdAt: Date.now() },
              ],
            }
          : t,
      ),
    );

    const removeEmptyPlaceholder = () => {
      setThreads((prev) =>
        prev.map((t) => {
          if (t.id !== threadId) return t;
          const target = t.messages.find((m) => m.id === modelMsgId);
          if (target && target.text.trim().length === 0) {
            return { ...t, messages: t.messages.filter((m) => m.id !== modelMsgId) };
          }
          return t;
        }),
      );
    };

    try {
      const response = await fetch("/api/gemini/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          roleId: mode,
          speed,
          stream: true,
          pageContext,
          messages: conversationHistory.map((m) => ({ role: m.role, text: m.text })),
        }),
      });

      const contentType = response.headers.get("content-type") ?? "";
      if (!response.ok || !contentType.includes("text/event-stream")) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        removeEmptyPlaceholder();
        setError(data.error ?? "AI service could not answer right now. Please try again.");
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) {
        removeEmptyPlaceholder();
        setError("Streaming connection unavailable.");
        return;
      }

      const decoder = new TextDecoder();
      let buffer = "";
      let streamHadError = false;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split("\n\n");
        buffer = frames.pop() ?? "";

        for (const frame of frames) {
          const dataLine = frame.split("\n").find((l) => l.startsWith("data: "));
          if (!dataLine) continue;

          try {
            const evt = JSON.parse(dataLine.slice(6)) as {
              type?: string;
              text?: string;
              error?: string;
            };

            if (evt.type === "delta" && evt.text) {
              const delta = evt.text;
              setThreads((prev) =>
                prev.map((t) =>
                  t.id === threadId
                    ? {
                        ...t,
                        updatedAt: Date.now(),
                        messages: t.messages.map((m) =>
                          m.id === modelMsgId ? { ...m, text: m.text + delta } : m,
                        ),
                      }
                    : t,
                ),
              );
            } else if (evt.type === "error") {
              streamHadError = true;
              removeEmptyPlaceholder();
              setError(evt.error ?? "AI response interrupted.");
            }
          } catch {
            // ignore malformed frame
          }
        }
      }

      if (!streamHadError) {
        removeEmptyPlaceholder();
      }
    } catch (err) {
      removeEmptyPlaceholder();
      if (err instanceof DOMException && err.name === "AbortError") {
        // User intentionally stopped streaming
        return;
      }
      setError("Network error reaching the AI assistant backend. Check connectivity and retry.");
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setStreaming(false);
    }
  }

  async function sendMessage(overrideText?: string, modeOverride?: AiAssistantMode) {
    const trimmed = (overrideText ?? input).trim();
    if (!trimmed || streaming) return;

    const targetThread = activeThread;
    const targetMode = modeOverride ?? targetThread.mode;
    const userTurn: ChatMessage = {
      id: makeId("u"),
      role: "user",
      text: trimmed,
      createdAt: Date.now(),
    };

    const nextMessages = [...targetThread.messages, userTurn];
    const nextTitle =
      targetThread.messages.length === 0 ? titleFromPrompt(trimmed) : targetThread.title;

    setThreads((prev) =>
      prev.map((t) =>
        t.id === targetThread.id
          ? {
              ...t,
              title: nextTitle,
              mode: targetMode,
              updatedAt: Date.now(),
              messages: nextMessages,
            }
          : t,
      ),
    );
    if (!overrideText) setInput("");

    await runConversationRequest(targetThread.id, nextMessages, targetMode);
  }

  async function regenerateLast() {
    if (streaming || activeThread.messages.length === 0) return;
    const msgs = [...activeThread.messages];
    if (msgs[msgs.length - 1]?.role === "model") {
      msgs.pop();
    }
    if (msgs.length === 0 || msgs[msgs.length - 1]?.role !== "user") return;
    setThreads((prev) =>
      prev.map((t) => (t.id === activeThread.id ? { ...t, messages: msgs } : t)),
    );
    await runConversationRequest(activeThread.id, msgs, activeThread.mode);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendMessage();
    }
  }

  async function copyFullMessage(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMsgId(id);
      window.setTimeout(() => setCopiedMsgId((cur) => (cur === id ? null : cur)), 1500);
    } catch {
      // clipboard unavailable
    }
  }

  const activeMode = MODES.find((m) => m.id === activeThread.mode) ?? MODES[0]!;
  const starterPrompts = SECTION_STARTER_PROMPTS[pathname] ?? SECTION_STARTER_PROMPTS["default"]!;
  const sectionLabel = SECTION_CONTEXT_LABELS[pathname] ?? "MyStudySpace";

  if (!open) {
    return (
      <div
        className="fixed bottom-20 right-4 z-50 lg:bottom-6 lg:right-6"
        data-interactive-ui="true"
      >
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Universal AI Chat Assistant"
          className="btn-3d flex items-center gap-2.5 rounded-2xl border border-highlight/50 bg-popover px-4 py-3 text-sm font-semibold text-foreground shadow-gold hover:border-highlight"
        >
          <span className="grid size-7 place-items-center rounded-lg bg-primary/20 text-highlight">
            <Sparkles className="size-4" />
          </span>
          <span className="whitespace-nowrap">AI Assistant</span>
        </button>
      </div>
    );
  }

  return (
    <div
      data-interactive-ui="true"
      className={cn(
        "fixed z-50",
        expanded
          ? "inset-2 sm:inset-5 lg:inset-8 flex items-center justify-center"
          : "bottom-20 right-4 lg:bottom-6 lg:right-6",
      )}
    >
      <section
        role="dialog"
        aria-label="MyStudySpace Universal AI Assistant"
        className={cn(
          "animate-expand flex overflow-hidden rounded-2xl border border-highlight/35 bg-popover shadow-3d-hover",
          expanded
            ? "size-full max-w-6xl"
            : "max-h-[min(680px,calc(100dvh-6.5rem))] w-[calc(100vw-2rem)] sm:w-[460px]",
        )}
      >
        {/* Left History Sidebar when Expanded (ChatGPT Layout) */}
        {expanded ? (
          <aside className="hidden w-64 shrink-0 flex-col border-r bg-surface md:flex">
            <div className="flex items-center justify-between border-b px-3.5 py-3">
              <span className="font-display text-xs font-bold uppercase tracking-wider text-highlight">
                Conversations
              </span>
              <button
                type="button"
                onClick={() => startNewChat()}
                className="inline-flex items-center gap-1 rounded-lg border border-highlight/35 bg-popover px-2.5 py-1 text-xs font-semibold text-foreground transition-colors hover:border-highlight whitespace-nowrap shrink-0"
              >
                <MessageSquarePlus className="size-3.5 text-highlight" />
                <span>New chat</span>
              </button>
            </div>

            <div className="flex-1 space-y-1 overflow-y-auto p-2.5">
              {threads.map((t) => {
                const isCurrent = t.id === activeThread.id;
                return (
                  <div
                    key={t.id}
                    className={cn(
                      "group flex items-center justify-between gap-1.5 rounded-xl px-2.5 py-2 text-xs transition-colors",
                      isCurrent
                        ? "border border-highlight/40 bg-primary/15 font-semibold text-foreground"
                        : "text-muted-foreground hover:bg-accent hover:text-foreground",
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setActiveThreadId(t.id);
                      }}
                      className="min-w-0 flex-1 truncate text-left"
                    >
                      {t.title}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteThread(t.id)}
                      aria-label="Delete conversation"
                      className="opacity-0 transition-opacity group-hover:opacity-100 hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="border-t px-3.5 py-2.5 text-[11px] text-muted-foreground">
              Context: {sectionLabel}
            </div>
          </aside>
        ) : null}

        {/* Main Chat Area */}
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="gold-hairline h-0.5 w-full shrink-0" />

          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b bg-surface-raised px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="grid size-9 shrink-0 place-items-center rounded-xl border border-highlight/40 bg-primary/15 text-highlight">
                <Bot className="size-4.5" />
              </div>
              <div className="min-w-0">
                <h2 className="truncate font-display text-sm font-bold text-foreground">
                  MyStudySpace AI Assistant
                </h2>
                <p className="truncate text-[11px] text-muted-foreground">
                  {activeMode.hint} · {sectionLabel}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setSpeed((s) => (s === "balanced" ? "fast" : "balanced"))}
                title="Switch Gemini response speed"
                className="rounded-lg border border-border bg-surface px-2.5 py-1 text-[11px] font-semibold text-muted-foreground transition-colors hover:border-highlight/40 hover:text-foreground whitespace-nowrap shrink-0"
              >
                {speed === "balanced" ? "Balanced" : "Fast"}
              </button>
              <button
                type="button"
                onClick={() => startNewChat()}
                aria-label="Start new chat"
                title="New chat"
                className="grid size-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <MessageSquarePlus className="size-4" />
              </button>
              {activeThread.messages.length > 0 ? (
                <button
                  type="button"
                  onClick={clearCurrentChat}
                  aria-label="Clear chat"
                  title="Clear chat"
                  className="grid size-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  <Eraser className="size-4" />
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setExpanded((e) => !e)}
                aria-label={expanded ? "Compact chat view" : "Expand full chat view"}
                title={expanded ? "Compact view" : "Full chat workspace"}
                className="grid size-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                {expanded ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close AI Assistant"
                className="grid size-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>

          {/* Domain / Topic Mode Selector */}
          <div className="flex items-center gap-1.5 overflow-x-auto border-b bg-surface px-3 py-2 scrollbar-none">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={cn(
                  "rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors",
                  activeThread.mode === m.id
                    ? "border border-highlight/45 bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Scrollable Chat History Feed */}
          <div ref={threadRef} className="flex-1 overflow-y-auto px-4 py-4">
            <div className={cn("mx-auto space-y-4", expanded ? "max-w-3xl" : "w-full")}>
              {activeThread.messages.length === 0 ? (
                <div className="space-y-4 py-3">
                  <div className="rounded-2xl border border-border/75 bg-surface p-4 text-sm leading-relaxed text-muted-foreground">
                    Ask any question on any topic — programming, DSA, mathematics, physics,
                    aptitude, technology, career planning, or everyday curiosity. Follow up
                    naturally in one continuous conversation.
                  </div>

                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-highlight">
                      Try asking
                    </p>
                    <div className={cn("grid gap-2", expanded ? "sm:grid-cols-2" : "grid-cols-1")}>
                      {starterPrompts.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => void sendMessage(prompt)}
                          className="rounded-xl border border-border/80 bg-surface px-3.5 py-2.5 text-left text-xs font-medium leading-snug text-foreground transition-colors hover:border-highlight/50 hover:bg-accent"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                activeThread.messages.map((msg, idx) => {
                  const isUser = msg.role === "user";
                  const isLastModel = !isUser && idx === activeThread.messages.length - 1;
                  const isWaitingFirstChunk = streaming && isLastModel && !msg.text;

                  return (
                    <div
                      key={msg.id}
                      className={cn("flex flex-col gap-1", isUser ? "items-end" : "items-start")}
                    >
                      <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                        {isUser ? (
                          <>
                            <span>You</span>
                            <UserRound className="size-3" />
                          </>
                        ) : (
                          <>
                            <Sparkles className="size-3 text-highlight" />
                            <span>AI Assistant</span>
                          </>
                        )}
                      </div>

                      <div
                        className={cn(
                          "max-w-[94%] rounded-2xl border px-3.5 py-2.5",
                          isUser
                            ? "border-primary/40 bg-primary/15 text-foreground"
                            : "border-border bg-surface text-foreground",
                        )}
                      >
                        {isWaitingFirstChunk ? (
                          <span className="text-xs text-muted-foreground">
                            Generating response…
                          </span>
                        ) : (
                          <FormattedMessage text={msg.text} />
                        )}

                        {!isUser && msg.text && !(streaming && isLastModel) ? (
                          <div className="mt-2.5 flex items-center gap-3 border-t border-border/40 pt-1.5 text-[11px] text-muted-foreground">
                            <button
                              type="button"
                              onClick={() => void copyFullMessage(msg.id, msg.text)}
                              className="inline-flex items-center gap-1 transition-colors hover:text-foreground"
                            >
                              {copiedMsgId === msg.id ? (
                                <>
                                  <Check className="size-3 text-sec-code" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="size-3" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                            {isLastModel ? (
                              <button
                                type="button"
                                onClick={() => void regenerateLast()}
                                className="inline-flex items-center gap-1 transition-colors hover:text-foreground"
                              >
                                <RotateCcw className="size-3" />
                                <span>Regenerate</span>
                              </button>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  );
                })
              )}

              {error ? (
                <div
                  role="alert"
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-destructive/45 bg-destructive/12 px-3.5 py-2.5 text-xs text-destructive"
                >
                  <span className="min-w-0 flex-1">{error}</span>
                  <button
                    type="button"
                    onClick={() => void regenerateLast()}
                    className="inline-flex items-center gap-1 rounded-lg border border-destructive/40 px-2.5 py-1 font-semibold text-destructive transition-colors hover:bg-destructive/15 whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="size-3" /> Retry
                  </button>
                </div>
              ) : null}
            </div>
          </div>

          {/* Input Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
            className="border-t bg-surface-raised p-3"
          >
            <div className={cn("mx-auto flex items-end gap-2", expanded ? "max-w-3xl" : "w-full")}>
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                rows={2}
                placeholder="Ask anything — code, math, science, aptitude, career, or follow up…"
                className="max-h-36 min-h-[46px] flex-1 resize-none rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
              />
              {streaming ? (
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={stopStreaming}
                  aria-label="Stop generating"
                  title="Stop generating"
                  className="size-11 shrink-0 rounded-xl border-destructive/50 text-destructive hover:bg-destructive/10"
                >
                  <Square className="size-4 fill-current" />
                </Button>
              ) : (
                <Button
                  type="submit"
                  size="icon"
                  disabled={!input.trim()}
                  aria-label="Send message"
                  className="size-11 shrink-0 rounded-xl"
                >
                  <SendHorizontal className="size-4" />
                </Button>
              )}
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}

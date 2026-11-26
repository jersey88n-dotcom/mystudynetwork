import { useMemo, useState, type CSSProperties } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import {
  ArrowUpRight,
  Code2,
  FileText,
  History,
  MessagesSquare,
  PlayCircle,
  Sparkles,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { openAiAssistant } from "@/lib/ai-chat-bus";
import { ListSkeleton, SearchInput, sectionIconBox, type Tone } from "@/components/app/common";
import { StatusBadge } from "@/components/app/status";
import { TiltCard3D } from "@/components/3d/TiltCard3D";
import { SECTION_META, STATUSES, type SectionKey } from "@/lib/constants";
import {
  activityQuery,
  aptitudeQuery,
  documentsQuery,
  programmingQuery,
  tutorialsQuery,
} from "@/lib/data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/dashboard")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(documentsQuery),
      context.queryClient.ensureQueryData(programmingQuery),
      context.queryClient.ensureQueryData(aptitudeQuery),
      context.queryClient.ensureQueryData(tutorialsQuery),
      context.queryClient.ensureQueryData(activityQuery),
    ]),
  pendingComponent: () => <ListSkeleton />,
  head: () => ({
    meta: [
      { title: "Dashboard — MyStudySpace" },
      {
        name: "description",
        content: "Your study progress, recent resources and learning history.",
      },
      { property: "og:title", content: "Dashboard — MyStudySpace" },
      {
        property: "og:description",
        content: "Your study progress, recent resources and learning history.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
});

type Item = {
  id: string;
  title: string;
  status: string;
  created_at: string;
  section: SectionKey;
  text: string;
};

const SECTIONS: {
  key: SectionKey;
  tone: Tone;
  icon: typeof FileText;
  surface: string;
  bar: string;
}[] = [
  {
    key: "documents",
    tone: "docs",
    icon: FileText,
    surface:
      "border-sec-docs/25 bg-gradient-to-br from-sec-docs/10 via-card to-card hover:border-sec-docs/55",
    bar: "[&>div]:bg-sec-docs",
  },
  {
    key: "programming",
    tone: "code",
    icon: Code2,
    surface:
      "border-sec-code/25 bg-gradient-to-br from-sec-code/10 via-card to-card hover:border-sec-code/55",
    bar: "[&>div]:bg-sec-code",
  },
  {
    key: "aptitude",
    tone: "apti",
    icon: MessagesSquare,
    surface:
      "border-sec-apti/25 bg-gradient-to-br from-sec-apti/10 via-card to-card hover:border-sec-apti/55",
    bar: "[&>div]:bg-sec-apti",
  },
  {
    key: "tutorials",
    tone: "video",
    icon: PlayCircle,
    surface:
      "border-sec-video/25 bg-gradient-to-br from-sec-video/10 via-card to-card hover:border-sec-video/55",
    bar: "[&>div]:bg-sec-video",
  },
];

const ACTION_LABEL: Record<string, string> = {
  created: "Added",
  updated: "Edited",
  status: "Updated status on",
  deleted: "Deleted",
  opened: "Reviewed",
  restored: "Restored",
};

function Dashboard() {
  const { data: docs } = useSuspenseQuery(documentsQuery);
  const { data: prog } = useSuspenseQuery(programmingQuery);
  const { data: apti } = useSuspenseQuery(aptitudeQuery);
  const { data: vids } = useSuspenseQuery(tutorialsQuery);
  const { data: activity } = useSuspenseQuery(activityQuery);
  const [q, setQ] = useState("");

  const all = useMemo<Item[]>(
    () => [
      ...docs.map((d) => ({
        id: d.id,
        title: d.title,
        status: d.status,
        created_at: d.created_at,
        section: "documents" as const,
        text: [d.title, d.description, d.category, d.file_name].join(" "),
      })),
      ...prog.map((d) => ({
        id: d.id,
        title: d.title,
        status: d.status,
        created_at: d.created_at,
        section: "programming" as const,
        text: [d.title, d.language, d.topic, d.question, d.answer, d.notes, d.code].join(" "),
      })),
      ...apti.map((d) => ({
        id: d.id,
        title: d.title,
        status: d.status,
        created_at: d.created_at,
        section: "aptitude" as const,
        text: [d.title, d.category, d.topic, d.question, d.answer, d.notes].join(" "),
      })),
      ...vids.map((d) => ({
        id: d.id,
        title: d.title,
        status: d.status,
        created_at: d.created_at,
        section: "tutorials" as const,
        text: [d.title, d.description, d.category, d.url].join(" "),
      })),
    ],
    [docs, prog, apti, vids],
  );

  const term = q.trim().toLowerCase();
  const results = term ? all.filter((i) => i.text.toLowerCase().includes(term)) : [];
  const recent = [...all].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 8);
  const completed = all.filter((i) => i.status === "completed").length;
  const pct = all.length ? Math.round((completed / all.length) * 100) : 0;

  return (
    <div className="grid gap-8">
      <section className="animate-rise relative overflow-hidden rounded-3xl border border-highlight/25 card-surface p-6 sm:p-8">
        <div className="gold-hairline pointer-events-none absolute inset-x-8 top-0 h-px" />
        <div className="pointer-events-none absolute inset-0 animate-aurora bg-hero opacity-75" />
        <div className="relative grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
          <div className="min-w-0">
            <h1 className="text-balance text-3xl font-bold sm:text-4xl">Your study space</h1>
            <p className="mt-1.5 text-sm text-muted-foreground tabular-nums sm:text-base">
              {all.length} saved resources · {completed} completed ({pct}%)
            </p>
            <SearchInput
              value={q}
              onChange={setQ}
              placeholder="Search everything — notes, code solutions, aptitude, videos…"
              className="mt-5 max-w-2xl"
            />
          </div>
          <div className="flex w-full flex-col gap-3 lg:w-64">
            <div className="rounded-2xl border border-highlight/30 bg-surface/85 p-4">
              <div className="flex items-center justify-between text-xs font-medium text-muted-foreground tabular-nums">
                <span>Overall mastery</span>
                <span className="font-semibold text-highlight">{pct}%</span>
              </div>
              <Progress value={pct} className="mt-2 h-2.5" />
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => openAiAssistant({ expanded: true })}
              className="w-full border-highlight/40 text-highlight hover:border-highlight hover:text-highlight"
            >
              <Sparkles className="size-4" /> Open AI Assistant
            </Button>
          </div>
        </div>
      </section>

      {term ? (
        <section>
          <h2 className="mb-3 text-lg font-semibold tabular-nums">
            {results.length} result{results.length === 1 ? "" : "s"} for “{q.trim()}”
          </h2>
          {results.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing found in any section.</p>
          ) : (
            <ul className="grid gap-2">
              {results.slice(0, 30).map((i) => (
                <li key={i.section + i.id}>
                  <Link
                    to={SECTION_META[i.section].to}
                    search={{ q: q.trim() }}
                    className="flex items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3 transition-colors hover:border-primary/40"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{i.title}</span>
                      <span className="text-xs text-muted-foreground">
                        {SECTION_META[i.section].label}
                      </span>
                    </span>
                    <StatusBadge status={i.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {SECTIONS.map(({ key, tone, icon: Icon, surface, bar }, idx) => {
          const items = all.filter((i) => i.section === key);
          const done = items.filter((i) => i.status === "completed").length;
          const sectionPct = items.length ? Math.round((done / items.length) * 100) : 0;
          return (
            <TiltCard3D key={key} className="h-full">
              <Link
                to={SECTION_META[key].to}
                style={{ "--stagger": idx } as CSSProperties}
                className={cn(
                  "animate-card-in card-surface-3d group relative flex h-full flex-col rounded-2xl border p-5",
                  surface,
                )}
              >
                <div className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />
                <div className="flex items-center justify-between">
                  <div
                    className={cn(
                      sectionIconBox({ tone }),
                      "group-hover:scale-110 group-hover:-rotate-3",
                    )}
                  >
                    <Icon />
                  </div>
                  <span className="font-display text-3xl font-bold tabular-nums">
                    {items.length}
                  </span>
                </div>
                <div className="mt-4 flex items-center justify-between gap-2">
                  <h3 className="font-semibold">{SECTION_META[key].label}</h3>
                  <ArrowUpRight className="size-4 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground" />
                </div>
                <div className="mt-3 flex justify-between text-xs text-muted-foreground tabular-nums">
                  <span>{done} completed</span>
                  <span>{sectionPct}%</span>
                </div>
                <Progress value={sectionPct} className={cn("mt-2 h-2", bar)} />
              </Link>
            </TiltCard3D>
          );
        })}
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {STATUSES.map((s, idx) => (
          <div
            key={s.value}
            style={{ "--stagger": idx } as CSSProperties}
            className="animate-slide-right card-surface-3d flex items-center justify-between rounded-xl border px-4 py-3.5 hover:-translate-y-0.5 hover:border-primary/35"
          >
            <StatusBadge status={s.value} />
            <p className="font-display text-2xl font-bold tabular-nums">
              {all.filter((i) => i.status === s.value).length}
            </p>
          </div>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="animate-card-in rounded-2xl border card-surface p-5 sm:p-6">
          <h2 className="text-lg font-semibold">Recently added</h2>
          {recent.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              Nothing yet — add something in any section.
            </p>
          ) : (
            <ul className="mt-3 divide-y">
              {recent.map((i) => (
                <li
                  key={i.section + i.id}
                  className="flex items-center justify-between gap-3 py-3 transition-transform duration-150 hover:translate-x-0.5"
                >
                  <Link to={SECTION_META[i.section].to} className="min-w-0 hover:text-primary">
                    <span className="block truncate text-sm font-medium">{i.title}</span>
                    <span className="text-xs text-muted-foreground">
                      {SECTION_META[i.section].label} ·{" "}
                      {formatDistanceToNow(new Date(i.created_at), { addSuffix: true })}
                    </span>
                  </Link>
                  <StatusBadge status={i.status} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section
          className="animate-card-in rounded-2xl border card-surface p-5 sm:p-6"
          style={{ "--stagger": 1 } as CSSProperties}
        >
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <History className="size-4 text-primary" /> Learning history
          </h2>
          {activity.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">Your activity will appear here.</p>
          ) : (
            <ul className="mt-3 divide-y">
              {activity.map((a) => (
                <li key={a.id} className="py-3 text-sm">
                  <span className="font-medium">{ACTION_LABEL[a.action] ?? a.action}</span>{" "}
                  <span className="text-muted-foreground">“{a.item_title}”</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {SECTION_META[a.section as SectionKey]?.label} ·{" "}
                    {formatDistanceToNow(new Date(a.created_at), { addSuffix: true })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowRight,
  ArrowUpRight,
  Binary,
  BookOpenCheck,
  Camera,
  Code2,
  Eye,
  EyeOff,
  FileText,
  FolderKanban,
  MessagesSquare,
  Monitor,
  Moon,
  Sparkles,
  Sun,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { openAiAssistant } from "@/lib/ai-chat-bus";
import { Logo } from "@/components/app/logo";
import { sectionIconBox, type Tone } from "@/components/app/common";
import { TiltCard3D } from "@/components/3d/TiltCard3D";
import { useStudyScene, type CameraPreset } from "@/components/3d/StudySceneContext";
import { getStudySection, STUDY_SECTIONS, type StudySectionId } from "@/lib/study-sections";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "MyStudySpace — 3D Interactive Study Desk & Library" },
      {
        name: "description",
        content:
          "Store PDFs & notes, C/C++/Java/Python code, DSA questions, aptitude & HR prep, and study resources in an interactive 3D workspace.",
      },
      { property: "og:title", content: "MyStudySpace — 3D Interactive Study Desk & Library" },
      {
        property: "og:description",
        content:
          "Interactive 3D study room with PDFs & notes, Programming, DSA, Aptitude & Reasoning, and Study Resources.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const SECTION_META_UI: Record<
  StudySectionId,
  { icon: typeof FileText; tone: Tone; span: string; border: string }
> = {
  pdfs: {
    icon: FileText,
    tone: "docs",
    span: "lg:col-span-3",
    border: "border-sec-docs/30 hover:border-sec-docs/65",
  },
  programming: {
    icon: Code2,
    tone: "code",
    span: "lg:col-span-3",
    border: "border-sec-code/30 hover:border-sec-code/65",
  },
  dsa: {
    icon: Binary,
    tone: "apti",
    span: "lg:col-span-2",
    border: "border-highlight/35 hover:border-highlight/70",
  },
  aptitude: {
    icon: MessagesSquare,
    tone: "apti",
    span: "lg:col-span-2",
    border: "border-sec-apti/30 hover:border-sec-apti/65",
  },
  resources: {
    icon: FolderKanban,
    tone: "video",
    span: "lg:col-span-2",
    border: "border-sec-video/30 hover:border-sec-video/65",
  },
};

const WORKFLOW = [
  {
    step: "01. Collect",
    detail: "Save lecture PDFs, C/C++/Java/Python snippets, DSA problems, and video lessons.",
  },
  {
    step: "02. Revise",
    detail: "Switch between sections right on your 3D desk monitor or open full-screen notes.",
  },
  {
    step: "03. Track",
    detail: "Mark every topic Not Started, In Progress, Completed, or Review Again.",
  },
];

const CAMERA_VIEWS: { id: CameraPreset; label: string }[] = [
  { id: "hero", label: "Desk Focus" },
  { id: "monitor", label: "Monitor Screen" },
  { id: "overview", label: "Studio Wide" },
  { id: "shelf", label: "Bookshelves" },
  { id: "orbit", label: "Zen Orbit" },
];

function Index() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const {
    preset,
    setManualPreset,
    setRoutePreset,
    cinemaMode,
    setCinemaMode,
    hoveredPropLabel,
    activeSection,
    selectStudySection,
    registerLaunchHandler,
    launchActiveSection,
  } = useStudyScene();
  const [imgFailed, setImgFailed] = useState(false);
  const sectionsRef = useRef<HTMLDivElement>(null);

  const activeConfig = getStudySection(activeSection);

  useEffect(() => {
    setRoutePreset("hero");
  }, [setRoutePreset]);

  useEffect(() => {
    registerLaunchHandler((section) => {
      if (section.search) {
        void navigate({ to: section.to, search: section.search });
      } else {
        void navigate({ to: section.to });
      }
    });
    return () => registerLaunchHandler(null);
  }, [navigate, registerLaunchHandler]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.from(".gsap-feature-card", {
        scrollTrigger: {
          trigger: ".gsap-features-grid",
          start: "top 86%",
          once: true,
        },
        y: 26,
        opacity: 0,
        duration: 0.55,
        stagger: 0.08,
        ease: "power3.out",
        clearProps: "transform,opacity",
      });
      gsap.from(".gsap-workflow-step", {
        scrollTrigger: {
          trigger: ".gsap-workflow-panel",
          start: "top 88%",
          once: true,
        },
        y: 20,
        opacity: 0,
        duration: 0.48,
        stagger: 0.1,
        ease: "power2.out",
        clearProps: "transform,opacity",
      });
    }, sectionsRef);
    return () => ctx.revert();
  }, []);

  const previewOnMonitor = (id: StudySectionId) => {
    selectStudySection(id, true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div ref={sectionsRef} className="relative min-h-dvh overflow-x-hidden">
      {/* 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 border-b glass-header" data-interactive-ui="true">
        <div className="mx-auto flex h-18 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
          <Link to="/" aria-label="MyStudySpace home" className="shrink-0">
            <Logo entrance />
          </Link>

          <nav
            className="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex"
            aria-label="Landing"
          >
            <a
              href="#sections"
              className="whitespace-nowrap shrink-0 transition-all duration-150 hover:-translate-y-0.5 hover:text-foreground hover:underline underline-offset-4"
            >
              Study Sections
            </a>
            <a
              href="#workflow"
              className="whitespace-nowrap shrink-0 transition-all duration-150 hover:-translate-y-0.5 hover:text-foreground hover:underline underline-offset-4"
            >
              How It Works
            </a>
            <Link
              to="/dashboard"
              className="whitespace-nowrap shrink-0 transition-all duration-150 hover:-translate-y-0.5 hover:text-foreground hover:underline underline-offset-4"
            >
              Dashboard
            </Link>
            <Link
              to="/auth"
              className="whitespace-nowrap shrink-0 transition-all duration-150 hover:-translate-y-0.5 hover:text-foreground hover:underline underline-offset-4"
            >
              Account
            </Link>
          </nav>

          <div className="flex items-center shrink-0">
            <Button asChild className="whitespace-nowrap shrink-0">
              <Link to="/dashboard">Open Workspace</Link>
            </Button>
          </div>
        </div>
      </header>

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        {/* Asymmetric-Balanced 3D Computer Desk Hero */}
        <section className="relative grid items-center gap-8 pb-8 pt-8 lg:min-h-[calc(100dvh-13.5rem)] lg:grid-cols-[1.02fr_0.98fr] lg:pb-10 lg:pt-12">
          <div
            className={cn(
              "relative z-10 flex flex-col items-start text-left transition-opacity duration-300",
              (cinemaMode || preset === "monitor") && "pointer-events-none opacity-15",
            )}
          >
            <p className="animate-rise text-xs font-semibold uppercase tracking-[0.18em] text-highlight">
              Interactive 3D Computer Desk · Midnight Blue &amp; Gold Studio
            </p>
            <h1 className="animate-rise mt-3 max-w-xl text-balance text-4xl font-extrabold leading-[1.08] sm:text-5xl lg:text-[3.35rem]">
              Everything You Study,{" "}
              <span className="text-gold-gradient">Organized in One Bright Space.</span>
            </h1>
            <p className="animate-rise mt-4 max-w-lg text-base leading-relaxed text-muted-foreground sm:text-[1.06rem]">
              Click directly on the 3D computer screen or select a section below to explore PDFs
              &amp; notes, C/C++/Java/Python programming, DSA questions, aptitude &amp; reasoning,
              and study resources.
            </p>

            <div className="animate-rise mt-7 flex flex-wrap items-center gap-3">
              <Button asChild size="lg" className="h-11 px-6 text-sm sm:text-base">
                <Link to="/dashboard">
                  Start Studying <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button
                type="button"
                size="lg"
                variant="outline"
                onClick={() => setManualPreset("monitor")}
                className="h-11 border-highlight/45 px-5 text-sm text-highlight hover:border-highlight hover:text-highlight sm:text-base"
              >
                <Monitor className="size-4" /> Focus Monitor
              </Button>
              <Button
                type="button"
                size="lg"
                variant="outline"
                onClick={() => openAiAssistant({ expanded: true })}
                className="h-11 border-primary/45 px-5 text-sm text-primary hover:border-primary hover:text-primary sm:text-base"
              >
                <Sparkles className="size-4" /> Ask AI Assistant
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-11 px-5 text-sm sm:text-base"
              >
                <Link to="/auth">Open Workspace</Link>
              </Button>
              <button
                type="button"
                onClick={toggleTheme}
                className="btn-3d inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-surface px-3.5 text-sm font-medium text-muted-foreground hover:border-primary/40 hover:text-foreground whitespace-nowrap shrink-0"
                aria-label="Toggle color theme"
              >
                {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
                <span>{theme === "dark" ? "Daylight" : "Midnight"}</span>
              </button>
            </div>
          </div>

          {/* Open Interactive Viewport Window letting users click directly inside the 3D Computer Monitor */}
          <div className="pointer-events-none flex min-h-[250px] flex-col items-end justify-end lg:min-h-[420px]">
            <div className="rounded-xl border border-highlight/30 bg-surface px-3.5 py-2 text-right shadow-card">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-highlight">
                Active on 3D Monitor
              </p>
              <p className="font-display text-sm font-bold text-foreground">{activeConfig.title}</p>
            </div>
          </div>
        </section>

        {/* Interactive Monitor Section Switcher + Camera Controls Dock */}
        <div className="mb-12 flex flex-col items-center gap-3" data-interactive-ui="true">
          {hoveredPropLabel ? (
            <div className="rounded-lg border border-highlight/45 bg-surface px-3.5 py-1.5 text-xs font-medium text-highlight shadow-gold">
              {hoveredPropLabel}
            </div>
          ) : null}

          {/* 5 Interactive Computer Screen Sections + Direct Open Action */}
          <div className="relative flex w-full flex-col items-center justify-between gap-2.5 overflow-hidden rounded-2xl border border-highlight/25 bg-surface p-2.5 shadow-card lg:flex-row">
            <div className="gold-hairline pointer-events-none absolute inset-x-8 top-0 h-px" />
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {STUDY_SECTIONS.map((sec) => {
                const isSelected = activeSection === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => selectStudySection(sec.id, true)}
                    className={cn(
                      "rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-all duration-150 active:scale-[0.97] sm:text-sm",
                      isSelected
                        ? "border border-highlight/60 bg-primary text-primary-foreground shadow-glow"
                        : "border border-transparent text-muted-foreground hover:border-highlight/25 hover:bg-accent hover:text-foreground",
                    )}
                  >
                    {sec.title}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => launchActiveSection()}
              className="btn-3d inline-flex items-center gap-2 rounded-xl border border-highlight/55 bg-highlight px-4 py-2 text-xs font-bold text-highlight-foreground shadow-gold whitespace-nowrap shrink-0 sm:text-sm"
            >
              <span>Open {activeConfig.title}</span>
              <ArrowUpRight className="size-4" />
            </button>
          </div>

          {/* 3D Camera Presets Strip */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border bg-surface p-1.5 shadow-card">
            <span className="hidden items-center gap-1.5 px-2.5 text-xs font-medium text-muted-foreground sm:inline-flex">
              <Camera className="size-3.5 text-highlight" /> Camera
            </span>
            {CAMERA_VIEWS.map((view) => (
              <button
                key={view.id}
                type="button"
                onClick={() => setManualPreset(view.id)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-all duration-150 active:scale-[0.97]",
                  preset === view.id
                    ? "bg-primary text-primary-foreground shadow-glow"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                {view.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setCinemaMode(!cinemaMode)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-highlight/35 bg-card px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-highlight whitespace-nowrap shrink-0"
            >
              {cinemaMode ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
              <span>{cinemaMode ? "Show UI" : "Inspect 3D"}</span>
            </button>
          </div>
        </div>

        {/* Balanced Creative Bento Grid for All 5 Interactive Computer Study Sections */}
        <section
          id="sections"
          className={cn(
            "gsap-features-grid grid gap-4 pb-12 transition-opacity duration-300 sm:grid-cols-2 lg:grid-cols-6",
            cinemaMode && "pointer-events-none opacity-15",
          )}
        >
          {STUDY_SECTIONS.map((sec, idx) => {
            const ui = SECTION_META_UI[sec.id];
            const Icon = ui.icon;
            return (
              <TiltCard3D key={sec.id} className={cn("gsap-feature-card h-full", ui.span)}>
                <div
                  style={{ "--stagger": idx } as CSSProperties}
                  className={cn(
                    "card-surface-3d group relative flex h-full flex-col justify-between rounded-2xl border p-5 sm:p-6",
                    ui.border,
                  )}
                >
                  <div className="gold-hairline pointer-events-none absolute inset-x-5 top-0 h-px" />
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div
                        className={cn(
                          sectionIconBox({ tone: ui.tone }),
                          "group-hover:scale-110 group-hover:-rotate-3",
                        )}
                      >
                        <Icon />
                      </div>
                      <button
                        type="button"
                        onClick={() => previewOnMonitor(sec.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-highlight/30 bg-surface px-2.5 py-1 text-[11px] font-semibold text-highlight transition-colors hover:border-highlight hover:bg-accent whitespace-nowrap shrink-0"
                      >
                        <Monitor className="size-3" /> Preview 3D
                      </button>
                    </div>
                    <h2 className="mt-4 text-xl font-semibold">{sec.title}</h2>
                    <p className="mt-1 text-xs font-medium text-highlight/90">{sec.tagline}</p>
                    <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                      {sec.description}
                    </p>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border/50 pt-3.5">
                    <span className="text-xs font-medium text-muted-foreground">
                      {sec.highlights.join(" · ")}
                    </span>
                    <Link
                      to={sec.to}
                      {...(sec.search ? { search: sec.search } : {})}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-primary transition-transform group-hover:translate-x-0.5 hover:underline whitespace-nowrap shrink-0"
                    >
                      Open section <ArrowRight className="size-3.5" />
                    </Link>
                  </div>
                </div>
              </TiltCard3D>
            );
          })}
        </section>

        {/* Subtle Asymmetry within Balanced Architectural Grid: Workflow + Studio Preview */}
        <section
          id="workflow"
          className={cn(
            "gsap-workflow-panel mb-14 grid items-stretch gap-6 transition-opacity duration-300 lg:grid-cols-[1.2fr_0.8fr]",
            cinemaMode && "pointer-events-none opacity-15",
          )}
        >
          <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-highlight/20 card-surface p-6 sm:p-8">
            <div className="gold-hairline pointer-events-none absolute inset-x-8 top-0 h-px" />
            <div>
              <h2 className="text-2xl font-bold sm:text-3xl">
                Designed around how students actually revise
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
                Every material stays one click away — PDFs, C/C++/Java/Python code blocks, DSA
                patterns, aptitude formulas, and curated video lessons unified in one workspace.
              </p>
            </div>
            <div className="mt-6 grid gap-5 sm:grid-cols-3">
              {WORKFLOW.map((item) => (
                <div key={item.step} className="gsap-workflow-step space-y-1.5">
                  <h3 className="text-base font-semibold text-highlight">{item.step}</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>

          <TiltCard3D maxTilt={4} className="h-full">
            <div className="group h-full overflow-hidden rounded-2xl border border-highlight/25 card-surface">
              {!imgFailed ? (
                <img
                  src="/src/assets/images/study_space_hero_1795488367436.jpg"
                  alt="Architectural student study desk with desktop workspace and reference notebooks"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="size-full min-h-[240px] object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
              ) : (
                <div className="grid size-full min-h-[240px] place-items-center bg-gradient-to-br from-sec-docs/15 via-sec-code/10 to-sec-apti/15 p-8 text-center">
                  <div>
                    <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/15 text-primary">
                      <BookOpenCheck className="size-7" />
                    </div>
                    <p className="mt-3 font-display text-lg font-semibold">
                      Five Interactive Study Sections
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      PDFs · Programming · DSA · Aptitude · Resources
                    </p>
                  </div>
                </div>
              )}
            </div>
          </TiltCard3D>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-4 border-t py-6 text-xs text-muted-foreground">
          <span>MyStudySpace · 3D Desktop Study Room</span>
          <span>Midnight Navy &amp; Gold Studio · Interactive 3D Monitor · Study Tutor</span>
        </footer>
      </div>
    </div>
  );
}

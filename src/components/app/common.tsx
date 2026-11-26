import type { ReactNode } from "react";
import { Loader2, Search, Sparkles, Trash2, X } from "lucide-react";
import { cva, type VariantProps } from "class-variance-authority";

import { openAiAssistant, type AiAssistantMode } from "@/lib/ai-chat-bus";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export const sectionAccent = cva("", {
  variants: {
    tone: {
      docs: "text-sec-docs",
      code: "text-sec-code",
      apti: "text-sec-apti",
      video: "text-sec-video",
    },
  },
});

export const sectionIconBox = cva(
  "grid shrink-0 place-items-center rounded-xl border shadow-xs transition-transform duration-200",
  {
    variants: {
      tone: {
        docs: "border-sec-docs/35 bg-sec-docs/15 text-sec-docs",
        code: "border-sec-code/35 bg-sec-code/15 text-sec-code",
        apti: "border-sec-apti/35 bg-sec-apti/15 text-sec-apti",
        video: "border-sec-video/35 bg-sec-video/15 text-sec-video",
      },
      size: {
        sm: "size-9 [&_svg]:size-4",
        md: "size-11 [&_svg]:size-5",
        lg: "size-14 [&_svg]:size-6",
      },
    },
    defaultVariants: { size: "md" },
  },
);

export const sectionBanner = cva(
  "relative overflow-hidden rounded-2xl border p-5 sm:p-6 card-surface",
  {
    variants: {
      tone: {
        docs: "border-sec-docs/30 bg-gradient-to-br from-sec-docs/14 via-card to-card",
        code: "border-sec-code/30 bg-gradient-to-br from-sec-code/14 via-card to-card",
        apti: "border-sec-apti/30 bg-gradient-to-br from-sec-apti/14 via-card to-card",
        video: "border-sec-video/30 bg-gradient-to-br from-sec-video/14 via-card to-card",
      },
    },
  },
);

export type Tone = NonNullable<VariantProps<typeof sectionIconBox>["tone"]>;

const TONE_TO_AI_MODE: Record<Tone, AiAssistantMode> = {
  docs: "notes",
  code: "coding",
  apti: "aptitude",
  video: "universal",
};

export function PageHeader({
  icon,
  tone,
  title,
  subtitle,
  action,
}: {
  icon: ReactNode;
  tone: Tone;
  title: string;
  subtitle: string;
  action?: ReactNode;
}) {
  return (
    <div
      className={cn(
        sectionBanner({ tone }),
        "animate-rise flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between",
      )}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/45 to-transparent" />
      <div className="flex items-center gap-4">
        <div className={cn(sectionIconBox({ tone, size: "lg" }), "animate-card-in")}>{icon}</div>
        <div className="min-w-0">
          <h1 className="text-balance text-2xl font-bold sm:text-3xl">{title}</h1>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">{subtitle}</p>
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => openAiAssistant({ mode: TONE_TO_AI_MODE[tone] })}
          className="border-highlight/40 text-highlight hover:border-highlight hover:text-highlight whitespace-nowrap shrink-0"
        >
          <Sparkles className="size-4" /> Ask AI
        </Button>
        {action}
      </div>
    </div>
  );
}

export function SearchInput({
  value,
  onChange,
  placeholder,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  className?: string;
}) {
  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-10 bg-surface pl-9 pr-9 transition-shadow focus-visible:shadow-glow"
      />
      {value ? (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => onChange("")}
          className="absolute right-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <X className="size-3.5" />
        </button>
      ) : null}
    </div>
  );
}

export function FilterSelect({
  value,
  onChange,
  options,
  label,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  label: string;
  className?: string;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger
        aria-label={label}
        className={cn(
          "h-10 w-full bg-surface transition-colors hover:border-primary/40 sm:w-[160px]",
          className,
        )}
      >
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function EmptyState({
  icon,
  title,
  text,
  action,
}: {
  icon: ReactNode;
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className="animate-card-in flex flex-col items-center justify-center rounded-2xl border border-dashed card-surface px-6 py-16 text-center">
      <div className="animate-float-gentle grid size-14 place-items-center rounded-2xl border border-primary/25 bg-primary/15 text-primary shadow-glow [&_svg]:size-6">
        {icon}
      </div>
      <h3 className="mt-4 text-lg font-semibold">{title}</h3>
      <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted-foreground">{text}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function ListSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="grid gap-4">
      <Skeleton className="h-24 rounded-2xl border bg-surface/60" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: rows }).map((_, i) => (
          <Skeleton
            key={i}
            style={{ animationDelay: `${i * 70}ms` }}
            className="h-44 rounded-2xl border bg-surface/60"
          />
        ))}
      </div>
    </div>
  );
}

export function ConfirmDelete({
  itemName,
  onConfirm,
  busy,
  trigger,
}: {
  itemName: string;
  onConfirm: () => void;
  busy?: boolean;
  trigger?: ReactNode;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        {trigger ?? (
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Delete ${itemName}`}
            className="text-muted-foreground hover:text-destructive"
          >
            <Trash2 />
          </Button>
        )}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this item?</AlertDialogTitle>
          <AlertDialogDescription>
            “{itemName}” will be permanently removed from MyStudySpace. This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            disabled={busy}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {busy ? <Loader2 className="animate-spin" /> : <Trash2 />}
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function FieldError({ message }: { message?: string | null | undefined }) {
  if (!message) return null;
  return <p className="mt-1 text-xs font-medium text-destructive">{message}</p>;
}

export function ResultCount({
  shown,
  total,
  noun,
}: {
  shown: number;
  total: number;
  noun: string;
}) {
  return (
    <p className="text-xs font-medium tabular-nums text-muted-foreground">
      Showing {shown} of {total} {noun}
    </p>
  );
}

export const STATUS_FILTER_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "not_started", label: "Not Started" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
  { value: "review_again", label: "Review Again" },
];

export function DatalistInput({
  id,
  value,
  onChange,
  options,
  placeholder,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
  placeholder?: string;
}) {
  return (
    <>
      <Input
        id={id}
        list={`${id}-list`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
      <datalist id={`${id}-list`}>
        {options.map((o) => (
          <option key={o} value={o} />
        ))}
      </datalist>
    </>
  );
}

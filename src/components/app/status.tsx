import { cva } from "class-variance-authority";
import { CheckCircle2, CircleDashed, Clock3, RotateCcw } from "lucide-react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { STATUSES, statusLabel } from "@/lib/constants";
import { cn } from "@/lib/utils";

export const statusDot = cva("inline-block size-2 shrink-0 rounded-full", {
  variants: {
    status: {
      not_started: "bg-status-new",
      in_progress: "bg-status-progress",
      completed: "bg-status-done",
      review_again: "bg-status-review",
    },
  },
  defaultVariants: { status: "not_started" },
});

const statusText = cva(
  "inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0",
  {
    variants: {
      status: {
        not_started: "text-status-new",
        in_progress: "text-status-progress",
        completed: "text-status-done",
        review_again: "text-status-review",
      },
    },
    defaultVariants: { status: "not_started" },
  },
);

type S = "not_started" | "in_progress" | "completed" | "review_again";
const asStatus = (v: string): S => (STATUSES.some((s) => s.value === v) ? (v as S) : "not_started");

const STATUS_ICON: Record<S, typeof CircleDashed> = {
  not_started: CircleDashed,
  in_progress: Clock3,
  completed: CheckCircle2,
  review_again: RotateCcw,
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const s = asStatus(status);
  const Icon = STATUS_ICON[s];
  return (
    <span className={cn(statusText({ status: s }), className)}>
      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      <span>{statusLabel(s)}</span>
    </span>
  );
}

export function StatusSelect({
  value,
  onChange,
  disabled,
  className,
}: {
  value: string;
  onChange: (v: S) => void;
  disabled?: boolean | undefined;
  className?: string;
}) {
  const s = asStatus(value);
  return (
    <Select value={s} onValueChange={(v) => onChange(v as S)} disabled={!!disabled}>
      <SelectTrigger
        aria-label="Change status"
        className={cn(
          "h-8 w-[148px] gap-2 rounded-lg bg-surface text-xs font-medium whitespace-nowrap",
          className,
        )}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {STATUSES.map((st) => {
          const Icon = STATUS_ICON[st.value];
          return (
            <SelectItem key={st.value} value={st.value} className="text-xs">
              <span
                className={cn(
                  "flex items-center gap-2 font-medium",
                  statusText({ status: st.value }),
                )}
              >
                <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                {st.label}
              </span>
            </SelectItem>
          );
        })}
      </SelectContent>
    </Select>
  );
}

const diffText = cva("inline-flex items-center text-xs font-semibold whitespace-nowrap shrink-0", {
  variants: {
    level: {
      Easy: "text-diff-easy",
      Medium: "text-diff-medium",
      Hard: "text-diff-hard",
    },
  },
  defaultVariants: { level: "Easy" },
});

export function DifficultyBadge({ level }: { level: string }) {
  const l = level === "Medium" || level === "Hard" ? level : "Easy";
  return <span className={diffText({ level: l })}>{l}</span>;
}

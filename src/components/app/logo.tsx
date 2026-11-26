import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export function Logo({ className, entrance = false }: { className?: string; entrance?: boolean }) {
  return (
    <motion.span
      initial={entrance ? { opacity: 0, rotateY: -22, scale: 0.92 } : false}
      animate={{ opacity: 1, rotateY: 0, scale: 1 }}
      whileHover={{ scale: 1.03 }}
      transition={{ type: "spring", stiffness: 260, damping: 20 }}
      className={cn(
        "group inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 perspective-1200",
        className,
      )}
    >
      <span className="relative grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-primary via-sec-docs to-sec-video text-primary-foreground shadow-glow ring-1 ring-white/25 transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-xl bg-gradient-to-tr from-transparent via-white/20 to-white/35 opacity-60"
        />
        <svg
          viewBox="0 0 24 24"
          className="relative size-4.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" />
          <path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5" />
          <path d="m9 9 2 2 4-4" />
        </svg>
      </span>
      <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap">
        MyStudy<span className="text-primary">Space</span>
      </span>
    </motion.span>
  );
}

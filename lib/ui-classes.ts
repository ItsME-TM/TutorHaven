import type { CSSProperties } from "react";

/**
 * Shared Tailwind class strings so every page uses the same look.
 * Animations are pure CSS (tw-animate-css); globals.css turns them off for
 * people who ask for reduced motion.
 */

/** Fade + slide up once on load. Add a delay with `revealDelay(index)`. */
export const REVEAL =
  "animate-in fade-in slide-in-from-bottom-3 duration-500 ease-out fill-mode-both";

const REVEAL_STEP_MS = 60;
const REVEAL_MAX_STEPS = 8;

/** Staggered delay for list items, capped so long lists do not wait forever. */
export function revealDelay(index: number): CSSProperties {
  return { animationDelay: `${Math.min(index, REVEAL_MAX_STEPS) * REVEAL_STEP_MS}ms` };
}

/** Semi-transparent card that lets the particle background show through slightly. */
export const GLASS_CARD =
  "rounded-xl border bg-card/85 shadow-sm shadow-slate-900/[0.04] backdrop-blur-sm";

/** Card that lifts and gets a teal edge on hover. */
export const INTERACTIVE_CARD =
  "transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:bg-card hover:shadow-md hover:shadow-primary/10";

/** Pill link used for subjects, towns and related links. */
export const CHIP =
  "inline-flex items-center gap-1.5 rounded-full border bg-card/80 px-3 py-1.5 text-sm backdrop-blur-sm transition-colors duration-200 hover:border-primary/50 hover:text-primary";

"use client";

import { domAnimation, LazyMotion, MotionConfig, type Variants } from "motion/react";
import * as m from "motion/react-m";
import type { ReactNode } from "react";

/** The site's one easing curve: quick to start, soft to land. */
export const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Loads Motion's DOM animation features once for the whole site (keeping each page's bundle small)
 * and honours the visitor's "reduce motion" setting everywhere: movement drops, fades stay.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user" transition={{ duration: 0.6, ease: EASE }}>
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}

const rise: Variants = {
  hidden: { opacity: 0, y: 18 },
  shown: { opacity: 1, y: 0 },
};

// Starts a little before the element is fully on screen, and plays once.
const viewport = { once: true, margin: "0px 0px -12% 0px" } as const;

type Tag = "div" | "section" | "ul" | "ol" | "li" | "p" | "header";

/** Fades and lifts its content into place the first time it scrolls into view. */
export function Reveal({ as = "div", delay = 0, className, children }: { as?: Tag; delay?: number; className?: string; children: ReactNode }) {
  const Component = m[as];
  return (
    <Component className={className} variants={rise} initial="hidden" whileInView="shown" viewport={viewport} transition={{ duration: 0.7, ease: EASE, delay }}>
      {children}
    </Component>
  );
}

/** A list or grid whose items (each a `StaggerItem`) arrive one after another as it scrolls into view. */
export function Stagger({ as = "ul", gap = 0.07, className, children }: { as?: Tag; gap?: number; className?: string; children: ReactNode }) {
  const Component = m[as];
  return (
    <Component className={className} initial="hidden" whileInView="shown" viewport={viewport} variants={{ shown: { transition: { staggerChildren: gap } } }}>
      {children}
    </Component>
  );
}

export function StaggerItem({ as = "li", className, children }: { as?: Tag; className?: string; children: ReactNode }) {
  const Component = m[as];
  return (
    <Component className={className} variants={rise} transition={{ duration: 0.65, ease: EASE }}>
      {children}
    </Component>
  );
}

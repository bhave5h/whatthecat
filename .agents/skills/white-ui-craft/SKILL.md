---
name: white-ui-craft
description: >-
  Creates sophisticated, premium, minimalist white interfaces for modern SaaS
  products, AI tools, dashboards and interactive web applications.
---

# White UI Craft

A design system and interaction craft guide for building crisp, editorial, studio-grade light interfaces—combining Apple's minimalist restraint, precision video-editing ergonomics, and computer-vision analysis clarity.

---

## Core Design Principles

1. **Layered White & Warm Off-White Surfaces**
   - Primary canvas: `#FFFFFF` (pure crisp white) paired with `#FAF9F6` / `#F7F6F3` (warm editorial off-white) for subtle surface separation without heavy drop shadows.
   - Technical panels & timelines: `#F8FAFC` / `#F4F5F7` with `1px solid` hairline dividers (`#E5E7EB` / `#EAECEF`).
   - Elevated overlays & popovers: `#FFFFFF` with delicate border (`rgba(15, 23, 42, 0.08)`) and whisper-soft shadow (`0 4px 20px -2px rgba(15, 23, 42, 0.06)`).

2. **Strong Charcoal Typography & Editorial Hierarchy**
   - Primary ink: `#111827` (deep charcoal, never harsh `#000000` everywhere).
   - Secondary ink: `#4B5563` for body and descriptions.
   - Muted technical metadata & timestamps: `#6B7280` / `#9CA3AF`, paired with `tabular-nums` monospace (`Geist Mono` / `JetBrains Mono`) for timecodes (`00:02.4`), confidence tags, and audio metrics.
   - Tight, deliberate headline tracking (`-0.025em` to `-0.03em`) with generous breathing room.

3. **Purposeful, Restrained Accents**
   - **Cyan / Teal (`#0891B2` / `#0E7490` / `#ECFEFF`)**: Reserved exclusively for technical analysis states—active audio playhead, waveform progress, mouth-activity markers, and detection indicators.
   - **Warm Ginger Orange (`#EA580C` / `#F97316` / `#FFF7ED`)**: Restrained editorial accent for brand highlights, primary actions when appropriate, and ginger cat speaker badges.
   - **Slate Grey (`#475569` / `#F1F5F9`)**: Neutral speaker indicator for tabby/grey cats and secondary observations.
   - Never flood the interface with neon gradients, rainbow pills, or saturated cards.

4. **Hairline Precision & Balanced Whitespace**
   - Prefer `1px` structural dividers and clean grid alignment over nested boxes inside boxes.
   - Keep padding consistent on an `8px` / `4px` spatial rhythm (`12px`, `16px`, `24px`, `32px`).
   - Every section must feel complete, intentional, and scannable at a glance.

---

## Anti-Patterns to Avoid

- Generic AI dashboard aesthetics (glowing purple gradients, dark glassmorphism cards, floating sparkles).
- Excessive nested rounded cards (`rounded-3xl` everywhere with thick shadows).
- Gratuitous `fade-up` entrance animations on every paragraph and card.
- Unnecessary internal scrollbars when content can flow naturally or use clean tabs/accordions.
- Childish cartoon illustrations or cluttered sticker badges.
- Fabricated telemetry, random charts, or fake landmark overlays.

---

## Interaction & Motion Principles

- **Library**: `motion/react` (Framer Motion for React).
- **Springs & Easing**: Snappy, physical, low-overshoot springs (`{ stiffness: 380, damping: 32 }`) or crisp ease-out (`[0.22, 1, 0.36, 1]`, `160–240ms`) for state transitions.
- **Meaningful Motion Only**:
  - Active subtitle cue crossfades and speaker highlight shifts synchronized with playback.
  - Smooth playhead scrubbing across the real audio waveform.
  - Interactive hover/focus feedback (`focus-visible:ring-2 focus-visible:ring-cyan-600/30`).
- **Reduced Motion**: Always wrap animated roots or check `useReducedMotion()` / `prefers-reduced-motion: reduce` so spatial transitions collapse cleanly to instant or opacity-only changes.
- **Loading & Empty States**: Provide structured skeletons, honest indeterminate progress when backend steps aren't streamed, and clear, actionable error recovery states.
- **Keyboard Accessibility**: Space/K to play-pause video, Left/Right arrows to seek, Tab navigation through timeline markers and dialogue turns, explicit ARIA labels on all media controls.

---

## Reusable Design Tokens (`globals.css` / `@theme`)

```css
:root {
  --surface-canvas: #ffffff;
  --surface-warm: #faf9f6;
  --surface-subtle: #f4f5f7;
  --surface-panel: #f8fafc;
  --border-hairline: #e5e7eb;
  --border-strong: #d1d5db;
  --ink-primary: #111827;
  --ink-secondary: #4b5563;
  --ink-muted: #6b7280;
  --accent-analysis: #0891b2;
  --accent-analysis-soft: #ecfeff;
  --accent-ginger: #ea580c;
  --accent-ginger-soft: #fff7ed;
}
```

---

## Component Patterns

- **Hairline Panel**: `bg-white border border-neutral-200/80 rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.04)]`
- **Technical Badge**: `inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium tracking-wide uppercase bg-cyan-50 text-cyan-800 border border-cyan-200/70`
- **Timecode Pill**: `font-mono text-xs tabular-nums text-neutral-500 bg-neutral-100 px-1.5 py-0.5 rounded`
- **Primary Button**: High-contrast charcoal (`bg-neutral-900 text-white hover:bg-neutral-800`) with crisp disabled state (`disabled:opacity-40 disabled:cursor-not-allowed`), keeping orange/cyan accents focused on meaning rather than visual noise.

---
paths:
  - "**/*.tsx"
  - "**/*.jsx"
  - "**/*.vue"
  - "**/*.svelte"
  - "**/*.css"
  - "**/*.scss"
  - "**/*.html"
---
# UI Design Principles

Distilled from analysis of polished data-rich dashboards (Bloomberg-style, financial calculators, modern fintech UIs). These principles are mostly framework-agnostic — concrete examples use Tailwind + React but the patterns translate to any frontend stack (Vue, Svelte, plain CSS, vanilla, etc.).

**For project-specific tokens** (your exact color hex values, custom font choices, brand accent), drop a `ui-design.md` into the project's local rules directory which overrides these defaults. This file defines the *patterns*; the project file pins the *values*.

## Philosophy

1. **Dark + readable.** Terminal-inspired aesthetic, but text remains legible (no all-mono walls).
2. **Data first.** Every number should be glanceable, aligned, and clearly typed.
3. **Subtle depth.** Use gradients, glows, and translate-Y micro-lifts instead of heavy drop shadows.
4. **Three-font system, never more.** Sans for prose, monospace for numbers, condensed display for headers.

## Three-font system (CRITICAL)

| Role | Font | When to use |
|---|---|---|
| Prose, labels, descriptions | **Inter** (or system sans) | Anything readable — names, descriptions, sentence text, ARIA labels |
| Numbers, tickers, codes, timestamps | **IBM Plex Mono** (or JetBrains Mono) | EVERY numeric/symbolic value: prices, percentages, dates, IDs |
| Section headers, hero display | **Barlow Condensed** (or any condensed display) | Section titles, page headers, hero treatments |

**Hard rules:**
- Never render a number in a proportional/sans font — column misalignment is jarring.
- Never render long body text in mono — readability tanks.
- Set `body` to the sans font; reach for mono explicitly via a class on every numeric element.

## Tabular numerals (NON-NEGOTIABLE for data UIs)

Apply `font-feature-settings: "tnum" 1` to all monospace usage. This forces equal-width digits so `$1,234` and `$9,999` align column-wise.

```css
.font-mono, code, pre, [class*="tabular"] {
  font-feature-settings: "tnum" 1;
}
```

Tailwind shortcut: `tabular-nums` class on individual elements. CSS rule above is preferred — applies globally.

## Color palette structure

A modern dark dashboard needs:
- **3-stop dark background** for layered depth (e.g., `#060A0F` → `#090E1A` → `#0D1322`)
- **3-stop text** primary/secondary/tertiary (~80%/55%/25% perceived brightness)
- **4–5 accent colors**: one cool primary (blue/teal), one positive (green), one negative (red), optional warning (amber), optional category accent (purple)
- **Border colors** using the primary accent at low alpha (8–22% for resting, 35–55% for hover/focus)

**Saturation tradeoff:** Highly saturated neon colors (`#00FF41`, `#FF1744`) feel "demo-y" or "gamer." Slightly muted versions (`#2bd07c`, `#ff4d5e`) feel more "professional/financial." Pick a lane based on product personality.

## Spacing & radii

- **Card padding:** 12–24px (`p-3` to `p-6`)
- **Card border radius:** 8–14px (`rounded-lg` to `rounded-xl`) — small radii (≤6px) read as "data table"; medium reads as "modern dashboard"
- **Pill/tag radius:** `rounded-full` (999px)
- **Input radius:** match card radius for visual cohesion
- **Section gap:** 24–32px (`space-y-6` to `space-y-8`)
- **Inline gap:** 12px (`gap-3`) is the default conversation-rate

## Hover & focus patterns

**Hover lift for interactive cards:**
```css
.card:hover {
  transform: translateY(-2px);
  border-color: var(--accent);
  box-shadow: 0 0 0 1px var(--accent-35), 0 0 24px var(--accent-18);
}
.card { transition: all 220ms cubic-bezier(0.2, 0.8, 0.2, 1); }
```

**Universal focus ring** (via `:focus-visible`, not `:focus` — keyboard-only):
```css
:focus-visible {
  outline: none;
  box-shadow: 0 0 0 1px rgba(62,142,255,0.55), 0 0 0 4px rgba(62,142,255,0.10);
}
```

The `4px outer ring at 10% alpha + 1px inner at 55% alpha` recipe is a clean focus indicator that works on any background.

## Visual depth — three reusable recipes

1. **Glass surface:**
   ```css
   background: linear-gradient(180deg, rgba(13,19,34,0.92), rgba(9,14,26,0.85));
   border: 1px solid rgba(62,142,255,0.14);
   backdrop-filter: blur(8px);
   ```

2. **Premium hero card:**
   ```css
   background: linear-gradient(160deg, rgba(15,22,38,0.95), rgba(9,14,26,0.92), rgba(0,229,204,0.04));
   border: 1px solid rgba(0,229,204,0.18);
   box-shadow: 0 8px 40px rgba(0,0,0,0.45), inset 0 1px 0 rgba(0,229,204,0.10);
   ```

3. **Glow halo for active/hover state:**
   ```css
   box-shadow: 0 0 0 1px rgba(0,229,204,0.55), 0 0 24px rgba(0,229,204,0.18);
   ```

Pattern: outer glow + 1px crisp ring is sharper than a single big shadow.

## Hero numbers (the headline value)

```jsx
<div style={{
  fontFamily: 'monospace',
  fontSize: 'clamp(40px, 6vw, 64px)',
  fontWeight: 700,
  letterSpacing: '-0.02em',  // tighter at big sizes
  textShadow: '0 0 24px rgba(teal, 0.30)',
  fontFeatureSettings: '"tnum" 1',
}}>
  $1,234,567
</div>
```

Key moves:
- `clamp(40px, 6vw, 64px)` — fluid scaling without media queries
- Negative letter-spacing tightens at large sizes (avoids that "spaced-out" look)
- Tabular numerals critical at hero scale
- Optional pulsing text-shadow for "live" feel (4s ease cycle, ±20% glow intensity)

## Component anatomy

**Pill / tag** (status, category):
- `rounded-full`, 10–11px font, `tracking-widest`, `uppercase`
- Border + tinted bg using the same hue
- Optional dot prefix for status (3px circle with glow)

**Section header**:
- Numbered prefix badge (`01`, `02`) OR a small accent line via `::before`
- Bold display font
- Optional subtitle (mono, muted)
- Right-side action buttons aligned

**Card with data**:
- Top accent border (2px) tinted to the primary signal (up = green, down = red, neutral = blue)
- Hover lift + glow
- Title row: ticker (mono, bold) + name (truncated) + right-aligned badges
- Body: data grid, evenly spaced
- Footer: action buttons (Remove / Refresh)

## Empty / Loading / Error states

**Empty** — clickable, inviting:
- Dashed border (subtle, ~20% opacity)
- Action verb in the title ("CLICK TO ADD HOLDINGS")
- Hover state brightens border
- Don't just show "Empty" — show the CTA.

**Loading** — keep layout, animate placeholders:
- Skeleton pills with `shimmer` animation (1.4s ease-in-out)
- Same dimensions as final content (no layout shift)
- Avoid showing "..." spinners for >2 seconds

**Error** — red accent + retry:
- Red border-top stripe (2px)
- Symbol/error message in mono
- RETRY button (the user's most likely next action)
- Optional offline indicator if applicable

## Accessibility musts

- `:focus-visible` ring on every interactive element
- Color is never the *only* signal (pair with icon/text/label)
- Contrast ratio ≥ 4.5:1 on all body text against its background
- Animations respect `prefers-reduced-motion` (skip lift/glow/shimmer)
- Number inputs: `inputMode="numeric"` for mobile, `aria-label` for screen readers

## What NOT to do

- ❌ Numbers in sans-serif (`$1,234.56` reads jaggedly without tabular figures)
- ❌ Pure black `#000` backgrounds (use warm dark like `#060A0F`)
- ❌ Solid mid-tone backgrounds on cards (use gradient or transparent overlay)
- ❌ Skip focus rings to "look cleaner" — accessibility regression
- ❌ Heavy drop shadows on cards (looks 2010-era; use crisp 1px ring + diffuse glow instead)
- ❌ More than 3 type families
- ❌ Gradient text on body copy (only on hero / accents)
- ❌ Animations on every element (reserve for accents and state changes)

## Pre-merge UI checklist

Before approving any UI PR:
- [ ] All numeric values use mono + tabular numerals
- [ ] All interactive elements have hover state + focus-visible ring
- [ ] Empty / loading / error states all designed (not just happy path)
- [ ] Card radii consistent (no random 4px-here / 12px-there)
- [ ] No magic hex values — pull from defined token palette
- [ ] Dark-mode contrast checked (light text on dark must hit AA)
- [ ] Headlines use the display font, body uses sans, numbers use mono — verify per element

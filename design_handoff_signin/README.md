# Handoff: Sign-in screen (Lists)

## Overview

This package documents the **sign-in screen** for the Lists app — the first
view a logged-out visitor sees at `/`. It is a single-purpose surface: email,
password, sign in. There is intentionally no marketing copy, no
"Forgot password?" link, and no "Create account" link in this iteration.

The chosen direction is **B — Index leader**: a card-less form whose fields
are styled like rows of a table of contents (uppercase mono label · dotted
leader · right-aligned value), reusing the visual vocabulary of the rest of
the Lists app.

## About the design files

Everything in this folder is a **design reference** — HTML/Vue prototypes
that show the intended look and behavior, not production code to ship.

The task is to **recreate this design in the target codebase's existing
environment**, using its established patterns:
- The Lists app is being built with **Nuxt 4 + Tailwind CSS 4**, so
  `SignIn.vue` is a near-drop-in for that stack and `tokens.css` plugs into
  Tailwind's `@theme` block.
- For any other stack (React, SwiftUI, native, etc.), use `SignIn.html` as
  the canonical visual + behavioral spec and reimplement using your existing
  component primitives.

If no framework has been chosen yet, Nuxt 4 + Tailwind 4 is the assumed
target — match what's already in `handoff/` (the rest of the Lists app).

## Fidelity

**High-fidelity.** Colors, typography, spacing, and radii are final. The
developer should reproduce this pixel-for-pixel using their codebase's
existing component libraries and style primitives.

## Screens

### 1. Sign in (`/` for unauthenticated users)

- **Name:** Sign in
- **Purpose:** A returning user enters their email + password and lands in
  the lists overview.
- **Layout:**
  - Full-viewport, centered both axes.
  - Padding: `24px` on all sides of the viewport.
  - Inner column: `width: 100%; max-width: 380px;` `display: flex;
    flex-direction: column; gap: 28px`.
  - Three stacked blocks inside the column: header → form → (nothing else).
- **Background:** flat `--bg` (`#fbf2ef` warm). No card, no shadow, no
  border around the form.

#### Header block

| Element | Spec |
|---|---|
| `<h1>Lists</h1>` | Geist 500, **36px**, line-height **1**, letter-spacing **−0.03em**, color `--ink`. Margin 0. |
| `<p>` tagline | "Sign in to pick up where you left off." Geist 400, **14px**, letter-spacing **−0.005em**, color `--ink-muted`. Margin: `10px 0 0`. |

#### Form block

The form is `display: flex; flex-direction: column;`. No gap — the rows
own their own padding.

**Field row** (used twice, for Email and Password):
- Container: `<label>`, `display: flex; align-items: baseline; gap: 10px;
  padding: 14px 0; border-bottom: 0.5px solid --line`.
- **Label** (`<span>`): JetBrains Mono 400, **11px**, uppercase,
  letter-spacing **0.04em**, color `--ink-faint`. Fixed width **64px**,
  `flex-shrink: 0`.
- **Dotted leader** (`<span aria-hidden>`): the signature element.
  - `position: relative; top: -3px;` — visually aligns the dots with the
    text x-height instead of the baseline.
  - `flex: 0 0 12px; min-width: 12px;` — stays a fixed gap; doesn't grow
    to push the input around.
  - `border-bottom: 1.5px dotted --line-strong`.
- **Input**: `flex: 1; min-width: 0; border: 0; background: transparent;
  outline: none; text-align: right;` Geist 400, **15px**, color `--ink`.
  Placeholder: color `--ink-faint`.
- **Email row:** input `type="email"`, placeholder `you@example.com`,
  `autocomplete="email"`.
- **Password row:** input `type="password"`, placeholder `••••••••`
  (8 × U+2022), `autocomplete="current-password"`.

**Submit row:**
- Wrapper: `<div>` with `margin-top: 22px`.
- Button: full-width.
  - `width: 100%; padding: 12px 20px; border-radius: 12px; border: 0;`
  - `background: --ink; color: --bg;`
  - Geist 500, **15px**, letter-spacing **−0.005em**.
  - `box-shadow: 0 6px 18px rgba(0,0,0,0.10), 0 1px 2px rgba(0,0,0,0.06);`
  - `display: inline-flex; align-items: center; justify-content: center;
    gap: 8px;`
  - Children: text "Sign in" + 14×14 right-arrow SVG (stroke 1.75,
    `M5 12h14M13 6l6 6-6 6`, currentColor, round caps & joins).
- No hover state required for this iteration.

There is no "Forgot password?", no "Create account", no OAuth buttons,
no checkbox row, and no error region. Validation, if you add it, should
appear as a single-line message below the submit button using
`color: --danger` (defined in `tokens.css`).

## Interactions & behavior

- **Submit:** the form fires a normal submit event. Wire it to your auth
  endpoint. The Vue component emits `submit` with `{ email, password }`.
- **Enter key:** native form behavior — Enter in either field submits.
- **Autofocus:** none specified. Let the browser's default behavior (and
  any password manager extension) handle focus.
- **Animations / transitions:** none. The screen is intentionally still.
- **Loading state:** not designed yet. When you implement, the established
  pattern is to swap the button label to "Signing in…" and disable the
  button — no spinner.
- **Error state:** not designed yet. Place a single line of `--danger`
  text directly below the button, 13px, `margin-top: 10px`.
- **Success:** navigate to `/` (lists overview).
- **Responsive:** the column maxes out at 380px and centers; nothing else
  changes between mobile and desktop. Already correct down to ~320px wide
  with 24px page padding.
- **Reduced motion:** nothing to disable — there are no animations.

## State management

Local component state only:

```ts
const email = ref('')
const password = ref('')
```

The component does not own auth state. It emits `submit` and the parent
(or a `useAuth()` composable / Pinia store) is responsible for:
1. Posting credentials to the auth endpoint.
2. Storing the session token (cookie or `useState`).
3. Navigating to the lists overview on success.
4. Surfacing errors back into the component (you'll add a prop /
   composable hook when you wire this up).

## Design tokens

All values come from `tokens.css` (in this folder; identical to the one
in `handoff/tokens.css` for the rest of the app).

### Colors — warm theme (default)

| Token | Hex | Used for |
|---|---|---|
| `--bg` | `#fbf2ef` | Page background |
| `--surface` | `#ffffff` | (unused on this screen — no card) |
| `--ink` | `#1a1814` | Headline, input value, button background |
| `--ink-muted` | `#6b665e` | Tagline |
| `--ink-faint` | `#a39c91` | Field labels, placeholders |
| `--line` | `rgb(26 24 20 / 0.08)` | Field-row bottom border |
| `--line-strong` | `rgb(26 24 20 / 0.14)` | Dotted leader |
| `--accent` | `#d97757` | (unused on this screen — reserved for focus) |
| `--danger` | `#c2410c` | Reserved for error message |

The other three palettes (`paper`, `cool`, `midnight`) are also defined in
`tokens.css` and selected via `[data-theme="..."]` on any ancestor — no JS
re-render needed.

### Typography

| Token | Family | Where |
|---|---|---|
| `--font-display` | Geist (400/500) | Headline + tagline + input + button |
| `--font-mono` | JetBrains Mono (400) | Field labels |

Specific sizes:
- Headline: **36px / 500 / -0.03em / 1.0**
- Tagline: **14px / 400 / -0.005em**
- Field label: **11px / 400 / 0.04em uppercase**
- Input value: **15px / 400**
- Button: **15px / 500 / -0.005em**

### Spacing

- Page padding: **24px**
- Column max-width: **380px**
- Header → form gap: **28px**
- Headline → tagline: **10px**
- Field row vertical padding: **14px**
- Submit margin-top: **22px**
- Button padding: **12px / 20px**

### Radii & shadows

- Button radius: **12px**
- Button shadow: `0 6px 18px rgba(0,0,0,.10), 0 1px 2px rgba(0,0,0,.06)`
- Field rows: 0.5px bottom border (no radius — they're flat).
- Dotted leader: 1.5px dotted bottom border.

## Assets

- **Right-arrow icon:** inline SVG, 14×14, stroke 1.75. No icon library
  required. Replace with your icon system (`@nuxt/icon`, `lucide-vue`,
  etc.) if you have one.
- **Fonts:** Geist + JetBrains Mono. The reference HTML loads them from
  Google Fonts; in Nuxt prefer `@nuxtjs/google-fonts` with weights
  400/500 for Geist and 400 for JetBrains Mono, `display: swap`.
- No images, no logo file, no illustrations.

## Files in this handoff

| File | Purpose |
|---|---|
| `README.md` | This document. |
| `SignIn.html` | Standalone reference — open in a browser to see the canonical render. No JS, no dependencies beyond Google Fonts. |
| `SignIn.vue` | Drop-in Nuxt 4 / Tailwind 4 component. Emits `submit`. |
| `tokens.css` | Tailwind 4 `@theme` block + `[data-theme]` palettes. Identical to `handoff/tokens.css` — if you've already wired that one in, skip this. |
| `reference/Homepage.html` | The original three-direction exploration on a design canvas (A centered card, B index leader **← chosen**, C flat-on-canvas). Useful as context for why B was picked. |
| `reference/homepage.jsx` | React source for all three directions. |
| `reference/design-canvas.jsx` | Pan/zoom canvas component used by the exploration. Not needed in production. |

## Wiring it into the app

Once auth is in place, the page-level wiring should look roughly like:

```vue
<!-- pages/index.vue (or middleware-protected route) -->
<script setup lang="ts">
import SignIn from '~/components/SignIn.vue'
const { signIn } = useAuth()                   // your composable
async function onSubmit({ email, password }) {
  await signIn(email, password)
  await navigateTo('/lists')
}
</script>

<template>
  <div data-theme="warm">
    <SignIn @submit="onSubmit" />
  </div>
</template>
```

The `data-theme` wrapper means a future "remember last theme" preference
can flip palettes without touching `SignIn.vue`.

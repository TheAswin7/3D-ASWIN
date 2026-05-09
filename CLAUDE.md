# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev` — Vite dev server on port 3000, host `0.0.0.0`.
- `npm run build` — production build (Vite).
- `npm run preview` — serve the built output.
- `npm run lint` — type-check only (`tsc --noEmit`); there is no ESLint config.
- `npm run clean` — `rm -rf dist`.

There is no test runner configured; do not invent one when asked to "run tests."

## Environment & Vite quirks

- `GEMINI_API_KEY` is wired through [vite.config.ts](vite.config.ts) into `process.env.GEMINI_API_KEY` at build time. As of now no source file actually reads it — it's leftover from the AI Studio template. The `@google/genai` dep is installed but unused.
- Path alias `@/*` resolves to the **repo root** (not `src/`). Most app code uses relative imports anyway; mirror the existing style of the file you're editing rather than introducing `@/` arbitrarily.
- HMR is force-disabled when `DISABLE_HMR=true` (used by AI Studio to prevent flicker during agent edits). Don't remove this conditional.

## Architecture

This is a single-page React 19 + Vite "Cinematic Developer Portfolio." The visual concept drives the structure: a long vertical scroll where each section is taller than the viewport and pins its content via CSS `position: sticky` while you scroll through it.

### Scroll system — the core abstraction

Each `<section>` has class `panel` and uses the same pattern:

```jsx
<section className="panel min-h-[Nvh] ..."> {/* tall outer */}
  <div className="sticky top-0 h-screen ..."> {/* pinned inner */}
    {/* animated content */}
  </div>
</section>
```

The outer section's height (e.g. `h-[250vh]`, `min-h-[300vh]`, `h-[400vh]`) is what gives the user "scroll distance" to drive animations. The inner `sticky top-0 h-screen` keeps the visible content pinned to the top of the viewport for that whole window. **Animations are driven by Framer Motion's `useScroll` + `useTransform`**, with one `useScroll({ target: ref, offset: [...] })` block per section near the top of `App`. Hero uses `useSpring` to smooth the 144-frame scrubber.

There used to be a GSAP `ScrollTrigger` `useLayoutEffect` that pinned every `.panel` and snapped to `1/(panels.length-1)` increments. It was removed because (a) the snap math assumed equal-height panels but the panels are 250/300/400/300/300/150vh, so it snapped users between sections, and (b) the GSAP pin duplicated the inner `sticky top-0 h-screen` and forced sections to `position: fixed`, which let high-z panels overlay earlier ones. Don't reintroduce it without solving both problems. The `panel` class is still on every section and is safe to keep — it's just unused now.

### Hero frame scrubber

The hero plays a 144-frame JPEG sequence (`public/frames/ezgif-frame-001.jpg` … `144`) scrubbed by scroll position via `useTransform` + `useSpring`. `FrameDisplay` renders one frame and toggles opacity based on `Math.round(activeIndex) === index`. There is a `picsum.photos` fallback in `onError` if a frame is missing — keep that fallback when editing the component, since the frame set is large and easy to break.

### File layout

- [src/App.tsx](src/App.tsx) — ~1.4k lines containing the nav, every section (hero, about, tech, experience, projects, contact), and all the scroll/parallax wiring. Section data (`experiences`, `techStack`, `projects`, `services`, `navLinks`) is defined inline at the top of the component. Edit data here, not in a separate file.
- [src/components/SolarSystemTech.tsx](src/components/SolarSystemTech.tsx) — the Tech section's 3D scene (react-three-fiber + drei + postprocessing). Planet textures live in [public/planets/](public/planets/). `TECH_DATA` at the top of the file is the source of truth for orbit/planet config.
- [src/components/TechTree.tsx](src/components/TechTree.tsx) — alternative 2D tech visualization with a particle canvas background. Uses the `techStack` array shape from `App.tsx`.
- [src/components/ui/](src/components/ui/) — small Framer-Motion-based primitives (`background-paths`, `text-effect`, `text-reveal`, `button`). These follow shadcn-style composition with `class-variance-authority` + the `cn()` helper.
- [src/lib/utils.ts](src/lib/utils.ts) — only exports `cn()` (clsx + tailwind-merge). Use it for conditional classNames.
- [src/index.css](src/index.css) — Tailwind v4 (`@import "tailwindcss"`) with a custom `@theme` block defining font families (Anton/Inter/Space Grotesk/Orbitron/JetBrains Mono) and a `noise-overlay` utility used on the root container.

### Styling

- Tailwind v4 via the `@tailwindcss/vite` plugin — there is no `tailwind.config.js`. Theme tokens are declared inline in [src/index.css](src/index.css) under `@theme`.
- The accent color throughout is `orange-500` (`#ff6a00` in 3D scene); base background is `#030303` / `bg-black`.
- Custom utilities to know about: `glass-surface`, `mask-fade-bottom`, `noise-overlay`, `vertical-rl`, `custom-scrollbar`, `text-glow`, `bg-gradient-radial`.

## React/TS notes

- React 19 + StrictMode (see [src/main.tsx](src/main.tsx)) — components render twice in dev. Don't add side effects outside `useEffect` to "fix" this.
- TypeScript is configured with `noEmit` and `allowImportingTsExtensions` — imports may include `.tsx` extensions (see `import App from './App.tsx'`).
- `express` and `@types/express` are dependencies but there is no server file in the tree; treat them as unused unless the user introduces a server.
dd
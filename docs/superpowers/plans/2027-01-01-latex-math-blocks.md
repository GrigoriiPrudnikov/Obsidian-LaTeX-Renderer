# LaTeX Math Blocks Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Obsidian plugin rendering ```latex fenced blocks as math via Obsidian's MathJax.
**Architecture:** Pure parser (`src/parse.ts`) turns block source into segments; `src/render.ts` maps segments to DOM using `renderMath`/`finishRenderMath`; `main.ts` registers code block processors + settings.
**Tech Stack:** TypeScript, esbuild, obsidian API, vitest.
**Spec:** `docs/superpowers/specs/2027-01-01-latex-math-blocks-design.md`

## Global Constraints
- No bundled math engine; only `renderMath` from `obsidian`.
- Default languages: `latex`. Optional: `tex`, `math`.
- `isDesktopOnly: false`.

## Review Focus
- Escaped dollar `\$` in text must not open math → test in Task 1.
- Unclosed delimiter (`$x + 1` with no closing) → rendered as text, not swallowed → test in Task 1.
- `$$` must be matched before `$` → test in Task 1.
- Empty / whitespace-only block → renders nothing, no error → test in Task 1.
- Standalone `\begin{align}…\end{align}` between prose → display segment → test in Task 1.

---

### Task 1: Parser
**Files:** Create `src/parse.ts`, `tests/parse.test.ts`, `package.json`, `tsconfig.json`, `vitest` config via package.json.
**Produces:**
- `type Segment = { kind: "text" | "inline" | "display"; content: string }`
- `stripDocument(src: string): string`
- `parseBlock(src: string): Segment[]`

Tests (vitest):
- pure `\frac12` → `[{display,"\\frac12"}]`
- `Let $x$ be` → text/inline/text
- `$$a$$`, `\[a\]` → display; `\(a\)` → inline
- `\$5 and $x$` → text contains `$5`, one inline `x`
- `$x + 1` unclosed → single text
- prose + `\begin{align}a\end{align}` → display contains full environment
- document with `\documentclass`/`\usepackage`/`\begin{document}` → preamble removed
- `"   "` → `[]`

### Task 2: Render + plugin
**Files:** Create `src/render.ts`, `main.ts`, `manifest.json`, `esbuild.config.mjs`, `styles.css`, `README.md`.
**Consumes:** `parseBlock`.
**Produces:** `renderLatexBlock(src: string, el: HTMLElement): void`; plugin class with settings `{ languages: string[] }`.
- Text segments: split on blank lines into `<p>`; inline via `renderMath(c,false)`, display via `renderMath(c,true)`; call `finishRenderMath()` once.
- Error: MathJax error node (`mjx-merror` / `[data-mjx-error]`) → add class `latex-block-error` + show source.
- Copy button `.latex-block-copy` → `navigator.clipboard.writeText(src)`.
- Verify: `npm run build` produces `main.js`; `npx tsc --noEmit` clean.

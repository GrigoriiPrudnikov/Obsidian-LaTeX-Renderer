# LaTeX math code blocks for Obsidian — design

## Intent
User pastes LLM math answers into Obsidian. LLMs wrap LaTeX in ```latex fences, which Obsidian shows as code. The plugin renders those blocks as math. Math only.

## Approaches
- **Obsidian's built-in MathJax via `renderMath`/`finishRenderMath` (picked)** — identical look to native `$$`, zero bundle weight, works on mobile.
- Bundle KaTeX — bigger, visually inconsistent with rest of vault. Rejected.
- Real TeX engine (Tectonic) — user only needs math. Rejected.

## Behavior
Block content is classified:
1. **Document** — contains `\documentclass` or `\begin{document}`: strip preamble (`\documentclass`, `\usepackage`, `\title`, `\author`, `\date`, `\maketitle`, `\begin/\end{document}`), then treat body as case 2/3.
2. **Mixed** — contains delimiters `$$…$$`, `\[…\]`, `$…$`, `\(…\)`: text segments render as plain text (paragraphs by blank lines), inline math inline, display math as block. Math environments (`\begin{align}` etc.) standing alone in text count as display math.
3. **Pure** — otherwise: whole block is one display equation.

- Parse errors: shown in red with the source.
- Hover copy button copies original source.
- Setting: fence languages to handle (default `latex`; `tex`, `math` optional). Changing requires reload.
- Reading view + Live Preview, desktop + mobile.

## Non-goals
TikZ, unsupported packages, LaTeX outside code fences.

## Build
TypeScript, esbuild, standard plugin template layout. Pure parsing logic in `src/parse.ts` with unit tests (vitest).

# LaTeX Math Blocks for Obsidian

Renders ` ```latex ` code blocks as math using Obsidian's built-in MathJax — handy for pasting LLM math answers.

Handles three kinds of block:
- **Pure math** → one centered equation
- **Text with `$…$`, `$$…$$`, `\(…\)`, `\[…\]`** → prose with inline/display math
- **Full documents** (`\documentclass … \begin{document}`) → preamble stripped, body rendered

Bad LaTeX shows a red error with the source. Hover a block for a copy button.
Settings let you also render ` ```tex ` and ` ```math ` blocks (reload after changing).

## Install (manual)
```sh
npm install && npm run build
mkdir -p "<vault>/.obsidian/plugins/latex-math-blocks"
cp main.js manifest.json styles.css "<vault>/.obsidian/plugins/latex-math-blocks/"
```
Then enable **LaTeX Math Blocks** in Settings → Community plugins.

## Develop
- `npm run dev` — watch build
- `npm test` — parser tests

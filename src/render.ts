import { finishRenderMath, renderMath, setIcon } from "obsidian";
import { parseBlock, Segment } from "./parse";

function renderSegment(seg: Segment, host: HTMLElement): void {
	const math = renderMath(seg.content, seg.kind === "display");
	if (math.querySelector("mjx-merror, [data-mjx-error]")) {
		const err = host.createDiv({ cls: "latex-block-error" });
		const msg =
			math.querySelector("[data-mjx-error]")?.getAttribute("data-mjx-error") ??
			math.textContent ??
			"Invalid LaTeX";
		err.createDiv({ cls: "latex-block-error-msg", text: msg });
		err.createEl("pre", { text: seg.content });
		return;
	}
	if (seg.kind === "display") {
		host.createDiv({ cls: "latex-block-display" }).appendChild(math);
	} else {
		host.appendChild(math);
	}
}

/** Render a ```latex block's source into `el`. */
export async function renderLatexBlock(src: string, el: HTMLElement): Promise<void> {
	const root = el.createDiv({ cls: "latex-block" });

	const copy = root.createEl("button", {
		cls: "latex-block-copy clickable-icon",
		attr: { "aria-label": "Copy LaTeX" },
	});
	setIcon(copy, "copy");
	copy.addEventListener("click", async (e) => {
		e.stopPropagation();
		await navigator.clipboard.writeText(src);
		setIcon(copy, "check");
		window.setTimeout(() => setIcon(copy, "copy"), 1500);
	});

	let para: HTMLElement | null = null;
	const paragraph = () => (para ??= root.createEl("p", { cls: "latex-block-text" }));

	for (const seg of parseBlock(src)) {
		if (seg.kind === "display") {
			para = null;
			renderSegment(seg, root);
		} else if (seg.kind === "inline") {
			renderSegment(seg, paragraph());
		} else {
			// Blank lines separate paragraphs; single newlines are soft breaks.
			const parts = seg.content.split(/\n\s*\n/);
			parts.forEach((part, idx) => {
				if (idx > 0) para = null;
				const t = part.replace(/\s*\n\s*/g, " ");
				if (t.trim()) paragraph().appendText(t);
			});
		}
	}

	await finishRenderMath();
}

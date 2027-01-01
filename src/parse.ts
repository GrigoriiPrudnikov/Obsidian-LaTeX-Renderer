export type SegmentKind = "text" | "inline" | "display";
export interface Segment {
	kind: SegmentKind;
	content: string;
}

const PREAMBLE_LINE = /^\s*\\(documentclass|usepackage|title|author|date|maketitle)\b.*$/gm;
const MATH_ENVS =
	"equation|align|alignat|gather|multline|flalign|eqnarray|displaymath|math|split|cases|[pbBvV]?matrix";
const ENV_START = new RegExp(`^\\\\begin\\{((?:${MATH_ENVS})\\*?)\\}`);

/** Remove a LaTeX document wrapper (preamble, \begin{document}) if present. */
export function stripDocument(src: string): string {
	if (!/\\documentclass|\\begin\{document\}/.test(src)) return src;
	let body = src;
	const begin = body.indexOf("\\begin{document}");
	if (begin !== -1) {
		body = body.slice(begin + "\\begin{document}".length);
		const end = body.indexOf("\\end{document}");
		if (end !== -1) body = body.slice(0, end);
	}
	return body.replace(PREAMBLE_LINE, "").trim();
}

interface ScanResult {
	segments: Segment[];
	/** True if any $, $$, \( or \[ delimiter produced math. */
	usedDelimiters: boolean;
}

/** Find the next index of `needle` at or after `from`, skipping backslash-escaped occurrences. */
function findClosing(src: string, needle: string, from: number): number {
	let i = from;
	while (i < src.length) {
		const idx = src.indexOf(needle, i);
		if (idx === -1) return -1;
		let backslashes = 0;
		for (let j = idx - 1; j >= 0 && src[j] === "\\"; j--) backslashes++;
		if (backslashes % 2 === 0) return idx;
		i = idx + 1;
	}
	return -1;
}

function scan(src: string): ScanResult {
	const segments: Segment[] = [];
	let text = "";
	let usedDelimiters = false;

	const pushText = () => {
		if (text) segments.push({ kind: "text", content: text });
		text = "";
	};
	const pushMath = (kind: SegmentKind, content: string) => {
		pushText();
		segments.push({ kind, content: content.trim() });
	};

	let i = 0;
	while (i < src.length) {
		const rest = src.slice(i);

		if (rest.startsWith("\\\\")) {
			text += "\\\\";
			i += 2;
			continue;
		}
		if (rest.startsWith("\\$")) {
			text += "$";
			i += 2;
			continue;
		}
		if (rest.startsWith("$$")) {
			const end = findClosing(src, "$$", i + 2);
			if (end !== -1) {
				pushMath("display", src.slice(i + 2, end));
				usedDelimiters = true;
				i = end + 2;
				continue;
			}
		} else if (rest.startsWith("$")) {
			const end = findClosing(src, "$", i + 1);
			if (end !== -1 && end > i + 1) {
				pushMath("inline", src.slice(i + 1, end));
				usedDelimiters = true;
				i = end + 1;
				continue;
			}
		} else if (rest.startsWith("\\[") || rest.startsWith("\\(")) {
			const display = rest[1] === "[";
			const closer = display ? "\\]" : "\\)";
			const end = src.indexOf(closer, i + 2);
			if (end !== -1) {
				pushMath(display ? "display" : "inline", src.slice(i + 2, end));
				usedDelimiters = true;
				i = end + 2;
				continue;
			}
		} else {
			const env = ENV_START.exec(rest);
			if (env) {
				const endTag = `\\end{${env[1]}}`;
				const end = src.indexOf(endTag, i + env[0].length);
				if (end !== -1) {
					pushMath("display", src.slice(i, end + endTag.length));
					i = end + endTag.length;
					continue;
				}
			}
		}

		text += src[i];
		i++;
	}
	pushText();

	return {
		segments: segments.filter((s) => s.kind !== "text" || s.content.trim() !== ""),
		usedDelimiters,
	};
}

/** Heuristic: does text outside math environments read like prose rather than math? */
function looksLikeProse(text: string): boolean {
	const stripped = text.replace(/\\[A-Za-z]+/g, " ");
	return /[A-Za-z]{2,}[\s,.:;]+[A-Za-z]{2,}/.test(stripped);
}

/** An unescaped $, \( or \[ means the author meant text with math in it. */
function hasDelimiterChar(src: string): boolean {
	return /(^|[^\\])(\\\\)*(\$|\\\(|\\\[)/.test(src);
}

/** Classify a code block's source into text / inline math / display math segments. */
export function parseBlock(src: string): Segment[] {
	const body = stripDocument(src).trim();
	if (!body) return [];

	const { segments, usedDelimiters } = scan(body);
	if (usedDelimiters || hasDelimiterChar(body)) return segments;

	const outside = segments
		.filter((s) => s.kind === "text")
		.map((s) => s.content)
		.join(" ");
	if (segments.some((s) => s.kind === "display") && looksLikeProse(outside)) {
		return segments;
	}
	return [{ kind: "display", content: body }];
}

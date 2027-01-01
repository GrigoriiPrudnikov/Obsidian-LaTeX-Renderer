import { describe, it, expect } from "vitest";
import { parseBlock, stripDocument } from "../src/parse";

describe("parseBlock", () => {
	it("treats pure math as one display segment", () => {
		expect(parseBlock("\\frac12")).toEqual([{ kind: "display", content: "\\frac12" }]);
	});

	it("treats multi-line pure math as one display segment", () => {
		expect(parseBlock("a = b \\\\\nc = d\n")).toEqual([
			{ kind: "display", content: "a = b \\\\\nc = d" },
		]);
	});

	it("splits inline math from text", () => {
		expect(parseBlock("Let $x$ be real")).toEqual([
			{ kind: "text", content: "Let " },
			{ kind: "inline", content: "x" },
			{ kind: "text", content: " be real" },
		]);
	});

	it("handles $$ and \\[ \\] as display, \\( \\) as inline", () => {
		expect(parseBlock("$$a$$")).toEqual([{ kind: "display", content: "a" }]);
		expect(parseBlock("\\[a\\]")).toEqual([{ kind: "display", content: "a" }]);
		expect(parseBlock("so \\(a\\)")).toEqual([
			{ kind: "text", content: "so " },
			{ kind: "inline", content: "a" },
		]);
	});

	it("matches $$ before $", () => {
		expect(parseBlock("x $$a$b$$ y")).toEqual([
			{ kind: "text", content: "x " },
			{ kind: "display", content: "a$b" },
			{ kind: "text", content: " y" },
		]);
	});

	it("does not open math on escaped dollar", () => {
		expect(parseBlock("costs \\$5 and $x$")).toEqual([
			{ kind: "text", content: "costs $5 and " },
			{ kind: "inline", content: "x" },
		]);
	});

	it("keeps unclosed delimiter as text", () => {
		expect(parseBlock("see $x + 1")).toEqual([{ kind: "text", content: "see $x + 1" }]);
	});

	it("treats a standalone environment between prose as display", () => {
		expect(parseBlock("We have\n\\begin{align}a&=b\\end{align}\nso done.")).toEqual([
			{ kind: "text", content: "We have\n" },
			{ kind: "display", content: "\\begin{align}a&=b\\end{align}" },
			{ kind: "text", content: "\nso done." },
		]);
	});

	it("returns nothing for empty blocks", () => {
		expect(parseBlock("   \n ")).toEqual([]);
	});

	it("strips document wrapper", () => {
		const src = [
			"\\documentclass{article}",
			"\\usepackage{amsmath}",
			"\\begin{document}",
			"\\maketitle",
			"Result: $x^2$",
			"\\end{document}",
		].join("\n");
		expect(parseBlock(src)).toEqual([
			{ kind: "text", content: "Result: " },
			{ kind: "inline", content: "x^2" },
		]);
	});
});

describe("stripDocument", () => {
	it("leaves non-documents alone", () => {
		expect(stripDocument("a+b")).toBe("a+b");
	});
});

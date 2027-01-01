import { App, loadMathJax, Plugin, PluginSettingTab, Setting } from "obsidian";
import { renderLatexBlock } from "./src/render";

interface LatexBlocksSettings {
	languages: string[];
	/** Font size of rendered blocks, in percent of normal text. */
	scale: number;
}

const OPTIONAL_LANGUAGES = ["latex", "tex", "math"];
const DEFAULT_SETTINGS: LatexBlocksSettings = { languages: ["latex"], scale: 100 };

export default class LatexBlocksPlugin extends Plugin {
	settings: LatexBlocksSettings = DEFAULT_SETTINGS;

	async onload() {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
		await loadMathJax();
		this.applyScale();

		for (const lang of this.settings.languages) {
			try {
				this.registerMarkdownCodeBlockProcessor(lang, (src, el) =>
					renderLatexBlock(src, el)
				);
			} catch (e) {
				console.warn(`LaTeX Blocks: could not register "${lang}" blocks`, e);
			}
		}

		this.addSettingTab(new LatexBlocksSettingTab(this.app, this));
	}

	applyScale() {
		document.body.style.setProperty("--latex-block-scale", `${this.settings.scale}%`);
	}

	onunload() {
		document.body.style.removeProperty("--latex-block-scale");
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}
}

class LatexBlocksSettingTab extends PluginSettingTab {
	constructor(app: App, private plugin: LatexBlocksPlugin) {
		super(app, plugin);
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();
		containerEl.createEl("p", {
			text: "Choose which code block names render as math. Reload Obsidian (or toggle the plugin) after changing.",
		});

		new Setting(containerEl)
			.setName("Math size")
			.setDesc("Size of rendered blocks, relative to normal text (%).")
			.addSlider((sl) =>
				sl
					.setLimits(80, 300, 10)
					.setValue(this.plugin.settings.scale)
					.setDynamicTooltip()
					.onChange(async (v) => {
						this.plugin.settings.scale = v;
						this.plugin.applyScale();
						await this.plugin.saveSettings();
					})
			);

		for (const lang of OPTIONAL_LANGUAGES) {
			new Setting(containerEl)
				.setName("```" + lang)
				.addToggle((t) =>
					t.setValue(this.plugin.settings.languages.includes(lang)).onChange(async (on) => {
						const set = new Set(this.plugin.settings.languages);
						on ? set.add(lang) : set.delete(lang);
						this.plugin.settings.languages = OPTIONAL_LANGUAGES.filter((l) => set.has(l));
						await this.plugin.saveSettings();
					})
				);
		}
	}
}

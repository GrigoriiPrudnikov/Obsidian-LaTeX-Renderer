import { App, loadMathJax, Plugin, PluginSettingTab, Setting } from "obsidian";
import { renderLatexBlock } from "./src/render";

interface LatexBlocksSettings {
	languages: string[];
}

const OPTIONAL_LANGUAGES = ["latex", "tex", "math"];
const DEFAULT_SETTINGS: LatexBlocksSettings = { languages: ["latex"] };

export default class LatexBlocksPlugin extends Plugin {
	settings: LatexBlocksSettings = DEFAULT_SETTINGS;

	async onload() {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
		await loadMathJax();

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

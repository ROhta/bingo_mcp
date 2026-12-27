import {defineConfig} from "vite-plus"
import {fileURLToPath} from "node:url"

// lint / fmt / test / staged の設定を集約する。ビルドは従来どおり esbuild.mjs（widget）と tsc（server）で行う。
export default defineConfig({
	resolve: {
		alias: {
			"@vendor/bingo/numberList": fileURLToPath(new URL("./vendor/bingo/src/ts/numberList.ts", import.meta.url)),
		},
	},
	// 自前テストのみ対象に限定。APM 生成物（apm_modules/ 等の同梱 .test ファイル）や
	// vendored を拾わないよう include を src 配下に絞る（vitest は .gitignore を見ない）。
	test: {environment: "node", include: ["src/**/*.test.ts"]},
	lint: {
		plugins: ["oxc", "typescript", "unicorn"],
		categories: {
			correctness: "error",
		},
		env: {
			builtin: true,
		},
		// APM 生成物（apm install 展開先）と vendored/ビルド成果物は探索対象外。
		ignorePatterns: ["node_modules/**", "dist/**", "vendor/**", "apm_modules/**", ".remember/**", ".claude/**", ".agents/**", ".codex/**", ".github/**"],
		rules: {
			// 旧 eslint / typescript-eslint の recommended にあり、correctness カテゴリに含まれないもの
			"no-case-declarations": "error",
			"no-empty": "error",
			"no-fallthrough": "error",
			"no-prototype-builtins": "error",
			"no-regex-spaces": "error",
			"no-var": "error",
			"prefer-const": "error",
			"prefer-rest-params": "error",
			"prefer-spread": "error",
			"preserve-caught-error": "error",
			"typescript/ban-ts-comment": "error",
			"typescript/no-empty-object-type": "error",
			"typescript/no-explicit-any": "error",
			"typescript/no-namespace": "error",
			"typescript/no-require-imports": "error",
			"typescript/no-unnecessary-type-constraint": "error",
			"typescript/no-unsafe-function-type": "error",
			"vite-plus/prefer-vite-plus-imports": "error",
		},
		overrides: [
			{files: ["src/widget/**/*.ts"], env: {browser: true}},
			{files: ["src/server/**/*.ts", "src/shared/**/*.ts", "*.mjs", "*.ts"], env: {node: true}},
		],
		options: {
			typeAware: true,
			typeCheck: true,
		},
		jsPlugins: [{name: "vite-plus", specifier: "vite-plus/oxlint-plugin"}],
	},
	fmt: {
		printWidth: 320, // Oxfmt の上限。旧 Prettier 設定 1000（実質折り返しなし）の代替
		tabWidth: 2,
		useTabs: true,
		semi: false,
		singleQuote: false,
		quoteProps: "as-needed",
		trailingComma: "all",
		bracketSpacing: false,
		bracketSameLine: false,
		arrowParens: "avoid",
		proseWrap: "always",
		endOfLine: "lf",
		sortPackageJson: false,
		// apm.lock.yaml は apm が書式の権威（apm install が再生成）。整形すると apm 本来の書式と毎回衝突して
		// 非冪等になるため除外する（apm.yml は人間編集の SoT なので整形対象のまま）。
		// AGENTS.md / CLAUDE.md は apm compile の生成物。
		ignorePatterns: ["node_modules/", "dist/", "vendor/", "docs/", "apm_modules/", ".remember/", ".claude/", ".agents/", ".codex/", "**/AGENTS.md", "**/CLAUDE.md", "LICENSE", "pnpm-lock.yaml", "apm.lock.yaml"],
	},
	staged: {
		"*.{ts,mjs,cjs}": ["vp lint --fix", "vp fmt"],
		"*.{html,css,json,md,yml,yaml}": "vp fmt",
	},
})

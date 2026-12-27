import {fmt, lint} from "@rohta/toolchain-config/vite"
import {defineConfig} from "vite-plus"
import path from "node:path"

// lint / fmt / test / staged の設定を集約する。ビルドは従来どおり esbuild.mjs（widget）と tsc（server）で行う。
export default defineConfig({
	resolve: {
		alias: {
			"@vendor/bingo/numberList": path.join(import.meta.dirname, "vendor/bingo/src/ts/numberList.ts"),
		},
	},
	// 自前テストのみ対象に限定。APM 生成物（apm_modules/ 等の同梱 .test ファイル）や
	// vendored を拾わないよう include を src 配下に絞る（vitest は .gitignore を見ない）。
	test: {environment: "node", include: ["src/**/*.test.ts"]},
	lint: {
		...lint,
		// APM 生成物（apm install 展開先）と vendored/ビルド成果物は探索対象外。
		ignorePatterns: [...lint.ignorePatterns, "dist/**", "vendor/**"],
		overrides: [
			{files: ["src/widget/**/*.ts"], env: {browser: true}},
			{files: ["src/server/**/*.ts", "src/shared/**/*.ts", "*.mjs", "*.ts"], env: {node: true}},
		],
	},
	fmt: {
		...fmt,
		// apm.lock.yaml は apm が書式の権威（apm install が再生成）。整形すると apm 本来の書式と毎回衝突して
		// 非冪等になるため除外する（apm.yml は人間編集の SoT なので整形対象のまま）。
		// AGENTS.md / CLAUDE.md は apm compile の生成物。
		ignorePatterns: [...fmt.ignorePatterns, "dist/", "vendor/", "docs/"],
	},
	staged: {
		"*.{ts,mjs,cjs}": ["vp lint --fix", "vp fmt"],
		"*.{html,css,json,md,yml,yaml}": "vp fmt",
	},
})

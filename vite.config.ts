import {fmt, lint, staged} from "@rohta/toolchain-config/vite"
import {defineConfig} from "vite-plus"
import path from "node:path"

export default defineConfig({
	resolve: {
		alias: {
			"@vendor/bingo/numberList": path.join(import.meta.dirname, "vendor/bingo/src/ts/numberList.ts"),
		},
	},
	test: {environment: "node", include: ["src/**/*.test.ts"]},
	lint: {
		...lint,
		ignorePatterns: [...lint.ignorePatterns, "dist/**", "vendor/**"],
		overrides: [
			{files: ["src/widget/**/*.ts"], env: {browser: true}},
			{files: ["src/server/**/*.ts", "src/shared/**/*.ts", "*.mjs", "*.ts"], env: {node: true}},
		],
	},
	fmt: {
		...fmt,
		ignorePatterns: [...fmt.ignorePatterns, "dist/", "vendor/", "docs/"],
	},
	staged,
})

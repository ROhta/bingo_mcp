import * as esbuild from "esbuild"
import {mkdir, readFile, writeFile} from "node:fs/promises"
import path from "node:path"

const result = await esbuild.build({
	entryPoints: ["src/widget/main.ts"],
	bundle: true,
	format: "iife",
	target: "es2022",
	write: false,
	loader: {".mp3": "dataurl"},
	// 相対パスだと cwd に依存する
	alias: {
		"@vendor/bingo/numberList": path.join(import.meta.dirname, "vendor/bingo/src/ts/numberList.ts"),
	},
})

const bundle = result.outputFiles[0]
if (!bundle) throw new Error("esbuild produced no output")
// バンドル JS 内に "</script>" が現れると HTML パーサが script を早期終了するためエスケープ
const safeScript = bundle.text.replaceAll(/<\/script>/gi, "<\\/script>")
const template = await readFile("src/widget/index.html", "utf-8")
await mkdir("dist", {recursive: true})
// safeScript は自前のバンドルで XSS に当たらない。
// 文字列で置換するとバンドル中の $& などが特殊パターンと解釈されて壊れるため、関数で渡す。
// nosemgrep
const html = template.replace("<!--BUNDLE-->", () => `<script>${safeScript}</script>`)
await writeFile("dist/mcp-app.html", html)
console.log("wrote dist/mcp-app.html")

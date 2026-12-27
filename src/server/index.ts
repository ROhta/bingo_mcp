import {McpServer} from "@modelcontextprotocol/server"
import {StdioServerTransport} from "@modelcontextprotocol/server/stdio"
import {registerAppResource, registerAppTool, RESOURCE_MIME_TYPE} from "@modelcontextprotocol/ext-apps/server"
import {readFile} from "node:fs/promises"
import path from "node:path"
import {z} from "zod"
import {describeDraw, drawFromState, freshGame} from "./game.ts"
import type {GameState} from "../shared/types.ts"

const RESOURCE_URI = "ui://bingo/board"

const gameStateSchema = z.object({
	remain: z.array(z.number()),
	history: z.array(z.number()),
	card: z.array(z.array(z.object({value: z.union([z.number(), z.literal("FREE")]), marked: z.boolean()}))),
})
const boardTool = {outputSchema: gameStateSchema, _meta: {ui: {resourceUri: RESOURCE_URI}}}

let game: GameState | null = null

function respond(state: GameState, text: string): {content: [{type: "text"; text: string}]; structuredContent: GameState} {
	game = state
	return {content: [{type: "text", text}], structuredContent: state}
}

const server = new McpServer({name: "bingo-mcp", version: "0.1.0"})

registerAppResource(server, RESOURCE_URI, RESOURCE_URI, {mimeType: RESOURCE_MIME_TYPE}, async () => {
	const html = await readFile(path.join(import.meta.dirname, "../../dist/mcp-app.html"), "utf-8")
	return {contents: [{uri: RESOURCE_URI, mimeType: RESOURCE_MIME_TYPE, text: html}]}
})

registerAppTool(server, "start_bingo", {...boardTool, title: "ビンゴを開始", description: "ビンゴ盤面を開く。既存があれば再開、無ければ新規。", inputSchema: z.object({mode: z.enum(["resume", "fresh"]).optional()})}, async ({mode}) => respond((mode === "fresh" ? null : game) ?? freshGame(), "ビンゴ盤面を開きました。"))

registerAppTool(server, "sync_state", {...boardTool, title: "状態同期", description: "ウィジェットからゲーム状態を保存する（抽選/マークの度に呼ばれる）。", inputSchema: z.object({state: gameStateSchema})}, async ({state}) => {
	const latest = state.history.at(-1)
	return respond(state, latest ? `抽選: ${latest}` : "同期しました。")
})

registerAppTool(server, "reset_game", {...boardTool, title: "リセット", description: "ゲームを初期化する。", inputSchema: z.object({})}, async () => respond(freshGame(), "リセットしました。"))

registerAppTool(
	server,
	"draw_number",
	{
		...boardTool,
		title: "番号を抽選",
		description: "次の番号を1つ抽選する（チャットからの「次引いて」用）。引いた番号はカードにあれば自動でマークされる。ユーザーにタップを促さず、戻り文（カードにあったか・リーチ/ビンゴ）をそのまま伝えること。",
		inputSchema: z.object({}),
	},
	async () => {
		const before = game ?? freshGame()
		const after = drawFromState(before)
		return respond(after, after === before ? "全て抽選済みです。" : describeDraw(after.card, after.history.at(-1)!))
	},
)

await server.connect(new StdioServerTransport())

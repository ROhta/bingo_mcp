import {App} from "@modelcontextprotocol/ext-apps"
import type {Card, GameState} from "../shared/types.ts"
import {isValidCard, judge, markNumber} from "./card.ts"
import {seedLocalStorage} from "./hydrate.ts"
import {drawNext} from "./draw.ts"
import NumberList from "@vendor/bingo/numberList"
import drumrollSound from "../../vendor/bingo/src/materials/drumroll.mp3"
import cymbalsSound from "../../vendor/bingo/src/materials/cymbals.mp3"

// チャットからの抽選では応答待ちの間 widget がまだ無いため、描画後にドラムロールの時間を取る
const REVEAL_DELAY_MS = 2000

let card: Card | null = null
let numberList: NumberList | null = null
let isRolling = false
let revealTimer: ReturnType<typeof setTimeout> | undefined

// 毎回生成するとデコードの分だけ鳴り出しが遅れるため、使い回す
const drumroll = new Audio(drumrollSound)
drumroll.loop = true
const cymbals = new Audio(cymbalsSound)

const element = (id: string): HTMLElement => {
	const found = document.getElementById(id)
	if (!found) throw new Error(`missing element #${id}`)
	return found
}
const board = element("board")
const status = element("status")
const latestNumber = element("latest")
const drawButton = element("draw")

function play(audio: HTMLAudioElement): void {
	audio.currentTime = 0
	audio.play().catch(() => {})
}

function setRolling(rolling: boolean): void {
	isRolling = rolling
	drawButton.textContent = rolling ? "STOP" : "START"
	if (rolling) play(drumroll)
	else drumroll.pause()
}

function render(current: Card): void {
	card = current
	board.replaceChildren(
		...current.map(column => {
			const row = document.createElement("div")
			row.append(
				...column.map(({value, marked}) => {
					const span = document.createElement("span")
					span.className = marked ? "cell marked" : "cell"
					span.textContent = String(value)
					return span
				}),
			)
			return row
		}),
	)
	const {bingoLines, reachLines} = judge(current)
	status.textContent = bingoLines.length ? "ビンゴ！" : reachLines.length ? `リーチ ${reachLines.length}` : ""
}

/** state を盤面へ反映し、成否を返す。hidden の番号はマークを伏せて描画する。 */
function applyState(state: GameState, hidden?: number): boolean {
	if (!isValidCard(state.card)) {
		status.textContent = "盤面データが不正です"
		return false
	}
	try {
		seedLocalStorage(state)
	} catch (error) {
		status.textContent = "ゲーム状態の復元に失敗しました"
		console.error(error)
		return false
	}
	numberList = new NumberList()
	render(state.card.map(column => column.map(cell => (cell.value === hidden ? {...cell, marked: false} : cell))))
	return true
}

function revealWithSuspense(state: GameState, latest: number): void {
	if (!applyState(state, latest)) return
	status.textContent = ""
	latestNumber.textContent = "？"
	play(drumroll)
	revealTimer = setTimeout(() => {
		revealTimer = undefined
		drumroll.pause()
		if (!applyState(state)) return
		latestNumber.textContent = String(latest)
		play(cymbals)
	}, REVEAL_DELAY_MS)
}

const app = new App({name: "Bingo", version: "0.1.0"})

app.addEventListener("toolresult", result => {
	const state = result.structuredContent as GameState | undefined
	if (!state) return
	const latest = state.history.at(-1)
	// 履歴を持って最初に描画されるのは、チャットからの抽選（draw_number）の結果
	if (!numberList && latest !== undefined) {
		revealWithSuspense(state, latest)
		return
	}
	// 途中の演出が後から古い state を戻さないよう、先に打ち切る
	clearTimeout(revealTimer)
	revealTimer = undefined
	setRolling(false)
	if (applyState(state)) latestNumber.textContent = String(latest ?? "")
})

drawButton.addEventListener("click", async () => {
	if (revealTimer !== undefined || !numberList || !card) return

	if (!isRolling) {
		if (numberList.remainList.length === 0) {
			status.textContent = "全て抽選済み"
			return
		}
		setRolling(true)
		latestNumber.textContent = "？"
		return
	}

	setRolling(false)
	const drawn = drawNext(numberList)
	if (drawn === null) {
		latestNumber.textContent = ""
		status.textContent = "全て抽選済み"
		return
	}
	latestNumber.textContent = String(drawn)
	render(markNumber(card, drawn))
	play(cymbals)
	try {
		await app.callServerTool({
			name: "sync_state",
			arguments: {state: {remain: numberList.remainList, history: numberList.historyList, card}},
		})
	} catch (error) {
		status.textContent = "同期に失敗しました（ローカルは進行済み）"
		console.error(error)
	}
})

void app.connect()

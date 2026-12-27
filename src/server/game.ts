import {generateCard, judge, markNumber, randomIndex} from "../widget/card.ts"
import type {Card, GameState} from "../shared/types.ts"

export function freshGame(): GameState {
	return {
		remain: Array.from({length: 75}, (_, index) => index + 1),
		history: [],
		card: generateCard(),
	}
}

/** 残りが空なら同じ参照を返す。 */
export function drawFromState(game: GameState): GameState {
	if (game.remain.length === 0) return game
	const index = randomIndex(game.remain.length)
	const drawn = game.remain[index]!
	return {
		remain: game.remain.toSpliced(index, 1),
		history: [...game.history, drawn],
		card: markNumber(game.card, drawn),
	}
}

/** card は番号をマークした後のもの。モデルが「タップして」と誤案内しないよう、自動マーク済みと明示する。 */
export function describeDraw(card: Card, drawn: number): string {
	if (!card.flat().some(cell => cell.value === drawn)) return `${drawn} を抽選。カードにはありませんでした。`
	const {bingoLines, reachLines} = judge(card)
	const status = bingoLines.length ? " 🎉 ビンゴ！" : reachLines.length ? ` リーチ ${reachLines.length}！` : ""
	return `${drawn} を抽選。カードにあったので自動でマークしました。${status}`
}

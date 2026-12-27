import {type Card, type Cell, COLUMN_RANGES, type Judgement, type Line} from "../shared/types.ts"

/** [0, maxExclusive) の乱数。剰余だと小さい値に偏るため、本家 NumberList と同じく 0〜1 に正規化して写像する。 */
export function randomIndex(maxExclusive: number): number {
	// maxExclusive の倍数に収まらない値は引き直し、余りの偏りを防ぐ
	const limit = 2 ** 32 - (2 ** 32 % maxExclusive)
	let random: number
	do {
		;[random = 0] = crypto.getRandomValues(new Uint32Array(1))
	} while (random >= limit)
	return random % maxExclusive
}

function pickFiveDistinct(min: number, max: number): number[] {
	const pool = Array.from({length: max - min + 1}, (_, i) => min + i)
	for (let i = pool.length - 1; i > 0; i--) {
		const j = randomIndex(i + 1)
		;[pool[i], pool[j]] = [pool[j]!, pool[i]!]
	}
	return pool.slice(0, 5)
}

export function generateCard(): Card {
	return COLUMN_RANGES.map(([min, max], col) => pickFiveDistinct(min, max).map((value, row) => (col === 2 && row === 2 ? {value: "FREE" as const, marked: true} : {value, marked: false})))
}

export function markNumber(card: Card, drawnNumber: number): Card {
	return card.map(col => col.map(cell => (cell.value === drawnNumber ? {...cell, marked: true} : cell)))
}

const ALL_LINES: Line[] = [
	...([0, 1, 2, 3, 4] as const).flatMap((index): Line[] => [
		{kind: "row", index},
		{kind: "col", index},
	]),
	{kind: "diag", index: 0},
	{kind: "diag", index: 1},
]

export function lineCells(card: Card, line: Line): Cell[] {
	if (line.kind === "row") return card.map(col => col[line.index]!)
	if (line.kind === "col") return card[line.index]!
	return card.map((col, i) => col[line.index === 0 ? i : 4 - i]!)
}

export function judge(card: Card): Judgement {
	const linesWithMarks = (count: number): Line[] => ALL_LINES.filter(line => lineCells(card, line).filter(cell => cell.marked).length === count)
	return {bingoLines: linesWithMarks(5), reachLines: linesWithMarks(4)}
}

export function isValidCard(value: unknown): value is Card {
	return (
		Array.isArray(value) && value.length === 5 && value.every(col => Array.isArray(col) && col.length === 5 && col.every((cell: unknown) => typeof cell === "object" && cell !== null && "value" in cell && "marked" in cell && (typeof cell.value === "number" || cell.value === "FREE") && typeof cell.marked === "boolean"))
	)
}

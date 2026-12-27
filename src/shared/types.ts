export type CellValue = number | "FREE"

export interface Cell {
	value: CellValue
	marked: boolean
}

/** 列優先 card[column][row]。列は B,I,N,G,O。5列×5行。 */
export type Card = Cell[][]

export type RowColIndex = 0 | 1 | 2 | 3 | 4
export type DiagIndex = 0 | 1

/** diag は 0=左上→右下, 1=右上→左下。 */
export type Line = {kind: "row"; index: RowColIndex} | {kind: "col"; index: RowColIndex} | {kind: "diag"; index: DiagIndex}

export interface Judgement {
	bingoLines: Line[]
	reachLines: Line[]
}

/** structuredContent（index signature 必須）に代入できるよう、interface ではなく type にする。 */
export type GameState = {
	remain: number[]
	history: number[]
	card: Card
}

/** 列 B/I/N/G/O の数値レンジ。isolatedDeclarations が `as const satisfies` を拒む（TS9010）ため satisfies は付けない。 */
export const COLUMN_RANGES = [
	[1, 15],
	[16, 30],
	[31, 45],
	[46, 60],
	[61, 75],
] as const

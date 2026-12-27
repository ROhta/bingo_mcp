import type {Card} from "../shared/types.ts"

const VALUES = [
	[1, 2, 3, 4, 5],
	[16, 17, 18, 19, 20],
	[31, 32, "FREE", 34, 35],
	[46, 47, 48, 49, 50],
	[61, 62, 63, 64, 65],
] as const

/** 値が固定のテスト用カード。FREE と marked の値だけがマーク済み。 */
export const testCard = (...marked: number[]): Card => VALUES.map(column => column.map(value => ({value, marked: value === "FREE" || marked.includes(value)})))

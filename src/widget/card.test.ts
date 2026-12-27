import {describe, expect, test, vi} from "vite-plus/test"
import {generateCard, isValidCard, judge, lineCells, markNumber, randomIndex} from "./card.ts"
import {COLUMN_RANGES} from "../shared/types.ts"
import {testCard} from "./testCard.ts"

describe("randomIndex", () => {
	test("maxExclusive=1 は常に 0", () => {
		for (let i = 0; i < 100; i++) expect(randomIndex(1)).toBe(0)
	})
	test("偏りの原因になる値は引き直す", () => {
		const values = [0xffffffff, 0xfffffffe]
		const spy = vi.spyOn(crypto, "getRandomValues").mockImplementation(array => {
			;(array as Uint32Array)[0] = values.shift()!
			return array
		})
		expect(randomIndex(3)).toBe(2)
		expect(spy).toHaveBeenCalledTimes(2)
		spy.mockRestore()
	})
})

describe("generateCard", () => {
	test("5列×5行で生成される", () => {
		const card = generateCard()
		expect(card).toHaveLength(5)
		for (const col of card) expect(col).toHaveLength(5)
	})
	test("各列が B/I/N/G/O レンジ内の重複なし数値", () => {
		const card = generateCard()
		for (const [c, col] of card.entries()) {
			const [min, max] = COLUMN_RANGES[c]!
			const values = col.map(cell => cell.value).filter(v => v !== "FREE")
			for (const v of values) {
				expect(v).toBeGreaterThanOrEqual(min)
				expect(v).toBeLessThanOrEqual(max)
			}
			expect(new Set(values).size).toBe(values.length)
		}
	})
	test("中央(列2,行2)は FREE かつ marked", () => {
		const card = generateCard()
		expect(card[2]![2]!.value).toBe("FREE")
		expect(card[2]![2]!.marked).toBe(true)
	})
	test("生成直後のマークは中央FREEの1個だけ", () => {
		expect(
			generateCard()
				.flat()
				.filter(c => c.marked),
		).toHaveLength(1)
	})
})

describe("markNumber", () => {
	test("該当値をマークし、元のカードは不変", () => {
		const card = testCard()
		const marked = markNumber(card, 1)
		expect(marked[0]![0]!.marked).toBe(true)
		expect(card[0]![0]!.marked).toBe(false)
		expect(marked[0]![0]).not.toBe(card[0]![0])
	})
	test("続けてマークしても、前のマークを保持する", () => {
		expect(markNumber(markNumber(testCard(), 1), 16)).toEqual(testCard(1, 16))
	})
	test("存在しない値は何も変えない", () => {
		const card = testCard()
		expect(markNumber(card, 99)[0]![0]!.marked).toBe(false)
	})
})

describe("judge", () => {
	test("行が全マークでビンゴ（FREE含む中央行）", () => {
		expect(judge(testCard(3, 18, 48, 63)).bingoLines).toContainEqual({kind: "row", index: 2})
	})
	test("列が全マークでビンゴ（FREE含む中央列）", () => {
		expect(judge(testCard(31, 32, 34, 35)).bingoLines).toContainEqual({kind: "col", index: 2})
	})
	test("対角0（左上→右下）が全マークでビンゴ", () => {
		expect(judge(testCard(1, 17, 49, 65)).bingoLines).toContainEqual({kind: "diag", index: 0})
	})
	test("対角1（右上→左下）が全マークでビンゴ", () => {
		expect(judge(testCard(5, 19, 47, 61)).bingoLines).toContainEqual({kind: "diag", index: 1})
	})
	test("複数ライン同時成立を全て返す", () => {
		const {bingoLines} = judge(testCard(3, 18, 48, 63, 31, 32, 34, 35))
		expect(bingoLines).toContainEqual({kind: "row", index: 2})
		expect(bingoLines).toContainEqual({kind: "col", index: 2})
	})
	test("あと1つでリーチ", () => {
		expect(judge(testCard(1, 16, 46, 61)).reachLines).toContainEqual({kind: "row", index: 0})
	})
	test("新規カード(FREEのみ)はビンゴもリーチも無い", () => {
		const {bingoLines, reachLines} = judge(testCard())
		expect(bingoLines).toEqual([])
		expect(reachLines).toEqual([])
	})
	test("3マークはリーチでもビンゴでもない", () => {
		const {bingoLines, reachLines} = judge(testCard(1, 16, 31))
		expect(reachLines).not.toContainEqual({kind: "row", index: 0})
		expect(bingoLines).toEqual([])
	})
	test("ビンゴ成立ラインは reachLines に含まれない（排他）", () => {
		const {bingoLines, reachLines} = judge(testCard(3, 18, 48, 63))
		expect(bingoLines).toContainEqual({kind: "row", index: 2})
		expect(reachLines).not.toContainEqual({kind: "row", index: 2})
	})
})

describe("lineCells", () => {
	test("diag1 は card[i][4-i] を返す", () => {
		expect(lineCells(testCard(), {kind: "diag", index: 1}).map(c => c.value)).toEqual([5, 19, "FREE", 47, 61])
	})
})

describe("isValidCard", () => {
	test("正しい5×5カードを受理する", () => {
		expect(isValidCard(generateCard())).toBe(true)
		expect(isValidCard(testCard())).toBe(true)
	})
	test("形状不正を拒否する", () => {
		expect(isValidCard(null)).toBe(false)
		expect(isValidCard("x")).toBe(false)
		expect(isValidCard([])).toBe(false)
		expect(isValidCard(generateCard().slice(0, 4))).toBe(false)
		expect(isValidCard([[{value: 1, marked: false}]])).toBe(false)
		expect(isValidCard([[{value: 1}]])).toBe(false)
	})
})

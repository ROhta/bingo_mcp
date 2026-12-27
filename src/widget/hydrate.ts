import type {GameState} from "../shared/types.ts"

/** 重複や remain と history の重なりは検査しない。 */
function assertBingoNumbers(name: string, value: unknown): number[] {
	if (Array.isArray(value) && value.every(n => Number.isInteger(n) && n >= 1 && n <= 75)) return value
	throw new Error(`hydrate: invalid ${name} — expected integer[] in [1,75], got ${JSON.stringify(value)}`)
}

/** vendored NumberList が読むキーへ state を書き込む。 */
export function seedLocalStorage({remain, history}: Pick<GameState, "remain" | "history">): void {
	localStorage.setItem("remainNumberList", JSON.stringify(assertBingoNumbers("remain", remain)))
	localStorage.setItem("historyNumberList", JSON.stringify(assertBingoNumbers("history", history)))
}

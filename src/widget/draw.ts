import NumberList from "@vendor/bingo/numberList"

export function drawNext(numberList: NumberList): number | null {
	const remain = numberList.remainList
	if (remain.length === 0) return null
	const index = numberList.generateRandomNumber(remain.length)
	const drawnNumber = remain[index]!
	numberList.remainList = remain.toSpliced(index, 1)
	numberList.historyList = [...numberList.historyList, drawnNumber]
	return drawnNumber
}

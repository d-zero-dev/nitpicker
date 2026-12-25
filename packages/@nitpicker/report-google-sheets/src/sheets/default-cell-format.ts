/**
 * すべてのセルに適用する既定の書式。
 * セルの幅より長いテキストは、折り返さずに、隣の空のセルにはみ出して表示する。
 */
export const defaultCellFormat = Object.freeze({
	wrapStrategy: 'OVERFLOW_CELL' as const,
});

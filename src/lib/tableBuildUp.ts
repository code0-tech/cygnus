import { stagger } from "@/lib/motion"

/*
 * Build-up timeline (seconds) shared by the comparison and pricing tables: rows rise in one after another, each status
 * mark pops in shortly after its row, and the highlight of the featured column fades in last. Everything has finished
 * within 1s, then the table is still.
 * The row step is 40ms, but shrinks for long tables so the last row still starts by LAST_ROW_START_MAX:
 * last row start + the 0.6s highlight must end before 1s.
 */
export const BUILD_UP_ROW_START = 0.1
const ROW_STEP = 0.04
const LAST_ROW_START_MAX = 0.35
const MARK_DELAY_AFTER_ROW = 0.15
export const BUILD_UP_HIGHLIGHT_DURATION = 0.6

export function getBuildUpTimeline(rowCount: number) {
    const step = rowCount > 1 ? Math.min(ROW_STEP, (LAST_ROW_START_MAX - BUILD_UP_ROW_START) / (rowCount - 1)) : ROW_STEP
    const rowDelay = (row: number) => stagger(row, BUILD_UP_ROW_START, step)
    return {
        /** Props for <Reveal> of the given row. */
        row: (row: number) => ({ i: row, start: BUILD_UP_ROW_START, step }),
        markDelay: (row: number) => rowDelay(row) + MARK_DELAY_AFTER_ROW,
        // Starts as the last row comes in, so it settles together with the rows instead of trailing behind them.
        highlightDelay: rowDelay(rowCount - 1),
    }
}

/** Hover tint of a table row (background only). */
export const BUILD_UP_ROW_HOVER = "transition-colors duration-(--dur-fast) ease-out hover:bg-white/[0.03] motion-reduce:transition-none"

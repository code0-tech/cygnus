import { dur, ease, stagger } from "@/lib/motion"
import { cn } from "@/lib/utils"
import { Card } from "@code0-tech/pictor"
import { m as motion } from "motion/react"
import React, { useId } from "react"
import { PLUS_MINUS_SPRING, PlusMinusIcon } from "./PlusMinusIcon"

interface FAQItemProps {
    index: number
    question: string
    answer: React.ReactNode
    isOpen: boolean
    onToggle: (index: number) => void
    className?: string
}

const AccordionItemComponent = ({ index, question, answer, isOpen, onToggle, className }: FAQItemProps) => {
    const answerId = useId()

    return (
        <Card color="secondary" className={cn("w-full min-w-0 max-w-full overflow-hidden p-0!", className)}>
            {/* The hover tint wraps question and answer, so an open item highlights as a whole. */}
            <div className="transition-colors hover:bg-white/2">
                <button
                    type="button"
                    onClick={() => onToggle(index)}
                    aria-expanded={isOpen}
                    aria-controls={answerId}
                    className="flex w-full min-w-0 cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left"
                >
                    <span className="typo-body min-w-0 flex-1 text-white warp-anywhere">{question}</span>
                    <PlusMinusIcon open={isOpen} className="text-tertiary" />
                </button>
                <motion.div
                    id={answerId}
                    initial={false}
                    // Stays mounted while closed (instead of AnimatePresence), so aria-controls always resolves and the
                    // answers remain in the server-rendered HTML for search engines.
                    animate={{ height: isOpen ? "auto" : 0, opacity: isOpen ? 1 : 0 }}
                    transition={{
                        height: PLUS_MINUS_SPRING,
                        opacity: { duration: dur.fast, delay: isOpen ? stagger(1, 0) : 0, ease },
                    }}
                    aria-hidden={!isOpen}
                    className="overflow-hidden"
                >
                    <div className="px-5 pb-5">
                        <div className="typo-body min-w-0 max-w-2xl text-secondary warp-anywhere">{answer}</div>
                    </div>
                </motion.div>
            </div>
        </Card>
    )
}

export const AccordionItem = React.memo(AccordionItemComponent)

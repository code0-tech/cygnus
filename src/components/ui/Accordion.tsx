import { cn } from "@/lib/utils"
import { Card } from "@code0-tech/pictor"
import { IconMinus, IconPlus } from "@tabler/icons-react"
import { m as motion } from "motion/react"
import React, { useId, useLayoutEffect, useRef, useState } from "react"

interface FAQItemProps {
    index: number
    question: string
    answer: React.ReactNode
    isOpen: boolean
    onToggle: (index: number) => void
    className?: string
}

const AccordionItemComponent = ({ index, question, answer, isOpen, onToggle, className }: FAQItemProps) => {
    const contentRef = useRef<HTMLDivElement>(null)
    const [contentHeight, setContentHeight] = useState(0)
    const answerId = useId()

    useLayoutEffect(() => {
        const element = contentRef.current
        if (!element) return

        const measure = () => setContentHeight(element.scrollHeight)
        measure()

        const resizeObserver = new ResizeObserver(measure)
        resizeObserver.observe(element)

        return () => resizeObserver.disconnect()
    }, [answer, question])

    const ToggleIcon = isOpen ? IconMinus : IconPlus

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
                    <span className="min-w-0 flex-1 text-base font-semibold text-white warp-anywhere">{question}</span>
                    <ToggleIcon aria-hidden="true" className="size-4 shrink-0 text-tertiary" />
                </button>
                <motion.div
                    id={answerId}
                    initial={false}
                    animate={{ height: isOpen ? contentHeight : 0, opacity: isOpen ? 1 : 0 }}
                    transition={{
                        height: { duration: 0.32, ease: [0.22, 1, 0.36, 1] },
                        opacity: { duration: isOpen ? 0.2 : 0.14, delay: isOpen ? 0.06 : 0, ease: "easeOut" },
                    }}
                    aria-hidden={!isOpen}
                    className="overflow-hidden"
                >
                    <div ref={contentRef} className="px-5 pb-5">
                        <div className="min-w-0 max-w-2xl text-base leading-7 text-secondary warp-anywhere">{answer}</div>
                    </div>
                </motion.div>
            </div>
        </Card>
    )
}

export const AccordionItem = React.memo(AccordionItemComponent)

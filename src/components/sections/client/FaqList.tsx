"use client"

import { AccordionItem } from "@/components/ui/Accordion"
import { dur, ease, stagger } from "@/lib/motion"
import { m as motion } from "motion/react"
import { useCallback, useState } from "react"
import { useWebHaptics } from "web-haptics/react"

interface FaqListProps {
    items: {
        question: string
        answer: string
    }[]
}

export function FaqList({ items }: FaqListProps) {
    const [openItem, setOpenItem] = useState<number | null>(null)
    const { trigger } = useWebHaptics()

    const toggleItem = useCallback(
        (index: number) => {
            trigger("soft")
            setOpenItem((prevOpenItem) => (prevOpenItem === index ? null : index))
        },
        [trigger]
    )

    return (
        <div className="flex w-full min-w-0 flex-col gap-3">
            {items.map((faq, index) => (
                <motion.div
                    key={`${faq.question}-${index}`}
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{
                        duration: dur.base,
                        delay: stagger(index, 0),
                        ease,
                    }}
                >
                    <AccordionItem index={index} isOpen={openItem === index} onToggle={toggleItem} {...faq} />
                </motion.div>
            ))}
        </div>
    )
}

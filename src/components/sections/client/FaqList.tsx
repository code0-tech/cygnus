"use client"

import { Reveal } from "@/components/animations/Reveal"
import { AccordionItem } from "@/components/ui/Accordion"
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
                <Reveal key={`${faq.question}-${index}`} i={index}>
                    <AccordionItem index={index} isOpen={openItem === index} onToggle={toggleItem} {...faq} />
                </Reveal>
            ))}
        </div>
    )
}

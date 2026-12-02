"use client"

import type { TeamMemberItem } from "@/lib/cms"
import { formatMediumDate } from "@/lib/formatters"
import { Card, Dialog, DialogTrigger, Text } from "@code0-tech/pictor"
import { PersonAvatar } from "@/components/ui/PersonAvatar"
import { SiteDialogContent } from "@/components/ui/SiteDialog"
import { IconChevronRight } from "@tabler/icons-react"
import { m as motion } from "motion/react"
import { useState } from "react"
import { useWebHaptics } from "web-haptics/react"

interface TeamMemberCardProps {
    member: TeamMemberItem
    locale: string
}

export function TeamMemberCard({ member, locale }: TeamMemberCardProps) {
    const [isOpen, setIsOpen] = useState(false)
    const { trigger } = useWebHaptics()

    const image = member.image && typeof member.image === "object" ? member.image : null
    const joinedAtLabel = member.joinedAt ? formatMediumDate(new Date(member.joinedAt), locale) : null
    const joinedLabel = locale === "de" ? "Beigetreten" : "Joined"
    const open = () => {
        trigger("medium")
        setIsOpen(true)
    }

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <motion.div
                    onClick={open}
                    onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault()
                            open()
                        }
                    }}
                    role="button"
                    tabIndex={0}
                    aria-haspopup="dialog"
                    aria-label={`${member.name} details`}
                    whileTap={{ scale: 0.98 }}
                    className="group h-full rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white/60"
                >
                    <Card color="secondary" clickable className="flex! h-full flex-col gap-4 p-6!">
                        <div className="flex items-center gap-4">
                            <PersonAvatar name={member.name} image={image} size={32} />
                            <div className="flex min-w-0 flex-1 flex-col gap-1">
                                <Text size="lg" hierarchy="primary" className="truncate font-semibold! leading-snug">
                                    {member.name}
                                </Text>
                                {member.role && (
                                    <Text size="sm" hierarchy="tertiary" className="truncate">
                                        {member.role}
                                    </Text>
                                )}
                            </div>
                            <IconChevronRight aria-hidden="true" size={18} className="shrink-0 text-tertiary transition-transform group-hover:translate-x-1 group-hover:text-white" />
                        </div>

                        {member.shortDescription && (
                            <Text size="md" hierarchy="tertiary" className="leading-7">
                                {member.shortDescription}
                            </Text>
                        )}

                        {joinedAtLabel && (
                            <Text size="xs" hierarchy="tertiary" className="mt-auto">
                                {joinedLabel}: {joinedAtLabel}
                            </Text>
                        )}
                    </Card>
                </motion.div>
            </DialogTrigger>
            <SiteDialogContent compact title={member.name} description={member.role ?? undefined} closeLabel={locale === "de" ? "Dialog schliessen" : "Close dialog"}>
                <PersonAvatar name={member.name} image={image} size={48} className="mb-6" />
                {member.about && <p className="text-base text-secondary">{member.about}</p>}
                {joinedAtLabel && (
                    <p className="mt-6 text-xs text-tertiary">
                        {joinedLabel}: {joinedAtLabel}
                    </p>
                )}
            </SiteDialogContent>
        </Dialog>
    )
}

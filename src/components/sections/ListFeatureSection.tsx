"use client"

import { StaggerContainer, StaggerItem } from "@/components/animations/Stagger"
import { Section } from "@/components/ui/Section"
import { SectionLinkButton } from "@/components/ui/SectionLinkButton"
import type { ListFeatureLayoutBlock } from "@/lib/cms"
import { Card, Col, Row, Text, type ColBreakPointRange } from "@code0-tech/pictor"
import type { ReactNode } from "react"

interface ListFeatureSectionProps {
    content?: ListFeatureLayoutBlock | null
    icons?: ReactNode[]
}

const MAX_FEATURES = 4

// Column widths out of 12 per breakpoint, so 2, 3 and 4 features each fill the row evenly.
const COLUMN_SPANS: Record<number, { md: ColBreakPointRange; lg: ColBreakPointRange }> = {
    1: { md: 12, lg: 12 },
    2: { md: 6, lg: 6 },
    3: { md: 4, lg: 4 },
    4: { md: 6, lg: 3 },
}

export function ListFeatureSection({ content, icons = [] }: ListFeatureSectionProps) {
    const features =
        content?.features
            ?.map((feature, index) => ({ ...feature, renderedIcon: icons[index] }))
            .filter((feature) => Boolean(feature.title))
            .slice(0, MAX_FEATURES) ?? []

    if (!content || features.length === 0) return null

    const linkUrl = content.sectionLinkButton?.url?.trim()
    const linkLabel = content.sectionLinkButton?.label?.trim()
    const columnSpan = COLUMN_SPANS[features.length]

    return (
        <Section
            heading={content.sectionHeading?.trim()}
            description={content.sectionDescription?.trim()}
            funnelType="left"
            showLinkButton={false}
            headerAction={linkUrl && linkLabel ? <div className="md:pb-2"><SectionLinkButton label={linkLabel} url={linkUrl} /></div> : undefined}
            animation={{ preset: "none" }}
            className="gap-12"
        >
            <StaggerContainer delayChildren={0.04} staggerChildren={0.08}>
                <Row className="gap-y-4">
                    {features.map((feature, index) => (
                        <Col key={feature.id ?? `${feature.title}-${index}`} xs={12} md={columnSpan.md} lg={columnSpan.lg}>
                            <StaggerItem className="h-full">
                                <Card color="secondary" className="flex! h-full flex-col gap-6 p-8!">
                                    <Card color="tertiary" className="flex! size-10 shrink-0 items-center justify-center rounded-xl! p-0! text-white">
                                        {feature.renderedIcon}
                                    </Card>
                                    <div className="flex flex-col gap-3">
                                        <Text size="lg" hierarchy="primary" className="font-semibold! leading-snug">
                                            {feature.title}
                                        </Text>
                                        {feature.description && (
                                            <Text size="md" hierarchy="tertiary" className="leading-7">
                                                {feature.description}
                                            </Text>
                                        )}
                                    </div>
                                </Card>
                            </StaggerItem>
                        </Col>
                    ))}
                </Row>
            </StaggerContainer>
        </Section>
    )
}

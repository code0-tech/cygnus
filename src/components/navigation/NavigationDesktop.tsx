"use client"

import { dur, ease } from "@/lib/motion"
import { cn } from "@/lib/utils"
import { useNavigationScrollState } from "@/hooks/useNavigationScrollState"
import type { NavButton, NavItem, NavigationLogoData } from "@/lib/navigation"
import { NavigationMenu, NavigationMenuContent, NavigationMenuItem, NavigationMenuLink, NavigationMenuList, NavigationMenuTrigger } from "@/components/ui/NavigationMenu"
import { Container } from "@code0-tech/pictor"
import { m as motion } from "motion/react"
import Image from "next/image"
import Link from "next/link"
import React, { useLayoutEffect, useRef, useState } from "react"
import { NavigationCursor, type NavigationCursorHandle } from "./NavigationCursor"
import { NavigationLink } from "./NavigationLink"
import { NavigationSubMenu } from "./NavigationSubMenu"

type NavigationDesktopProps = {
    homeHref: string
    items: NavItem[]
    buttons: NavButton[]
    logo?: NavigationLogoData
}

const NAV_ITEM_CLASS_NAME = "relative z-50 flex cursor-pointer items-center gap-2 rounded-xl px-2 py-1 xl:px-4"
const NAV_TRIGGER_CLASS_NAME = cn(
    NAV_ITEM_CLASS_NAME,
    "h-auto pr-1 bg-transparent text-base text-white hover:bg-transparent focus:bg-transparent data-popup-open:bg-transparent data-open:bg-transparent"
)
const SHELL_TRANSITION = { duration: dur.base, ease }

const NavigationDesktop: React.FC<NavigationDesktopProps> = ({ homeHref, items: navbarItems, buttons: navbarButtons, logo: navigationLogo }) => {
    const rootRef = useRef<HTMLDivElement>(null)
    const navTabsRef = useRef<HTMLDivElement>(null)
    const embeddedMenuRef = useRef<HTMLDivElement>(null)
    const cursorRef = useRef<NavigationCursorHandle>(null)
    const suppressMenuOpenRef = useRef(false)
    const [activeMenuValue, setActiveMenuValue] = useState<string | null>(null)
    const [shellInsetWidth, setShellInsetWidth] = useState(0)
    const isScrolled = useNavigationScrollState({
        onScroll: () => {
            suppressMenuOpenRef.current = true
            setActiveMenuValue(null)
            cursorRef.current?.hide()
        },
    })

    const shellInset = isScrolled ? shellInsetWidth + 14 : 0
    const contentInset = isScrolled ? shellInsetWidth + 20 : 12

    useLayoutEffect(() => {
        const element = rootRef.current

        if (!element) {
            setShellInsetWidth(0)
            return
        }

        const measure = () => {
            setShellInsetWidth(element.clientWidth * 0.1)
        }

        measure()

        const resizeObserver = new ResizeObserver(measure)
        resizeObserver.observe(element)

        return () => resizeObserver.disconnect()
    }, [])

    const updateIndicatorFromElement = (element: HTMLElement) => {
        if (!navTabsRef.current) return
        cursorRef.current?.moveTo(element, navTabsRef.current)
    }

    return (
        <div className="site-header fixed z-50 h-max w-full pt-3">
            <Container>
                <div
                    ref={rootRef}
                    className="relative my-4"
                    onPointerMove={() => {
                        suppressMenuOpenRef.current = false
                    }}
                    onMouseLeave={() => {
                        cursorRef.current?.hide()
                    }}
                >
                    <motion.div
                        className={cn("pointer-events-none absolute inset-0 rounded-[1.375rem]", isScrolled ? "bg-primary/50 backdrop-blur-lg" : "bg-transparent")}
                        initial={false}
                        animate={{
                            left: shellInset,
                            right: shellInset,
                        }}
                        transition={SHELL_TRANSITION}
                    />
                    <motion.div
                        className="pointer-events-none absolute inset-0 z-10 rounded-[1.375rem] border border-white/5"
                        initial={false}
                        animate={{
                            left: shellInset,
                            right: shellInset,
                            opacity: isScrolled ? 1 : 0,
                        }}
                        transition={SHELL_TRANSITION}
                    />
                    <motion.div
                        className="relative z-10 flex flex-col overflow-visible rounded-[1.375rem] p-1.5"
                        initial={false}
                        animate={{
                            paddingLeft: isScrolled ? contentInset : 0,
                            paddingRight: isScrolled ? contentInset : 0,
                        }}
                        transition={SHELL_TRANSITION}
                    >
                        <div className={"w-full h-full flex items-center justify-between gap-2"}>
                            <Link href={homeHref}>
                                <div className="flex">
                                    <NavigationLogo logo={navigationLogo} />
                                </div>
                            </Link>

                            <div
                                ref={navTabsRef}
                                className={"relative h-full flex items-center"}
                                onBlurCapture={(event) => {
                                    const nextFocusedElement = event.relatedTarget

                                    if (!(nextFocusedElement instanceof Node) || !event.currentTarget.contains(nextFocusedElement)) {
                                        cursorRef.current?.hide()
                                    }
                                }}
                            >
                                <NavigationMenu
                                    value={activeMenuValue}
                                    onValueChange={(value, details) => {
                                        if (value !== null && details.reason === "trigger-hover" && suppressMenuOpenRef.current) {
                                            details.cancel()
                                            return
                                        }

                                        setActiveMenuValue(value)
                                    }}
                                    embedded={isScrolled}
                                    portalContainer={isScrolled ? embeddedMenuRef : undefined}
                                    delay={40}
                                    closeDelay={80}
                                    anchor={rootRef}
                                    align="center"
                                    className="hidden md:flex max-w-none flex-none"
                                >
                                    <NavigationMenuList className="gap-1 xl:gap-2">
                                        {navbarItems.map((item) => {
                                            const itemValue = item.id
                                            const hasSubMenu = Boolean(item.subMenuGroups?.length || item.shortLinkGroups?.length)

                                            return (
                                                <NavigationMenuItem key={item.id} value={itemValue}>
                                                    {hasSubMenu ? (
                                                        <>
                                                            <div
                                                                className="relative z-50"
                                                                onMouseEnter={(event) => {
                                                                    updateIndicatorFromElement(event.currentTarget)
                                                                }}
                                                                onFocusCapture={(event) => {
                                                                    updateIndicatorFromElement(event.currentTarget)
                                                                }}
                                                            >
                                                                <NavigationMenuTrigger className={NAV_TRIGGER_CLASS_NAME}>{item.title}</NavigationMenuTrigger>
                                                            </div>
                                                            <NavigationMenuContent className={isScrolled ? "@container w-full p-0 pt-1" : "@container w-[min(56rem,calc(100vw-2rem),var(--available-width))] p-2"}>
                                                                <NavigationSubMenu embedded={isScrolled} groups={item.subMenuGroups} shortLinkGroups={item.shortLinkGroups} onSelect={() => setActiveMenuValue(null)} />
                                                            </NavigationMenuContent>
                                                        </>
                                                    ) : item.href ? (
                                                        <div
                                                            className="relative z-50"
                                                            onMouseEnter={(event) => {
                                                                updateIndicatorFromElement(event.currentTarget)
                                                                setActiveMenuValue(null)
                                                            }}
                                                            onFocusCapture={(event) => {
                                                                updateIndicatorFromElement(event.currentTarget)
                                                                setActiveMenuValue(null)
                                                            }}
                                                        >
                                                            <NavigationMenuLink
                                                                render={<Link href={item.href} />}
                                                                className={cn(NAV_ITEM_CLASS_NAME, "text-base text-white hover:bg-transparent focus:bg-transparent")}
                                                            >
                                                                {item.title}
                                                            </NavigationMenuLink>
                                                        </div>
                                                    ) : null}
                                                </NavigationMenuItem>
                                            )
                                        })}
                                    </NavigationMenuList>
                                </NavigationMenu>
                                <NavigationCursor ref={cursorRef} />
                            </div>
                            <div className={"flex items-center gap-2"}>
                                {navbarButtons.map((button) => (
                                    <NavigationLink key={`${button.title}-${button.href}`} button={button} />
                                ))}
                            </div>
                        </div>
                        <div ref={embeddedMenuRef} />
                    </motion.div>
                </div>
            </Container>
        </div>
    )
}

export { NavigationDesktop }

function NavigationLogo({ logo }: { logo?: NavigationLogoData }) {
    if (logo && typeof logo !== "number" && logo.url) {
        return <Image src={logo.url} width={32} height={32} alt={logo.alt ?? "Code0 Logo"} loading="eager" className="size-8 object-contain" />
    }

    return <Image src="/code0_logo_white.svg" width={32} height={32} alt="Code0 Logo" loading="eager" />
}

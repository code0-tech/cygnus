"use client"

import { dur, ease } from "@/lib/motion"
import { cn } from "@/lib/utils"
import { useNavigationScrollState } from "@/hooks/useNavigationScrollState"
import { useOutsideClick } from "@/hooks/useOutsideClick"
import type { NavButton, NavItem, NavigationLogoData } from "@/lib/navigation"
import { Container } from "@code0-tech/pictor"
import { IconMenu2, IconX } from "@tabler/icons-react"
import { m as motion } from "motion/react"
import Image from "next/image"
import Link from "next/link"
import React, { useEffect, useId, useLayoutEffect, useReducer, useRef, useState } from "react"
import { useWebHaptics } from "web-haptics/react"
import { NavigationLink } from "./NavigationLink"
import { NavigationMobileItem } from "./NavigationMobileItem"
import { BORDER_LAYER_CLASS_NAME, GLASS_LAYER_CLASS_NAME } from "./headerShell"

type NavigationMobileProps = {
    homeHref: string
    items: NavItem[]
    buttons: NavButton[]
    logo?: NavigationLogoData
}

const MENU_TRANSITION = { duration: dur.base, ease }
const SHELL_TRANSITION = { duration: dur.base, ease }

interface NavigationMobileState {
    isOpen: boolean
    mobileOpenKey: string | null
    isMenuClosing: boolean
    shellInsetWidth: number
    menuHeight: number
}

type NavigationMobileAction =
    | { type: "setOpen"; isOpen: boolean }
    | { type: "toggleOpen" }
    | { type: "close" }
    | { type: "toggleSubmenu"; key: string }
    | { type: "finishClosing" }
    | { type: "setShellInsetWidth"; width: number }
    | { type: "setMenuHeight"; height: number }

const initialNavigationMobileState: NavigationMobileState = {
    isOpen: false,
    mobileOpenKey: null,
    isMenuClosing: false,
    shellInsetWidth: 0,
    menuHeight: 0,
}

function navigationMobileReducer(state: NavigationMobileState, action: NavigationMobileAction): NavigationMobileState {
    switch (action.type) {
        case "setOpen":
            if (state.isOpen === action.isOpen) return state
            return {
                ...state,
                isOpen: action.isOpen,
                mobileOpenKey: action.isOpen ? state.mobileOpenKey : null,
                isMenuClosing: action.isOpen ? false : state.isOpen,
            }
        case "toggleOpen":
            return {
                ...state,
                isOpen: !state.isOpen,
                mobileOpenKey: state.isOpen ? null : state.mobileOpenKey,
                isMenuClosing: state.isOpen,
            }
        case "close":
            return {
                ...state,
                isOpen: false,
                mobileOpenKey: null,
                isMenuClosing: state.isOpen || state.isMenuClosing,
            }
        case "toggleSubmenu":
            return {
                ...state,
                mobileOpenKey: state.mobileOpenKey === action.key ? null : action.key,
            }
        case "finishClosing":
            return state.isMenuClosing ? { ...state, isMenuClosing: false } : state
        case "setShellInsetWidth":
            return state.shellInsetWidth === action.width ? state : { ...state, shellInsetWidth: action.width }
        case "setMenuHeight":
            return state.menuHeight === action.height ? state : { ...state, menuHeight: action.height }
    }
}

const NavigationMobile: React.FC<NavigationMobileProps> = ({ homeHref, items: navbarItems, buttons: navbarButtons, logo: navigationLogo }) => {
    const { trigger } = useWebHaptics()
    const [state, dispatch] = useReducer(navigationMobileReducer, initialNavigationMobileState)
    const { isOpen, mobileOpenKey, isMenuClosing, shellInsetWidth, menuHeight } = state
    const menuRef = useOutsideClick<HTMLElement>(() => dispatch({ type: "setOpen", isOpen: false }))
    const menuId = useId()
    const menuButtonRef = useRef<HTMLButtonElement>(null)
    const rootRef = useRef<HTMLDivElement>(null)
    const menuContentRef = useRef<HTMLDivElement>(null)
    const isShellExpanded = isOpen || isMenuClosing
    // The menu may only scroll once its height animation has settled open: while it grows (or a submenu expands) the
    // content is briefly taller than the box, and overflow-y: auto would flash a scrollbar.
    const [isMenuSettled, setIsMenuSettled] = useState(false)
    const isScrolled = useNavigationScrollState({
        onScroll: isOpen ? () => dispatch({ type: "setOpen", isOpen: false }) : undefined,
    })
    // 10% inset on each side = the former scaleX(0.8), but without distorting the radius (see GLASS_LAYER_CLASS_NAME).
    const shellInset = isScrolled && !isShellExpanded ? shellInsetWidth : 0
    const showShell = isScrolled || isShellExpanded
    const scrolledHeaderInset = shellInsetWidth + 6
    const menuInlinePadding = isShellExpanded ? 6 : 0
    const headerInlinePadding = isShellExpanded ? 6 : isScrolled ? scrolledHeaderInset : 0
    const headerRightPadding = isShellExpanded ? 6 : isScrolled ? scrolledHeaderInset : 0

    useEffect(() => {
        if (!isOpen) return

        const handleEscape = (event: KeyboardEvent) => {
            if (event.key !== "Escape" || event.defaultPrevented) return

            event.preventDefault()
            dispatch({ type: "close" })
            menuButtonRef.current?.focus()
        }

        document.addEventListener("keydown", handleEscape)
        return () => document.removeEventListener("keydown", handleEscape)
    }, [isOpen])

    useEffect(() => {
        if (!isMenuClosing) return

        // Slightly longer than the menu collapse (MENU_TRANSITION), so it has finished before the closing state ends.
        const timeoutId = setTimeout(() => dispatch({ type: "finishClosing" }), dur.base * 1000 + 60)
        return () => clearTimeout(timeoutId)
    }, [isMenuClosing])

    useLayoutEffect(() => {
        const element = rootRef.current

        if (!element) {
            dispatch({ type: "setShellInsetWidth", width: 0 })
            return
        }

        const measure = () => {
            dispatch({ type: "setShellInsetWidth", width: element.clientWidth * 0.1 })
        }

        measure()

        const resizeObserver = new ResizeObserver(measure)
        resizeObserver.observe(element)

        return () => resizeObserver.disconnect()
    }, [])

    useLayoutEffect(() => {
        const element = menuContentRef.current

        if (!element || !isOpen) {
            dispatch({ type: "setMenuHeight", height: 0 })
            return
        }

        const measure = () => {
            dispatch({ type: "setMenuHeight", height: element.scrollHeight })
        }

        measure()

        const resizeObserver = new ResizeObserver(measure)
        resizeObserver.observe(element)

        return () => resizeObserver.disconnect()
    }, [isOpen, navbarItems, navbarButtons])

    const closeMenu = () => {
        trigger("medium")
        dispatch({ type: "close" })
    }

    return (
        <header className="site-header fixed z-50 w-full overflow-hidden pt-3" ref={menuRef}>
            <Container>
                <div ref={rootRef} className="relative my-6">
                    <motion.div
                        className={GLASS_LAYER_CLASS_NAME}
                        initial={false}
                        animate={{ left: shellInset, right: shellInset, opacity: showShell ? 1 : 0 }}
                        transition={SHELL_TRANSITION}
                    />
                    <motion.div
                        className={BORDER_LAYER_CLASS_NAME}
                        initial={false}
                        animate={{ left: shellInset, right: shellInset, opacity: showShell ? 1 : 0 }}
                        transition={SHELL_TRANSITION}
                    />
                    <motion.div className="relative z-10 flex max-h-[calc(100dvh-3.75rem)] flex-col overflow-hidden rounded-[1.375rem] py-1.5" initial={false}>
                        <motion.div
                            className={"w-full flex shrink-0 items-center justify-between gap-2"}
                            initial={false}
                            animate={{
                                paddingLeft: headerInlinePadding,
                                paddingRight: headerRightPadding,
                            }}
                            transition={SHELL_TRANSITION}
                        >
                            <Link
                                href={homeHref}
                                onClick={() => {
                                    trigger("medium")
                                    dispatch({ type: "setOpen", isOpen: false })
                                }}
                            >
                                <div className="flex">
                                    <NavigationLogo logo={navigationLogo} />
                                </div>
                            </Link>
                            <button
                                ref={menuButtonRef}
                                type="button"
                                className="-my-1.5 -mr-1 flex size-11 items-center justify-center rounded-xl border-0 bg-transparent transition-all focus-visible:outline-2 focus-visible:outline-white/60"
                                aria-label={isOpen ? "Close navigation menu" : "Open navigation menu"}
                                aria-expanded={isOpen}
                                aria-controls={menuId}
                                onClick={() => {
                                    trigger("medium")
                                    dispatch({ type: "toggleOpen" })
                                }}
                            >
                                {isOpen ? <IconX className="text-secondary" /> : <IconMenu2 className="text-secondary" />}
                            </button>
                        </motion.div>
                        <motion.div
                            id={menuId}
                            inert={!isOpen}
                            aria-hidden={!isOpen}
                            key="mobile-menu"
                            initial={false}
                            animate={{
                                opacity: isOpen ? 1 : 0,
                                y: isOpen ? 0 : -4,
                                height: isOpen ? menuHeight : 0,
                                marginTop: isOpen ? 8 : 0,
                                paddingLeft: menuInlinePadding,
                                paddingRight: menuInlinePadding,
                            }}
                            transition={{
                                height: MENU_TRANSITION,
                                opacity: { duration: dur.fast, ease },
                                y: MENU_TRANSITION,
                                paddingLeft: SHELL_TRANSITION,
                                paddingRight: SHELL_TRANSITION,
                            }}
                            onAnimationStart={() => setIsMenuSettled(false)}
                            onAnimationComplete={() => setIsMenuSettled(isOpen)}
                            className={cn("@container flex min-h-0 flex-col gap-2 overscroll-y-contain", isOpen && isMenuSettled ? "overflow-y-auto" : "overflow-y-hidden")}
                        >
                            <div ref={menuContentRef} className="flex shrink-0 flex-col gap-1">
                                {navbarItems.map((item) => {
                                    const isOpenAcc = mobileOpenKey === item.id

                                    return (
                                        <NavigationMobileItem
                                            key={item.id}
                                            item={item}
                                            isOpen={isOpenAcc}
                                            onToggle={() => {
                                                trigger("soft")
                                                dispatch({ type: "toggleSubmenu", key: item.id })
                                            }}
                                            onNavigate={closeMenu}
                                        />
                                    )
                                })}
                                <div className="mt-4 w-full flex flex-col items-center gap-2 pb-2">
                                    {navbarButtons.map((button) => (
                                        <NavigationLink key={`${button.title}-${button.href}`} button={button} className="text-base!" onClick={closeMenu} />
                                    ))}
                                </div>
                            </div>
                        </motion.div>
                    </motion.div>
                </div>
            </Container>
        </header>
    )
}

export { NavigationMobile }

function NavigationLogo({ logo }: { logo?: NavigationLogoData }) {
    if (logo && typeof logo !== "number" && logo.url) {
        return <Image src={logo.url} width={32} height={32} alt={logo.alt ?? "Code0 Logo"} loading="eager" className="size-8 object-contain" />
    }

    return <Image src="/code0_logo_white.svg" width={32} height={32} alt="Code0 Logo" loading="eager" />
}

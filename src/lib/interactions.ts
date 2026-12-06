/**
 * Shared hover micro-interactions of the landing. Every one finishes within 250ms. Under reduced motion they change
 * state without animating, and nothing moves or scales. The reduced-motion resets need `!`: the group-hover rules they
 * undo are more specific than a plain utility.
 *
 * Cards use the named group `group/card`: put it on an ancestor of the card (the link, or a wrapper when only a link
 * inside the card is clickable). group-hover only matches descendants, so it must not sit on the card itself.
 */

/**
 * Card frame that brightens on hover. An outline instead of a border or ring: it takes no layout space, and Pictor's
 * unlayered card styles set box-shadow, which would override a Tailwind ring.
 */
export const CARD_HOVER_FRAME =
    "outline outline-1 -outline-offset-1 outline-white/10 transition-[outline-color] duration-250 ease-out group-hover/card:outline-white/20 motion-reduce:transition-none"

/** For media that already has a 1px border (e.g. unframed card images): the border brightens instead. */
export const CARD_HOVER_BORDER = "border border-white/10 transition-colors duration-250 ease-out group-hover/card:border-white/20 motion-reduce:transition-none"

/** Image inside a card: a slight zoom, clipped by its overflow-hidden container. The card itself does not move. */
export const CARD_HOVER_MEDIA = "transition-transform duration-250 ease-out group-hover/card:scale-[1.02] motion-reduce:transition-none motion-reduce:scale-none!"

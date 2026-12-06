/**
 * Shared hover micro-interactions of the landing. Every one finishes within 250ms. Under reduced motion they change
 * state without animating, and nothing moves or scales. The reduced-motion resets need `!`: the group-hover rules they
 * undo are more specific than a plain utility.
 *
 * Card hover (image zoom) is only for cards that are a link as a whole: put the named group `group/card` on that link.
 * Cards that merely contain a link (e.g. a "Learn more" button) get no card hover. Cards have no frame, neither at rest
 * nor on hover.
 */

/** Image inside a card: a slight zoom, clipped by its overflow-hidden container. The card itself does not move. */
export const CARD_HOVER_MEDIA = "transition-transform duration-250 ease-out group-hover/card:scale-[1.02] motion-reduce:transition-none motion-reduce:scale-none!"

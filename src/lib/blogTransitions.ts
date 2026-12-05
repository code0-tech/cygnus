/**
 * Shared view-transition name of a blog post's image, so the card thumbnail on the overview morphs into the cover
 * image on the detail page (and back). Based on the numeric post ID: slugs may contain characters such as dots that
 * are not valid in a CSS view-transition-name. Each name must only be rendered once per page.
 */
export function getBlogPostImageTransitionName(postId: number | string) {
    return `blog-post-image-${postId}`
}

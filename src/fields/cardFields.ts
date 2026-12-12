import { imageFitField, showImageBorderField } from "@/fields/imageFields"
import { linkField } from "@/fields/linkField"
import { playgroundMediaFields } from "@/fields/playgroundMediaFields"
import { bulletPointsField, descriptionField, titleField } from "@/fields/textFields"
import type { Field } from "payload"

interface CardContentFieldOptions {
    descriptionRequired?: boolean
}

/** Required title and localized description shared by card-like items. */
export function cardContentFields({ descriptionRequired = false }: CardContentFieldOptions = {}): Field[] {
    return [titleField(), descriptionField({ required: descriptionRequired })]
}

/** Card with text, bullet points, image or playground media and an optional link. */
export function mediaCardFields(): Field[] {
    return [...cardContentFields(), showImageBorderField(), bulletPointsField(), ...playgroundMediaFields(), imageFitField(), linkField()]
}

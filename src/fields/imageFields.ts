import { IMAGE_FIT_OPTIONS, IMAGE_MASK_OPTIONS } from "@/fields/options"
import type { CheckboxField, SelectField, UploadField } from "payload"

/** Optional image upload from the media collection. */
export function imageField(): UploadField {
    return {
        name: "image",
        label: "Image",
        type: "upload",
        relationTo: "media",
        required: false,
    }
}

export function showImageBorderField(): CheckboxField {
    return {
        name: "showImageBorder",
        label: "Show Image Border",
        type: "checkbox",
        defaultValue: true,
    }
}

/** Edges of the image that fade out. The field name differs between blocks, so it must be passed explicitly. */
export function imageMaskField(name: "mask" | "imageMask"): SelectField {
    return {
        name,
        label: "Image Mask",
        type: "select",
        hasMany: true,
        required: false,
        options: IMAGE_MASK_OPTIONS,
    }
}

/** How an image fills its frame; hidden when the sibling media type is a playground. */
export function imageFitField(): SelectField {
    return {
        name: "imageFit",
        label: "Image Fit",
        type: "select",
        required: true,
        defaultValue: "cover",
        options: IMAGE_FIT_OPTIONS,
        admin: {
            condition: (_, siblingData) => siblingData?.mediaType !== "playground",
        },
    }
}

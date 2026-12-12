import { descriptionField, uiLabelField, uiLabelFields } from "@/fields/textFields"
import type { Block } from "payload"

export const ContactBlock: Block = {
    slug: "contact",
    labels: {
        singular: "Contact",
        plural: "Contact Blocks",
    },
    fields: [
        uiLabelField("heading", "Contact us"),
        descriptionField({ required: true }),
        ...uiLabelFields({
            nameLabel: "Name",
            namePlaceholder: "Your name",
            emailLabel: "Email",
            emailPlaceholder: "you@example.com",
            messageLabel: "Message",
            messagePlaceholder: "How can we help you?",
            submitLabel: "Send message",
        }),
    ],
}

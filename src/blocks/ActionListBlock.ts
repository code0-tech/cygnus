import { sectionFields } from "@/fields/sectionFields"
import { uiLabelField, uiLabelFields } from "@/fields/textFields"
import type { Block } from "payload"

/** Action category keys with their admin label, which also serves as the default display text. */
const ACTION_CATEGORY_LABELS = {
    ai: "AI",
    analytics: "Analytics",
    communication: "Communication",
    cybersecurity: "Cybersecurity",
    dataStorage: "Data & Storage",
    developerTools: "Developer Tools",
    development: "Development",
    financeAccounting: "Finance & Accounting",
    hitl: "HITL",
    marketing: "Marketing",
    miscellaneous: "Miscellaneous",
    productivity: "Productivity",
    sales: "Sales",
    utility: "Utility",
} as const

export const ActionListBlock: Block = {
    slug: "actionList",
    labels: { singular: "Action List", plural: "Action List Blocks" },
    fields: [
        sectionFields({
            headingDefaultValue: "Actions",
            descriptionDefaultValue: "Browse available actions and integrations.",
            layoutDefaultValue: "left",
        }),
        ...uiLabelFields({
            searchPlaceholder: "Search actions",
            sortNewestLabel: "Newest",
            sortOldestLabel: "Oldest",
            loadMoreLabel: "Load more",
            noActionsFoundLabel: "No actions found for your search.",
        }),
        {
            type: "collapsible",
            label: "Category Labels",
            fields: [
                uiLabelField("allCategoriesLabel", "All Categories"),
                {
                    name: "categoryLabels",
                    type: "group",
                    fields: Object.entries(ACTION_CATEGORY_LABELS).map(([name, label]) => uiLabelField(name, label, { label })),
                },
            ],
        },
    ],
}

import { uiLabelFields } from "@/fields/textFields"
import type { Block } from "payload"

export const JobsBlock: Block = {
    slug: "jobs",
    labels: {
        singular: "Jobs",
        plural: "Jobs Blocks",
    },
    fields: uiLabelFields({
        heading: "Join Our Team",
        searchPlaceholder: "Search jobs",
        allLocationsLabel: "All locations",
        allJobTypesLabel: "All job types",
        allCategoriesLabel: "All categories",
        noJobsFoundLabel: "No jobs found for your filter.",
        applicationHeading: "Apply now",
        applicationNameLabel: "Name",
        applicationNamePlaceholder: "Your name",
        applicationEmailLabel: "Email",
        applicationEmailPlaceholder: "you@example.com",
        applicationMessageLabel: "Message",
        applicationMessagePlaceholder: "Tell us a bit about yourself...",
        applicationSubmitLabel: "Send application",
    }),
}

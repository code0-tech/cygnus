import "server-only"
import { createCygnusSite } from "@code0-tech/cygnus-cms/portable-next"
import { actionSearchText } from "./actionExtraction"
import { getReadingTimeMinutes } from "./readingTime"
import { sendEmail } from "./smtp"

export const { getCmsClient, previewing, GET, POST } = createCygnusSite({
    allowExistingBlockers: process.env.NODE_ENV === "development",
    actionSearchText,
    getReadingTimeMinutes,
    sendEmail,
})

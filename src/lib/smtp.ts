import nodemailer from "nodemailer"
export const escapeHtml = (value: string): string => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;")

export async function sendEmail(mail: { to?: string; subject: string; replyTo: string; text: string; html: string }) {
    const { SMTP_HOST: host, SMTP_PORT, SMTP_USER: user, SMTP_PASS: pass, CONTACT_FROM_EMAIL: from } = process.env
    if (!host || !Number(SMTP_PORT) || !from || !mail.to) throw Error("Incomplete mail configuration")
    const port = Number(SMTP_PORT)
    const transport = nodemailer.createTransport({ host, port, secure: port === 465, auth: user ? { user, pass } : undefined })
    return transport.sendMail({ ...mail, from, disableFileAccess: true, disableUrlAccess: true })
}

"use client"

import { AcceptTermsCheckbox } from "@/components/forms/AcceptTermsCheckbox"
import { FormattedText, getHeadingColorClassName } from "@/components/ui/FormattedText"
import type { AppLocale } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { Alert, Button, EmailInput, emailValidation, TextAreaInput, TextInput, useForm } from "@code0-tech/pictor"
import type { FocusEvent } from "react"
import { useMemo, useState } from "react"
import { useWebHaptics } from "web-haptics/react"

interface JobApplicationFormContent {
    applicationHeading: string
    applicationNameLabel: string
    applicationNamePlaceholder: string
    applicationEmailLabel: string
    applicationEmailPlaceholder: string
    applicationMessageLabel: string
    applicationMessagePlaceholder: string
    applicationSubmitLabel: string
}

interface JobApplicationFormProps {
    jobSlug: string
    content?: Partial<JobApplicationFormContent> | null
    locale: AppLocale
}

interface JobApplicationFormValues {
    name: string
    email: string
    text: string
    acceptTerms: boolean
}

const defaultContent: JobApplicationFormContent = {
    applicationHeading: "Apply now",
    applicationNameLabel: "Name",
    applicationNamePlaceholder: "Your name",
    applicationEmailLabel: "Email",
    applicationEmailPlaceholder: "you@example.com",
    applicationMessageLabel: "Message",
    applicationMessagePlaceholder: "Tell us a bit about yourself...",
    applicationSubmitLabel: "Send application",
}

export function JobApplicationForm({ jobSlug, content, locale }: JobApplicationFormProps) {
    const { trigger } = useWebHaptics()
    const labels = { ...defaultContent, ...content }
    const [isSubmitting, setIsSubmitting] = useState(false)
    // Bumped after a successful submit to remount the checkbox, which keeps its own checked state.
    const [termsCheckboxKey, setTermsCheckboxKey] = useState(0)
    const [submitStatus, setSubmitStatus] = useState<{ type: "success" | "error"; message: string } | null>(null)
    const initialValues = useMemo<JobApplicationFormValues>(
        () => ({
            name: "",
            email: "",
            text: "",
            acceptTerms: false,
        }),
        []
    )

    const validation = useMemo(
        () => ({
            name: (value: string) => {
                if (!value.trim()) return "Name is required"
                return null
            },
            email: (value: string) => {
                if (!value.trim()) return "Email is required"
                if (!emailValidation(value.trim())) return "Please provide a valid email"
                return null
            },
            text: (value: string) => {
                if (!value.trim()) return "Message is required"
                return null
            },
            acceptTerms: (value: boolean) => {
                if (!value) return locale === "de" ? "Bitte akzeptiere die Bedingungen." : "Please accept the terms."
                return null
            },
        }),
        [locale]
    )

    const [inputs, validate, values] = useForm({
        useInitialValidation: false,
        initialValues,
        validate: validation,
        onSubmit: (values: JobApplicationFormValues) => {
            if (isSubmitting) return

            setIsSubmitting(true)
            setSubmitStatus(null)

            void (async () => {
                try {
                    const response = await fetch(`/api/job-applications/${encodeURIComponent(jobSlug)}`, {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                        },
                        body: JSON.stringify(values),
                    })

                    if (!response.ok) {
                        const errorText = await response.text().catch(() => "")
                        throw new Error(errorText || "Failed to send application.")
                    }

                    inputs.getInputProps("name").formValidation?.setValue?.("")
                    inputs.getInputProps("email").formValidation?.setValue?.("")
                    inputs.getInputProps("text").formValidation?.setValue?.("")
                    inputs.getInputProps("acceptTerms").formValidation?.setValue?.(false)
                    setTermsCheckboxKey((key) => key + 1)
                    setSubmitStatus({ type: "success", message: "Application sent successfully." })
                } catch (error) {
                    console.error("Job application submit error:", error)
                    setSubmitStatus({
                        type: "error",
                        message: "Sending failed. Please try again.",
                    })
                } finally {
                    setIsSubmitting(false)
                }
            })()
        },
    })
    const nameInputProps = inputs.getInputProps("name")
    const emailInputProps = inputs.getInputProps("email")
    const textInputProps = inputs.getInputProps("text")
    const acceptTermsInputProps = inputs.getInputProps("acceptTerms")
    // Same rules as the validation above, run on the live values: the button stays disabled until every field is valid
    // and the terms are accepted. The API validates all of this again server-side.
    const canSubmit = [validation.name(values.name), validation.email(values.email), validation.text(values.text), validation.acceptTerms(values.acceptTerms)].every((error) => error === null)

    return (
        <div className="min-w-0 space-y-4 rounded-3xl bg-light p-4 shadow-[inset_0_1px_1px_#bfbfbf1a]">
            <h1 className={cn("typo-card-title mb-4", getHeadingColorClassName(labels.applicationHeading))}>
                <FormattedText text={labels.applicationHeading} />
            </h1>
            <TextInput
                maxLength={100}
                placeholder={labels.applicationNamePlaceholder}
                title={labels.applicationNameLabel}
                onChange={() => {
                    if (!nameInputProps.formValidation?.valid) {
                        validate("name")
                    }
                }}
                {...nameInputProps}
            />
            <EmailInput
                maxLength={254}
                placeholder={labels.applicationEmailPlaceholder}
                title={labels.applicationEmailLabel}
                onChange={() => {
                    if (!emailInputProps.formValidation?.valid) {
                        validate("email")
                    }
                }}
                onBlur={(event: FocusEvent<HTMLInputElement>) => {
                    const value = event.currentTarget.value?.trim()
                    if (value && !emailValidation(value)) {
                        validate("email")
                    }
                }}
                {...emailInputProps}
            />
            <TextAreaInput
                maxLength={5000}
                placeholder={labels.applicationMessagePlaceholder}
                title={labels.applicationMessageLabel}
                onChange={() => {
                    if (!textInputProps.formValidation?.valid) {
                        validate("text")
                    }
                }}
                {...textInputProps}
            />
            <AcceptTermsCheckbox
                key={termsCheckboxKey}
                locale={locale}
                revalidateOnToggle={() => validate("acceptTerms")}
                {...acceptTermsInputProps}
            />
            <Button
                type="submit"
                variant="normal"
                className="mt-2 h-12! w-full! bg-white! px-8! text-sm! text-primary! ring-1! ring-white/20! hover:bg-white/90! lg:h-10!"
                onClick={() => {
                    trigger("heavy")
                    validate()
                }}
                disabled={isSubmitting || !canSubmit}
            >
                {labels.applicationSubmitLabel}
            </Button>
            {submitStatus && (
                <Alert color={submitStatus.type} className="mt-2">
                    {submitStatus.message}
                </Alert>
            )}
        </div>
    )
}

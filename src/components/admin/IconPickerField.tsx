"use client"

import { FieldDescription, FieldError, FieldLabel, useConfig, useField } from "@payloadcms/ui"
import type { TextFieldClientProps, Validate } from "payload"
import { useCallback, useEffect, useRef, useState } from "react"
import { fetchIconOption, getKnownIconOption } from "@/components/admin/iconPickerApi"
import { IconPickerDialog } from "@/components/admin/IconPickerDialog"
import { IconLabel, IconPreview } from "@/components/admin/IconPickerParts"
import type { IconPickerOption } from "@/lib/icons/iconPickerRoutes"
import "./iconPicker.scss"

type IconPickerFieldProps = TextFieldClientProps & {
    noResultsLabel?: string
    placeholder?: string
}

/** Option for the stored value; resolved by the server, `null` while loading or for values without a known icon. */
function useSelectedIconOption(api: string, value: string | null | undefined): IconPickerOption | null {
    const [fetched, setFetched] = useState<IconPickerOption | null>(null)
    const known = value ? getKnownIconOption(value) : undefined

    useEffect(() => {
        if (!value || getKnownIconOption(value)) return

        const controller = new AbortController()
        setFetched(null)
        fetchIconOption(api, value, controller.signal).then(setFetched, () => setFetched(null))

        return () => controller.abort()
    }, [api, value])

    if (!value) return null
    return known ?? (fetched?.value === value ? fetched : null)
}

/**
 * Payload admin field for icon values such as `tabler:IconCube`. Only the selected icon is loaded with the form;
 * searching happens on the server (see `@/lib/icons/iconPickerEndpoints`), one page of results at a time.
 */
export function IconPickerField({ field, noResultsLabel = "No icons found", path, placeholder = "Search icons", validate }: IconPickerFieldProps) {
    const {
        config: {
            routes: { api },
        },
    } = useConfig()
    const { admin, label, required } = field
    // Same wrapping as Payload's own text field: the client-side validation also needs to know whether the field is required.
    const memoizedValidate = useCallback<Validate>(
        (fieldValue, options) => (typeof validate === "function" ? validate(fieldValue as string, { ...options, required } as Parameters<typeof validate>[1]) : true),
        [required, validate],
    )
    const { disabled, errorMessage, formProcessing, setValue, showError, value } = useField<string>({ potentiallyStalePath: path, validate: memoizedValidate })
    const [isOpen, setIsOpen] = useState(false)
    const triggerRef = useRef<HTMLButtonElement>(null)
    const selected = useSelectedIconOption(api, value)
    const isDisabled = Boolean(disabled || admin?.readOnly || formProcessing)

    useEffect(() => {
        if (isDisabled) setIsOpen(false)
    }, [isDisabled])

    const close = () => {
        setIsOpen(false)
        triggerRef.current?.focus()
    }

    return (
        <div className={["field-type", "text", "icon-picker", showError ? "error" : ""].filter(Boolean).join(" ")}>
            <FieldLabel label={label} path={path} required={required} />
            <div className="icon-picker__control">
                <FieldError message={errorMessage} path={path} showError={showError} />
                <div className="icon-picker__input">
                    <button aria-expanded={isOpen} aria-haspopup="dialog" className="icon-picker__trigger" disabled={isDisabled} onClick={() => setIsOpen(true)} ref={triggerRef} type="button">
                        {selected && <IconPreview svg={selected.svg} />}
                        <span className={`icon-picker__trigger-label${value ? "" : " icon-picker__trigger-label--placeholder"}`}>{selected ? <IconLabel label={selected.label} /> : value || placeholder}</span>
                    </button>
                    {value && !isDisabled && (
                        <button aria-label="Clear icon" className="icon-picker__button" onClick={() => setValue("")} type="button">
                            Clear
                        </button>
                    )}
                </div>
            </div>
            <FieldDescription description={admin?.description} path={path} />
            {isOpen && (
                <IconPickerDialog
                    api={api}
                    noResultsLabel={noResultsLabel}
                    onClear={() => {
                        setValue("")
                        close()
                    }}
                    onClose={close}
                    onSelect={(iconValue) => {
                        setValue(iconValue)
                        close()
                    }}
                    placeholder={placeholder}
                    value={value}
                />
            )}
        </div>
    )
}

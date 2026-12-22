/**
 * The single source of truth for form controls — Sneat-style DaisyUI
 * (fieldset + label above, hint/error below, full-width controls).
 *
 * Change a style here once and every page follows. Pages should use
 * TextInput / SelectInput / TextareaInput for bare controls and the
 * *Field wrappers (TextField, SelectField, …) when a label is needed.
 * Never write raw `<input className="input …">` in a page again.
 */
import type {
  InputHTMLAttributes, ReactNode, Ref, SelectHTMLAttributes, TextareaHTMLAttributes,
} from "react";

export type ControlSize = "xs" | "sm" | "md" | "lg";

const inputSize: Record<ControlSize, string> = {
  xs: "input-xs", sm: "input-sm", md: "", lg: "input-lg",
};
const selectSize: Record<ControlSize, string> = {
  xs: "select-xs", sm: "select-sm", md: "", lg: "select-lg",
};
const textareaSize: Record<ControlSize, string> = {
  xs: "textarea-xs", sm: "textarea-sm", md: "", lg: "textarea-lg",
};

/** Full width unless the caller pins a width (e.g. `w-24`, `w-1/2`) or
 *  sizes the control itself inside a flex row (`flex-1`, `min-w-…`).
 *  Injecting `w-full` into a flex item makes every select fight for the
 *  whole row width — the classic broken filter-bar layout. */
function widthClass(className: string): string {
  return /\bw-(?!full\b)[^\s]*|\bflex-(1|auto|initial|none)\b|\bmin-w-[^\s]*/.test(className) ? "" : "w-full";
}

export function Field({
  label, hint, error, children, className = "", htmlFor,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
  className?: string;
  htmlFor?: string;
}) {
  return (
    <fieldset className={`fieldset ${className}`}>
      <legend className="fieldset-legend font-bold" {...(htmlFor ? { htmlFor } : {})}>{label}</legend>
      {children}
      {error ? (
        <p role="alert" className="label-text-alt font-bold text-error">{error}</p>
      ) : hint ? (
        <p className="label-text-alt text-base-content/65">{hint}</p>
      ) : null}
    </fieldset>
  );
}

export function TextInput({
  size, invalid, className = "", ref, ...rest
}: Omit<InputHTMLAttributes<HTMLInputElement>, "size"> & { size?: ControlSize; invalid?: boolean; ref?: Ref<HTMLInputElement> }) {
  return (
    <input
      ref={ref}
      {...rest}
      className={`input input-bordered min-w-0 ${inputSize[size ?? "md"]} ${invalid ? "input-error" : ""} ${widthClass(className)} ${className}`}
    />
  );
}

export function SelectInput({
  size, invalid, options, className = "", children, ...rest
}: Omit<SelectHTMLAttributes<HTMLSelectElement>, "size"> & {
  size?: ControlSize;
  invalid?: boolean;
  options?: { value: string; label: string }[];
}) {
  return (
    <select
      {...rest}
      className={`select select-bordered min-w-0 ${selectSize[size ?? "md"]} ${invalid ? "select-error" : ""} ${widthClass(className)} ${className}`}
    >
      {options ? options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>) : children}
    </select>
  );
}

export function TextareaInput({
  size, invalid, className = "", ref, ...rest
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { size?: ControlSize; invalid?: boolean; ref?: Ref<HTMLTextAreaElement> }) {
  return (
    <textarea
      ref={ref}
      {...rest}
      className={`textarea textarea-bordered min-w-0 ${textareaSize[size ?? "md"]} ${invalid ? "textarea-error" : ""} ${widthClass(className)} ${className}`}
    />
  );
}

export function CheckboxField({
  label, hint, error, ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string }) {
  return (
    <label className="label cursor-pointer justify-start gap-3">
      <input type="checkbox" className={`checkbox checkbox-primary ${props.className ?? ""}`} {...props} />
      <span>
        <span className="label-text font-bold">{label}</span>
        {hint ? <span className="label-text-alt block text-base-content/65">{hint}</span> : null}
        {error ? <span className="label-text-alt block font-bold text-error">{error}</span> : null}
      </span>
    </label>
  );
}

export function RadioField({
  label, hint, ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  return (
    <label className="label cursor-pointer justify-start gap-3">
      <input type="radio" className={`radio radio-primary ${props.className ?? ""}`} {...props} />
      <span>
        <span className="label-text">{label}</span>
        {hint ? <span className="label-text-alt block text-base-content/65">{hint}</span> : null}
      </span>
    </label>
  );
}

/** Sneat switch (toggle) with label to the side. */
export function SwitchField({
  label, hint, error, ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string }) {
  return (
    <label className="label cursor-pointer justify-start gap-3 !p-0">
      <input type="checkbox" className={`toggle toggle-primary ${props.className ?? ""}`} {...props} />
      <span>
        <span className="label-text">{label}</span>
        {hint ? <span className="label-text-alt block text-base-content/65">{hint}</span> : null}
        {error ? <span className="label-text-alt block font-bold text-error">{error}</span> : null}
      </span>
    </label>
  );
}

/** Sneat file input with label above and hint below. */
export function FileField({
  label, hint, error, className = "", ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string }) {
  return (
    <fieldset className={`fieldset ${className}`}>
      <legend className="fieldset-legend mb-1.5">{label}</legend>
      <input type="file" className="file-input file-input-bordered file-input-primary w-full !h-[42px] !rounded-md" {...props} />
      {error ? (
        <p role="alert" className="label-text-alt font-bold text-error">{error}</p>
      ) : hint ? (
        <p className="label-text-alt text-base-content/65">{hint}</p>
      ) : null}
    </fieldset>
  );
}

// ─── Labelled wrappers: one component = label + control + hint/error ───

export function TextField({
  label, hint, error, id, className, inputClassName, ...inputProps
}: Omit<InputHTMLAttributes<HTMLInputElement>, "size"> & { label: string; hint?: string; error?: string; inputClassName?: string }) {
  return (
    <Field label={label} hint={hint} error={error} htmlFor={id} className={className}>
      <TextInput id={id} invalid={!!error} className={inputClassName} {...inputProps} />
    </Field>
  );
}

export function NumberField({
  label, hint, error, id, className, inputClassName, ...inputProps
}: Omit<InputHTMLAttributes<HTMLInputElement>, "size"> & { label: string; hint?: string; error?: string; inputClassName?: string }) {
  return (
    <Field label={label} hint={hint} error={error} htmlFor={id} className={className}>
      <TextInput id={id} type="number" inputMode="numeric" invalid={!!error} className={inputClassName} {...inputProps} />
    </Field>
  );
}

export function SelectField({
  label, hint, error, id, className, inputClassName, options, children, ...selectProps
}: Omit<SelectHTMLAttributes<HTMLSelectElement>, "size"> & {
  label: string; hint?: string; error?: string; options?: { value: string; label: string }[]; inputClassName?: string;
}) {
  return (
    <Field label={label} hint={hint} error={error} htmlFor={id} className={className}>
      <SelectInput id={id} invalid={!!error} options={options} className={inputClassName} {...selectProps}>{children}</SelectInput>
    </Field>
  );
}

export function TextareaField({
  label, hint, error, id, className, inputClassName, ...textareaProps
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: string; error?: string; inputClassName?: string }) {
  return (
    <Field label={label} hint={hint} error={error} htmlFor={id} className={className}>
      <TextareaInput id={id} invalid={!!error} className={inputClassName} {...textareaProps} />
    </Field>
  );
}

export function SearchField({
  label, hint, error, id, className, ...inputProps
}: Omit<InputHTMLAttributes<HTMLInputElement>, "size"> & { label: string; hint?: string; error?: string }) {
  return (
    <Field label={label} hint={hint} error={error} htmlFor={id} className={className}>
      <TextInput id={id} type="search" invalid={!!error} {...inputProps} />
    </Field>
  );
}

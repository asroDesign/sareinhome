"use client";

import { useEffect, useRef, useState, type ChangeEvent, type InputHTMLAttributes } from "react";
import { TextInput } from "@/components/forms";

type CurrencyInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "value" | "defaultValue" | "onChange" | "name" | "inputMode" | "min" | "max" | "step" | "size"
> & {
  value: number | null | undefined;
  onValueChange: (value: number) => void;
  name?: string;
};

function toAsciiDigits(value: string) {
  return value
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));
}

function formatDigits(value: string) {
  const digits = toAsciiDigits(value).replace(/\D/g, "");
  return digits ? Number(digits).toLocaleString("en-US") : "";
}

function formatValue(value: number | null | undefined) {
  return value && Number.isFinite(value) ? Math.trunc(value).toLocaleString("en-US") : "";
}

function positionAfterDigits(formatted: string, digitCount: number) {
  if (digitCount <= 0) return 0;
  let seen = 0;
  for (let index = 0; index < formatted.length; index += 1) {
    if (/\d/.test(formatted[index])) seen += 1;
    if (seen === digitCount) return index + 1;
  }
  return formatted.length;
}

export function CurrencyInput({ value, onValueChange, name, onBlur, onFocus, ...props }: CurrencyInputProps) {
  const [display, setDisplay] = useState(() => formatValue(value));
  const focused = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!focused.current) setDisplay(formatValue(value));
  }, [value]);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const cursor = input.selectionStart ?? input.value.length;
    const digitsBeforeCursor = toAsciiDigits(input.value.slice(0, cursor)).replace(/\D/g, "").length;
    const nextDisplay = formatDigits(input.value);
    const digits = toAsciiDigits(input.value).replace(/\D/g, "");
    setDisplay(nextDisplay);
    onValueChange(digits ? Number(digits) : 0);
    window.requestAnimationFrame(() => {
      if (document.activeElement === inputRef.current) {
        const nextPosition = positionAfterDigits(nextDisplay, digitsBeforeCursor);
        inputRef.current?.setSelectionRange(nextPosition, nextPosition);
      }
    });
  };

  return (
    <>
      <TextInput
        {...props}
        ref={inputRef}
        type="text"
        inputMode="numeric"
        value={display}
        onChange={handleChange}
        onFocus={(event) => { focused.current = true; onFocus?.(event); }}
        onBlur={(event) => {
          focused.current = false;
          setDisplay(formatValue(value));
          onBlur?.(event);
        }}
        autoComplete={props.autoComplete ?? "off"}
      />
      {name ? <input type="hidden" name={name} value={value && Number.isFinite(value) ? Math.trunc(value) : ""} /> : null}
    </>
  );
}

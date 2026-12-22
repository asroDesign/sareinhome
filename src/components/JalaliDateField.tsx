"use client";
import { useState } from "react";
import { JalaliDatePicker } from "./JalaliDatePicker";
export function JalaliDateField({ name, defaultValue = "", label = "انتخاب تاریخ" }: { name: string; defaultValue?: string; label?: string }) {
 const [value, setValue] = useState(defaultValue);
 return <div className="min-w-40"><input type="hidden" name={name} value={value} /><JalaliDatePicker value={value} onChange={setValue} placeholder={label} />{value && <button type="button" onClick={() => setValue("")} className="mt-1 text-xs text-base-content/60 hover:text-primary">پاک کردن تاریخ</button>}</div>;
}

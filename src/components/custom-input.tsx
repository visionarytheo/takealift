// src/components/custom-input.tsx
"use client";

import { format } from "date-fns";
import { CalendarIcon, CheckIcon, ChevronsUpDownIcon, EyeIcon, EyeOffIcon } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { type Control, Controller, type FieldPath, type FieldValues } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { countryPhoneCodes } from "@/utils/phone-util";

// ==========================================
// CustomInput Component
// ==========================================

interface CustomInputProps<T extends FieldValues> {
    control: Control<T>;
    label: string;
    name: FieldPath<T>;
    placeholder: string;
    disabled?: boolean;
    type?: "text" | "number" | "password" | "email" | "tel" | "file" | "time" | "textarea";
}

export const CustomInput = <T extends FieldValues>({
    control,
    label,
    name,
    placeholder,
    disabled = false,
    type = "text",
}: CustomInputProps<T>) => {
    const [showPassword, setShowPassword] = useState(false);
    const isPasswordType = type === "password";
    const inputType = isPasswordType ? (showPassword ? "text" : "password") : type;

    return (
        <Controller
            name={name}
            control={control}
            render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={name}>{label}</FieldLabel>
                    {type === "textarea" ? (
                        <Textarea
                            {...field}
                            value={field.value ?? ""}
                            id={name}
                            disabled={disabled}
                            placeholder={placeholder}
                            aria-invalid={fieldState.invalid}
                        />
                    ) : isPasswordType ? (
                        <div className="relative w-full">
                            <Input
                                {...field}
                                value={field.value ?? ""}
                                id={name}
                                type={inputType}
                                disabled={disabled}
                                placeholder={placeholder}
                                aria-invalid={fieldState.invalid}
                                className="pr-10"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                tabIndex={-1}
                                className="absolute right-0 top-1/2 -translate-y-1/2 pr-2.5 text-muted-foreground transition-colors hover:text-foreground focus:outline-none"
                                aria-label={showPassword ? "Hide password" : "Show password"}
                            >
                                {showPassword ? (
                                    <EyeOffIcon className="h-4 w-4" />
                                ) : (
                                    <EyeIcon className="h-4 w-4" />
                                )}
                            </button>
                        </div>
                    ) : (
                        <Input
                            {...field}
                            value={field.value ?? ""}
                            id={name}
                            type={type}
                            disabled={disabled}
                            placeholder={placeholder}
                            aria-invalid={fieldState.invalid}
                        />
                    )}
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
            )}
        />
    );
};

// ==========================================
// CustomSelect Component (Generic Dropdown)
// ==========================================

export interface SelectOption {
    label: string;
    value: string;
}

interface CustomSelectProps<T extends FieldValues> {
    control: Control<T>;
    name: FieldPath<T>;
    label: string;
    placeholder?: string;
    options: SelectOption[];
    disabled?: boolean;
}

export function CustomSelect<T extends FieldValues>({
    control,
    name,
    label,
    placeholder = "Select an option",
    options,
    disabled = false,
}: CustomSelectProps<T>) {
    return (
        <Controller
            name={name}
            control={control}
            render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid} className="flex flex-col">
                    <FieldLabel htmlFor={name}>{label}</FieldLabel>
                    <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        value={field.value ?? undefined}
                        disabled={disabled}
                    >
                        <SelectTrigger id={name} aria-invalid={fieldState.invalid}>
                            <SelectValue placeholder={placeholder} />
                        </SelectTrigger>
                        <SelectContent>
                            {options.map((opt) => (
                                <SelectItem key={opt.value} value={opt.value}>
                                    {opt.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
            )}
        />
    );
}

// ==========================================
// DatePicker Component
// ==========================================

interface DatePickerProps<T extends FieldValues> {
    control: Control<T>;
    name: FieldPath<T>;
    label: string;
    placeholder?: string;
    disabled?: boolean;
    fromYear?: number;
    toYear?: number;
}

export function DatePicker<T extends FieldValues>({
    control,
    name,
    label,
    placeholder = "Pick a date",
    disabled = false,
    fromYear = 1900,
    toYear = 2100,
}: DatePickerProps<T>) {
    const [open, setOpen] = useState(false);

    return (
        <Controller
            name={name}
            control={control}
            render={({ field, fieldState }) => {
                const selectedDate = field.value ? new Date(field.value) : undefined;

                return (
                    <Field data-invalid={fieldState.invalid} className="flex flex-col">
                        <FieldLabel htmlFor={name}>{label}</FieldLabel>

                        <Popover open={open} onOpenChange={setOpen}>
                            <PopoverTrigger
                                render={
                                    <Button
                                        id={name}
                                        type="button"
                                        variant="outline"
                                        disabled={disabled}
                                        aria-expanded={open}
                                        aria-invalid={fieldState.invalid}
                                        className={cn(
                                            "w-full justify-between font-normal",
                                            !selectedDate && "text-muted-foreground",
                                        )}
                                    />
                                }
                            >
                                <span>
                                    {selectedDate ? (
                                        format(selectedDate, "PPP")
                                    ) : (
                                        <span>{placeholder}</span>
                                    )}
                                </span>
                                <CalendarIcon className="ml-2 h-4 w-4 opacity-50" />
                            </PopoverTrigger>

                            <PopoverContent className="w-auto p-0" align="start">
                                <Calendar
                                    mode="single"
                                    selected={selectedDate}
                                    onSelect={(date) => {
                                        field.onChange(date);
                                        setOpen(false);
                                    }}
                                    captionLayout="dropdown"
                                    startMonth={new Date(fromYear, 0)}
                                    endMonth={new Date(toYear, 11)}
                                    disabled={(date) =>
                                        date > new Date(`${toYear}-12-31`) ||
                                        date < new Date(`${fromYear}-01-01`)
                                    }
                                />
                            </PopoverContent>
                        </Popover>

                        {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    </Field>
                );
            }}
        />
    );
}

// ==========================================
// CountrySelect Component
// ==========================================

interface CountrySelectProps<T extends FieldValues> {
    control: Control<T>;
    name: FieldPath<T>;
    label: string;
    disabled?: boolean;
}

export function CountrySelect<T extends FieldValues>({
    control,
    name,
    label,
    disabled = false,
}: CountrySelectProps<T>) {
    const [open, setOpen] = useState(false);

    return (
        <Controller
            name={name}
            control={control}
            render={({ field, fieldState }) => {
                const selectedCountry = countryPhoneCodes.find((item) => item.code === field.value);

                return (
                    <Field data-invalid={fieldState.invalid} className="flex flex-col">
                        <FieldLabel htmlFor={name}>{label}</FieldLabel>

                        <Popover open={open} onOpenChange={setOpen}>
                            <PopoverTrigger
                                render={
                                    <Button
                                        id={name}
                                        type="button"
                                        variant="outline"
                                        role="combobox"
                                        disabled={disabled}
                                        aria-expanded={open}
                                        aria-label="Select country"
                                        aria-invalid={fieldState.invalid}
                                        className="w-full justify-between font-normal"
                                    />
                                }
                            >
                                <span className="flex items-center truncate">
                                    {selectedCountry ? (
                                        <>
                                            <Image
                                                src={`https://flagcdn.com/w40/${selectedCountry.code.toLowerCase()}.png`}
                                                alt={selectedCountry.name}
                                                width={24}
                                                height={16}
                                                unoptimized
                                                className="mr-2 h-4 w-6 object-cover"
                                            />
                                            <span className="truncate">
                                                {selectedCountry.name}
                                            </span>
                                        </>
                                    ) : (
                                        <span className="text-muted-foreground">
                                            Select country
                                        </span>
                                    )}
                                </span>
                                <ChevronsUpDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </PopoverTrigger>

                            <PopoverContent className="w-70 p-0" align="start">
                                <Command>
                                    <CommandInput placeholder="Search country or code..." />
                                    <CommandList>
                                        <CommandEmpty>Country not found.</CommandEmpty>
                                        <CommandGroup>
                                            {countryPhoneCodes.map((item) => {
                                                const isSelected = field.value === item.code;
                                                return (
                                                    <CommandItem
                                                        key={item.code}
                                                        value={`${item.name} ${item.code}`}
                                                        onSelect={() => {
                                                            field.onChange(item.code);
                                                            setOpen(false);
                                                        }}
                                                    >
                                                        <CheckIcon
                                                            className={cn(
                                                                "mr-2 h-4 w-4 shrink-0",
                                                                isSelected
                                                                    ? "opacity-100"
                                                                    : "opacity-0",
                                                            )}
                                                        />
                                                        <Image
                                                            src={`https://flagcdn.com/w40/${item.code.toLowerCase()}.png`}
                                                            alt={item.name}
                                                            width={24}
                                                            height={16}
                                                            unoptimized
                                                            className="mr-2 h-4 w-6 shrink-0 object-cover"
                                                        />
                                                        <span className="truncate">
                                                            {item.name}
                                                        </span>
                                                        <span className="ml-auto text-xs text-muted-foreground">
                                                            {item.code}
                                                        </span>
                                                    </CommandItem>
                                                );
                                            })}
                                        </CommandGroup>
                                    </CommandList>
                                </Command>
                            </PopoverContent>
                        </Popover>

                        {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    </Field>
                );
            }}
        />
    );
}
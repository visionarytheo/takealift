//src/utils/phone-util.ts
import { PhoneNumberFormat, PhoneNumberUtil } from "google-libphonenumber";

export interface CountryPhoneCode {
    name: string;
    dialCode: string;
    code: string; // ISO 3166-1 alpha-2
    flag: string;
}

export const countryPhoneCodes: CountryPhoneCode[] = [
    { name: "South Africa", dialCode: "+27", code: "ZA", flag: "🇿🇦" },
    { name: "Lesotho", dialCode: "+266", code: "LS", flag: "🇱🇸" },
    { name: "Botswana", dialCode: "+267", code: "BW", flag: "🇧🇼" },
    { name: "Zimbabwe", dialCode: "+263", code: "ZW", flag: "🇿🇼" },
    { name: "Namibia", dialCode: "+264", code: "NA", flag: "🇳🇦" },
    { name: "Eswatini", dialCode: "+268", code: "SZ", flag: "🇸🇿" },
];

const phoneUtil = PhoneNumberUtil.getInstance();

/**
 * Normalizes a given phone number string into international E.164 format.
 * @param phone Raw phone string (e.g. "082 123 4567" or "781234567")
 * @param countryCode Two-letter country ISO code (default fallback: "ZA")
 */
export function normalizePhoneNumber(phone: string, countryCode: string): string {
    try {
        const parsedNumber = phoneUtil.parseAndKeepRawInput(phone, countryCode.toUpperCase());

        if (!phoneUtil.isValidNumber(parsedNumber)) {
            throw new Error("Invalid phone number for the selected country");
        }

        return phoneUtil.format(parsedNumber, PhoneNumberFormat.E164);
    } catch {
        throw new Error("Invalid phone number format");
    }
}

/**
 * Safe boolean checker helper (Great for Zod .refine() rules)
 */
export function isValidPhoneNumber(phone: string, countryCode: string): boolean {
    try {
        const parsedNumber = phoneUtil.parseAndKeepRawInput(phone, countryCode.toUpperCase());
        return phoneUtil.isValidNumber(parsedNumber);
    } catch {
        return false;
    }
}

/**
 * Parses an E.164 stored string (e.g. "+27821234567") back into
 * the ISO country code (e.g. "ZA") and national subscriber number (e.g. "0821234567").
 */
export function parseNormalizedPhone(phoneString?: string | null): {
    countryCode: string;
    nationalNumber: string;
} {
    if (!phoneString) return { countryCode: "ZA", nationalNumber: "" };

    try {
        const parsedNumber = phoneUtil.parseAndKeepRawInput(phoneString);
        const regionCode = phoneUtil.getRegionCodeForNumber(parsedNumber) || "ZA";
        const nationalFormatted = phoneUtil
            .format(parsedNumber, PhoneNumberFormat.NATIONAL)
            .replace(/\s+/g, "");

        return {
            countryCode: regionCode,
            nationalNumber: nationalFormatted,
        };
    } catch {
        return { countryCode: "ZA", nationalNumber: phoneString };
    }
}

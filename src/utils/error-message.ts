// src/utils/error-message.ts

export function getErrorMessage(error: unknown): string {
    if (error instanceof Error) {
        return error.message;
    }

    // Handle custom action error objects containing a record of field errors
    if (error && typeof error === "object" && "errors" in error) {
        const errObj = error as {
            errors?: Record<string, string>;
            message?: string;
        };
        if (errObj.errors && typeof errObj.errors === "object") {
            const fieldErrors = Object.values(errObj.errors).filter(Boolean);
            if (fieldErrors.length > 0) {
                return fieldErrors.join(", ");
            }
        }
        if (errObj.message) {
            return String(errObj.message);
        }
    }

    if (error && typeof error === "object" && "message" in error) {
        return String((error as { message: unknown }).message);
    }

    if (typeof error === "string") {
        return error;
    }

    return "Something went wrong";
}

export function getErrorCode(error: unknown): string | undefined {
    if (error && typeof error === "object" && "code" in error) {
        return String((error as { code: unknown }).code);
    }
    return undefined;
}

// src/components/settings/PhoneForm.tsx
"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { updateUserPhoneAction } from "@/actions/user.actions";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { parseNormalizedPhone } from "@/utils/phone-util";
import { CountrySelect, CustomInput } from "../custom-input";
import { toast } from "../ui/toast";

export interface PhoneFormInput {
    country_code: string;
    phone: string;
}

interface PhoneFormProps {
    initialPhone?: string | null;
    inviteToken?: string;
}

export function PhoneForm({ initialPhone, inviteToken }: PhoneFormProps) {
    const [isPending, startTransition] = useTransition();
    const router = useRouter();

    const { countryCode, nationalNumber } = parseNormalizedPhone(initialPhone);

    const form = useForm<PhoneFormInput>({
        defaultValues: {
            country_code: countryCode || "ZA",
            phone: nationalNumber ?? "",
        },
    });

    const processForm = (data: PhoneFormInput) => {
        startTransition(async () => {
            try {
                const res = await updateUserPhoneAction({
                    country_code: data.country_code,
                    phone: data.phone,
                    invite_token: inviteToken,
                });

                if (res?.error) {
                    toast.add({
                        title: "Could not save phone number",
                        description: res.error,
                        type: "error",
                    });
                    return;
                }

                toast.add({
                    title: "Phone number updated",
                    description: res?.success ?? "Your cell number is saved.",
                    type: "success",
                });
                router.push("/");
                router.refresh();
            } catch (error) {
                console.error("Update phone error:", error);
                toast.add({
                    title: "Unexpected error",
                    description: "An unexpected error occurred. Please try again later.",
                    type: "error",
                });
            }
        });
    };

    return (
        <Card className="mx-auto w-full max-w-xl">
            <CardHeader>
                <CardTitle>Cell Phone Number</CardTitle>
                <CardDescription>
                    Add or update your cell number so drivers and riders can coordinate pickups.
                </CardDescription>
            </CardHeader>

            <form onSubmit={form.handleSubmit(processForm)}>
                <CardContent>
                    <FieldGroup>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                            <CountrySelect<PhoneFormInput>
                                control={form.control}
                                name="country_code"
                                label="Country Code"
                            />
                            <div className="sm:col-span-2">
                                <CustomInput<PhoneFormInput>
                                    control={form.control}
                                    name="phone"
                                    label="Phone Number"
                                    placeholder="0821234567"
                                    type="tel"
                                />
                            </div>
                        </div>
                    </FieldGroup>
                </CardContent>

                <CardFooter className="flex justify-end gap-3 pt-4">
                    <Button
                        type="button"
                        variant="outline"
                        disabled={isPending}
                        onClick={() => router.back()}
                    >
                        Cancel
                    </Button>
                    <Button type="submit" disabled={isPending}>
                        {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Save Phone Number
                    </Button>
                </CardFooter>
            </form>
        </Card>
    );
}

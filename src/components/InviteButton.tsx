// src/components/InviteButton.tsx
"use client";

import { Loader2, Send, UserPlus } from "lucide-react";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { createInviteAction } from "@/actions/invite.actions";
import { CountrySelect, CustomInput } from "@/components/custom-input";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { FieldGroup } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";

export interface InviteFormInput {
    country_code: string;
    phone: string;
}

export function InviteButton() {
    const [open, setOpen] = useState(false);
    const [isPending, startTransition] = useTransition();

    const form = useForm<InviteFormInput>({
        defaultValues: {
            country_code: "ZA",
            phone: "",
        },
    });

    const processForm = (data: InviteFormInput) => {
        startTransition(async () => {
            try {
                const res = await createInviteAction({
                    country_code: data.country_code,
                    phone: data.phone,
                });

                if (res?.error) {
                    toast.add({
                        title: "Could not create invite",
                        description: res.error,
                        type: "error",
                    });
                    return;
                }

                if (res?.whatsappUrl) {
                    toast.add({
                        title: "Invite ready",
                        description: "Opening WhatsApp...",
                        type: "success",
                    });
                    window.open(res.whatsappUrl, "_blank", "noopener,noreferrer");
                    form.reset();
                    setOpen(false);
                }
            } catch (error) {
                console.error("Create invite error:", error);
                toast.add({
                    title: "An unexpected error occurred",
                    description: "Please try again.",
                    type: "error",
                });
            }
        });
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger
                render={
                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        aria-label="Invite Friend"
                    />
                }
            >
                <UserPlus className="h-4 w-4" />
            </DialogTrigger>

            <DialogContent className="sm:max-w-106.25">
                <DialogHeader>
                    <DialogTitle>Invite Friend</DialogTitle>
                    <DialogDescription>
                        Link expires in 48 hours and is locked to this WhatsApp number.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={form.handleSubmit(processForm)} className="space-y-4">
                    <FieldGroup>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                            <CountrySelect<InviteFormInput>
                                control={form.control}
                                name="country_code"
                                label="Country Code"
                            />
                            <div className="sm:col-span-2">
                                <CustomInput<InviteFormInput>
                                    control={form.control}
                                    name="phone"
                                    label="WhatsApp Number"
                                    placeholder="0821234567"
                                    type="tel"
                                />
                            </div>
                        </div>
                    </FieldGroup>

                    <DialogFooter>
                        <Button type="submit" disabled={isPending}>
                            {isPending ? (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            ) : (
                                <Send className="mr-2 h-4 w-4" />
                            )}
                            Send via WhatsApp
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

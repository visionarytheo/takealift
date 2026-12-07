// src/app/api/rides/stream/route.ts
import { getRidesForUser } from "@/queries/ride.queries";
import { auth } from "@/utils/auth";

export async function GET(req: Request) {
    const session = await auth();
    if (!session?.user?.id) {
        return new Response("Unauthorized", { status: 401 });
    }

    const role = session.user.role === "DRIVER" ? "DRIVER" : "RIDER";
    const userId = session.user.id;
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
        async start(controller) {
            let closed = false;

            const cleanup = (interval: ReturnType<typeof setInterval>) => {
                if (closed) return;
                closed = true;
                clearInterval(interval);
                try {
                    controller.close();
                } catch {
                    // Stream already closed
                }
            };

            const sendUpdate = async () => {
                if (closed || req.signal.aborted) return;

                try {
                    const rides = await getRidesForUser(userId, role);

                    if (!closed && !req.signal.aborted) {
                        controller.enqueue(encoder.encode(`data: ${JSON.stringify(rides)}\n\n`));
                    }
                } catch {
                    cleanup(interval);
                }
            };

            await sendUpdate();
            const interval = setInterval(sendUpdate, 2500);

            req.signal.addEventListener("abort", () => {
                cleanup(interval);
            });
        },
    });

    return new Response(stream, {
        headers: {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache, no-transform",
            Connection: "keep-alive",
        },
    });
}

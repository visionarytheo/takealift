import { sql } from '@/lib/db';
import { auth } from '@/utils/auth';

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return new Response('Unauthorized', { status: 401 });
  }

  const role = (session.user as any).role;
  const userId = session.user.id;
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const sendUpdate = async () => {
        try {
          const rides =
            role === 'driver'
              ? await sql`
                  SELECT * FROM rides
                  WHERE status = 'requested' OR (driver_id = ${userId} AND status IN ('accepted', 'in_progress'))
                  ORDER BY created_at DESC
                `
              : await sql`
                  SELECT * FROM rides
                  WHERE rider_id = ${userId} AND status IN ('requested', 'accepted', 'in_progress')
                  ORDER BY created_at DESC
                  LIMIT 1
                `;

          controller.enqueue(encoder.encode(`data: ${JSON.stringify(rides)}\n\n`));
        } catch {
          // Handle connection close
        }
      };

      await sendUpdate();
      const interval = setInterval(sendUpdate, 2500);

      req.signal.addEventListener('abort', () => {
        clearInterval(interval);
        controller.close();
      });
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}
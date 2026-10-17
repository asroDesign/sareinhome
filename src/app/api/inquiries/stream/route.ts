import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { inquiries, inquiryResponses, properties } from "@/db/schema";
import { getSessionUser, normalizePhone } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user?.isVerified) return new Response("احراز هویت لازم است.", { status: 401 });
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (!Number.isSafeInteger(id) || id < 1) return new Response("کد پیگیری نامعتبر است.", { status: 400 });
  const [inquiry] = await db.select().from(inquiries).where(eq(inquiries.id, id)).limit(1);
  if (!inquiry || normalizePhone(inquiry.requesterPhone) !== normalizePhone(user.phone)) return new Response("استعلام پیدا نشد.", { status: 404 });

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;
      let last = "";
      const send = (event: string, data: unknown) => controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      const refresh = async () => {
        if (closed) return;
        try {
          const responses = await db.select({ resp: inquiryResponses, prop: properties })
            .from(inquiryResponses).leftJoin(properties, eq(inquiryResponses.propertyId, properties.id))
            .where(eq(inquiryResponses.inquiryId, id)).orderBy(desc(inquiryResponses.createdAt));
          const fingerprint = JSON.stringify(responses);
          if (fingerprint !== last) { last = fingerprint; send("responses", { responses }); }
          else controller.enqueue(encoder.encode(": keep-alive\n\n"));
        } catch { send("stream-error", { message: "به‌روزرسانی پاسخ‌ها ناموفق بود." }); }
      };
      void refresh();
      const timer = setInterval(() => void refresh(), 2000);
      const lifetime = setTimeout(() => { if (!closed) { closed = true; clearInterval(timer); send("end", {}); controller.close(); } }, 10 * 60 * 1000);
      req.signal.addEventListener("abort", () => { closed = true; clearInterval(timer); clearTimeout(lifetime); try { controller.close(); } catch { /* stream already closed */ } }, { once: true });
    },
    cancel() { /* request abort clears the polling timer */ },
  });
  return new Response(stream, { headers: { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive", "X-Accel-Buffering": "no" } });
}

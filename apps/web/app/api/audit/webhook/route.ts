import { mediaDetails } from "@/lib/audit/media";
import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { parseBody } from "next-sanity/webhook";
import { z } from "zod";
import { config, saveEvent } from "@/lib/audit/store";
import { actionFor, diff, redact, type AuditDocument, type AuditEvent } from "@/lib/audit/model";
export const runtime = "nodejs";
const document = z.record(z.string(), z.unknown()).nullable();
const schema = z.object({
  projectId: z.string(),
  dataset: z.string(),
  actorId: z.string().max(200),
  at: z.iso.datetime(),
  before: document,
  after: document,
});
export async function POST(request: NextRequest) {
  const c = config();
  if (!c) return new Response(null, { status: 503 });
  try {
    if (Number(request.headers.get("content-length") ?? 0) > 1000000)
      return new Response(null, { status: 413 });
    // Sanity's library verifies signed body and timestamp; do not accept unsigned JSON.
    const parsed = await parseBody<unknown>(request, c.secret);
    if (parsed.isValidSignature !== true) return new Response(null, { status: 401 });
    const result = schema.safeParse(parsed.body);
    if (!result.success) return new Response(null, { status: 400 });
    const body = result.data;
    if (body.projectId !== c.projectId || body.dataset !== c.dataset)
      return new Response(null, { status: 403 });
    const before = body.before as AuditDocument | null,
      after = body.after as AuditDocument | null;
    const doc = after ?? before;
    if (!doc || typeof doc._id !== "string" || typeof doc._type !== "string")
      return new Response(null, { status: 400 });
    const changes = diff(before, after);
    if (before && after && !changes.length) return NextResponse.json({ saved: false });
    const id = createHash("sha256")
      .update(JSON.stringify([body.dataset, doc._id, before?._rev, after?._rev, body.actorId]))
      .digest("hex");
    const rawTitle = redact(doc.title ?? doc.name ?? doc.originalFilename ?? doc._id);
    const event: AuditEvent = {
      id,
      at: body.at,
      actorId: body.actorId || "unknown",
      actorName: body.actorId || "Nieznany",
      documentId: doc._id,
      documentType: doc._type,
      title: typeof rawTitle === "string" ? rawTitle : String(doc._id),
      action: actionFor(before, after),
      source: "Sanity",
      changes: await mediaDetails(c, changes),
    };
    // Actor ID comes from signed identity(), never an untrusted display name.
    const labels: Record<string, string> = JSON.parse(process.env.AUDIT_ACTOR_LABELS_JSON ?? "{}");
    if (labels[event.actorId]) event.actorName = labels[event.actorId];
    await saveEvent(c, event);
    return NextResponse.json({ saved: true });
  } catch {
    return NextResponse.json({ error: "Audit ingest failed" }, { status: 503 });
  }
}

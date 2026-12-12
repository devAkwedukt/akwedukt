export const RETENTION_MS = 30 * 24 * 60 * 60 * 1000;
export type AuditDocument = Record<string, unknown>;
export type AuditEvent = {
  id: string;
  at: string;
  actorId: string;
  actorName: string;
  documentId: string;
  documentType: string;
  title: string;
  action: "create" | "update" | "publish" | "unpublish" | "delete" | "automation" | "error";
  source: string;
  changes: { field: string; before: string; after: string }[];
};
const hidden = /password|passwd|secret|token|authorization|credential|private.?key|api.?key/i;
const meta = new Set(["_rev", "_createdAt", "_updatedAt"]);
export function redact(value: unknown): unknown {
  if (typeof value === "string")
    return value
      .replace(/Bearer\s+[^\s"']+/gi, "[UKRYTO]")
      .replace(
        /-----BEGIN [^-]*PRIVATE KEY-----[\s\S]*?-----END [^-]*PRIVATE KEY-----/g,
        "[UKRYTO]"
      )
      .replace(/([?&](?:token|secret|api_key|access_token)=)[^&#\s]*/gi, "$1[UKRYTO]");
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, hidden.test(k) ? "[UKRYTO]" : redact(v)])
    );
  return value;
}
export function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => [k, canonical(v)])
    );
  return value;
}
function display(value: unknown): string {
  if (value === undefined) return "—";
  const safe = redact(value);
  return typeof safe === "string" ? safe : JSON.stringify(canonical(safe), null, 2);
}
export function diff(before: AuditDocument | null, after: AuditDocument | null) {
  return [...new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})])]
    .filter((k) => !meta.has(k) && k !== "_id" && k !== "_type" && !hidden.test(k))
    .sort()
    .flatMap((field) => {
      const a = display(before?.[field]),
        b = display(after?.[field]);
      return a === b ? [] : [{ field, before: a, after: b }];
    });
}
export function actionFor(
  before: AuditDocument | null,
  after: AuditDocument | null
): AuditEvent["action"] {
  const id = String(after?._id ?? before?._id ?? "");
  if (String(after?._type ?? before?._type ?? "").startsWith("sanity."))
    return !after ? "delete" : before ? "update" : "create";
  if (!after) return id.startsWith("drafts.") ? "delete" : "unpublish";
  if (!id.startsWith("drafts.") && !id.startsWith("versions.")) {
    if (!before || (after.status === "publish" && before.status !== "publish")) return "publish";
    if (before.status === "publish" && after.status !== "publish") return "unpublish";
  }
  return before ? "update" : "create";
}
export const actionLabels: Record<AuditEvent["action"], string> = {
  create: "Utworzenie",
  update: "Edycja",
  publish: "Publikacja",
  unpublish: "Wycofanie publikacji / usunięcie opublikowanej wersji",
  delete: "Usunięcie szkicu / wersji",
  automation: "Automatyzacja",
  error: "Błąd automatyzacji",
};
// Merge consecutive edits only: actor, document, day and a 5-minute inactivity window.
// Publication, deletion, a different actor or a different document ends the group.
export function groupEvents(events: AuditEvent[]): AuditEvent[] {
  const ordered = [...events].sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id));
  const groups: AuditEvent[] = [];
  for (const event of ordered) {
    const previous = groups.at(-1);
    const day = (s: string) =>
      new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Warsaw" }).format(new Date(s));
    if (
      previous &&
      previous.action === "update" &&
      event.action === "update" &&
      previous.actorId === event.actorId &&
      previous.documentId === event.documentId &&
      previous.source === event.source &&
      day(previous.at) === day(event.at) &&
      Date.parse(event.at) - Date.parse(previous.at) <= 300000
    ) {
      previous.at = event.at;
      previous.title = event.title;
      for (const change of event.changes) {
        const existing = previous.changes.find((c) => c.field === change.field);
        if (existing) existing.after = change.after;
        else previous.changes.push({ ...change });
      }
      previous.changes = previous.changes.filter((c) => c.before !== c.after);
    } else groups.push({ ...event, changes: event.changes.map((c) => ({ ...c })) });
  }
  return groups.filter((e) => e.action !== "update" || e.changes.length).reverse();
}
export function searchEvents(events: AuditEvent[], query: string, actor: string) {
  const normalize = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/ł/g, "l")
      .replace(/Ł/g, "L")
      .toLowerCase();
  const terms = normalize(query).trim().split(/\s+/).filter(Boolean);
  return events.filter(
    (e) =>
      (!actor || e.actorId === actor) &&
      terms.every((term) => normalize(JSON.stringify(e)).includes(term))
  );
}

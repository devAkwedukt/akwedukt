import { createClient } from "@sanity/client";
import type { AuditEvent } from "./model";
import type { AuditConfig } from "./store";
function refs(text: string) {
  return [...text.matchAll(/\"_ref\"\s*:\s*\"((?:image|file)-[a-zA-Z0-9_-]+)\"/g)].map((m) => m[1]);
}
export async function mediaDetails(
  c: AuditConfig,
  changes: AuditEvent["changes"]
): Promise<AuditEvent["changes"]> {
  const ids = [...new Set(changes.flatMap((x) => [...refs(x.before), ...refs(x.after)]))];
  if (!ids.length) return changes;
  if (ids.length > 40)
    return [
      ...changes,
      {
        field: "media",
        before: "—",
        after: "Więcej niż 40 plików: identyfikatory w szczegółach pól.",
      },
    ];
  const client = createClient({
    projectId: c.projectId,
    dataset: c.dataset,
    apiVersion: "2025-02-19",
    useCdn: false,
    token: process.env.AUDIT_SANITY_READ_TOKEN,
  });
  try {
    const docs = await client.getDocuments<{ _id: string; originalFilename?: string }>(ids);
    const names = new Map(
      docs.filter((d) => d !== null).map((d) => [d._id, d.originalFilename ?? d._id])
    );
    return changes.flatMap((change) => {
      const old = refs(change.before),
        next = refs(change.after);
      return [
        change,
        ...(old.length || next.length
          ? [
              {
                field: `${change.field} · pliki`,
                before: old.map((id) => `${names.get(id) ?? id} (${id})`).join("\n") || "—",
                after: next.map((id) => `${names.get(id) ?? id} (${id})`).join("\n") || "—",
              },
            ]
          : []),
      ];
    });
  } catch {
    return [
      ...changes,
      {
        field: "media",
        before: "—",
        after: "Nie udało się odczytać nazw plików; identyfikatory są zachowane.",
      },
    ];
  }
}

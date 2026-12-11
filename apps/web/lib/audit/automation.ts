import { createHash } from "node:crypto";
import { config, saveEvent } from "./store";
// Never log raw Graph errors: they can contain access tokens and personal data.
export async function auditFacebookResult(
  dataset: string,
  postId: string,
  result: "created" | "existing" | "failed",
  imageCount = 0
) {
  const c = config();
  if (!c || dataset !== c.dataset) return;
  const at = new Date().toISOString();
  try {
    await saveEvent(c, {
      id: createHash("sha256").update(`facebook:${postId}:${result}:${at}`).digest("hex"),
      at,
      actorId: "automation:facebook",
      actorName: "Facebook-import",
      documentId: `drafts.facebook-${postId}`,
      documentType: "post",
      title: `Facebook ${postId}`,
      action: result === "failed" ? "error" : "automation",
      source: "Facebook-import",
      changes: [
        {
          field: "wynik",
          before: "—",
          after:
            result === "failed"
              ? "Import nie powiódł się. Szczegóły techniczne: logi serwera."
              : `${result === "created" ? "Utworzono szkic" : "Pominięto istniejący wpis"}; obrazy: ${imageCount}`,
        },
      ],
    });
  } catch {
    console.error("Audit: Facebook result could not be recorded");
  }
}

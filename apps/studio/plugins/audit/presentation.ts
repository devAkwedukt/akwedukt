import { actionLabels, type AuditEvent } from "../../../web/lib/audit/model";
export const fields: Record<string, string> = {
  title: "Tytuł",
  content: "Treść",
  excerpt: "Wprowadzenie",
  slug: "Adres",
  status: "Status redakcyjny",
  locale: "Język",
  image: "Zdjęcie",
  featuredMedia: "Zdjęcie główne",
  asset: "Plik",
  alt: "Opis zdjęcia",
  caption: "Podpis",
  pliki: "Pliki",
  mainImage: "Zdjęcie główne",
  gallery: "Galeria",
  media: "Pliki",
  originalFilename: "Nazwa pliku",
};
export const fieldLabel = (name: string) =>
  name
    .split(" · ")
    .map((p) => fields[p] ?? p)
    .join(" · ");
export const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ł/gi, "l")
    .toLowerCase();
export function human(text: string): string {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return text.replace(/ \((?:image|file)-[^)]+\)/g, "");
  }
  const render = (v: unknown): string => {
    if (v === null || v === undefined) return "—";
    if (typeof v !== "object") return String(v);
    if (Array.isArray(v)) return v.map(render).filter(Boolean).join("\n");
    const o = v as Record<string, unknown>;
    if (o._type === "span") return String(o.text ?? "");
    if (o._type === "block" && Array.isArray(o.children)) return o.children.map(render).join("");
    if (o._type === "slug") return String(o.current ?? "—");
    if (o._ref)
      return String(o._ref).startsWith("image-") ? "Zdjęcie" : "Plik / odnośnik — zobacz Kod";
    return (
      Object.entries(o)
        .filter(([k]) => !k.startsWith("_") && k !== "markDefs" && k !== "asset")
        .map(([k, v]) => fieldLabel(k) + ": " + render(v))
        .join("\n") || "Dane techniczne — zobacz Kod"
    );
  };
  return render(value);
}
export function sameValue(a: string, b: string) {
  try {
    const sort = (v: unknown): unknown =>
      Array.isArray(v)
        ? v.map(sort)
        : v && typeof v === "object"
          ? Object.fromEntries(
              Object.entries(v)
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([k, v]) => [k, sort(v)])
            )
          : v;
    return JSON.stringify(sort(JSON.parse(a))) === JSON.stringify(sort(JSON.parse(b)));
  } catch {
    return a === b;
  }
}
export function cleanEvents(events: AuditEvent[]) {
  return events
    .map((e) => ({ ...e, changes: e.changes.filter((c) => !sameValue(c.before, c.after)) }))
    .filter((e) => e.action !== "update" || e.changes.length);
}
export function matching(text: string, query: string) {
  return normalize(query)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .some((t) => normalize(text).includes(t));
}
// Keep original events intact for search and the technical view.
export function readableChanges(e: AuditEvent): AuditEvent["changes"] {
  e = { ...e, changes: e.changes.filter((c) => c.field !== "_system") };

  return e.changes
    .filter((c) => !c.field.endsWith(" · pliki"))
    .map((c) => {
      const files = e.changes.find((f) => f.field === c.field + " · pliki");
      if (!files) return c;
      const value = (original: string, names: string) => {
        const details = human(original);
        const meaningful =
          details !== "—" && details !== "Dane techniczne — zobacz Kod" && details !== "Zdjęcie";
        return human(names) + (meaningful ? "\n" + details : "");
      };
      return { ...c, before: value(c.before, files.before), after: value(c.after, files.after) };
    });
}
export function actionLabel(e: AuditEvent) {
  if (e.documentType.startsWith("sanity."))
    return (
      (
        { create: "Dodanie pliku", update: "Zmiana pliku", delete: "Usunięcie pliku" } as Record<
          string,
          string
        >
      )[e.action] ?? actionLabels[e.action]
    );
  if (e.action === "create" && e.documentId.startsWith("drafts.")) return "Utworzenie szkicu";
  if (e.action === "delete" && e.documentId.startsWith("drafts.")) return "Usunięcie szkicu";
  if (e.action === "unpublish" && e.changes.every((c) => c.after === "—"))
    return "Usunięcie wersji opublikowanej";
  return actionLabels[e.action];
}
export function lifecycleNote(e: AuditEvent, events: AuditEvent[]) {
  if (e.action !== "delete" || !e.documentId.startsWith("drafts.")) return "";
  const id = e.documentId.slice(7);
  const near = events.find(
    (p) =>
      p.documentId === id &&
      p.actorId === e.actorId &&
      Math.abs(Date.parse(p.at) - Date.parse(e.at)) < 2000 &&
      p.action === "publish"
  );
  return near
    ? "W pobliżu publikacji tego wpisu (do 2 s). To informacja czasowa, nie potwierdzenie ręcznego usunięcia."
    : "";
}
export function summary(e: AuditEvent) {
  e = { ...e, changes: e.changes.filter((c) => c.field !== "_system") };

  return e.changes
    .filter((c) => !e.changes.some((f) => f.field === c.field + " · pliki"))
    .map((c) =>
      c.field === "status"
        ? `Status redakcyjny: ${human(c.before)} → ${human(c.after)}`
        : c.field.endsWith(" · pliki")
          ? `${fieldLabel(c.field.replace(/ · pliki$/, ""))}: ${c.after === "—" ? "usunięto" : c.before === "—" ? "dodano" : "zmieniono"} · ${human(c.after === "—" ? c.before : c.after)}`
          : fieldLabel(c.field)
    )
    .join(" · ");
}

import type { AuditEvent } from "../../../web/lib/audit/model";
export const fields: Record<string, string> = {
  title: "Tytuł",
  content: "Treść",
  excerpt: "Wprowadzenie",
  slug: "Adres",
  status: "Status redakcyjny",
  locale: "Język",
  image: "Zdjęcie",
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
    return text;
  }
  const render = (v: unknown): string => {
    if (v === null || v === undefined) return "—";
    if (typeof v !== "object") return String(v);
    if (Array.isArray(v)) return v.map(render).filter(Boolean).join("\n");
    const o = v as Record<string, unknown>;
    if (o._type === "span") return String(o.text ?? "");
    if (o._type === "block" && Array.isArray(o.children)) return o.children.map(render).join("");
    if (o._type === "slug") return String(o.current ?? "—");
    if (o._ref) return "Plik / odnośnik: " + String(o._ref);
    return (
      Object.entries(o)
        .filter(([k]) => !k.startsWith("_") && k !== "markDefs")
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
export function summary(e: AuditEvent) {
  return e.changes
    .map((c) =>
      c.field === "status"
        ? `Status redakcyjny: ${human(c.before)} → ${human(c.after)}`
        : c.field.endsWith(" · pliki")
          ? `${c.before === "—" ? "Dodano" : "Zmieniono"} pliki: ${human(c.after).replace(/ \((?:image|file)-[^)]+\)/g, "")}`
          : fieldLabel(c.field)
    )
    .join(" · ");
}

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { definePlugin, useClient, useCurrentUser } from "sanity";
import { actionLabels, searchEvents, type AuditEvent } from "../../../web/lib/audit/model";
const colors: Record<string, string> = {
  create: "#eaf3ff",
  update: "#fff8dc",
  publish: "#e7f5e9",
  unpublish: "#fff0df",
  delete: "#ffe8e8",
  automation: "#eee9fa",
  error: "#ffdede",
};
const today = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Warsaw" }).format(new Date());
function boundary(day: string, end = false) {
  // Convert Warsaw civil date to UTC, including DST. Noon determines the day's offset.
  const noon = new Date(`${day}T00:00:00Z`);
  const offset = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Warsaw",
    timeZoneName: "shortOffset",
  })
    .formatToParts(noon)
    .find((p) => p.type === "timeZoneName")?.value;
  const hours = Number(offset?.replace("GMT", "") ?? 1);
  return new Date(
    Date.parse(`${day}T00:00:00Z`) - hours * 3600000 + (end ? 86400000 - 1 : 0)
  ).toISOString();
}
function previews(text: string, project: string, dataset: string) {
  const ids = [
    ...new Set(
      [...text.matchAll(/image-([a-f0-9]+)-(\d+x\d+)-(jpg|jpeg|png|webp|gif)/g)].map(
        (m) => `${m[1]}-${m[2]}.${m[3]}`
      )
    ),
  ];
  return ids.map((id) => (
    <img
      key={id}
      loading="lazy"
      alt="Podgląd pliku"
      src={`https://cdn.sanity.io/images/${project}/${dataset}/${id}?w=160&h=120&fit=max`}
      style={{ maxWidth: 160, maxHeight: 120, margin: 4 }}
    />
  ));
}
function AuditTool() {
  const user = useCurrentUser(),
    client = useClient({ apiVersion: "2025-02-19" });
  const [from, setFrom] = useState(today),
    [to, setTo] = useState(today),
    [query, setQuery] = useState(""),
    [actor, setActor] = useState("");
  const [events, setEvents] = useState<AuditEvent[]>([]),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(false);
  const admin = user?.roles.some((r) => r.name === "administrator");
  const endpoint = process.env.SANITY_STUDIO_AUDIT_API_URL;
  const requestId = useRef(0);
  const load = useCallback(async () => {
    const currentRequest = ++requestId.current;
    setError("");
    setEvents([]);
    if (!endpoint) return setError("Brak konfiguracji serwera dziennika.");
    const url = new URL(endpoint);
    if (url.protocol !== "https:" && url.hostname !== "localhost")
      return setError("Wymagany bezpieczny adres serwera.");
    if (
      process.env.SANITY_STUDIO_DATASET === "production" &&
      process.env.SANITY_STUDIO_AUDIT_MODE === "test"
    )
      return setError("Wersja TEST nie może korzystać z danych production.");
    const token = client.config().token;
    if (!token)
      return setError(
        "Ta sesja Studio nie udostępnia tokena do weryfikacji. Nie wklejaj tokenów ręcznie."
      );
    setLoading(true);
    try {
      url.pathname = "/api/audit/events";
      url.search = new URLSearchParams({ from: boundary(from), to: boundary(to, true) }).toString();
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Błąd serwera");
      if (
        body.dataset !== process.env.SANITY_STUDIO_DATASET ||
        body.mode !== process.env.SANITY_STUDIO_AUDIT_MODE
      )
        throw new Error("Niezgodne środowisko dziennika.");
      if (currentRequest === requestId.current) setEvents(body.events);
    } catch (e) {
      if (currentRequest === requestId.current)
        setError(e instanceof Error ? e.message : "Nie udało się wczytać zdarzeń.");
    } finally {
      if (currentRequest === requestId.current) setLoading(false);
    }
  }, [endpoint, client, from, to]);
  useEffect(() => {
    if (admin) void load();
  }, [admin, load]);
  const visible = useMemo(() => searchEvents(events, query, actor), [events, query, actor]);
  const actors = [...new Map(events.map((e) => [e.actorId, e.actorName])).entries()].sort((a, b) =>
    a[1].localeCompare(b[1], "pl")
  );
  if (!admin) return <div style={{ padding: 32 }}>Dostęp tylko dla administratorów.</div>;
  return (
    <main
      style={{
        padding: 24,
        maxWidth: 1400,
        margin: "auto",
        fontFamily: "sans-serif",
        color: "#24304a",
      }}
    >
      <h1>Dziennik aktywności {process.env.SANITY_STUDIO_AUDIT_MODE === "test" ? "— TEST" : ""}</h1>
      <p>Przechowywanie: 30 dni · Czas: Europe/Warsaw · Tylko administratorzy</p>
      <p role="note">
        Zakres tej wersji: zmiany treści i mediów. Logowanie, wylogowanie i ustawienia
        administracyjne nie są jeszcze rejestrowane. Usunięcie wersji opublikowanej nie zawsze
        pozwala rozróżnić usunięcie całego dokumentu od wycofania publikacji.
      </p>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", padding: "16px 0" }}>
        <label>
          Od <input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label>
          Do{" "}
          <input
            type="date"
            value={to}
            min={from}
            max={today()}
            onChange={(e) => setTo(e.target.value)}
          />
        </label>
        <label>
          Użytkownik{" "}
          <select value={actor} onChange={(e) => setActor(e.target.value)}>
            <option value="">Wszyscy</option>
            {actors.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Szukaj{" "}
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cała treść, także szczegóły"
          />
        </label>
        <button onClick={() => void load()} disabled={loading}>
          Odśwież
        </button>
      </div>
      {error && (
        <p role="alert" style={{ color: "#a00" }}>
          {error}
        </p>
      )}
      {loading ? <p>Ładowanie…</p> : <p>{visible.length} zdarzeń</p>}
      {!loading && !error && !visible.length && <p>Brak zdarzeń w wybranym zakresie.</p>}
      {visible.map((e) => (
        <article
          key={e.id}
          style={{
            background: colors[e.action],
            padding: 16,
            marginBottom: 10,
            borderRadius: 8,
            border: "1px solid #d6dae0",
          }}
        >
          <strong>
            {new Intl.DateTimeFormat("pl-PL", {
              timeZone: "Europe/Warsaw",
              dateStyle: "short",
              timeStyle: "medium",
            }).format(new Date(e.at))}{" "}
            · {e.actorName} · {actionLabels[e.action]}
          </strong>
          <p>
            {e.source} · {e.documentType} ·{" "}
            <a
              href={`/intent/edit/id=${encodeURIComponent(e.documentId.replace(/^drafts\./, ""))};type=${encodeURIComponent(e.documentType)}`}
            >
              {e.title}
            </a>
          </p>
          <p>{e.changes.map((c) => c.field).join(", ")}</p>
          <details>
            <summary>Szczegóły ({e.changes.length})</summary>
            {e.changes.map((c) => (
              <section key={c.field}>
                <h4>{c.field}</h4>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div>
                    Przed
                    <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                      {c.before}
                    </pre>
                    {previews(
                      c.before,
                      client.config().projectId ?? "",
                      client.config().dataset ?? ""
                    )}
                  </div>
                  <div>
                    Po
                    <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                      {c.after}
                    </pre>
                    {previews(
                      c.after,
                      client.config().projectId ?? "",
                      client.config().dataset ?? ""
                    )}
                  </div>
                </div>
              </section>
            ))}
          </details>
        </article>
      ))}
    </main>
  );
}
export const auditPlugin = definePlugin({
  name: "akwedukt-audit",
  tools: (previous, context) =>
    context.currentUser?.roles.some((r) => r.name === "administrator")
      ? [...previous, { name: "audit", title: "Dziennik", component: AuditTool }]
      : previous,
});

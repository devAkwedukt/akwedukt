import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { definePlugin, useClient, useCurrentUser } from "sanity";
import { searchEvents, type AuditEvent } from "../../../web/lib/audit/model";
import {
  actionLabel,
  lifecycleNote,
  readableChanges,
  cleanEvents,
  fieldLabel,
  human,
  matching,
  normalize,
  summary,
} from "./presentation";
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
function highlight(text: string, query: string) {
  const terms = normalize(query).trim().split(/\s+/).filter(Boolean);
  if (!terms.length) return text;
  // Map accent-insensitive character positions back to the original text.
  const normalized = normalize(text),
    ranges: number[][] = [];
  for (const term of terms) {
    let start = 0,
      at = normalized.indexOf(term, start);
    while (at >= 0) {
      ranges.push([at, at + term.length]);
      start = at + term.length;
      at = normalized.indexOf(term, start);
    }
  }
  const merged: number[][] = [];
  for (const [a, b] of ranges.sort((a, b) => a[0] - b[0])) {
    const prev = merged.at(-1);
    if (prev && a <= prev[1]) prev[1] = Math.max(prev[1], b);
    else merged.push([a, b]);
  }
  let last = 0;
  return (
    <>
      {merged.map(([a, b]) => {
        const before = text.slice(last, a);
        last = b;
        return (
          <Fragment key={a}>
            {before}
            <mark>{text.slice(a, b)}</mark>
          </Fragment>
        );
      })}
      {text.slice(last)}
    </>
  );
}
function AuditText({ text, query }: { text: string; query: string }) {
  const [expanded, setExpanded] = useState(false);
  useEffect(() => setExpanded(false), [text, query]);
  const long = text.length > 500 || text.split("\n").length > 8;
  const terms = normalize(query).trim().split(/\s+/).filter(Boolean);
  const positions = terms.map((term) => normalize(text).indexOf(term)).filter((at) => at >= 0);
  const start = positions.length ? Math.max(0, Math.min(...positions) - 100) : 0;
  const fragment = text
    .slice(start, start + 500)
    .split("\n")
    .slice(0, 8)
    .join("\n");
  const preview =
    (start ? "… " : "") + fragment + (start + fragment.length < text.length ? " …" : "");
  return (
    <div>
      <div style={{ whiteSpace: "pre-wrap" }}>
        {highlight(long && !expanded ? preview : text, query)}
      </div>
      {long && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
          style={{ marginTop: 6 }}
        >
          {expanded ? "Zwiń tekst" : "Pokaż cały tekst"}
        </button>
      )}
    </div>
  );
}

function EventDetails({
  event: e,
  query,
  project,
  dataset,
}: {
  event: AuditEvent;
  query: string;
  project: string;
  dataset: string;
}) {
  const [all, setAll] = useState(false);
  useEffect(() => setAll(false), [query]);
  const readable = readableChanges(e);
  const changes =
    query.trim() && !all
      ? readable.filter((c) =>
          matching(
            c.field +
              " " +
              fieldLabel(c.field) +
              " " +
              c.before +
              " " +
              c.after +
              " " +
              e.changes
                .filter((raw) => raw.field === c.field || raw.field === c.field + " · pliki")
                .map((raw) => raw.before + " " + raw.after)
                .join(" "),
            query
          )
        )
      : readable;
  return (
    <details>
      <summary>
        Szczegóły ({changes.length}/{readable.length})
      </summary>
      {!!query.trim() && (
        <>
          <p>
            Pokazano pola pasujące do wyszukiwania.{" "}
            {changes.length === 0 ? "Dopasowanie w nazwie, użytkowniku lub danych zdarzenia." : ""}
          </p>
          <button onClick={() => setAll(!all)}>
            {all ? "Tylko pasujące pola" : "Pokaż wszystkie zmiany"}
          </button>
        </>
      )}
      {!!changes.length && (
        <table className="audit-table audit-values">
          <thead>
            <tr>
              <th>Pole</th>
              <th>Przed</th>
              <th>Po</th>
            </tr>
          </thead>
          <tbody>
            {changes.map((c) => (
              <tr key={c.field}>
                <th>{fieldLabel(c.field)}</th>
                {[c.before, c.after].map((value, i) => (
                  <td key={i}>
                    <AuditText text={human(value)} query={query} />
                    {previews(
                      (e.changes.find((raw) => raw.field === c.field + " · pliki") ??
                        e.changes.find((raw) => raw.field === c.field))?.[
                        i === 0 ? "before" : "after"
                      ] ?? value,
                      project,
                      dataset
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <details>
        <summary>Kod — dane techniczne</summary>
        <pre>{highlight(JSON.stringify(e, null, 2), query)}</pre>
      </details>
    </details>
  );
}
function AuditDateInput({
  value,
  min,
  max,
  onChange,
}: {
  value: string;
  min?: string;
  max?: string;
  onChange: (event: { target: { value: string } }) => void;
}) {
  const calendarInput = useRef<HTMLInputElement>(null);
  const textInput = useRef<HTMLInputElement>(null);
  const format = (iso: string) => iso.split("-").reverse().join(".");
  const [text, setText] = useState(format(value));
  useEffect(() => setText(format(value)), [value]);
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
      <input
        ref={textInput}
        type="text"
        inputMode="numeric"
        placeholder="DD.MM.YYYY"
        aria-label="Data (DD.MM.YYYY)"
        value={text}
        size={10}
        maxLength={10}
        onChange={(event) => {
          const entered = event.target.value;
          setText(entered);
          const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(entered);
          const iso = match ? `${match[3]}-${match[2]}-${match[1]}` : "";
          const date = new Date(iso + "T12:00:00Z");
          const valid =
            iso && Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === iso;
          const message = !valid
            ? "Wpisz poprawną datę: DD.MM.YYYY"
            : min && iso < min
              ? "Data jest wcześniejsza niż dozwolona."
              : max && iso > max
                ? "Data jest późniejsza niż dozwolona."
                : "";
          event.target.setCustomValidity(message);
          if (!message) onChange({ target: { value: iso } });
        }}
        onBlur={(event) => {
          event.target.reportValidity();
        }}
      />
      <span
        style={{
          position: "relative",
          display: "inline-block",
          width: 28,
          height: 26,
          border: "1px solid #8995a7",
          borderRadius: 4,
          textAlign: "center",
          lineHeight: "26px",
        }}
      >
        <button
          type="button"
          title="Wybierz datę z kalendarza"
          aria-label="Otwórz kalendarz"
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            padding: 0,
            border: 0,
            background: "transparent",
            cursor: "pointer",
          }}
          onClick={() => calendarInput.current?.showPicker()}
        >
          📅
        </button>
        <input
          ref={calendarInput}
          type="date"
          aria-label="Wybierz datę z kalendarza"
          title="Wybierz datę z kalendarza"
          value={value}
          min={min}
          max={max}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            opacity: 0,
            pointerEvents: "none",
            cursor: "pointer",
            padding: 0,
            border: 0,
          }}
          onClick={(event) => {
            try {
              event.currentTarget.showPicker?.();
            } catch {
              /* Native calendar remains available. */
            }
          }}
          onChange={(event) => {
            if (event.target.value && event.target.validity.valid) {
              textInput.current?.setCustomValidity("");
              setText(format(event.target.value));
              onChange({ target: { value: event.target.value } });
            }
          }}
        />
      </span>
    </span>
  );
}

function AuditTool() {
  const user = useCurrentUser(),
    client = useClient({ apiVersion: "2025-02-19" });
  const [from, setFrom] = useState(today),
    [to, setTo] = useState(today),
    [query, setQuery] = useState(""),
    [actor, setActor] = useState(""),
    [page, setPage] = useState(1),
    [pageSize, setPageSize] = useState(25);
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
      const names = new Map<string, string>();
      await Promise.all(
        [...new Set<string>((body.events as AuditEvent[]).map((e) => e.actorId))].map(
          async (id) => {
            if (id === user?.id) {
              names.set(id, user.name);
              return;
            }
            if (!/^[a-zA-Z0-9_-]+$/.test(id)) return;
            try {
              const person = await client.users.getById(id);
              if (person.displayName) names.set(id, person.displayName);
            } catch {
              /* Preserve recorded identity when lookup fails. */
            }
          }
        )
      );
      if (currentRequest === requestId.current)
        setEvents(
          body.events.map((e: AuditEvent) => ({
            ...e,
            actorName: names.get(e.actorId) ?? e.actorName,
          }))
        );
    } catch (e) {
      if (currentRequest === requestId.current)
        setError(e instanceof Error ? e.message : "Nie udało się wczytać zdarzeń.");
    } finally {
      if (currentRequest === requestId.current) setLoading(false);
    }
  }, [endpoint, client, from, to, user?.id, user?.name]);
  useEffect(() => {
    if (admin) void load();
  }, [admin, load]);
  const visible = useMemo(
    () => searchEvents(cleanEvents(events), query, actor),
    [events, query, actor]
  );
  useEffect(() => setPage(1), [from, to, query, actor, pageSize]);
  const pageCount = Math.max(1, Math.ceil(visible.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageEvents = visible.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const rangeStart = visible.length ? (currentPage - 1) * pageSize + 1 : 0;
  const rangeEnd = Math.min(currentPage * pageSize, visible.length);
  const pagination = visible.length > pageSize && (
    <div
      style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", padding: "8px 0" }}
    >
      <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={currentPage === 1}>
        Poprzednia
      </button>
      <span>
        Strona {currentPage} z {pageCount}
      </span>
      <button
        onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
        disabled={currentPage === pageCount}
      >
        Następna
      </button>
    </div>
  );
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
        administracyjne nie są jeszcze rejestrowane. Usunięcie szkicu może towarzyszyć publikacji.
        Usunięcie wersji opublikowanej nie zawsze pozwala rozróżnić usunięcie całego dokumentu od
        wycofania publikacji.
      </p>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", padding: "16px 0" }}>
        <label>
          Od <AuditDateInput value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label>
          Do{" "}
          <AuditDateInput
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
        <label>
          Na stronie{" "}
          <select value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))}>
            {[25, 50, 100].map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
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
      {loading ? (
        <p>Ładowanie…</p>
      ) : (
        <p>
          {visible.length} zdarzeń{visible.length ? ` · Pokazano ${rangeStart}–${rangeEnd}` : ""}
        </p>
      )}
      {!loading && !error && !visible.length && <p>Brak zdarzeń w wybranym zakresie.</p>}
      {!loading && !error && pagination}
      <div style={{ overflowX: "auto" }}>
        <table className="audit-table">
          <thead>
            <tr>
              <th>Kiedy</th>
              <th>Kto</th>
              <th>Czynność</th>
              <th>Treść</th>
              <th>Co się zmieniło</th>
            </tr>
          </thead>
          <tbody>
            {pageEvents.map((e) => (
              <Fragment key={e.id}>
                <tr style={{ background: colors[e.action] }}>
                  <td style={{ whiteSpace: "nowrap" }}>
                    {new Intl.DateTimeFormat("pl-PL", {
                      timeZone: "Europe/Warsaw",
                      dateStyle: "short",
                      timeStyle: "medium",
                    }).format(new Date(e.at))}
                  </td>
                  <td title={e.actorId}>{highlight(e.actorName, query)}</td>
                  <td>
                    {actionLabel(e)}
                    {lifecycleNote(e, events) && (
                      <small style={{ display: "block" }}>{lifecycleNote(e, events)}</small>
                    )}
                    {e.documentType.startsWith("sanity.") ? " · Plik" : ""}
                  </td>
                  <td>
                    <a
                      href={`/intent/edit/id=${encodeURIComponent(e.documentId.replace(/^drafts\./, ""))};type=${encodeURIComponent(e.documentType)}`}
                    >
                      {highlight(e.title, query)}
                    </a>
                    <small style={{ display: "block" }}>
                      {e.source} · {e.documentType === "post" ? "Wpis" : e.documentType}
                    </small>
                  </td>
                  <td>{highlight(summary(e), query)}</td>
                </tr>
                <tr>
                  <td
                    colSpan={5}
                    style={{
                      padding: 0,
                      background: colors[e.action],
                      borderBottom: "3px solid #8995a7",
                    }}
                  >
                    <EventDetails
                      event={e}
                      query={query}
                      project={client.config().projectId ?? ""}
                      dataset={client.config().dataset ?? ""}
                    />
                  </td>
                </tr>
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
      {!loading && !error && pagination}
      <style>{`.audit-table {border-collapse:collapse;width:100%;font-size:14px;table-layout:auto}.audit-table th,.audit-table td {border:1px solid #bdc5d0;padding:8px 10px;text-align:left;vertical-align:top;overflow-wrap:anywhere}.audit-table th {background:#edf0f5}.audit-table details {padding:8px 10px}.audit-table pre {white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px}.audit-table mark {background:#ffdf70;color:#17233a}.audit-table .audit-values {table-layout:fixed;margin:8px 0}.audit-values th:first-child {width:130px}.audit-table button {cursor:pointer}.audit-table summary {cursor:pointer}`}</style>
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

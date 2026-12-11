import { afterEach, describe, it, expect, vi } from "vitest";
import { config, saveEvent, readEvents, type AuditConfig } from "./store";
import { RETENTION_MS, type AuditEvent } from "./model";
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
const c: AuditConfig = {
  redisUrl: "https://redis.example.test",
  redisToken: "test-only",
  namespace: "audit:test:p:development",
  projectId: "p",
  dataset: "development",
  secret: "x".repeat(32),
  startAt: 0,
  origins: ["http://localhost:3333"],
};
const e: AuditEvent = {
  id: "id",
  at: new Date(Date.now() - 10000).toISOString(),
  actorId: "user",
  actorName: "User",
  documentId: "a",
  documentType: "post",
  title: "a",
  source: "Sanity",
  action: "update",
  changes: [],
};
describe("audit storage", () => {
  it("disabled by default and rejects test production collection", () => {
    expect(config()).toBe(null);
    vi.stubEnv("AUDIT_ENABLED", "true");
    vi.stubEnv("AUDIT_MODE", "test");
    vi.stubEnv("AUDIT_SOURCE_DATASET", "production");
    expect(config()).toBe(null);
  });
  it("uses NX dedup and a TTL relative to original event, not receipt", async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ result: 1 }) });
    vi.stubGlobal("fetch", fetcher);
    await saveEvent(c, e);
    const command = JSON.parse(fetcher.mock.calls[0][1].body);
    expect(command[0]).toBe("EVAL");
    expect(command[1]).toContain("'NX'");
    expect(Number(command[6])).toBeLessThan(RETENTION_MS / 1000);
    expect(command[3]).toContain("audit:test:");
  });
  it("does not ingest expired or pre-activation events", async () => {
    const f = vi.fn();
    vi.stubGlobal("fetch", f);
    await saveEvent(c, { ...e, at: new Date(Date.now() - RETENTION_MS - 1).toISOString() });
    await saveEvent({ ...c, startAt: Date.now() }, e);
    expect(f).not.toHaveBeenCalled();
  });
  it("reads all matching keys including data beyond the first batch", async () => {
    const keys = Array.from({ length: 201 }, (_, i) => `key${i}`);
    const f = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ result: keys }) })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ result: Array(200).fill(JSON.stringify(e)) }),
      })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ result: [JSON.stringify(e)] }) });
    vi.stubGlobal("fetch", f);
    expect(await readEvents(c, Date.now() - 100000, Date.now())).toHaveLength(201);
  });
});

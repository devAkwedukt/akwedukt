import { createHash } from "node:crypto";
import { RETENTION_MS, type AuditEvent } from "./model";
export type AuditConfig = {
  redisUrl: string;
  redisToken: string;
  namespace: string;
  projectId: string;
  dataset: string;
  startAt: number;
  secret: string;
  origins: string[];
};
export function config(): AuditConfig | null {
  if (process.env.AUDIT_ENABLED !== "true") return null;
  const mode = process.env.AUDIT_MODE;
  const dataset = process.env.AUDIT_SOURCE_DATASET ?? "";
  if (!["test", "production"].includes(mode ?? "")) return null;
  // Preview must never collect production content; activation requires explicit date.
  if (mode === "test" && dataset === "production") return null;
  if (mode === "production" && process.env.VERCEL_ENV !== "production") return null;
  const startAt = Date.parse(process.env.AUDIT_START_AT ?? "");
  const redisUrl = process.env.AUDIT_REDIS_REST_URL ?? process.env.KV_REST_API_URL ?? "";
  const redisToken = process.env.AUDIT_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN ?? "";
  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID ?? "";
  const secret = process.env.AUDIT_WEBHOOK_SECRET ?? "";
  const origins = (process.env.AUDIT_STUDIO_ORIGINS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (
    !Number.isFinite(startAt) ||
    !/^https:\/\//.test(redisUrl) ||
    !redisToken ||
    !/^[a-z0-9]+$/.test(projectId) ||
    !/^[a-z0-9_-]+$/.test(dataset) ||
    secret.length < 32 ||
    !origins.length
  )
    return null;
  return {
    redisUrl,
    redisToken,
    projectId,
    dataset,
    startAt,
    secret,
    origins,
    namespace: `audit:${mode}:${projectId}:${dataset}`,
  };
}
async function command(c: AuditConfig, args: unknown[]) {
  const response = await fetch(c.redisUrl, {
    method: "POST",
    headers: { Authorization: `Bearer ${c.redisToken}`, "Content-Type": "application/json" },
    body: JSON.stringify(args),
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error("Audit storage unavailable");
  const result = await response.json();
  if (result.error) throw new Error("Audit storage error");
  return result.result;
}
export async function saveEvent(c: AuditConfig, event: AuditEvent) {
  const timestamp = Date.parse(event.at),
    now = Date.now();
  if (timestamp < c.startAt || timestamp <= now - RETENTION_MS || timestamp > now + 60000) return;
  const id = createHash("sha256").update(event.id).digest("hex");
  const key = `${c.namespace}:event:${id}`,
    index = `${c.namespace}:index`;
  const ttl = Math.max(1, Math.floor((timestamp + RETENTION_MS - now) / 1000));
  // Atomic deduplication + index. Retry never extends the original event retention.
  await command(c, [
    "EVAL",
    "if redis.call('SET',KEYS[1],ARGV[1],'NX','EX',ARGV[2]) then redis.call('ZADD',KEYS[2],ARGV[3],KEYS[1]) end redis.call('ZREMRANGEBYSCORE',KEYS[2],'-inf',ARGV[4]) redis.call('EXPIRE',KEYS[2],ARGV[5]) return 1",
    2,
    key,
    index,
    JSON.stringify(event),
    ttl,
    timestamp,
    now - RETENTION_MS,
    Math.ceil(RETENTION_MS / 1000),
  ]);
}
export async function readEvents(c: AuditConfig, from: number, to: number): Promise<AuditEvent[]> {
  const min = Math.max(from, c.startAt, Date.now() - RETENTION_MS);
  if (to < min) return [];
  const keys: string[] = await command(c, ["ZRANGEBYSCORE", `${c.namespace}:index`, min, to]);
  // Fail visibly rather than silently search only a truncated subset.
  if (keys.length > 20000) throw new Error("Zbyt wiele zdarzeń. Wybierz krótszy zakres dat.");
  const events: AuditEvent[] = [];
  for (let n = 0; n < keys.length; n += 200) {
    const values: (string | null)[] = await command(c, ["MGET", ...keys.slice(n, n + 200)]);
    for (const value of values) if (value) events.push(JSON.parse(value));
  }
  return events;
}

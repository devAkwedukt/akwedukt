import type { AuditConfig } from "./store";
export function isAdminProject(project: unknown): boolean {
  if (!project || typeof project !== "object") return false;
  const members = (project as { members?: unknown }).members;
  return (
    Array.isArray(members) &&
    members.some(
      (m) =>
        m &&
        m.isCurrentUser === true &&
        m.isRobot === false &&
        Array.isArray(m.roles) &&
        m.roles.some((r: { name?: string }) => r.name === "administrator")
    )
  );
}
export async function requireAdmin(request: Request, c: AuditConfig): Promise<boolean> {
  const auth = request.headers.get("authorization") ?? "";
  if (!/^Bearer [^\s]{10,4096}$/.test(auth)) return false;
  // Ask Sanity on every request. Never trust a browser-supplied role or cache revocations.
  const response = await fetch(
    `https://api.sanity.io/v2021-06-07/projects/${c.projectId}?includeMembers=true`,
    { headers: { Authorization: auth }, cache: "no-store", signal: AbortSignal.timeout(8000) }
  );
  return response.ok && isAdminProject(await response.json());
}
export function cors(request: Request, c: AuditConfig): Record<string, string> | null {
  const origin = request.headers.get("origin");
  if (origin && !c.origins.includes(origin)) return null;
  return {
    "Cache-Control": "private, no-store",
    Vary: "Origin",
    ...(origin ? { "Access-Control-Allow-Origin": origin } : {}),
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
  };
}

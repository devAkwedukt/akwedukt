import { NextResponse } from "next/server";
import { config, readEvents } from "@/lib/audit/store";
import { cors, requireAdmin } from "@/lib/audit/auth";
import { groupEvents } from "@/lib/audit/model";
export const runtime = "nodejs";
export async function OPTIONS(request: Request) {
  const c = config();
  if (!c) return new Response(null, { status: 503 });
  const headers = cors(request, c);
  return new Response(null, { status: headers ? 204 : 403, headers: headers ?? {} });
}
export async function GET(request: Request) {
  const c = config();
  if (!c) return NextResponse.json({ error: "Dziennik nie jest skonfigurowany." }, { status: 503 });
  const headers = cors(request, c);
  if (!headers) return new Response(null, { status: 403 });
  try {
    if (!(await requireAdmin(request, c)))
      return NextResponse.json(
        { error: "Dostęp tylko dla administratorów." },
        { status: 403, headers }
      );
    const url = new URL(request.url),
      from = Date.parse(url.searchParams.get("from") ?? ""),
      to = Date.parse(url.searchParams.get("to") ?? "");
    if (!Number.isFinite(from) || !Number.isFinite(to) || from > to || to - from > 31 * 86400000)
      return NextResponse.json(
        { error: "Nieprawidłowy zakres dat (maks. 30 dni)." },
        { status: 400, headers }
      );
    return NextResponse.json(
      {
        events: groupEvents(await readEvents(c, from, to)),
        mode: process.env.AUDIT_MODE,
        dataset: c.dataset,
        coverage: ["content", "media"],
        unavailable: ["login", "logout", "management"],
      },
      { headers }
    );
  } catch {
    return NextResponse.json(
      { error: "Nie udało się odczytać dziennika. Spróbuj ponownie lub skróć zakres dat." },
      { status: 503, headers }
    );
  }
}

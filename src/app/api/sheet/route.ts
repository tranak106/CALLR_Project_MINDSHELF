import { NextResponse } from "next/server";

function getScriptUrl(): string | undefined {
  if (process.env.APPS_SCRIPT_DISABLE === "1") return undefined;
  return process.env.APPS_SCRIPT_URL?.trim() || undefined;
}

/**
 * Server-side proxy to the Google Sheets Apps Script Web App.
 * Avoids browser CORS issues. When `APPS_SCRIPT_URL` is unset (or `APPS_SCRIPT_DISABLE=1`
 * during automated E2E tests), returns `{ mode: "local" }` so the client uses localStorage
 * without polluting live spreadsheet rows.
 */
export async function GET(req: Request) {
  const scriptUrl = getScriptUrl();
  if (!scriptUrl) {
    return NextResponse.json({ mode: "local" });
  }
  const { search } = new URL(req.url);
  try {
    const res = await fetch(`${scriptUrl}${search}`, { cache: "no-store" });
    const data = await res.json();
    return NextResponse.json({ mode: "sheet", data });
  } catch (err) {
    return NextResponse.json(
      { mode: "local", error: err instanceof Error ? err.message : "Apps Script unreachable" },
      { status: 502 },
    );
  }
}

export async function POST(req: Request) {
  const scriptUrl = getScriptUrl();
  if (!scriptUrl) {
    return NextResponse.json({ mode: "local", ok: true });
  }
  try {
    const body = await req.json();
    const res = await fetch(scriptUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const data = await res.json();
    return NextResponse.json({ mode: "sheet", data });
  } catch (err) {
    return NextResponse.json(
      { mode: "local", ok: false, error: err instanceof Error ? err.message : "Apps Script unreachable" },
      { status: 502 },
    );
  }
}

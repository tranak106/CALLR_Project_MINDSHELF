import { NextResponse } from "next/server";

const SCRIPT_URL = process.env.APPS_SCRIPT_URL?.trim();

/**
 * Server-side proxy to the Google Sheets Apps Script Web App (`apps-script/Code.gs`).
 * Avoids browser CORS issues. When `APPS_SCRIPT_URL` is not set, returns `{ mode: "local" }`
 * so the client falls back cleanly to localStorage.
 */
export async function GET(req: Request) {
  if (!SCRIPT_URL) {
    return NextResponse.json({ mode: "local" });
  }
  const { search } = new URL(req.url);
  try {
    const res = await fetch(`${SCRIPT_URL}${search}`, { cache: "no-store" });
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
  if (!SCRIPT_URL) {
    return NextResponse.json({ mode: "local", ok: true });
  }
  try {
    const body = await req.json();
    const res = await fetch(SCRIPT_URL, {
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

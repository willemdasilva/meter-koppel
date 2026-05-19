import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Niet ingelogd" }, { status: 401 });

  const { url } = await req.json();
  if (!url || typeof url !== "string") return NextResponse.json({ error: "Geen URL opgegeven" }, { status: 400 });

  let parsedUrl: URL;
  try { parsedUrl = new URL(url); } catch { return NextResponse.json({ error: "Ongeldige URL" }, { status: 400 }); }
  if (!["http:", "https:"].includes(parsedUrl.protocol)) return NextResponse.json({ error: "Alleen HTTP/HTTPS URLs" }, { status: 400 });

  let pageContent: string;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    const response = await fetch(url, { signal: controller.signal, headers: { "User-Agent": "MeterKoppelApp/1.0", Accept: "text/html,*/*" } });
    clearTimeout(timeout);
    if (!response.ok) return NextResponse.json({ error: `Pagina niet bereikbaar (status ${response.status})` }, { status: 502 });
    pageContent = await response.text();
  } catch (e: any) {
    if (e.name === "AbortError") return NextResponse.json({ error: "Timeout" }, { status: 504 });
    return NextResponse.json({ error: "Kan URL niet ophalen" }, { status: 502 });
  }

  const serialNumber = extractSerialNumber(pageContent);
  if (!serialNumber) return NextResponse.json({ error: "Geen serienummer gevonden op de pagina" }, { status: 404 });

  return NextResponse.json({ success: true, serialNumber, sourceUrl: url });
}

function extractSerialNumber(html: string): string | null {
  const text = html.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "").replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ");

  const patterns = [
    /serial\s*number\s*[:=]?\s*([A-Za-z0-9\-_.]{4,30})/i,
    /serial\s*no\.?\s*[:=]?\s*([A-Za-z0-9\-_.]{4,30})/i,
    /serial\s*[:=]\s*([A-Za-z0-9\-_.]{4,30})/i,
    /s\/?n\s*[:=]\s*([A-Za-z0-9\-_.]{4,30})/i,
    /serienummer\s*[:=]?\s*([A-Za-z0-9\-_.]{4,30})/i,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match?.[1] && match[1].length >= 4 && /\d/.test(match[1])) return match[1].trim();
  }

  const jsonLd = html.match(/"serialNumber"\s*:\s*"([^"]{4,30})"/i);
  if (jsonLd?.[1]) return jsonLd[1];

  return null;
}

import { NextResponse } from 'next/server';

/*
 * Short Windows install URL:
 *   powershell -ExecutionPolicy Bypass -Command "irm https://devsky-eta.vercel.app/install.ps1 | iex"
 * Proxies the PowerShell installer served by the R630.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const API = (process.env.DEVSKY_API_BASE || 'https://r630-debian.tail3a8bdf.ts.net:8443/devsky').replace(/\/$/, '');

export async function GET() {
  try {
    const response = await fetch(`${API}/install.ps1`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`installer API ${response.status}`);
    const script = await response.text();
    return new NextResponse(script, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('[install.ps1]', error.message);
    return new NextResponse('devsky: Windows installer temporarily unavailable, retry in a moment.\n', {
      status: 503,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  }
}

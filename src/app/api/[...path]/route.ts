import { type NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function resolveBackendOrigin(): string {
  // Read via runtime env object so webpack never inlines build-time empty NEXT_PUBLIC_* values
  const runtimeEnv = process.env as Record<string, string | undefined>;
  const configured = (
    runtimeEnv['BACKEND_INTERNAL_URL'] ||
    runtimeEnv['NEXT_PUBLIC_API_BASE_URL'] ||
    runtimeEnv['VITE_API_BASE_URL'] ||
    ''
  )
    .trim()
    .replace(/\/+$/, '');

  if (configured) return configured;

  return runtimeEnv['NODE_ENV'] === 'production'
    ? 'https://api.paybench.dev'
    : 'http://127.0.0.1:8080';
}

async function proxyRequest(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  const { path } = await context.params;
  const backendOrigin = resolveBackendOrigin();
  const targetUrl = new URL(`/api/${path.join('/')}`, `${backendOrigin}/`);
  targetUrl.search = req.nextUrl.search;

  // Prevent accidental self-proxy loop
  const incomingHost = req.headers.get('host')?.toLowerCase();
  if (incomingHost && targetUrl.host.toLowerCase() === incomingHost) {
    return NextResponse.json(
      {
        error: 'Misconfigured API proxy target',
        message: 'BACKEND_INTERNAL_URL / NEXT_PUBLIC_API_BASE_URL points to the frontend host itself.',
      },
      { status: 502 }
    );
  }

  const forwardHeaders = new Headers();
  const passthroughHeaders = [
    'accept',
    'authorization',
    'content-type',
    'user-agent',
    'referer',
    'accept-language',
  ];
  for (const name of passthroughHeaders) {
    const val = req.headers.get(name);
    if (val) forwardHeaders.set(name, val);
  }

  // Preserve real client IP across Cloudflare / Traefik / Dokploy
  const clientIp =
    req.headers.get('cf-connecting-ip') ||
    req.headers.get('x-forwarded-for') ||
    req.headers.get('x-real-ip');
  if (clientIp) {
    forwardHeaders.set('x-forwarded-for', clientIp);
  }

  const hasBody = !['GET', 'HEAD'].includes(req.method.toUpperCase());
  const body = hasBody ? await req.arrayBuffer() : undefined;

  try {
    const upstream = await fetch(targetUrl.toString(), {
      method: req.method,
      headers: forwardHeaders,
      body: body && body.byteLength > 0 ? body : undefined,
      cache: 'no-store',
      redirect: 'manual',
    });

    const responseHeaders = new Headers();
    const copyBack = ['content-type', 'content-disposition', 'cache-control'];
    for (const name of copyBack) {
      const val = upstream.headers.get(name);
      if (val) responseHeaders.set(name, val);
    }

    const resBuffer = await upstream.arrayBuffer();
    return new NextResponse(resBuffer, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: responseHeaders,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: 'Backend API unreachable',
        target: backendOrigin,
        message: (err as Error).message || 'Could not reach backend API server',
      },
      { status: 502 }
    );
  }
}

export const GET = proxyRequest;
export const POST = proxyRequest;
export const PUT = proxyRequest;
export const PATCH = proxyRequest;
export const DELETE = proxyRequest;
export const OPTIONS = proxyRequest;

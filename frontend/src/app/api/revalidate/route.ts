import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * On-demand Next.js Data Cache revalidation bridge triggered by Laravel admin mutations.
 * Validates `x-revalidate-secret` against `process.env.REVALIDATE_SECRET`.
 */
export async function POST(req: NextRequest) {
  const configuredSecret = (process.env.REVALIDATE_SECRET || '').trim();
  const providedSecret = (req.headers.get('x-revalidate-secret') || '').trim();

  if (!configuredSecret || providedSecret !== configuredSecret) {
    return NextResponse.json(
      { status: 'error', message: 'Unauthorized revalidation request.' },
      { status: 401 }
    );
  }

  try {
    const body = await req.json().catch(() => ({}));
    const rawTags: unknown[] = Array.isArray(body?.tags)
      ? body.tags
      : typeof body?.tag === 'string'
        ? [body.tag]
        : [];

    const revalidated: string[] = [];
    for (const item of rawTags) {
      if (typeof item === 'string' && item.trim() !== '') {
        const cleanTag = item.trim().slice(0, 120);
        revalidateTag(cleanTag, { expire: 0 });
        revalidated.push(cleanTag);
      }
    }

    return NextResponse.json({
      status: 'success',
      revalidated,
      timestamp: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      { status: 'error', message: 'Invalid revalidation payload.' },
      { status: 400 }
    );
  }
}

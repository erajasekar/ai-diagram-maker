/**
 * This route has been deprecated.
 * PNG export is now handled entirely client-side for better performance and reliability.
 * See /src/lib/diagram-export.ts for the client-side implementation.
 */

import { NextResponse } from 'next/server';

export async function POST() {
  return NextResponse.json(
    { error: 'This endpoint has been deprecated. PNG export is now handled client-side.' },
    { status: 410 } // 410 Gone - indicates the resource is no longer available
  );
}

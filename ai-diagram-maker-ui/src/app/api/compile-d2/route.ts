import { NextRequest, NextResponse } from "next/server";

// DEPRECATED: This endpoint has been replaced by client-side D2 compilation
// The WebAssembly execution has been moved to the client side for better performance
// and to reduce server load. See /src/lib/d2-client-compiler.ts for the new implementation.

export async function POST(_request: NextRequest) {
  console.warn("⚠️ DEPRECATED: /api/compile-d2 endpoint is deprecated. Use client-side compilation instead.");
  
  return NextResponse.json(
    { 
      error: "This endpoint is deprecated. D2 compilation has been moved to client-side.",
      deprecated: true,
      migration: "Use the compileD2ClientSide function from /src/lib/d2-client-compiler.ts"
    },
    { status: 410 } // 410 Gone - indicates the resource is no longer available
  );
}


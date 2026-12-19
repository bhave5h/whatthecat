import { NextResponse } from "next/server";

const globalVisits = globalThis as typeof globalThis & {
  __whatthecatVisits?: number;
};

function getCount(): number {
  if (typeof globalVisits.__whatthecatVisits !== "number") {
    globalVisits.__whatthecatVisits = 0;
  }
  return globalVisits.__whatthecatVisits;
}

export async function GET() {
  return NextResponse.json(
    { count: getCount() },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST() {
  const next = getCount() + 1;
  globalVisits.__whatthecatVisits = next;
  return NextResponse.json(
    { count: next },
    { headers: { "Cache-Control": "no-store" } }
  );
}

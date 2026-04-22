import { NextResponse } from "next/server";
import { getModels } from "@/lib/openrouter";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const models = await getModels();
    return NextResponse.json({ models });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

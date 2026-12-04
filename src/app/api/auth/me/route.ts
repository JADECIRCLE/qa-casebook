import { NextResponse } from "next/server";
import { getSessionUser, googleConfigured } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  return NextResponse.json({
    user,
    googleConfigured: googleConfigured(),
    authMode: googleConfigured() ? "google" : "dev-fallback",
  });
}

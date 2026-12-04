import { NextResponse } from "next/server";
import { getSessionUser, googleConfigured, isLocalDevRuntime } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  const localDev = isLocalDevRuntime();
  return NextResponse.json({
    user,
    googleConfigured: googleConfigured(),
    devLoginEnabled: localDev,
    authMode: googleConfigured() ? "google" : localDev ? "local-dev" : "email",
  });
}

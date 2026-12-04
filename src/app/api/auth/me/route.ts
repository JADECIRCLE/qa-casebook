import { NextResponse } from "next/server";
import { getSessionUser, isLocalDevRuntime } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  const localDev = isLocalDevRuntime();
  return NextResponse.json({
    user,
    googleConfigured: false,
    googleAuthEnabled: false,
    devLoginEnabled: localDev,
    authMode: localDev ? "local-dev" : "email",
  });
}

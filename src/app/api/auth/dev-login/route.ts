import { NextResponse } from "next/server";
import {
  createSession,
  ensureDevUser,
  googleConfigured,
  setSessionCookie,
} from "@/lib/auth";
import { seedDemoData } from "@/lib/data";

export async function POST() {
  if (googleConfigured() && process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "生产环境已配置 Google 登录，请使用 Google 账号" },
      { status: 403 },
    );
  }
  const user = await ensureDevUser();
  await seedDemoData(user);
  const token = await createSession(user);
  await setSessionCookie(token);
  return NextResponse.json({ ok: true, user, sample: true });
}

import { NextResponse } from "next/server";
import {
  createSession,
  ensureDevUser,
  isLocalDevRuntime,
  setSessionCookie,
} from "@/lib/auth";
import { seedDemoData } from "@/lib/data";

export async function POST() {
  if (!isLocalDevRuntime()) {
    return NextResponse.json(
      { error: "开发登录仅限本地开发环境，发布环境请使用 Google 或邮箱注册" },
      { status: 403 },
    );
  }
  try {
    const user = await ensureDevUser();
    await seedDemoData(user);
    const token = await createSession(user);
    await setSessionCookie(token);
    return NextResponse.json({ ok: true, user, sample: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "DEV_LOGIN_FAILED";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

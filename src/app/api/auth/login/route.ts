import { NextResponse } from "next/server";
import { createSession, loginLocalUser, setSessionCookie } from "@/lib/auth";
import { seedDemoData } from "@/lib/data";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string; password?: string };
    if (!body.email || !body.password) {
      return NextResponse.json({ error: "请填写邮箱和密码" }, { status: 400 });
    }
    const user = await loginLocalUser(body.email, body.password);
    await seedDemoData(user);
    const token = await createSession(user);
    await setSessionCookie(token);
    return NextResponse.json({ ok: true, user });
  } catch {
    return NextResponse.json({ error: "邮箱或密码不正确" }, { status: 401 });
  }
}

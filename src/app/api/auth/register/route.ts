import { NextResponse } from "next/server";
import { createSession, registerLocalUser, setSessionCookie } from "@/lib/auth";
import { seedDemoData } from "@/lib/data";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
      name?: string;
    };
    if (!body.email || !body.password || !body.name) {
      return NextResponse.json({ error: "请填写姓名、邮箱和密码" }, { status: 400 });
    }
    if (body.password.length < 6) {
      return NextResponse.json({ error: "密码至少 6 位" }, { status: 400 });
    }
    const user = await registerLocalUser({
      email: body.email,
      password: body.password,
      name: body.name,
    });
    await seedDemoData(user);
    const token = await createSession(user);
    await setSessionCookie(token);
    return NextResponse.json({ ok: true, user });
  } catch (e) {
    const msg = e instanceof Error && e.message === "EMAIL_TAKEN" ? "该邮箱已注册" : "注册失败";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

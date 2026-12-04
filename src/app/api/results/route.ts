import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { recordResult } from "@/lib/data";

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "未登录" }, { status: 401 });
  const body = (await request.json()) as {
    runCaseId?: string;
    result?: "pass" | "fail" | "blocked" | "skip";
    notes?: string;
  };
  if (!body.runCaseId || !body.result) {
    return NextResponse.json({ error: "参数不完整" }, { status: 400 });
  }
  try {
    await recordResult(user, body.runCaseId, body.result, body.notes?.trim() || "");
    return NextResponse.json({ ok: true });
  } catch (e) {
    const msg =
      e instanceof Error && e.message === "RUN_CLOSED" ? "该执行已关闭" : "记录失败";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

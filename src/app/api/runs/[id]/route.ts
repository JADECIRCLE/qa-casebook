import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { closeRun, getRun, listRunCases } from "@/lib/data";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "未登录" }, { status: 401 });
  const { id } = await context.params;
  const run = await getRun(id, user.id);
  if (!run) return NextResponse.json({ error: "不存在" }, { status: 404 });
  const cases = await listRunCases(id);
  return NextResponse.json(
    { run, cases },
    { headers: { "cache-control": "private, no-store" } },
  );
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "未登录" }, { status: 401 });
  const { id } = await context.params;
  const body = (await request.json()) as { action?: string };
  if (body.action === "close") {
    try {
      await closeRun(user, id);
      return NextResponse.json({ ok: true });
    } catch {
      return NextResponse.json({ error: "关闭失败" }, { status: 400 });
    }
  }
  return NextResponse.json({ error: "未知操作" }, { status: 400 });
}

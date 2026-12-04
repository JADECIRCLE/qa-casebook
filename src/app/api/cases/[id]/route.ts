import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { deleteCase, getCase, updateCase } from "@/lib/data";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "未登录" }, { status: 401 });
  const { id } = await context.params;
  const testCase = await getCase(id, user.id);
  if (!testCase) return NextResponse.json({ error: "不存在" }, { status: 404 });
  return NextResponse.json(
    { case: testCase },
    { headers: { "cache-control": "private, no-store" } },
  );
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "未登录" }, { status: 401 });
  const { id } = await context.params;
  const body = (await request.json()) as {
    suiteId?: string | null;
    title?: string;
    steps?: string;
    expectedResult?: string;
    priority?: "low" | "medium" | "high" | "critical";
    tags?: string[];
    status?: "draft" | "ready";
  };
  if (!body.title?.trim()) {
    return NextResponse.json({ error: "标题不能为空" }, { status: 400 });
  }
  try {
    const testCase = await updateCase(user, id, {
      suiteId: body.suiteId ?? null,
      title: body.title.trim(),
      steps: body.steps ?? "",
      expectedResult: body.expectedResult ?? "",
      priority: body.priority ?? "medium",
      tags: body.tags ?? [],
      status: body.status ?? "draft",
    });
    return NextResponse.json({ case: testCase });
  } catch {
    return NextResponse.json({ error: "更新失败" }, { status: 400 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "未登录" }, { status: 401 });
  const { id } = await context.params;
  try {
    await deleteCase(user, id);
    return new NextResponse(null, { status: 204 });
  } catch {
    return NextResponse.json({ error: "删除失败" }, { status: 400 });
  }
}

import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { createCase } from "@/lib/data";

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "未登录" }, { status: 401 });
  const body = (await request.json()) as {
    projectId?: string;
    suiteId?: string | null;
    title?: string;
    steps?: string;
    expectedResult?: string;
    priority?: "low" | "medium" | "high" | "critical";
    tags?: string[];
    status?: "draft" | "ready";
  };
  if (!body.projectId || !body.title?.trim()) {
    return NextResponse.json({ error: "缺少项目或标题" }, { status: 400 });
  }
  try {
    const testCase = await createCase(user, {
      projectId: body.projectId,
      suiteId: body.suiteId ?? null,
      title: body.title.trim(),
      steps: body.steps ?? "",
      expectedResult: body.expectedResult ?? "",
      priority: body.priority ?? "medium",
      tags: body.tags ?? [],
      status: body.status ?? "draft",
    });
    return NextResponse.json({ case: testCase }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "创建失败" }, { status: 400 });
  }
}

import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { createRun } from "@/lib/data";

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "未登录" }, { status: 401 });
  const body = (await request.json()) as {
    projectId?: string;
    name?: string;
    description?: string;
    caseIds?: string[];
  };
  if (!body.projectId || !body.name?.trim() || !body.caseIds?.length) {
    return NextResponse.json({ error: "请填写名称并至少选择一个用例" }, { status: 400 });
  }
  try {
    const run = await createRun(user, {
      projectId: body.projectId,
      name: body.name.trim(),
      description: body.description?.trim() || "",
      caseIds: body.caseIds,
    });
    return NextResponse.json({ run }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "创建失败" }, { status: 400 });
  }
}

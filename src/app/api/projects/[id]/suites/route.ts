import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { createSuite } from "@/lib/data";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "未登录" }, { status: 401 });
  const { id } = await context.params;
  const body = (await request.json()) as { name?: string; description?: string };
  if (!body.name?.trim()) {
    return NextResponse.json({ error: "请填写套件名称" }, { status: 400 });
  }
  try {
    const suite = await createSuite(user, id, body.name.trim(), body.description?.trim() || "");
    return NextResponse.json({ suite }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "无权限或不存在" }, { status: 403 });
  }
}

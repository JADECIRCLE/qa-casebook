import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { createProject, listProjectsForUser } from "@/lib/data";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "未登录" }, { status: 401 });
  const projects = await listProjectsForUser(user.id);
  return NextResponse.json({ projects }, { headers: { "cache-control": "private, no-store" } });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "未登录" }, { status: 401 });
  const body = (await request.json()) as { name?: string; description?: string };
  if (!body.name?.trim()) {
    return NextResponse.json({ error: "请填写项目名称" }, { status: 400 });
  }
  const project = await createProject(user, body.name.trim(), body.description?.trim() || "");
  return NextResponse.json({ project }, { status: 201 });
}

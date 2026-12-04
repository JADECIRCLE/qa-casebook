import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getProject, listCases, listRuns, listSuites } from "@/lib/data";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "未登录" }, { status: 401 });
  const { id } = await context.params;
  const project = await getProject(id, user.id);
  if (!project) return NextResponse.json({ error: "项目不存在" }, { status: 404 });
  const [suites, cases, runs] = await Promise.all([
    listSuites(id),
    listCases(id),
    listRuns(id),
  ]);
  return NextResponse.json(
    { project, suites, cases, runs },
    { headers: { "cache-control": "private, no-store" } },
  );
}

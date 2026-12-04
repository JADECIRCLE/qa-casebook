import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { dashboardStats } from "@/lib/data";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "未登录" }, { status: 401 });
  const stats = await dashboardStats(user.id);
  return NextResponse.json(stats, { headers: { "cache-control": "private, no-store" } });
}

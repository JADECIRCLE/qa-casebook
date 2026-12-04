import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser, googleConfigured } from "@/lib/auth";
import { dashboardStats } from "@/lib/data";
import { formatWhen } from "@/lib/format";
import { AppChrome } from "@/components/AppChrome";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const stats = await dashboardStats(user.id);

  return (
    <AppChrome user={user}>
      {!googleConfigured() && (
        <div className="sample-banner">
          示例数据模式：Google OAuth 未配置。仪表盘与项目数据保存在本地 PGlite；发布后将使用平台 Postgres，并由 Secrets 启用 Google 登录。
        </div>
      )}
      <section className="hero-tool">
        <h1>你好，{user.name}</h1>
        <p>一眼看清用例规模、进行中的执行，以及团队最近写下的结果。</p>
      </section>

      <div className="grid-stats">
        <div className="stat">
          <span>项目</span>
          <strong>{stats.projectCount}</strong>
        </div>
        <div className="stat">
          <span>用例总数</span>
          <strong>{stats.caseCount}</strong>
        </div>
        <div className="stat">
          <span>就绪 / 草稿</span>
          <strong>
            {stats.readyCount}/{stats.draftCount}
          </strong>
        </div>
        <div className="stat">
          <span>进行中执行</span>
          <strong>{stats.openRuns}</strong>
        </div>
      </div>

      <div className="two-col">
        <section className="panel">
          <div className="row-between">
            <h2>我的项目</h2>
            <Link className="btn btn-primary" href="/projects">
              管理项目
            </Link>
          </div>
          <div className="list">
            {stats.projects.length === 0 && <p className="empty">还没有项目，去创建一个吧。</p>}
            {stats.projects.map((p) => (
              <Link key={p.id} href={`/projects/${p.id}`} className="list-item">
                <h3>{p.name}</h3>
                <div className="meta">
                  <span>{p.case_count ?? 0} 用例</span>
                  <span>{p.open_runs ?? 0} 进行中执行</span>
                  <span>{p.member_count ?? 0} 成员</span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="panel">
          <h2>最近动态</h2>
          <div className="list">
            {stats.recentActivity.length === 0 && <p className="empty">暂无动态</p>}
            {stats.recentActivity.map((a) => (
              <div key={a.id} className="list-item">
                <h3 style={{ fontSize: "0.95rem", fontWeight: 500 }}>{a.detail}</h3>
                <div className="meta">
                  <span>{a.user_name}</span>
                  {a.project_name && <span>{a.project_name}</span>}
                  <span>{formatWhen(a.created_at)}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AppChrome>
  );
}

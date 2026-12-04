"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppChrome } from "@/components/AppChrome";

type Project = {
  id: string;
  name: string;
  description: string;
  case_count?: number;
  open_runs?: number;
  member_count?: number;
};

type User = { name: string; email: string };

export default function ProjectsPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const me = await fetch("/api/auth/me").then((r) => r.json());
    if (!me.user) {
      router.replace("/login");
      return;
    }
    setUser(me.user);
    const data = await fetch("/api/projects").then((r) => r.json());
    setProjects(data.projects || []);
  }

  useEffect(() => {
    load().catch(() => undefined);
  }, []);

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, description }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "创建失败");
      return;
    }
    setName("");
    setDescription("");
    router.push(`/projects/${data.project.id}`);
  }

  if (!user) return <div className="page">加载中…</div>;

  return (
    <AppChrome user={user}>
      <section className="hero-tool">
        <h1>项目</h1>
        <p>用项目归集套件与用例，团队共享同一份执行结果。</p>
      </section>

      <div className="two-col">
        <section className="panel">
          <h2>全部项目</h2>
          <div className="list">
            {projects.map((p) => (
              <Link key={p.id} href={`/projects/${p.id}`} className="list-item">
                <h3>{p.name}</h3>
                <p style={{ margin: 0, color: "var(--ink-soft)", fontSize: "0.9rem" }}>
                  {p.description || "暂无描述"}
                </p>
                <div className="meta">
                  <span>{p.case_count ?? 0} 用例</span>
                  <span>{p.open_runs ?? 0} 进行中</span>
                  <span>{p.member_count ?? 0} 成员</span>
                </div>
              </Link>
            ))}
            {projects.length === 0 && <p className="empty">还没有项目</p>}
          </div>
        </section>

        <section className="panel">
          <h2>新建项目</h2>
          {error && <p className="error">{error}</p>}
          <form onSubmit={onCreate}>
            <div className="field">
              <label htmlFor="pname">名称</label>
              <input id="pname" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="pdesc">描述</label>
              <textarea id="pdesc" value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <button className="btn btn-primary" type="submit">
              创建
            </button>
          </form>
        </section>
      </div>
    </AppChrome>
  );
}

"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { AppChrome } from "@/components/AppChrome";
import { labelPriority, labelStatus, formatWhen } from "@/lib/format";

type User = { name: string; email: string };
type Suite = { id: string; name: string; description: string; case_count?: number };
type Case = {
  id: string;
  title: string;
  steps: string;
  expected_result: string;
  priority: "low" | "medium" | "high" | "critical";
  tags: string[];
  status: "draft" | "ready";
  suite_id: string | null;
  suite_name?: string | null;
  author_name?: string;
  updated_at: string;
};
type Run = {
  id: string;
  name: string;
  description: string;
  status: "open" | "closed";
  total?: number;
  done?: number;
  pass?: number;
  fail?: number;
  created_at: string;
  creator_name?: string;
};

type CaseForm = {
  title: string;
  steps: string;
  expectedResult: string;
  priority: "low" | "medium" | "high" | "critical";
  tags: string;
  status: "draft" | "ready";
  suiteId: string;
};

const emptyCase: CaseForm = {
  title: "",
  steps: "",
  expectedResult: "",
  priority: "medium",
  tags: "",
  status: "draft",
  suiteId: "",
};

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [projectName, setProjectName] = useState("");
  const [projectDesc, setProjectDesc] = useState("");
  const [suites, setSuites] = useState<Suite[]>([]);
  const [cases, setCases] = useState<Case[]>([]);
  const [runs, setRuns] = useState<Run[]>([]);
  const [suiteName, setSuiteName] = useState("");
  const [caseForm, setCaseForm] = useState(emptyCase);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [runName, setRunName] = useState("");
  const [runDesc, setRunDesc] = useState("");
  const [selectedCaseIds, setSelectedCaseIds] = useState<string[]>([]);
  const [filterSuite, setFilterSuite] = useState<string>("all");
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"cases" | "runs">("cases");

  async function load() {
    const me = await fetch("/api/auth/me").then((r) => r.json());
    if (!me.user) {
      router.replace("/login");
      return;
    }
    setUser(me.user);
    const data = await fetch(`/api/projects/${id}`).then((r) => r.json());
    if (!data.project) {
      setError("项目不存在或无权访问");
      return;
    }
    setProjectName(data.project.name);
    setProjectDesc(data.project.description);
    setSuites(data.suites || []);
    setCases(data.cases || []);
    setRuns(data.runs || []);
  }

  useEffect(() => {
    load().catch(() => undefined);
  }, [id]);

  const visibleCases = useMemo(() => {
    if (filterSuite === "all") return cases;
    if (filterSuite === "none") return cases.filter((c) => !c.suite_id);
    return cases.filter((c) => c.suite_id === filterSuite);
  }, [cases, filterSuite]);

  async function createSuite(e: FormEvent) {
    e.preventDefault();
    const res = await fetch(`/api/projects/${id}/suites`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: suiteName }),
    });
    if (!res.ok) {
      setError("套件创建失败");
      return;
    }
    setSuiteName("");
    await load();
  }

  async function saveCase(e: FormEvent) {
    e.preventDefault();
    setError("");
    const payload = {
      projectId: id,
      suiteId: caseForm.suiteId || null,
      title: caseForm.title,
      steps: caseForm.steps,
      expectedResult: caseForm.expectedResult,
      priority: caseForm.priority,
      tags: caseForm.tags
        .split(/[,，\s]+/)
        .map((t) => t.trim())
        .filter(Boolean),
      status: caseForm.status,
    };
    const res = await fetch(editingId ? `/api/cases/${editingId}` : "/api/cases", {
      method: editingId ? "PUT" : "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error || "保存失败");
      return;
    }
    setCaseForm(emptyCase);
    setEditingId(null);
    await load();
  }

  function startEdit(c: Case) {
    setEditingId(c.id);
    setCaseForm({
      title: c.title,
      steps: c.steps,
      expectedResult: c.expected_result,
      priority: c.priority,
      tags: (c.tags || []).join(", "),
      status: c.status,
      suiteId: c.suite_id || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function removeCase(caseId: string) {
    if (!confirm("确认删除该用例？")) return;
    await fetch(`/api/cases/${caseId}`, { method: "DELETE" });
    await load();
  }

  function toggleCase(caseId: string) {
    setSelectedCaseIds((prev) =>
      prev.includes(caseId) ? prev.filter((x) => x !== caseId) : [...prev, caseId],
    );
  }

  async function createRun(e: FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/runs", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        projectId: id,
        name: runName,
        description: runDesc,
        caseIds: selectedCaseIds,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "创建执行失败");
      return;
    }
    router.push(`/runs/${data.run.id}`);
  }

  if (!user) return <div className="page">加载中…</div>;

  return (
    <AppChrome user={user}>
      <section className="hero-tool">
        <div className="meta">
          <Link href="/projects">← 项目列表</Link>
        </div>
        <h1>{projectName || "项目"}</h1>
        <p>{projectDesc || "组织套件、编写用例，并开启多人执行。"}</p>
      </section>

      {error && <p className="error">{error}</p>}

      <div className="row-between" style={{ marginBottom: "1rem" }}>
        <div className="nav-links">
          <button
            type="button"
            className={`btn ${tab === "cases" ? "btn-primary" : "btn-ghost"}`}
            onClick={() => setTab("cases")}
          >
            用例
          </button>
          <button
            type="button"
            className={`btn ${tab === "runs" ? "btn-primary" : "btn-ghost"}`}
            onClick={() => setTab("runs")}
          >
            执行
          </button>
        </div>
      </div>

      {tab === "cases" && (
        <div className="two-col">
          <div>
            <section className="panel">
              <div className="row-between">
                <h2>用例列表</h2>
                <select value={filterSuite} onChange={(e) => setFilterSuite(e.target.value)}>
                  <option value="all">全部套件</option>
                  <option value="none">未分类</option>
                  {suites.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="list">
                {visibleCases.map((c) => (
                  <div key={c.id} className="list-item">
                    <div className="row-between">
                      <h3>{c.title}</h3>
                      <span className={`badge badge-${c.status}`}>{labelStatus(c.status)}</span>
                    </div>
                    <div className="meta">
                      <span>优先级 {labelPriority(c.priority)}</span>
                      {c.suite_name && <span>{c.suite_name}</span>}
                      <span>{c.author_name}</span>
                      <span>{formatWhen(c.updated_at)}</span>
                      {(c.tags || []).map((t) => (
                        <span key={t} className="tag">
                          {t}
                        </span>
                      ))}
                    </div>
                    <div className="row-between">
                      <label style={{ display: "flex", gap: "0.4rem", alignItems: "center" }}>
                        <input
                          type="checkbox"
                          checked={selectedCaseIds.includes(c.id)}
                          onChange={() => toggleCase(c.id)}
                          disabled={c.status !== "ready"}
                        />
                        加入执行
                      </label>
                      <div style={{ display: "flex", gap: "0.4rem" }}>
                        <button type="button" className="btn btn-ghost" onClick={() => startEdit(c)}>
                          编辑
                        </button>
                        <button type="button" className="btn btn-danger" onClick={() => removeCase(c.id)}>
                          删除
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
                {visibleCases.length === 0 && <p className="empty">暂无用例</p>}
              </div>
            </section>
          </div>

          <div>
            <section className="panel">
              <h2>{editingId ? "编辑用例" : "新建用例"}</h2>
              <form onSubmit={saveCase}>
                <div className="field">
                  <label>标题</label>
                  <input
                    value={caseForm.title}
                    onChange={(e) => setCaseForm({ ...caseForm, title: e.target.value })}
                    required
                  />
                </div>
                <div className="field">
                  <label>步骤</label>
                  <textarea
                    value={caseForm.steps}
                    onChange={(e) => setCaseForm({ ...caseForm, steps: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>预期结果</label>
                  <textarea
                    value={caseForm.expectedResult}
                    onChange={(e) => setCaseForm({ ...caseForm, expectedResult: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>套件</label>
                  <select
                    value={caseForm.suiteId}
                    onChange={(e) => setCaseForm({ ...caseForm, suiteId: e.target.value })}
                  >
                    <option value="">未分类</option>
                    {suites.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>优先级</label>
                  <select
                    value={caseForm.priority}
                    onChange={(e) =>
                      setCaseForm({
                        ...caseForm,
                        priority: e.target.value as typeof caseForm.priority,
                      })
                    }
                  >
                    <option value="low">低</option>
                    <option value="medium">中</option>
                    <option value="high">高</option>
                    <option value="critical">紧急</option>
                  </select>
                </div>
                <div className="field">
                  <label>标签（逗号分隔）</label>
                  <input
                    value={caseForm.tags}
                    onChange={(e) => setCaseForm({ ...caseForm, tags: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>状态</label>
                  <select
                    value={caseForm.status}
                    onChange={(e) =>
                      setCaseForm({
                        ...caseForm,
                        status: e.target.value as typeof caseForm.status,
                      })
                    }
                  >
                    <option value="draft">草稿</option>
                    <option value="ready">就绪</option>
                  </select>
                </div>
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <button className="btn btn-primary" type="submit">
                    {editingId ? "保存" : "创建"}
                  </button>
                  {editingId && (
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => {
                        setEditingId(null);
                        setCaseForm(emptyCase);
                      }}
                    >
                      取消
                    </button>
                  )}
                </div>
              </form>
            </section>

            <section className="panel">
              <h2>套件</h2>
              <form onSubmit={createSuite} className="row-between">
                <input
                  placeholder="新套件名称"
                  value={suiteName}
                  onChange={(e) => setSuiteName(e.target.value)}
                  required
                  style={{ flex: 1, padding: "0.65rem 0.8rem", borderRadius: 12, border: "1px solid var(--line)" }}
                />
                <button className="btn btn-secondary" type="submit">
                  添加
                </button>
              </form>
              <div className="list" style={{ marginTop: "0.8rem" }}>
                {suites.map((s) => (
                  <div key={s.id} className="list-item">
                    <h3>{s.name}</h3>
                    <div className="meta">
                      <span>{s.case_count ?? 0} 用例</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {tab === "runs" && (
        <div className="two-col">
          <section className="panel">
            <h2>执行会话</h2>
            <div className="list">
              {runs.map((r) => {
                const total = r.total ?? 0;
                const done = r.done ?? 0;
                const pct = total ? Math.round((done / total) * 100) : 0;
                return (
                  <Link key={r.id} href={`/runs/${r.id}`} className="list-item">
                    <div className="row-between">
                      <h3>{r.name}</h3>
                      <span className={`badge badge-${r.status}`}>{labelStatus(r.status)}</span>
                    </div>
                    <div className="meta">
                      <span>
                        进度 {done}/{total}
                      </span>
                      <span>通过 {r.pass ?? 0}</span>
                      <span>失败 {r.fail ?? 0}</span>
                      <span>{r.creator_name}</span>
                      <span>{formatWhen(r.created_at)}</span>
                    </div>
                    <div className="progress">
                      <span style={{ width: `${pct}%` }} />
                    </div>
                  </Link>
                );
              })}
              {runs.length === 0 && <p className="empty">还没有执行会话</p>}
            </div>
          </section>

          <section className="panel">
            <h2>新建执行</h2>
            <p className="meta" style={{ marginBottom: "0.8rem" }}>
              已选 {selectedCaseIds.length} 个就绪用例（在「用例」页勾选）
            </p>
            <form onSubmit={createRun}>
              <div className="field">
                <label>名称</label>
                <input value={runName} onChange={(e) => setRunName(e.target.value)} required />
              </div>
              <div className="field">
                <label>说明</label>
                <textarea value={runDesc} onChange={(e) => setRunDesc(e.target.value)} />
              </div>
              <button className="btn btn-amber" type="submit" disabled={selectedCaseIds.length === 0}>
                开始执行
              </button>
            </form>
          </section>
        </div>
      )}
    </AppChrome>
  );
}

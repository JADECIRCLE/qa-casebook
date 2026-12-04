"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { AppChrome } from "@/components/AppChrome";
import { formatWhen, labelPriority, labelStatus } from "@/lib/format";

type User = { name: string; email: string };
type Run = {
  id: string;
  project_id: string;
  name: string;
  description: string;
  status: "open" | "closed";
  creator_name?: string;
  created_at: string;
};
type RunCase = {
  id: string;
  case_id: string;
  title: string;
  steps: string;
  expected_result: string;
  priority: string;
  tags: string[];
  latest_result: string | null;
  latest_notes: string | null;
  latest_by_name: string | null;
  latest_at: string | null;
};

export default function RunDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [run, setRun] = useState<Run | null>(null);
  const [cases, setCases] = useState<RunCase[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load() {
    const me = await fetch("/api/auth/me").then((r) => r.json());
    if (!me.user) {
      router.replace("/login");
      return;
    }
    setUser(me.user);
    const data = await fetch(`/api/runs/${id}`).then((r) => r.json());
    if (!data.run) {
      setError("执行不存在");
      return;
    }
    setRun(data.run);
    setCases(data.cases || []);
  }

  useEffect(() => {
    load().catch(() => undefined);
  }, [id]);

  const summary = useMemo(() => {
    const total = cases.length;
    const counted = cases.filter((c) => c.latest_result);
    const pass = counted.filter((c) => c.latest_result === "pass").length;
    const fail = counted.filter((c) => c.latest_result === "fail").length;
    const blocked = counted.filter((c) => c.latest_result === "blocked").length;
    const skip = counted.filter((c) => c.latest_result === "skip").length;
    return { total, done: counted.length, pass, fail, blocked, skip };
  }, [cases]);

  async function record(runCaseId: string, result: "pass" | "fail" | "blocked" | "skip") {
    setBusyId(runCaseId);
    setError("");
    const res = await fetch("/api/results", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        runCaseId,
        result,
        notes: notes[runCaseId] || "",
      }),
    });
    const data = await res.json();
    setBusyId(null);
    if (!res.ok) {
      setError(data.error || "记录失败");
      return;
    }
    setNotes((prev) => {
      const next = { ...prev };
      delete next[runCaseId];
      return next;
    });
    await load();
  }

  async function closeRun() {
    if (!confirm("关闭后将无法继续记录结果，确认？")) return;
    await fetch(`/api/runs/${id}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "close" }),
    });
    await load();
  }

  if (!user) return <div className="page">加载中…</div>;

  return (
    <AppChrome user={user}>
      <section className="hero-tool">
        <div className="meta">
          {run && <Link href={`/projects/${run.project_id}`}>← 返回项目</Link>}
        </div>
        <h1>{run?.name || "执行会话"}</h1>
        <p>{run?.description || "多人可同时记录 pass / fail / blocked / skip，结果对全体可见。"}</p>
      </section>

      {error && <p className="error">{error}</p>}

      <div className="grid-stats">
        <div className="stat">
          <span>进度</span>
          <strong>
            {summary.done}/{summary.total}
          </strong>
        </div>
        <div className="stat">
          <span>通过</span>
          <strong>{summary.pass}</strong>
        </div>
        <div className="stat">
          <span>失败</span>
          <strong>{summary.fail}</strong>
        </div>
        <div className="stat">
          <span>阻塞 / 跳过</span>
          <strong>
            {summary.blocked}/{summary.skip}
          </strong>
        </div>
      </div>

      <section className="panel">
        <div className="row-between">
          <div className="meta">
            {run && <span className={`badge badge-${run.status}`}>{labelStatus(run.status)}</span>}
            <span>{run?.creator_name}</span>
            <span>{formatWhen(run?.created_at)}</span>
          </div>
          {run?.status === "open" && (
            <button type="button" className="btn btn-secondary" onClick={closeRun}>
              关闭执行
            </button>
          )}
        </div>
        <div className="progress" style={{ marginTop: "0.85rem" }}>
          <span
            style={{
              width: `${summary.total ? Math.round((summary.done / summary.total) * 100) : 0}%`,
            }}
          />
        </div>
      </section>

      <div className="list">
        {cases.map((c) => (
          <section key={c.id} className="panel">
            <div className="row-between">
              <h2 style={{ marginBottom: 0 }}>{c.title}</h2>
              {c.latest_result ? (
                <span className={`badge badge-${c.latest_result}`}>
                  {labelStatus(c.latest_result)}
                </span>
              ) : (
                <span className="badge badge-draft">未测</span>
              )}
            </div>
            <div className="meta" style={{ margin: "0.5rem 0" }}>
              <span>优先级 {labelPriority(c.priority)}</span>
              {(c.tags || []).map((t) => (
                <span key={t} className="tag">
                  {t}
                </span>
              ))}
            </div>
            <p style={{ whiteSpace: "pre-wrap", margin: "0.4rem 0" }}>
              <strong>步骤</strong>
              {"\n"}
              {c.steps || "—"}
            </p>
            <p style={{ whiteSpace: "pre-wrap", margin: "0.4rem 0 0.8rem" }}>
              <strong>预期</strong>
              {"\n"}
              {c.expected_result || "—"}
            </p>
            {c.latest_result && (
              <p className="meta">
                最近：{c.latest_by_name} · {formatWhen(c.latest_at)}
                {c.latest_notes ? ` · ${c.latest_notes}` : ""}
              </p>
            )}
            {run?.status === "open" && (
              <>
                <div className="field">
                  <label>备注</label>
                  <input
                    value={notes[c.id] || ""}
                    onChange={(e) => setNotes({ ...notes, [c.id]: e.target.value })}
                    placeholder="可选：现象、截图链接等"
                  />
                </div>
                <div className="result-actions">
                  {(["pass", "fail", "blocked", "skip"] as const).map((r) => {
                    const selected = c.latest_result === r;
                    const tone =
                      r === "pass" ? "btn-primary" : r === "fail" ? "btn-danger" : "btn-secondary";
                    return (
                      <button
                        key={r}
                        type="button"
                        className={`btn ${tone}${selected ? " selected" : ""}`}
                        aria-pressed={selected}
                        disabled={busyId === c.id}
                        onClick={() => record(c.id, r)}
                      >
                        {labelStatus(r)}
                        {selected ? " · 当前" : ""}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </section>
        ))}
      </div>
    </AppChrome>
  );
}

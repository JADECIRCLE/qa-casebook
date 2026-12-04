"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Suspense } from "react";

function LoginInner() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [devLoginEnabled, setDevLoginEnabled] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        setDevLoginEnabled(Boolean(d.devLoginEnabled));
        if (d.user) router.replace("/dashboard");
      })
      .catch(() => undefined);
  }, [router]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch(mode === "login" ? "/api/auth/login" : "/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password, name }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "操作失败");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("网络错误");
    } finally {
      setBusy(false);
    }
  }

  async function devLogin() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/dev-login", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "开发登录失败");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("网络错误");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-wrap">
      <div className="login-card">
        <div className="brand-mark">Casebook</div>
        <h1>把用例写清楚，把结果记下来</h1>
        <p className="lead">多人协作的 QA 用例与执行台。使用邮箱注册或登录。</p>

        {error && <p className="error">{error}</p>}

        {devLoginEnabled && (
          <>
            <div className="sample-banner">
              本地开发模式：可用「开发登录」快速体验示例数据；发布环境仅支持邮箱注册/登录（Google 登录已暂时关闭）。
            </div>
            <button
              type="button"
              className="btn btn-amber"
              style={{ width: "100%", marginTop: "0.75rem" }}
              onClick={devLogin}
              disabled={busy}
            >
              开发登录（仅本地）
            </button>
            <div className="divider">或使用邮箱</div>
          </>
        )}

        <form onSubmit={onSubmit}>
          {mode === "register" && (
            <div className="field">
              <label htmlFor="name">姓名</label>
              <input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
          )}
          <div className="field">
            <label htmlFor="email">邮箱</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>
          <div className="field">
            <label htmlFor="password">密码</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
            />
          </div>
          <button className="btn btn-secondary" type="submit" disabled={busy} style={{ width: "100%" }}>
            {mode === "login" ? "邮箱登录" : "注册并登录"}
          </button>
        </form>

        <p style={{ marginTop: "1rem", fontSize: "0.9rem", color: "var(--ink-soft)" }}>
          {mode === "login" ? "还没有账号？" : "已有账号？"}{" "}
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setMode(mode === "login" ? "register" : "login")}
          >
            {mode === "login" ? "注册" : "去登录"}
          </button>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="login-wrap">加载中…</div>}>
      <LoginInner />
    </Suspense>
  );
}

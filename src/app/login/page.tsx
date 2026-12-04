"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

function LoginInner() {
  const router = useRouter();
  const params = useSearchParams();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [googleOk, setGoogleOk] = useState(false);
  const [devLoginEnabled, setDevLoginEnabled] = useState(false);
  const [busy, setBusy] = useState(false);

  const queryError = useMemo(() => {
    const e = params.get("error");
    if (!e) return "";
    const map: Record<string, string> = {
      google_not_configured: "尚未配置 Google OAuth，请使用邮箱注册，或在本地使用开发登录。",
      invalid_state: "登录状态校验失败，请重试。",
      token_exchange: "Google 令牌交换失败。",
      profile: "无法读取 Google 资料。",
      no_email: "Google 账号未返回邮箱。",
    };
    return map[e] || `登录出错：${e}`;
  }, [params]);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        setGoogleOk(Boolean(d.googleConfigured));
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
        <p className="lead">多人协作的 QA 用例与执行台。支持 Gmail / Google 登录。</p>

        {(error || queryError) && <p className="error">{error || queryError}</p>}

        {googleOk ? (
          <a className="btn btn-primary" href="/api/auth/google/start" style={{ display: "block", textAlign: "center" }}>
            使用 Google / Gmail 登录
          </a>
        ) : (
          <div className="sample-banner">
            当前环境未配置 Google OAuth。请使用下方邮箱注册/登录；本地开发可用「开发登录」快速体验示例数据。
          </div>
        )}

        {devLoginEnabled && (
          <button type="button" className="btn btn-amber" style={{ width: "100%", marginTop: "0.75rem" }} onClick={devLogin} disabled={busy}>
            开发登录（仅本地）
          </button>
        )}

        <div className="divider">或使用邮箱</div>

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

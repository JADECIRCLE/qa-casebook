"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

type Props = {
  user: { name: string; email: string };
  children: React.ReactNode;
};

export function AppChrome({ user, children }: Props) {
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const links = [
    { href: "/dashboard", label: "仪表盘" },
    { href: "/projects", label: "项目" },
  ];

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <Link href="/dashboard" className="brand-mark">
            Casebook
          </Link>
          <span className="brand-sub">QA 用例台</span>
        </div>
        <nav className="nav-links">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={pathname.startsWith(l.href) ? "active" : undefined}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="user-chip">
          <span>{user.name}</span>
          <button type="button" className="btn btn-ghost" onClick={logout}>
            退出
          </button>
        </div>
      </header>
      <main className="page">{children}</main>
    </div>
  );
}

# Casebook · QA 用例台

Jerry Luo「QA测试系统」：用例编写 + 多人执行记录。

## 本地运行

```bash
cd /agent/qa-casebook
env -u DATABASE_URL npm run dev
```

打开 http://127.0.0.1:3000 。本地可用「开发登录」或邮箱注册；发布环境必须配置 `AUTH_SECRET`，开发登录不可用。

## 环境变量（发布后在 Cursor Secrets 配置）

| 变量 | 用途 |
|------|------|
| `GOOGLE_CLIENT_ID` | Google OAuth 客户端 ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth 客户端密钥 |
| `AUTH_SECRET` | **必填（发布）** 会话 JWT 签名密钥（`openssl rand -hex 32`） |

本地未设置 `AUTH_SECRET` 时，进程会生成临时密钥（重启后会话失效）；**发布环境缺少 `AUTH_SECRET` 会拒绝签发会话**。`DATABASE_URL` 由 Cursor `publish-app` 自动注入，勿手动绑定。

## Google OAuth 配置步骤（Jerry）

1. 打开 [Google Cloud Console](https://console.cloud.google.com/) → API 和服务 → 凭据。
2. 创建 OAuth 客户端 ID（应用类型：Web 应用）。
3. 授权重定向 URI 填：`https://<你的应用域名>/api/auth/google/callback`
4. 将 Client ID / Secret 写入 Cursor Secrets（名称如上）。
5. 另建 `AUTH_SECRET`（可用 `openssl rand -hex 32`）。
6. 重新发布或等待密钥绑定生效后，登录页将显示「使用 Google / Gmail 登录」。

## 功能

- 项目 / 套件组织
- 用例 CRUD（标题、步骤、预期、优先级、标签、草稿/就绪）
- 执行会话：勾选就绪用例，多人记录 pass/fail/blocked/skip + 备注与记录人/时间
- 仪表盘：数量、进行中执行、最近动态

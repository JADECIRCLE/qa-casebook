# Casebook · QA 用例台

Jerry Luo「QA测试系统」：用例编写 + 多人执行记录。

## 本地运行

```bash
cd /workspace
env -u DATABASE_URL npm run dev
```

打开 http://127.0.0.1:3000 。本地可用「开发登录」或邮箱注册；发布环境仅邮箱注册/登录。

## 认证说明（当前版本）

- **邮箱注册 / 登录**：主路径（发布与本地均可用）
- **开发登录**：仅本地（非 production 且无 `DATABASE_URL`）
- **Google / Gmail OAuth：暂时关闭**（路由与账号合并逻辑已移除，避免未验证邮箱与 Google 账号劫持风险）

## 环境变量（Cursor Secrets）

| 变量 | 用途 |
|------|------|
| `AUTH_SECRET` | **必填（发布）** 会话 JWT 签名密钥（`openssl rand -hex 32`） |
| `GOOGLE_CLIENT_ID` | 可选；当前版本未使用（可保留绑定） |
| `GOOGLE_CLIENT_SECRET` | 可选；当前版本未使用（可保留绑定） |

本地未设置 `AUTH_SECRET` 时，进程会生成临时密钥（重启后会话失效）；**发布环境缺少 `AUTH_SECRET` 会拒绝签发会话**。`DATABASE_URL` 由 Cursor `publish-app` 自动注入，勿手动绑定。

## 功能

- 项目 / 套件组织
- 用例 CRUD（标题、步骤、预期、优先级、标签、草稿/就绪）
- 执行会话：勾选就绪用例，多人记录 pass/fail/blocked/skip + 备注与记录人/时间
- 仪表盘：数量、进行中执行、最近动态

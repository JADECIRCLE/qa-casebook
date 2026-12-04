import { newId, sql } from "./db";
import type { SessionUser } from "./auth";

export type Project = {
  id: string;
  name: string;
  description: string;
  created_by: string;
  created_at: string;
  updated_at: string;
  case_count?: number;
  member_count?: number;
  open_runs?: number;
};

export type Suite = {
  id: string;
  project_id: string;
  name: string;
  description: string;
  created_at: string;
  case_count?: number;
};

export type TestCase = {
  id: string;
  project_id: string;
  suite_id: string | null;
  title: string;
  steps: string;
  expected_result: string;
  priority: "low" | "medium" | "high" | "critical";
  tags: string[];
  status: "draft" | "ready";
  created_by: string;
  updated_by: string;
  created_at: string;
  updated_at: string;
  suite_name?: string | null;
  author_name?: string;
};

export type TestRun = {
  id: string;
  project_id: string;
  name: string;
  description: string;
  status: "open" | "closed";
  created_by: string;
  created_at: string;
  closed_at: string | null;
  total?: number;
  done?: number;
  pass?: number;
  fail?: number;
  blocked?: number;
  skip?: number;
  creator_name?: string;
};

export type RunCaseRow = {
  id: string;
  run_id: string;
  case_id: string;
  title: string;
  steps: string;
  expected_result: string;
  priority: string;
  tags: string[];
  latest_result: string | null;
  latest_notes: string | null;
  latest_by: string | null;
  latest_by_name: string | null;
  latest_at: string | null;
};

export type Activity = {
  id: string;
  project_id: string | null;
  user_id: string;
  action: string;
  detail: string;
  created_at: string;
  user_name?: string;
  project_name?: string | null;
};

async function logActivity(
  userId: string,
  action: string,
  detail: string,
  projectId?: string | null,
) {
  await sql(
    "insert into activity_log (id, project_id, user_id, action, detail) values ($1, $2, $3, $4, $5)",
    [newId(), projectId ?? null, userId, action, detail],
  );
}

export async function listProjectsForUser(userId: string): Promise<Project[]> {
  return sql<Project>(
    `select p.*,
      (select count(*)::int from test_cases c where c.project_id = p.id) as case_count,
      (select count(*)::int from project_members m where m.project_id = p.id) as member_count,
      (select count(*)::int from test_runs r where r.project_id = p.id and r.status = 'open') as open_runs
     from projects p
     join project_members pm on pm.project_id = p.id and pm.user_id = $1
     order by p.updated_at desc`,
    [userId],
  );
}

export async function createProject(
  user: SessionUser,
  name: string,
  description: string,
): Promise<Project> {
  const id = newId();
  await sql(
    "insert into projects (id, name, description, created_by) values ($1, $2, $3, $4)",
    [id, name, description, user.id],
  );
  await sql(
    "insert into project_members (project_id, user_id, role) values ($1, $2, 'owner')",
    [id, user.id],
  );
  await logActivity(user.id, "创建_project", `创建了项目「${name}」`, id);
  const rows = await sql<Project>("select * from projects where id = $1", [id]);
  return rows[0];
}

export async function getProject(projectId: string, userId: string): Promise<Project | null> {
  const rows = await sql<Project>(
    `select p.*,
      (select count(*)::int from test_cases c where c.project_id = p.id) as case_count,
      (select count(*)::int from project_members m where m.project_id = p.id) as member_count,
      (select count(*)::int from test_runs r where r.project_id = p.id and r.status = 'open') as open_runs
     from projects p
     join project_members pm on pm.project_id = p.id and pm.user_id = $2
     where p.id = $1`,
    [projectId, userId],
  );
  return rows[0] ?? null;
}

export async function assertMember(projectId: string, userId: string) {
  const rows = await sql<{ role: string }>(
    "select role from project_members where project_id = $1 and user_id = $2",
    [projectId, userId],
  );
  if (!rows[0]) throw new Error("FORBIDDEN");
  return rows[0].role;
}

export async function listSuites(projectId: string): Promise<Suite[]> {
  return sql<Suite>(
    `select s.*,
      (select count(*)::int from test_cases c where c.suite_id = s.id) as case_count
     from suites s where s.project_id = $1 order by s.created_at`,
    [projectId],
  );
}

export async function createSuite(
  user: SessionUser,
  projectId: string,
  name: string,
  description: string,
): Promise<Suite> {
  await assertMember(projectId, user.id);
  const id = newId();
  await sql(
    "insert into suites (id, project_id, name, description) values ($1, $2, $3, $4)",
    [id, projectId, name, description],
  );
  await logActivity(user.id, "create_suite", `创建了套件「${name}」`, projectId);
  const rows = await sql<Suite>("select * from suites where id = $1", [id]);
  return rows[0];
}

export async function listCases(projectId: string, suiteId?: string | null): Promise<TestCase[]> {
  if (suiteId) {
    return sql<TestCase>(
      `select c.*, s.name as suite_name, u.name as author_name
       from test_cases c
       left join suites s on s.id = c.suite_id
       join users u on u.id = c.created_by
       where c.project_id = $1 and c.suite_id = $2
       order by c.updated_at desc`,
      [projectId, suiteId],
    );
  }
  return sql<TestCase>(
    `select c.*, s.name as suite_name, u.name as author_name
     from test_cases c
     left join suites s on s.id = c.suite_id
     join users u on u.id = c.created_by
     where c.project_id = $1
     order by c.updated_at desc`,
    [projectId],
  );
}

export async function getCase(caseId: string, userId: string): Promise<TestCase | null> {
  const rows = await sql<TestCase>(
    `select c.*, s.name as suite_name, u.name as author_name
     from test_cases c
     join project_members pm on pm.project_id = c.project_id and pm.user_id = $2
     left join suites s on s.id = c.suite_id
     join users u on u.id = c.created_by
     where c.id = $1`,
    [caseId, userId],
  );
  return rows[0] ?? null;
}

export async function createCase(
  user: SessionUser,
  input: {
    projectId: string;
    suiteId?: string | null;
    title: string;
    steps: string;
    expectedResult: string;
    priority: TestCase["priority"];
    tags: string[];
    status: TestCase["status"];
  },
): Promise<TestCase> {
  await assertMember(input.projectId, user.id);
  const id = newId();
  await sql(
    `insert into test_cases
      (id, project_id, suite_id, title, steps, expected_result, priority, tags, status, created_by, updated_by)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$10)`,
    [
      id,
      input.projectId,
      input.suiteId ?? null,
      input.title,
      input.steps,
      input.expectedResult,
      input.priority,
      input.tags,
      input.status,
      user.id,
    ],
  );
  await sql("update projects set updated_at = now() where id = $1", [input.projectId]);
  await logActivity(user.id, "create_case", `创建了用例「${input.title}」`, input.projectId);
  const created = await getCase(id, user.id);
  if (!created) throw new Error("CREATE_FAILED");
  return created;
}

export async function updateCase(
  user: SessionUser,
  caseId: string,
  input: {
    suiteId?: string | null;
    title: string;
    steps: string;
    expectedResult: string;
    priority: TestCase["priority"];
    tags: string[];
    status: TestCase["status"];
  },
): Promise<TestCase> {
  const existing = await getCase(caseId, user.id);
  if (!existing) throw new Error("NOT_FOUND");
  await sql(
    `update test_cases set
      suite_id = $1, title = $2, steps = $3, expected_result = $4,
      priority = $5, tags = $6, status = $7, updated_by = $8, updated_at = now()
     where id = $9`,
    [
      input.suiteId ?? null,
      input.title,
      input.steps,
      input.expectedResult,
      input.priority,
      input.tags,
      input.status,
      user.id,
      caseId,
    ],
  );
  await sql("update projects set updated_at = now() where id = $1", [existing.project_id]);
  await logActivity(user.id, "update_case", `更新了用例「${input.title}」`, existing.project_id);
  const updated = await getCase(caseId, user.id);
  if (!updated) throw new Error("UPDATE_FAILED");
  return updated;
}

export async function deleteCase(user: SessionUser, caseId: string) {
  const existing = await getCase(caseId, user.id);
  if (!existing) throw new Error("NOT_FOUND");
  await sql("delete from test_cases where id = $1", [caseId]);
  await logActivity(user.id, "delete_case", `删除了用例「${existing.title}」`, existing.project_id);
}

export async function listRuns(projectId: string): Promise<TestRun[]> {
  return sql<TestRun>(
    `select r.*, u.name as creator_name,
      (select count(*)::int from test_run_cases rc where rc.run_id = r.id) as total,
      (select count(distinct rc.id)::int from test_run_cases rc
        join execution_results er on er.run_case_id = rc.id where rc.run_id = r.id) as done,
      (select count(*)::int from (
         select distinct on (rc.id) er.result
         from test_run_cases rc
         join execution_results er on er.run_case_id = rc.id
         where rc.run_id = r.id
         order by rc.id, er.recorded_at desc
       ) t where t.result = 'pass') as pass,
      (select count(*)::int from (
         select distinct on (rc.id) er.result
         from test_run_cases rc
         join execution_results er on er.run_case_id = rc.id
         where rc.run_id = r.id
         order by rc.id, er.recorded_at desc
       ) t where t.result = 'fail') as fail,
      (select count(*)::int from (
         select distinct on (rc.id) er.result
         from test_run_cases rc
         join execution_results er on er.run_case_id = rc.id
         where rc.run_id = r.id
         order by rc.id, er.recorded_at desc
       ) t where t.result = 'blocked') as blocked,
      (select count(*)::int from (
         select distinct on (rc.id) er.result
         from test_run_cases rc
         join execution_results er on er.run_case_id = rc.id
         where rc.run_id = r.id
         order by rc.id, er.recorded_at desc
       ) t where t.result = 'skip') as skip
     from test_runs r
     join users u on u.id = r.created_by
     where r.project_id = $1
     order by r.created_at desc`,
    [projectId],
  );
}

export async function createRun(
  user: SessionUser,
  input: { projectId: string; name: string; description: string; caseIds: string[] },
): Promise<TestRun> {
  await assertMember(input.projectId, user.id);
  const id = newId();
  await sql(
    "insert into test_runs (id, project_id, name, description, created_by) values ($1,$2,$3,$4,$5)",
    [id, input.projectId, input.name, input.description, user.id],
  );
  for (const caseId of input.caseIds) {
    await sql("insert into test_run_cases (id, run_id, case_id) values ($1,$2,$3)", [
      newId(),
      id,
      caseId,
    ]);
  }
  await logActivity(user.id, "create_run", `创建了执行「${input.name}」`, input.projectId);
  const runs = await listRuns(input.projectId);
  const created = runs.find((r) => r.id === id);
  if (!created) throw new Error("CREATE_FAILED");
  return created;
}

export async function getRun(runId: string, userId: string): Promise<TestRun | null> {
  const rows = await sql<TestRun>(
    `select r.*, u.name as creator_name
     from test_runs r
     join project_members pm on pm.project_id = r.project_id and pm.user_id = $2
     join users u on u.id = r.created_by
     where r.id = $1`,
    [runId, userId],
  );
  return rows[0] ?? null;
}

export async function listRunCases(runId: string): Promise<RunCaseRow[]> {
  return sql<RunCaseRow>(
    `select rc.id, rc.run_id, rc.case_id,
      c.title, c.steps, c.expected_result, c.priority, c.tags,
      latest.result as latest_result,
      latest.notes as latest_notes,
      latest.recorded_by as latest_by,
      u.name as latest_by_name,
      latest.recorded_at as latest_at
     from test_run_cases rc
     join test_cases c on c.id = rc.case_id
     left join lateral (
       select er.* from execution_results er
       where er.run_case_id = rc.id
       order by er.recorded_at desc
       limit 1
     ) latest on true
     left join users u on u.id = latest.recorded_by
     where rc.run_id = $1
     order by c.title`,
    [runId],
  );
}

export async function recordResult(
  user: SessionUser,
  runCaseId: string,
  result: "pass" | "fail" | "blocked" | "skip",
  notes: string,
) {
  const rows = await sql<{ run_id: string; project_id: string; title: string; status: string }>(
    `select rc.run_id, r.project_id, c.title, r.status
     from test_run_cases rc
     join test_runs r on r.id = rc.run_id
     join test_cases c on c.id = rc.case_id
     join project_members pm on pm.project_id = r.project_id and pm.user_id = $2
     where rc.id = $1`,
    [runCaseId, user.id],
  );
  const row = rows[0];
  if (!row) throw new Error("NOT_FOUND");
  if (row.status !== "open") throw new Error("RUN_CLOSED");
  await sql(
    "insert into execution_results (id, run_case_id, result, notes, recorded_by) values ($1,$2,$3,$4,$5)",
    [newId(), runCaseId, result, notes, user.id],
  );
  await logActivity(
    user.id,
    "record_result",
    `将「${row.title}」记为 ${result}${notes ? `：${notes}` : ""}`,
    row.project_id,
  );
}

export async function closeRun(user: SessionUser, runId: string) {
  const run = await getRun(runId, user.id);
  if (!run) throw new Error("NOT_FOUND");
  await sql("update test_runs set status = 'closed', closed_at = now() where id = $1", [runId]);
  await logActivity(user.id, "close_run", `关闭了执行「${run.name}」`, run.project_id);
}

export async function dashboardStats(userId: string) {
  const projects = await listProjectsForUser(userId);
  const projectIds = projects.map((p) => p.id);
  if (projectIds.length === 0) {
    return {
      projectCount: 0,
      caseCount: 0,
      readyCount: 0,
      draftCount: 0,
      openRuns: 0,
      recentActivity: [] as Activity[],
      projects,
    };
  }
  const counts = await sql<{ total: number; ready: number; draft: number }>(
    `select count(*)::int as total,
      count(*) filter (where status = 'ready')::int as ready,
      count(*) filter (where status = 'draft')::int as draft
     from test_cases where project_id = any($1::text[])`,
    [projectIds],
  );
  const openRuns = await sql<{ n: number }>(
    `select count(*)::int as n from test_runs where project_id = any($1::text[]) and status = 'open'`,
    [projectIds],
  );
  const recentActivity = await sql<Activity>(
    `select a.*, u.name as user_name, p.name as project_name
     from activity_log a
     join users u on u.id = a.user_id
     left join projects p on p.id = a.project_id
     where a.project_id = any($1::text[]) or a.user_id = $2
     order by a.created_at desc
     limit 20`,
    [projectIds, userId],
  );
  return {
    projectCount: projects.length,
    caseCount: counts[0]?.total ?? 0,
    readyCount: counts[0]?.ready ?? 0,
    draftCount: counts[0]?.draft ?? 0,
    openRuns: openRuns[0]?.n ?? 0,
    recentActivity,
    projects,
  };
}

export async function seedDemoData(user: SessionUser) {
  const existing = await listProjectsForUser(user.id);
  if (existing.length > 0) return existing[0];

  const project = await createProject(
    user,
    "示例商城回归",
    "演示用项目：覆盖登录、下单与结算核心路径。",
  );
  const suiteA = await createSuite(user, project.id, "登录与账号", "账号相关冒烟用例");
  const suiteB = await createSuite(user, project.id, "下单结算", "购物车到支付");

  const cases = [
    {
      suiteId: suiteA.id,
      title: "邮箱密码登录成功",
      steps: "1. 打开登录页\n2. 输入有效邮箱与密码\n3. 点击登录",
      expectedResult: "进入仪表盘，右上角显示用户名",
      priority: "high" as const,
      tags: ["smoke", "auth"],
      status: "ready" as const,
    },
    {
      suiteId: suiteA.id,
      title: "错误密码提示",
      steps: "1. 打开登录页\n2. 输入错误密码\n3. 提交",
      expectedResult: "显示「账号或密码错误」，不进入系统",
      priority: "medium" as const,
      tags: ["auth", "negative"],
      status: "ready" as const,
    },
    {
      suiteId: suiteB.id,
      title: "加入购物车",
      steps: "1. 打开商品详情\n2. 选择规格\n3. 点击加入购物车",
      expectedResult: "购物车数量 +1，出现成功提示",
      priority: "high" as const,
      tags: ["cart"],
      status: "ready" as const,
    },
    {
      suiteId: suiteB.id,
      title: "结算页金额校验",
      steps: "1. 购物车有商品\n2. 进入结算\n3. 核对小计与运费",
      expectedResult: "应付金额 = 商品小计 + 运费 - 优惠",
      priority: "critical" as const,
      tags: ["checkout", "money"],
      status: "draft" as const,
    },
  ];

  const createdCases = [];
  for (const c of cases) {
    createdCases.push(
      await createCase(user, {
        projectId: project.id,
        suiteId: c.suiteId,
        title: c.title,
        steps: c.steps,
        expectedResult: c.expectedResult,
        priority: c.priority,
        tags: c.tags,
        status: c.status,
      }),
    );
  }

  const readyIds = createdCases.filter((c) => c.status === "ready").map((c) => c.id);
  const run = await createRun(user, {
    projectId: project.id,
    name: "Sprint 12 冒烟",
    description: "本周发布前冒烟，多人可同时记录结果。",
    caseIds: readyIds,
  });

  const runCases = await listRunCases(run.id);
  if (runCases[0]) {
    await recordResult(user, runCases[0].id, "pass", "本地演示环境通过");
  }
  if (runCases[1]) {
    await recordResult(user, runCases[1].id, "fail", "文案与设计稿不一致");
  }

  return project;
}

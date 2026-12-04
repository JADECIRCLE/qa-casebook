const priorityLabel: Record<string, string> = {
  low: "低",
  medium: "中",
  high: "高",
  critical: "紧急",
};

const statusLabel: Record<string, string> = {
  draft: "草稿",
  ready: "就绪",
  open: "进行中",
  closed: "已关闭",
  pass: "通过",
  fail: "失败",
  blocked: "阻塞",
  skip: "跳过",
};

export function labelPriority(v: string) {
  return priorityLabel[v] ?? v;
}

export function labelStatus(v: string) {
  return statusLabel[v] ?? v;
}

export function formatWhen(value: string | Date | null | undefined) {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

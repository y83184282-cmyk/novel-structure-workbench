import { WorkbenchShell } from "@/components/layout/workbench-shell";
import { prisma } from "@/lib/db/prisma";
import { defaultProjectId } from "@/lib/project-backup";
import { ProjectBackupPanel } from "./project-backup-panel";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const project = await prisma.project.findUnique({
    where: { id: defaultProjectId },
    select: { name: true, description: true }
  });
  const provider = process.env.LLM_PROVIDER || "openai-compatible";
  const model = process.env.LLM_MODEL || "未配置";
  const hasApiKey = Boolean(process.env.LLM_API_KEY || process.env.OPENAI_API_KEY);

  return (
    <WorkbenchShell title="设置" subtitle="管理本地项目、AI 接入和数据保存方式">
      <section className="max-w-3xl space-y-5 rounded-lg border border-line bg-panel p-5">
        <h2 className="mb-4 text-base font-semibold">项目设置</h2>
        <div className="grid gap-4">
          <div className="grid grid-cols-[120px_minmax(0,1fr)] gap-3 text-sm">
            <span className="text-slate-500">项目名称</span>
            <span className="font-medium">{project?.name ?? "默认小说项目"}</span>
            <span className="text-slate-500">项目描述</span>
            <span>{project?.description || "暂无描述"}</span>
            <span className="text-slate-500">模型服务</span>
            <span>
              {provider} · {model}
            </span>
            <span className="text-slate-500">API Key</span>
            <span className={hasApiKey ? "text-accent" : "text-rust"}>
              {hasApiKey ? "已从 .env 读取" : "尚未配置"}
            </span>
          </div>
          <div className="rounded-md border border-line bg-[#f8faf8] px-3 py-3 text-sm leading-6 text-slate-700">
            当前版本只保留大纲自动拆分这一项 AI 能力。API Key 只在服务端读取，不会显示在网页或写入项目备份。
          </div>
        </div>
        <ProjectBackupPanel />
      </section>
    </WorkbenchShell>
  );
}

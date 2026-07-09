import { WorkbenchShell } from "@/components/layout/workbench-shell";
import { prisma } from "@/lib/db/prisma";
import { formatDateTime } from "@/lib/format-date-time";
import Link from "next/link";
import { createIdea, deleteIdea, updateIdea } from "./actions";

export const dynamic = "force-dynamic";

const defaultProjectId = "default-project";
const ideaTypeOptions = ["剧情", "角色", "伏笔", "世界观", "对白", "场景", "冲突", "其他"];
const ideaStatusOptions = ["未整理", "待细化", "已加入大纲", "已关联角色", "已变成伏笔", "已废弃"];

const outlineNodes = [
  "第一卷：发现秘密",
  "开端：父亲失踪",
  "第1章：旧信出现",
  "第2章：追杀开始",
  "中段：男主加入"
];

type IdeasPageProps = {
  searchParams: Promise<{
    q?: string;
    type?: string;
    status?: string;
  }>;
};

export default async function IdeasPage({ searchParams }: IdeasPageProps) {
  const params = await searchParams;
  const query = params.q?.trim() ?? "";
  const selectedType = params.type?.trim() ?? "全部";
  const selectedStatus = params.status?.trim() ?? "全部";

  const where = {
    projectId: defaultProjectId,
    ...(selectedType !== "全部" ? { type: selectedType } : {}),
    ...(selectedStatus !== "全部" ? { status: selectedStatus } : {}),
    ...(query
      ? {
          OR: [
            { title: { contains: query } },
            { content: { contains: query } },
            { type: { contains: query } },
            { status: { contains: query } }
          ]
        }
      : {})
  };

  const [ideas, allIdeas, project] = await Promise.all([
    prisma.idea.findMany({
      where,
      orderBy: [{ updatedAt: "desc" }, { createdAt: "desc" }]
    }),
    prisma.idea.findMany({
      where: { projectId: defaultProjectId },
      select: { type: true, status: true }
    }),
    prisma.project.findUnique({
      where: { id: defaultProjectId },
      select: { name: true }
    })
  ]);

  const typeOptions = ["全部", ...Array.from(new Set(allIdeas.map((idea) => idea.type)))];
  const statusOptions = ["全部", ...Array.from(new Set(allIdeas.map((idea) => idea.status)))];
  const editorTypeOptions = Array.from(new Set([...ideaTypeOptions, ...typeOptions.filter((item) => item !== "全部")]));
  const editorStatusOptions = Array.from(new Set([...ideaStatusOptions, ...statusOptions.filter((item) => item !== "全部")]));

  return (
    <WorkbenchShell
      title="灵感箱"
      subtitle={`${project?.name ?? "默认小说项目"} · 快速保存想法，之后再关联到大纲、角色或伏笔`}
      sidePanel={<IdeasSidePanel total={allIdeas.length} visible={ideas.length} />}
    >
      <div className="grid grid-cols-[minmax(0,1fr)_280px] gap-5">
        <section className="min-w-0">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold">待整理灵感</h2>
              <p className="text-sm text-slate-500">
                当前从 SQLite 读取真实数据，共 {allIdeas.length} 条，显示 {ideas.length} 条。
              </p>
            </div>
          </div>

          <form
            action={createIdea}
            className="mb-4 rounded-lg border border-line bg-panel p-4 shadow-sm"
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold">新建灵感</h3>
              <button className="rounded-md bg-accent px-3 py-2 text-sm font-medium text-white">
                保存新灵感
              </button>
            </div>
            <div className="grid grid-cols-[minmax(0,1fr)_140px_140px] gap-3">
              <input
                className="h-10 rounded-md border border-line px-3 text-sm outline-none"
                name="title"
                placeholder="标题"
                required
              />
              <select
                className="h-10 rounded-md border border-line px-3 text-sm outline-none"
                name="type"
                defaultValue="剧情"
              >
                {editorTypeOptions.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
              <select
                className="h-10 rounded-md border border-line px-3 text-sm outline-none"
                name="status"
                defaultValue="未整理"
              >
                {editorStatusOptions.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
            <textarea
              className="mt-3 min-h-24 w-full rounded-md border border-line px-3 py-2 text-sm leading-6 outline-none"
              name="content"
              placeholder="记录剧情想法、角色灵感、伏笔片段或一句对白"
            />
          </form>

          <form className="mb-4 grid grid-cols-[minmax(0,1fr)_140px_140px_auto_auto] gap-3 rounded-lg border border-line bg-panel p-3">
            <input
              className="h-10 rounded-md border border-line px-3 text-sm outline-none"
              name="q"
              placeholder="搜索标题、正文、类型或状态"
              defaultValue={query}
            />
            <select
              className="h-10 rounded-md border border-line px-3 text-sm outline-none"
              name="type"
              defaultValue={selectedType}
            >
              {typeOptions.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
            <select
              className="h-10 rounded-md border border-line px-3 text-sm outline-none"
              name="status"
              defaultValue={selectedStatus}
            >
              {statusOptions.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
            <button className="h-10 rounded-md bg-accent px-3 text-sm font-medium text-white">
              筛选
            </button>
            <Link
              className="flex h-10 items-center rounded-md border border-line px-3 text-sm"
              href="/ideas"
            >
              清除
            </Link>
          </form>

          <div className="space-y-3">
            {ideas.length > 0 ? (
              ideas.map((idea) => (
                <article key={idea.id} className="rounded-lg border border-line bg-panel p-4 shadow-sm">
                  <form action={updateIdea}>
                    <input name="id" type="hidden" value={idea.id} />
                    <div className="mb-3 grid grid-cols-[minmax(0,1fr)_140px_140px] gap-3">
                      <input
                        className="h-10 rounded-md border border-line px-3 text-sm font-medium outline-none"
                        name="title"
                        defaultValue={idea.title}
                        required
                      />
                      <select
                        className="h-10 rounded-md border border-line px-3 text-sm outline-none"
                        name="type"
                        defaultValue={idea.type}
                      >
                        {editorTypeOptions.map((type) => (
                          <option key={type} value={type}>
                            {type}
                          </option>
                        ))}
                      </select>
                      <select
                        className="h-10 rounded-md border border-line px-3 text-sm outline-none"
                        name="status"
                        defaultValue={idea.status}
                      >
                        {editorStatusOptions.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    </div>
                    <textarea
                      className="min-h-24 w-full rounded-md border border-line px-3 py-2 text-sm leading-6 outline-none"
                      name="content"
                      defaultValue={idea.content}
                    />
                    <div className="mt-3 flex items-center justify-between gap-3">
                      <p className="text-xs text-slate-400">
                        更新于 {formatDateTime(idea.updatedAt)}
                      </p>
                      <button className="rounded-md border border-line bg-white px-3 py-2 text-sm">
                        保存修改
                      </button>
                    </div>
                  </form>
                  <form action={deleteIdea} className="mt-2 flex justify-end">
                    <input name="id" type="hidden" value={idea.id} />
                    <button className="rounded-md px-3 py-1.5 text-sm text-rust hover:bg-[#f3e4dc]">
                      删除
                    </button>
                  </form>
                </article>
              ))
            ) : (
              <div className="rounded-lg border border-dashed border-line bg-panel px-4 py-10 text-center text-sm text-slate-500">
                没有找到符合条件的灵感。
              </div>
            )}
          </div>
        </section>

        <section className="rounded-lg border border-line bg-panel p-4">
          <h2 className="mb-3 text-sm font-semibold">大纲速览</h2>
          <div className="space-y-2">
            {outlineNodes.map((node, index) => (
              <div
                key={node}
                className="rounded-md border border-line bg-[#f8faf8] px-3 py-2 text-sm"
                style={{ marginLeft: `${Math.min(index, 2) * 12}px` }}
              >
                {node}
              </div>
            ))}
          </div>
        </section>
      </div>
    </WorkbenchShell>
  );
}

function IdeasSidePanel({ total, visible }: { total: number; visible: number }) {
  return (
    <div className="space-y-4">
      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase text-slate-500">数据状态</h3>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div className="rounded-md bg-[#eef5f3] px-3 py-2">
            <div className="text-xs text-slate-500">总数</div>
            <div className="text-lg font-semibold text-accent">{total}</div>
          </div>
          <div className="rounded-md bg-[#f0edf6] px-3 py-2">
            <div className="text-xs text-slate-500">显示</div>
            <div className="text-lg font-semibold text-plum">{visible}</div>
          </div>
        </div>
      </section>
      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase text-slate-500">相关角色</h3>
        <div className="space-y-2 text-sm">
          <div className="rounded-md bg-[#eef5f3] px-3 py-2">女主</div>
          <div className="rounded-md bg-[#eef5f3] px-3 py-2">男主</div>
        </div>
      </section>
      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase text-slate-500">相关伏笔</h3>
        <div className="rounded-md border border-line px-3 py-3 text-sm leading-6">
          父亲旧信的空白页需要在中段补一次暗示，结尾前完成回收。
        </div>
      </section>
      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase text-slate-500">版本记录</h3>
        <div className="space-y-2 text-sm">
          <div className="rounded-md border border-line px-3 py-2">手写初版</div>
          <div className="rounded-md border border-line px-3 py-2">AI 拆分版本</div>
        </div>
      </section>
    </div>
  );
}

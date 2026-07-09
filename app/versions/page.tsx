import { WorkbenchShell } from "@/components/layout/workbench-shell";
import { prisma } from "@/lib/db/prisma";
import { formatDateTime } from "@/lib/format-date-time";
import { setCurrentOutlineVersion } from "@/app/outlines/actions";

export const dynamic = "force-dynamic";

const defaultProjectId = "default-project";

type VersionsPageProps = {
  searchParams: Promise<{
    node?: string;
    left?: string;
    right?: string;
  }>;
};

export default async function VersionsPage({ searchParams }: VersionsPageProps) {
  const params = await searchParams;
  const nodes = await prisma.outlineNode.findMany({
    where: {
      projectId: defaultProjectId,
      versions: { some: {} }
    },
    include: {
      versions: { orderBy: { createdAt: "asc" } }
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }]
  });

  const selectedNode =
    nodes.find((node) => node.id === params.node) ??
    nodes.find((node) => node.versions.length >= 2) ??
    nodes[0] ??
    null;

  const versions = selectedNode?.versions ?? [];
  const leftVersion =
    versions.find((version) => version.id === params.left) ?? versions[0] ?? null;
  const rightVersion =
    versions.find((version) => version.id === params.right) ??
    versions.find((version) => version.id !== leftVersion?.id) ??
    versions[1] ??
    versions[0] ??
    null;

  return (
    <WorkbenchShell
      title="版本对比"
      subtitle="并排查看同一大纲节点的不同版本"
      sidePanel={
        <VersionsSidePanel
          nodeTitle={selectedNode?.title ?? "暂无节点"}
          versionCount={versions.length}
          currentVersionId={selectedNode?.currentVersionId ?? null}
        />
      }
    >
      <div className="space-y-5">
        <form className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] gap-3 rounded-lg border border-line bg-panel p-4">
          <label className="grid gap-2 text-sm">
            <span className="font-medium">大纲节点</span>
            <select
              className="h-10 rounded-md border border-line px-3 outline-none"
              name="node"
              defaultValue={selectedNode?.id}
            >
              {nodes.map((node) => (
                <option key={node.id} value={node.id}>
                  {node.title} · {node.versions.length} 个版本
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-2 text-sm">
            <span className="font-medium">左侧版本</span>
            <select
              className="h-10 rounded-md border border-line px-3 outline-none"
              name="left"
              defaultValue={leftVersion?.id}
              disabled={!selectedNode}
            >
              {versions.map((version) => (
                <option key={version.id} value={version.id}>
                  {version.title}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-2 text-sm">
            <span className="font-medium">右侧版本</span>
            <select
              className="h-10 rounded-md border border-line px-3 outline-none"
              name="right"
              defaultValue={rightVersion?.id}
              disabled={!selectedNode}
            >
              {versions.map((version) => (
                <option key={version.id} value={version.id}>
                  {version.title}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-end">
            <button
              className="h-10 rounded-md bg-accent px-4 text-sm font-medium text-white disabled:bg-slate-300"
              disabled={!selectedNode}
            >
              对比
            </button>
          </div>
        </form>

        {selectedNode && leftVersion && rightVersion ? (
          <div className="grid grid-cols-2 gap-5">
            <VersionPane
              label="版本 A"
              nodeId={selectedNode.id}
              currentVersionId={selectedNode.currentVersionId}
              version={leftVersion}
            />
            <VersionPane
              label="版本 B"
              nodeId={selectedNode.id}
              currentVersionId={selectedNode.currentVersionId}
              version={rightVersion}
            />
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-line bg-panel px-4 py-12 text-center text-sm text-slate-500">
            还没有可对比的版本。请先在大纲详情里创建版本。
          </div>
        )}
      </div>
    </WorkbenchShell>
  );
}

function VersionPane({
  label,
  nodeId,
  currentVersionId,
  version
}: {
  label: string;
  nodeId: string;
  currentVersionId: string | null;
  version: {
    id: string;
    title: string;
    content: string;
    source: string;
    updatedAt: Date;
  };
}) {
  const current = version.id === currentVersionId;

  return (
    <section
      className={`rounded-lg border p-5 ${
        current ? "border-accent bg-[#eef5f3]" : "border-line bg-panel"
      }`}
    >
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase text-plum">{label}</p>
          <h2 className="text-lg font-semibold">{version.title}</h2>
          <p className="mt-1 text-xs text-slate-500">
            来源：{formatVersionSource(version.source)} · 更新于{" "}
            {formatDateTime(version.updatedAt)}
          </p>
        </div>
        {current ? (
          <span className="rounded-md bg-accent px-2 py-1 text-xs text-white">当前采用</span>
        ) : (
          <form action={setCurrentOutlineVersion}>
            <input name="outlineNodeId" type="hidden" value={nodeId} />
            <input name="versionId" type="hidden" value={version.id} />
            <button className="rounded-md border border-line bg-white px-3 py-2 text-sm">
              设为当前
            </button>
          </form>
        )}
      </div>
      <p className="whitespace-pre-wrap text-sm leading-7 text-slate-700">
        {version.content || "这个版本暂时没有正文内容。"}
      </p>
    </section>
  );
}

function VersionsSidePanel({
  nodeTitle,
  versionCount,
  currentVersionId
}: {
  nodeTitle: string;
  versionCount: number;
  currentVersionId: string | null;
}) {
  return (
    <div className="space-y-4 text-sm">
      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase text-slate-500">当前节点</h3>
        <div className="rounded-md border border-line px-3 py-2">
          <div className="font-medium">{nodeTitle}</div>
          <div className="mt-1 text-xs text-slate-500">{versionCount} 个版本</div>
        </div>
      </section>
      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase text-slate-500">采用状态</h3>
        <div className="rounded-md bg-[#eef5f3] px-3 py-2 text-accent">
          {currentVersionId ? "已有当前采用版本" : "尚未设置当前版本"}
        </div>
      </section>
    </div>
  );
}

function formatVersionSource(source: string) {
  if (source === "manual") return "手写";
  if (source === "copied") return "复制";
  if (source === "ai_split") return "AI 拆分";
  return source;
}

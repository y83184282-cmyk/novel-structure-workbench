import { WorkbenchShell } from "@/components/layout/workbench-shell";
import { prisma } from "@/lib/db/prisma";
import { formatDateTime } from "@/lib/format-date-time";
import Link from "next/link";
import { OutlineSplitForm } from "./outline-split-form";
import {
  addOutlineRelation,
  copyCurrentOutlineToVersion,
  createOutlineNode,
  createOutlineVersion,
  deleteOutlineNode,
  removeOutlineRelation,
  setCurrentOutlineVersion,
  updateOutlineNode
} from "./actions";

export const dynamic = "force-dynamic";

const defaultProjectId = "default-project";
const nodeTypeOptions = ["故事背景", "主线目标", "卷", "章节", "事件", "冲突", "转折", "高潮", "结局", "其他"];
const nodeStatusOptions = ["草稿", "待细化", "已确定", "需要修改", "废弃"];

type OutlineRecord = {
  id: string;
  parentId: string | null;
  currentVersionId: string | null;
  title: string;
  content: string;
  nodeType: string;
  status: string;
  sortOrder: number;
  children: OutlineRecord[];
};

type OutlineDetailRecord = Omit<OutlineRecord, "children">;

type OutlinesPageProps = {
  searchParams: Promise<{
    selected?: string;
    split?: string;
  }>;
};

export default async function OutlinesPage({ searchParams }: OutlinesPageProps) {
  const params = await searchParams;
  const selectedId = params.selected?.trim();
  const showSplitForm = params.split === "1";
  const [nodes, project, characters, foreshadowings] = await Promise.all([
    prisma.outlineNode.findMany({
      where: { projectId: defaultProjectId },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }]
    }),
    prisma.project.findUnique({
      where: { id: defaultProjectId },
      select: { name: true }
    }),
    prisma.character.findMany({
      where: { projectId: defaultProjectId },
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true, identity: true }
    }),
    prisma.foreshadowing.findMany({
      where: { projectId: defaultProjectId },
      orderBy: { createdAt: "asc" },
      select: { id: true, title: true, status: true }
    })
  ]);

  const tree = buildOutlineTree(nodes.map((node) => ({ ...node, children: [] })));
  const selectedNode =
    nodes.find((node) => node.id === selectedId) ??
    nodes.find((node) => node.nodeType === "章节") ??
    nodes[0] ??
    null;
  const relations = selectedNode
    ? await prisma.relation.findMany({
        where: {
          projectId: defaultProjectId,
          sourceType: "outlineNode",
          sourceId: selectedNode.id,
          targetType: { in: ["character", "foreshadowing"] }
        },
        orderBy: { createdAt: "asc" }
      })
    : [];
  const versions = selectedNode
    ? await prisma.outlineVersion.findMany({
        where: { outlineNodeId: selectedNode.id },
        orderBy: { createdAt: "desc" }
      })
    : [];
  const relationView = buildRelationView(relations, characters, foreshadowings);

  return (
    <WorkbenchShell
      title="大纲工作台"
      subtitle={`${project?.name ?? "默认小说项目"} · 用树状结构管理卷、章节、事件和剧情模块`}
      sidePanel={
        <OutlineSidePanel
          total={nodes.length}
          rootCount={tree.length}
          selectedNode={selectedNode}
          characters={characters}
          foreshadowings={foreshadowings}
          characterRelations={relationView.characterRelations}
          foreshadowingRelations={relationView.foreshadowingRelations}
        />
      }
    >
      {showSplitForm ? (
        <div className="mb-5">
          <OutlineSplitForm hasLlmApiKey={Boolean(process.env.LLM_API_KEY || process.env.OPENAI_API_KEY)} />
        </div>
      ) : null}

      <div className="grid grid-cols-[minmax(360px,420px)_minmax(0,1fr)] gap-5">
        <section className="rounded-lg border border-line bg-panel p-4">
          <div className="mb-4">
            <h2 className="text-sm font-semibold">大纲树</h2>
            <p className="mt-1 text-sm text-slate-500">
              当前从 SQLite 读取 {nodes.length} 个大纲节点。
            </p>
          </div>

          <CreateOutlineForm />

          <div className="mt-4 space-y-2">
            {tree.length > 0 ? (
              tree.map((node) => (
                <OutlineTreeNode
                  key={node.id}
                  node={node}
                  depth={0}
                  selectedId={selectedNode?.id ?? null}
                />
              ))
            ) : (
              <div className="rounded-lg border border-dashed border-line px-4 py-10 text-center text-sm text-slate-500">
                还没有大纲节点。先创建一个根节点。
              </div>
            )}
          </div>
        </section>

        <section className="rounded-lg border border-line bg-panel p-5">
          {selectedNode ? (
            <OutlineDetail node={selectedNode} versions={versions} />
          ) : (
            <div className="rounded-lg border border-dashed border-line px-4 py-10 text-center text-sm text-slate-500">
              创建大纲节点后，这里会显示节点摘要。
            </div>
          )}
        </section>
      </div>
    </WorkbenchShell>
  );
}

function buildOutlineTree(nodes: OutlineRecord[]) {
  const nodeMap = new Map(nodes.map((node) => [node.id, node]));
  const roots: OutlineRecord[] = [];

  for (const node of nodes) {
    if (node.parentId && nodeMap.has(node.parentId)) {
      nodeMap.get(node.parentId)?.children.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}

function buildRelationView(
  relations: Array<{
    id: string;
    targetType: string;
    targetId: string;
    relationType: string;
  }>,
  characters: Array<{ id: string; name: string; identity: string }>,
  foreshadowings: Array<{ id: string; title: string; status: string }>
) {
  const characterMap = new Map(characters.map((character) => [character.id, character]));
  const foreshadowingMap = new Map(foreshadowings.map((hook) => [hook.id, hook]));

  return {
    characterRelations: relations
      .filter((relation) => relation.targetType === "character")
      .map((relation) => ({
        ...relation,
        target: characterMap.get(relation.targetId) ?? null
      }))
      .filter((relation) => relation.target),
    foreshadowingRelations: relations
      .filter((relation) => relation.targetType === "foreshadowing")
      .map((relation) => ({
        ...relation,
        target: foreshadowingMap.get(relation.targetId) ?? null
      }))
      .filter((relation) => relation.target)
  };
}

function CreateOutlineForm({ parentId }: { parentId?: string }) {
  return (
    <form action={createOutlineNode} className="rounded-lg border border-line bg-[#f8faf8] p-3">
      {parentId ? <input name="parentId" type="hidden" value={parentId} /> : null}
      <div className="grid grid-cols-[minmax(0,1fr)_100px_104px] gap-2">
        <input
          className="h-9 rounded-md border border-line px-3 text-sm outline-none"
          name="title"
          placeholder={parentId ? "新建子节点" : "新建根节点"}
          required
        />
        <select
          className="h-9 rounded-md border border-line px-2 text-sm outline-none"
          name="nodeType"
          defaultValue={parentId ? "事件" : "卷"}
        >
          {nodeTypeOptions.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
        <select
          className="h-9 rounded-md border border-line px-2 text-sm outline-none"
          name="status"
          defaultValue="草稿"
        >
          {nodeStatusOptions.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </div>
      <button className="mt-2 rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white">
        {parentId ? "添加子节点" : "添加根节点"}
      </button>
    </form>
  );
}

function OutlineTreeNode({
  node,
  depth,
  selectedId
}: {
  node: OutlineRecord;
  depth: number;
  selectedId: string | null;
}) {
  const hasChildren = node.children.length > 0;
  const selected = node.id === selectedId;
  const nodeSummary = (
    <Link
      className={`flex min-w-0 flex-1 items-center justify-between gap-3 rounded-md border px-3 py-2 text-sm ${
        selected
          ? "border-accent bg-[#eef5f3] text-accent"
          : "border-line bg-white text-ink hover:border-accent"
      }`}
      href={`/outlines?selected=${node.id}`}
    >
      <div className="min-w-0">
        <div className="truncate font-medium">{node.title}</div>
        <div className="truncate text-xs text-slate-500">{node.nodeType}</div>
      </div>
      <span className="shrink-0 rounded-md bg-[#f0edf6] px-2 py-1 text-xs text-plum">
        {node.status}
      </span>
    </Link>
  );

  return (
    <div className="space-y-2" style={{ marginLeft: `${depth * 14}px` }}>
      {hasChildren ? (
        <details open className="group">
          <summary className="flex cursor-pointer list-none items-center gap-2">
            <span className="w-4 text-xs text-slate-500 group-open:rotate-90">▶</span>
            {nodeSummary}
          </summary>
          <div className="mt-2 space-y-2 border-l border-line pl-3">
            <CreateOutlineForm parentId={node.id} />
            {node.children.map((child) => (
              <OutlineTreeNode key={child.id} node={child} depth={0} selectedId={selectedId} />
            ))}
          </div>
        </details>
      ) : (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="w-4 text-xs text-slate-300">•</span>
            {nodeSummary}
          </div>
          <div className="ml-6">
            <CreateOutlineForm parentId={node.id} />
          </div>
        </div>
      )}
    </div>
  );
}

function OutlineDetail({
  node,
  versions
}: {
  node: OutlineDetailRecord;
  versions: Array<{
    id: string;
    title: string;
    content: string;
    source: string;
    createdAt: Date;
    updatedAt: Date;
  }>;
}) {
  return (
    <div>
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">{node.title}</h2>
          <p className="text-sm text-slate-500">
            节点类型：{node.nodeType} · 状态：{node.status}
          </p>
        </div>
        <form action={deleteOutlineNode}>
          <input name="id" type="hidden" value={node.id} />
          <button className="rounded-md px-3 py-2 text-sm text-rust hover:bg-[#f3e4dc]">
            删除节点
          </button>
        </form>
      </div>

      <form action={updateOutlineNode} className="grid gap-4">
        <input name="id" type="hidden" value={node.id} />
        <label className="grid gap-2 text-sm">
          <span className="font-medium">标题</span>
          <input
            className="h-10 rounded-md border border-line px-3 outline-none"
            name="title"
            defaultValue={node.title}
            required
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="grid gap-2 text-sm">
            <span className="font-medium">节点类型</span>
            <select
              className="h-10 rounded-md border border-line px-3 outline-none"
              name="nodeType"
              defaultValue={node.nodeType}
            >
              {nodeTypeOptions.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-2 text-sm">
            <span className="font-medium">状态</span>
            <select
              className="h-10 rounded-md border border-line px-3 outline-none"
              name="status"
              defaultValue={node.status}
            >
              {nodeStatusOptions.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="grid gap-2 text-sm">
          <span className="font-medium">节点内容</span>
          <textarea
            className="min-h-36 rounded-md border border-line px-3 py-2 leading-6 outline-none"
            name="content"
            defaultValue={node.content}
          />
        </label>
        <div className="grid grid-cols-3 gap-3">
          {[
            "出场角色：查看右侧关联",
            "埋下伏笔：查看右侧关联",
            `版本记录：${versions.length} 个`
          ].map((item) => (
            <div key={item} className="rounded-md border border-line bg-[#f8faf8] px-3 py-2 text-sm">
              {item}
            </div>
          ))}
        </div>
        <div className="flex justify-end">
          <button className="rounded-md bg-accent px-3 py-2 text-sm font-medium text-white">
            保存节点
          </button>
        </div>
      </form>

      <section className="mt-6 border-t border-line pt-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold">版本记录</h3>
            <p className="text-sm text-slate-500">
              保存当前节点的不同版本，采用版本时只更新节点内容，不覆盖版本历史。
            </p>
          </div>
          <form action={copyCurrentOutlineToVersion} className="flex items-center gap-2">
            <input name="outlineNodeId" type="hidden" value={node.id} />
            <input
              className="h-9 w-40 rounded-md border border-line px-3 text-sm outline-none"
              name="title"
              placeholder="版本名"
              defaultValue="复制自当前节点"
            />
            <button className="h-9 rounded-md border border-line px-3 text-sm">
              复制当前为版本
            </button>
          </form>
        </div>

        <form action={createOutlineVersion} className="mb-4 rounded-lg border border-line bg-[#f8faf8] p-3">
          <input name="outlineNodeId" type="hidden" value={node.id} />
          <input name="source" type="hidden" value="manual" />
          <div className="grid grid-cols-[220px_minmax(0,1fr)_auto] gap-2">
            <input
              className="h-9 rounded-md border border-line px-3 text-sm outline-none"
              name="title"
              placeholder="新版本标题"
              required
            />
            <input
              className="h-9 rounded-md border border-line px-3 text-sm outline-none"
              name="content"
              placeholder="新版本内容摘要"
            />
            <button className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white">
              新建版本
            </button>
          </div>
        </form>

        <div className="space-y-2">
          {versions.length > 0 ? (
            versions.map((version) => {
              const current = version.id === node.currentVersionId;
              return (
                <article
                  key={version.id}
                  className={`rounded-lg border p-3 ${
                    current ? "border-accent bg-[#eef5f3]" : "border-line bg-white"
                  }`}
                >
                  <div className="mb-2 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="font-medium">{version.title}</h4>
                        {current ? (
                          <span className="rounded-md bg-accent px-2 py-0.5 text-xs text-white">
                            当前采用
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        来源：{formatVersionSource(version.source)} · 更新于{" "}
                        {formatDateTime(version.updatedAt)}
                      </p>
                    </div>
                    <form action={setCurrentOutlineVersion}>
                      <input name="outlineNodeId" type="hidden" value={node.id} />
                      <input name="versionId" type="hidden" value={version.id} />
                      <button
                        className="rounded-md border border-line bg-white px-3 py-1.5 text-sm disabled:text-slate-400"
                        disabled={current}
                      >
                        设为当前
                      </button>
                    </form>
                  </div>
                  <p className="text-sm leading-6 text-slate-700">
                    {version.content || "这个版本暂时没有正文内容。"}
                  </p>
                </article>
              );
            })
          ) : (
            <div className="rounded-lg border border-dashed border-line px-4 py-8 text-center text-sm text-slate-500">
              还没有版本。可以先复制当前节点为版本。
            </div>
          )}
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

function OutlineSidePanel({
  total,
  rootCount,
  selectedNode,
  characters,
  foreshadowings,
  characterRelations,
  foreshadowingRelations
}: {
  total: number;
  rootCount: number;
  selectedNode: OutlineDetailRecord | null;
  characters: Array<{ id: string; name: string; identity: string }>;
  foreshadowings: Array<{ id: string; title: string; status: string }>;
  characterRelations: Array<{
    id: string;
    relationType: string;
    target: { id: string; name: string; identity: string } | null;
  }>;
  foreshadowingRelations: Array<{
    id: string;
    relationType: string;
    target: { id: string; title: string; status: string } | null;
  }>;
}) {
  return (
    <div className="space-y-4 text-sm">
      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase text-slate-500">大纲状态</h3>
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-md bg-[#eef5f3] px-3 py-2">
            <div className="text-xs text-slate-500">节点</div>
            <div className="text-lg font-semibold text-accent">{total}</div>
          </div>
          <div className="rounded-md bg-[#f0edf6] px-3 py-2">
            <div className="text-xs text-slate-500">根节点</div>
            <div className="text-lg font-semibold text-plum">{rootCount}</div>
          </div>
        </div>
      </section>
      {selectedNode ? (
        <>
          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase text-slate-500">当前节点</h3>
            <div className="rounded-md border border-line px-3 py-2">
              <div className="font-medium">{selectedNode.title}</div>
              <div className="mt-1 text-xs text-slate-500">{selectedNode.nodeType}</div>
            </div>
          </section>
          <RelationSection
            title="关联角色"
            outlineNodeId={selectedNode.id}
            targetType="character"
            relationType="appears"
            options={characters.map((character) => ({
              id: character.id,
              label: character.name,
              meta: character.identity
            }))}
            relations={characterRelations.map((relation) => ({
              id: relation.id,
              targetId: relation.target?.id ?? "",
              label: relation.target?.name ?? "未知角色",
              meta: relation.target?.identity ?? relation.relationType
            }))}
          />
          <RelationSection
            title="关联伏笔"
            outlineNodeId={selectedNode.id}
            targetType="foreshadowing"
            relationType="linked"
            options={foreshadowings.map((hook) => ({
              id: hook.id,
              label: hook.title,
              meta: hook.status
            }))}
            relations={foreshadowingRelations.map((relation) => ({
              id: relation.id,
              targetId: relation.target?.id ?? "",
              label: relation.target?.title ?? "未知伏笔",
              meta: relation.target?.status ?? relation.relationType
            }))}
          />
        </>
      ) : (
        <section>
          <h3 className="mb-2 text-xs font-semibold uppercase text-slate-500">关联信息</h3>
          <div className="rounded-md border border-line px-3 py-3 text-slate-500">
            选择一个大纲节点后可以关联角色和伏笔。
          </div>
        </section>
      )}
    </div>
  );
}

function RelationSection({
  title,
  outlineNodeId,
  targetType,
  relationType,
  options,
  relations
}: {
  title: string;
  outlineNodeId: string;
  targetType: "character" | "foreshadowing";
  relationType: string;
  options: Array<{ id: string; label: string; meta: string }>;
  relations: Array<{ id: string; targetId: string; label: string; meta: string }>;
}) {
  const linkedTargetIds = new Set(relations.map((relation) => relation.targetId));
  const availableOptions = options.filter((option) => !linkedTargetIds.has(option.id));
  const hasOptions = availableOptions.length > 0;

  return (
    <section>
      <h3 className="mb-2 text-xs font-semibold uppercase text-slate-500">{title}</h3>
      <div className="space-y-2">
        {relations.length > 0 ? (
          relations.map((relation) => (
            <div
              key={relation.id}
              className="flex items-center justify-between gap-2 rounded-md border border-line px-3 py-2"
            >
              <div className="min-w-0">
                <div className="truncate font-medium">{relation.label}</div>
                <div className="truncate text-xs text-slate-500">{relation.meta}</div>
              </div>
              <form action={removeOutlineRelation}>
                <input name="id" type="hidden" value={relation.id} />
                <input name="outlineNodeId" type="hidden" value={outlineNodeId} />
                <button className="rounded-md px-2 py-1 text-xs text-rust hover:bg-[#f3e4dc]">
                  移除
                </button>
              </form>
            </div>
          ))
        ) : (
          <div className="rounded-md border border-dashed border-line px-3 py-3 text-slate-500">
            暂无{title}。
          </div>
        )}
      </div>

      <form action={addOutlineRelation} className="mt-2 grid gap-2 rounded-md bg-[#f8faf8] p-2">
        <input name="outlineNodeId" type="hidden" value={outlineNodeId} />
        <input name="targetType" type="hidden" value={targetType} />
        <input name="relationType" type="hidden" value={relationType} />
        <select
          className="h-9 rounded-md border border-line px-2 text-sm outline-none"
          name="targetId"
          disabled={!hasOptions}
          required
        >
          {hasOptions ? (
            availableOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label} · {option.meta}
              </option>
            ))
          ) : (
            <option>暂无可关联项</option>
          )}
        </select>
        <button
          className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white disabled:bg-slate-300"
          disabled={!hasOptions}
        >
          添加{title}
        </button>
      </form>
    </section>
  );
}

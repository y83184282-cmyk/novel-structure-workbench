import Link from "next/link";
import { WorkbenchShell } from "@/components/layout/workbench-shell";
import { prisma } from "@/lib/db/prisma";
import {
  addForeshadowingCharacterRelation,
  createForeshadowing,
  deleteForeshadowing,
  removeForeshadowingCharacterRelation,
  updateForeshadowing
} from "./actions";

export const dynamic = "force-dynamic";

const defaultProjectId = "default-project";
const hookStatuses = ["未埋下", "已埋下", "待回收", "已回收", "需要修复", "废弃"];

type ForeshadowingPageProps = {
  searchParams: Promise<{
    status?: string;
    q?: string;
  }>;
};

type HookRecord = {
  id: string;
  title: string;
  surfaceMeaning: string;
  trueMeaning: string;
  status: string;
  notes: string;
  plantedOutlineNodeId: string | null;
  payoffOutlineNodeId: string | null;
};

type OutlineOption = {
  id: string;
  title: string;
  nodeType: string;
};

type CharacterOption = {
  id: string;
  name: string;
  identity: string;
};

export default async function ForeshadowingPage({ searchParams }: ForeshadowingPageProps) {
  const params = await searchParams;
  const selectedStatus = params.status?.trim() ?? "全部";
  const query = params.q?.trim() ?? "";

  const [hooks, allHooks, project, outlineNodes, characters, characterRelations] = await Promise.all([
    prisma.foreshadowing.findMany({
      where: {
        projectId: defaultProjectId,
        ...(selectedStatus !== "全部" ? { status: selectedStatus } : {}),
        ...(query
          ? {
              OR: [
                { title: { contains: query } },
                { surfaceMeaning: { contains: query } },
                { trueMeaning: { contains: query } },
                { notes: { contains: query } },
                { status: { contains: query } }
              ]
            }
          : {})
      },
      orderBy: [{ status: "asc" }, { createdAt: "asc" }]
    }),
    prisma.foreshadowing.findMany({
      where: { projectId: defaultProjectId },
      orderBy: [{ status: "asc" }, { createdAt: "asc" }]
    }),
    prisma.project.findUnique({
      where: { id: defaultProjectId },
      select: { name: true }
    }),
    prisma.outlineNode.findMany({
      where: { projectId: defaultProjectId },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: { id: true, title: true, nodeType: true }
    }),
    prisma.character.findMany({
      where: { projectId: defaultProjectId },
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true, identity: true }
    }),
    prisma.relation.findMany({
      where: {
        projectId: defaultProjectId,
        sourceType: "foreshadowing",
        targetType: "character"
      },
      orderBy: { createdAt: "asc" }
    })
  ]);

  const groupedHooks = hookStatuses.map((status) => ({
    status,
    items: hooks.filter((hook) => hook.status === status)
  }));
  const statusCounts = allHooks.reduce<Record<string, number>>((acc, hook) => {
    acc[hook.status] = (acc[hook.status] ?? 0) + 1;
    return acc;
  }, {});
  const warningCount = allHooks.reduce((count, hook) => count + getHookWarnings(hook).length, 0);
  const relatedCharacters = buildRelatedCharacterMap(characterRelations, characters);

  return (
    <WorkbenchShell
      title="伏笔记录"
      subtitle={`${project?.name ?? "默认小说项目"} · 追踪伏笔的埋下、回收、状态和关联位置`}
      sidePanel={
        <ForeshadowingSidePanel
          total={allHooks.length}
          visible={hooks.length}
          warningCount={warningCount}
          statusCounts={statusCounts}
        />
      }
    >
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold">伏笔看板</h2>
          <p className="text-sm text-slate-500">
            当前从 SQLite 读取真实伏笔，共 {allHooks.length} 条，显示 {hooks.length} 条。
          </p>
        </div>
      </div>

      <form className="mb-4 flex items-center gap-3 rounded-lg border border-line bg-panel p-3">
        <select
          className="h-10 w-44 rounded-md border border-line px-3 text-sm outline-none"
          name="status"
          defaultValue={selectedStatus}
        >
          <option value="全部">全部</option>
          {hookStatuses.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
        <button className="h-10 rounded-md bg-accent px-3 text-sm font-medium text-white">
          筛选
        </button>
        <Link className="flex h-10 items-center rounded-md border border-line px-3 text-sm" href="/foreshadowing">
          清除
        </Link>
      </form>

      <CreateForeshadowingForm outlineNodes={outlineNodes} />

      <div className="mt-4 grid grid-cols-3 gap-4">
        {groupedHooks.map((column) => (
          <section key={column.status} className="min-h-72 rounded-lg border border-line bg-panel p-3">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold">{column.status}</h3>
              <span className="rounded-md bg-[#eef5f3] px-2 py-1 text-xs text-accent">
                {column.items.length}
              </span>
            </div>
            <div className="space-y-3">
              {column.items.length > 0 ? (
                column.items.map((hook) => (
                  <ForeshadowingCard
                    key={hook.id}
                    hook={hook}
                    outlineNodes={outlineNodes}
                    characters={characters}
                    relatedCharacters={relatedCharacters.get(hook.id) ?? []}
                  />
                ))
              ) : (
                <div className="rounded-md border border-dashed border-line px-3 py-8 text-center text-sm text-slate-500">
                  暂无伏笔。
                </div>
              )}
            </div>
          </section>
        ))}
      </div>
    </WorkbenchShell>
  );
}

function buildRelatedCharacterMap(
  relations: Array<{ id: string; sourceId: string; targetId: string }>,
  characters: CharacterOption[]
) {
  const characterMap = new Map(characters.map((character) => [character.id, character]));
  const result = new Map<string, Array<CharacterOption & { relationId: string }>>();

  for (const relation of relations) {
    const character = characterMap.get(relation.targetId);
    if (!character) continue;

    const current = result.get(relation.sourceId) ?? [];
    current.push({ ...character, relationId: relation.id });
    result.set(relation.sourceId, current);
  }

  return result;
}

function getHookWarnings(hook: {
  status: string;
  plantedOutlineNodeId: string | null;
  payoffOutlineNodeId: string | null;
}) {
  const warnings: string[] = [];

  if (hook.status === "已埋下" && !hook.payoffOutlineNodeId) {
    warnings.push("已埋下但没有回收位置");
  }
  if (hook.status === "待回收" && !hook.payoffOutlineNodeId) {
    warnings.push("待回收但没有回收节点");
  }
  if (hook.status === "已回收" && !hook.plantedOutlineNodeId) {
    warnings.push("已回收但没有埋下位置");
  }

  return warnings;
}

function CreateForeshadowingForm({ outlineNodes }: { outlineNodes: OutlineOption[] }) {
  return (
    <details className="rounded-lg border border-line bg-panel p-4">
      <summary className="cursor-pointer list-none text-sm font-semibold">新建伏笔</summary>
      <form action={createForeshadowing} className="mt-4 grid gap-3">
        <ForeshadowingFields outlineNodes={outlineNodes} />
        <div className="flex justify-end">
          <button className="rounded-md bg-accent px-3 py-2 text-sm font-medium text-white">
            保存新伏笔
          </button>
        </div>
      </form>
    </details>
  );
}

function ForeshadowingCard({
  hook,
  outlineNodes,
  characters,
  relatedCharacters
}: {
  hook: HookRecord;
  outlineNodes: OutlineOption[];
  characters: CharacterOption[];
  relatedCharacters: Array<CharacterOption & { relationId: string }>;
}) {
  const warnings = getHookWarnings(hook);
  const relatedIds = new Set(relatedCharacters.map((character) => character.id));
  const availableCharacters = characters.filter((character) => !relatedIds.has(character.id));

  return (
    <article className="rounded-md border border-line bg-[#f8faf8] px-3 py-3 text-sm">
      <div className="mb-2 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h4 className="font-semibold">{hook.title}</h4>
          <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">
            {hook.surfaceMeaning || "表面含义待补充"}
          </p>
        </div>
        <form action={deleteForeshadowing}>
          <input name="id" type="hidden" value={hook.id} />
          <button className="rounded-md px-2 py-1 text-xs text-rust hover:bg-[#f3e4dc]">
            删除
          </button>
        </form>
      </div>

      {warnings.length > 0 ? (
        <div className="mb-3 space-y-1">
          {warnings.map((warning) => (
            <div key={warning} className="rounded-md bg-[#fff7e8] px-2 py-1 text-xs text-[#8a5a15]">
              {warning}
            </div>
          ))}
        </div>
      ) : null}

      <form action={updateForeshadowing} className="grid gap-2">
        <input name="id" type="hidden" value={hook.id} />
        <ForeshadowingFields hook={hook} outlineNodes={outlineNodes} compact />
        <button className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white">
          保存伏笔
        </button>
      </form>

      <div className="mt-3 border-t border-line pt-3">
        <h5 className="mb-2 text-xs font-semibold uppercase text-slate-500">关联角色</h5>
        <div className="space-y-2">
          {relatedCharacters.map((character) => (
            <div
              key={character.relationId}
              className="flex items-center justify-between gap-2 rounded-md bg-white px-2 py-1"
            >
              <span className="truncate">{character.name}</span>
              <form action={removeForeshadowingCharacterRelation}>
                <input name="id" type="hidden" value={character.relationId} />
                <button className="text-xs text-rust">移除</button>
              </form>
            </div>
          ))}
        </div>
        <form action={addForeshadowingCharacterRelation} className="mt-2 grid gap-2">
          <input name="foreshadowingId" type="hidden" value={hook.id} />
          <select
            className="h-9 rounded-md border border-line px-2 text-sm outline-none"
            name="characterId"
            disabled={availableCharacters.length === 0}
          >
            {availableCharacters.length > 0 ? (
              availableCharacters.map((character) => (
                <option key={character.id} value={character.id}>
                  {character.name} · {character.identity || "身份待补充"}
                </option>
              ))
            ) : (
              <option>暂无可关联角色</option>
            )}
          </select>
          <button
            className="rounded-md border border-line bg-white px-3 py-1.5 text-sm disabled:text-slate-400"
            disabled={availableCharacters.length === 0}
          >
            添加角色
          </button>
        </form>
      </div>
    </article>
  );
}

function ForeshadowingFields({
  hook,
  outlineNodes,
  compact
}: {
  hook?: HookRecord;
  outlineNodes: OutlineOption[];
  compact?: boolean;
}) {
  return (
    <>
      <label className="grid gap-1">
        <span className="font-medium">标题</span>
        <input
          className="h-10 rounded-md border border-line px-3 outline-none"
          name="title"
          defaultValue={hook?.title}
          required
        />
      </label>
      <div className={compact ? "grid gap-2" : "grid grid-cols-3 gap-3"}>
        <label className="grid gap-1">
          <span className="font-medium">状态</span>
          <select
            className="h-10 rounded-md border border-line px-3 outline-none"
            name="status"
            defaultValue={hook?.status ?? "未埋下"}
          >
            {hookStatuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </label>
        <OutlineSelect
          label="埋下位置"
          name="plantedOutlineNodeId"
          outlineNodes={outlineNodes}
          defaultValue={hook?.plantedOutlineNodeId ?? ""}
        />
        <OutlineSelect
          label="回收位置"
          name="payoffOutlineNodeId"
          outlineNodes={outlineNodes}
          defaultValue={hook?.payoffOutlineNodeId ?? ""}
        />
      </div>
      <TextareaField label="表面含义" name="surfaceMeaning" defaultValue={hook?.surfaceMeaning} />
      <TextareaField label="真实含义" name="trueMeaning" defaultValue={hook?.trueMeaning} />
      <TextareaField label="备注" name="notes" defaultValue={hook?.notes} minHeight="min-h-20" />
    </>
  );
}

function OutlineSelect({
  label,
  name,
  outlineNodes,
  defaultValue
}: {
  label: string;
  name: string;
  outlineNodes: OutlineOption[];
  defaultValue: string;
}) {
  return (
    <label className="grid gap-1">
      <span className="font-medium">{label}</span>
      <select
        className="h-10 min-w-0 rounded-md border border-line px-3 outline-none"
        name={name}
        defaultValue={defaultValue}
      >
        <option value="">未关联</option>
        {outlineNodes.map((node) => (
          <option key={node.id} value={node.id}>
            {node.title} · {node.nodeType}
          </option>
        ))}
      </select>
    </label>
  );
}

function TextareaField({
  label,
  name,
  defaultValue,
  minHeight = "min-h-24"
}: {
  label: string;
  name: string;
  defaultValue?: string;
  minHeight?: string;
}) {
  return (
    <label className="grid gap-1">
      <span className="font-medium">{label}</span>
      <textarea
        className={`${minHeight} rounded-md border border-line px-3 py-2 leading-6 outline-none`}
        name={name}
        defaultValue={defaultValue}
      />
    </label>
  );
}

function ForeshadowingSidePanel({
  total,
  visible,
  warningCount,
  statusCounts
}: {
  total: number;
  visible: number;
  warningCount: number;
  statusCounts: Record<string, number>;
}) {
  return (
    <div className="space-y-4 text-sm">
      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase text-slate-500">伏笔状态</h3>
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-md bg-[#eef5f3] px-3 py-2">
            <div className="text-xs text-slate-500">总数</div>
            <div className="text-lg font-semibold text-accent">{total}</div>
          </div>
          <div className="rounded-md bg-[#f0edf6] px-3 py-2">
            <div className="text-xs text-slate-500">显示</div>
            <div className="text-lg font-semibold text-plum">{visible}</div>
          </div>
          <div className="rounded-md bg-[#fff7e8] px-3 py-2">
            <div className="text-xs text-slate-500">提醒</div>
            <div className="text-lg font-semibold text-[#8a5a15]">{warningCount}</div>
          </div>
        </div>
      </section>
      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase text-slate-500">看板列</h3>
        <div className="space-y-2">
          {hookStatuses.map((status) => (
            <div
              key={status}
              className="flex items-center justify-between rounded-md border border-line px-3 py-2"
            >
              <span>{status}</span>
              <span className="font-semibold text-accent">{statusCounts[status] ?? 0}</span>
            </div>
          ))}
        </div>
      </section>
      <section className="rounded-md border border-line px-3 py-3 leading-6 text-slate-500">
        提醒只标出信息缺口，不阻止保存。埋下和回收位置会直接关联到大纲节点。
      </section>
    </div>
  );
}

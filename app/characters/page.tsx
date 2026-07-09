import Link from "next/link";
import { WorkbenchShell } from "@/components/layout/workbench-shell";
import { prisma } from "@/lib/db/prisma";
import { createCharacter, deleteCharacter, updateCharacter } from "./actions";

export const dynamic = "force-dynamic";

const defaultProjectId = "default-project";
const baseStatusOptions = ["核心角色", "重要角色", "可用", "未完善", "已弃用"];

type CharactersPageProps = {
  searchParams: Promise<{
    q?: string;
    status?: string;
  }>;
};

type CharacterRecord = {
  id: string;
  name: string;
  aliases: string;
  age: string;
  identity: string;
  faction: string;
  appearance: string;
  personality: string;
  goal: string;
  fear: string;
  secret: string;
  weakness: string;
  arc: string;
  endingState: string;
  status: string;
  notes: string;
};

export default async function CharactersPage({ searchParams }: CharactersPageProps) {
  const params = await searchParams;
  const query = params.q?.trim() ?? "";
  const selectedStatus = params.status?.trim() ?? "全部";

  const where = {
    projectId: defaultProjectId,
    ...(selectedStatus !== "全部" ? { status: selectedStatus } : {}),
    ...(query
      ? {
          OR: [
            { name: { contains: query } },
            { aliases: { contains: query } },
            { identity: { contains: query } },
            { faction: { contains: query } },
            { personality: { contains: query } },
            { goal: { contains: query } },
            { fear: { contains: query } },
            { secret: { contains: query } },
            { weakness: { contains: query } },
            { arc: { contains: query } },
            { notes: { contains: query } }
          ]
        }
      : {})
  };

  const [characters, allCharacters, project, outlineRelations, outlineNodes] = await Promise.all([
    prisma.character.findMany({
      where,
      orderBy: [{ status: "asc" }, { createdAt: "asc" }]
    }),
    prisma.character.findMany({
      where: { projectId: defaultProjectId },
      select: { id: true, status: true }
    }),
    prisma.project.findUnique({
      where: { id: defaultProjectId },
      select: { name: true }
    }),
    prisma.relation.findMany({
      where: {
        projectId: defaultProjectId,
        sourceType: "outlineNode",
        targetType: "character"
      },
      orderBy: { createdAt: "asc" }
    }),
    prisma.outlineNode.findMany({
      where: { projectId: defaultProjectId },
      select: { id: true, title: true, nodeType: true }
    })
  ]);

  const statusOptions = [
    "全部",
    ...Array.from(new Set([...baseStatusOptions, ...allCharacters.map((item) => item.status)]))
  ];
  const editableStatusOptions = statusOptions.filter((status) => status !== "全部");
  const statusCounts = allCharacters.reduce<Record<string, number>>((acc, character) => {
    acc[character.status] = (acc[character.status] ?? 0) + 1;
    return acc;
  }, {});
  const linkedOutlines = buildLinkedOutlineMap(outlineRelations, outlineNodes);

  return (
    <WorkbenchShell
      title="角色资料库"
      subtitle={`${project?.name ?? "默认小说项目"} · 集中维护角色目标、秘密、关系和剧情作用`}
      sidePanel={
        <CharactersSidePanel
          total={allCharacters.length}
          visible={characters.length}
          statusCounts={statusCounts}
        />
      }
    >
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold">角色列表</h2>
          <p className="text-sm text-slate-500">
            当前从 SQLite 读取真实角色，共 {allCharacters.length} 个，显示 {characters.length} 个。
          </p>
        </div>
      </div>

      <form className="mb-4 grid grid-cols-[minmax(0,1fr)_160px_auto_auto] gap-3 rounded-lg border border-line bg-panel p-3">
        <input
          className="h-10 rounded-md border border-line px-3 text-sm outline-none"
          name="q"
          placeholder="搜索姓名、身份、目标、秘密或备注"
          defaultValue={query}
        />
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
        <Link className="flex h-10 items-center rounded-md border border-line px-3 text-sm" href="/characters">
          清除
        </Link>
      </form>

      <CreateCharacterForm statusOptions={editableStatusOptions} />

      {characters.length > 0 ? (
        <div className="mt-4 grid grid-cols-2 gap-4">
          {characters.map((character) => (
            <CharacterCard
              key={character.id}
              character={character}
              linkedOutlines={linkedOutlines.get(character.id) ?? []}
              statusOptions={editableStatusOptions}
            />
          ))}
        </div>
      ) : (
        <div className="mt-4 rounded-lg border border-dashed border-line bg-panel px-4 py-12 text-center text-sm text-slate-500">
          没有找到符合条件的角色。
        </div>
      )}
    </WorkbenchShell>
  );
}

function buildLinkedOutlineMap(
  relations: Array<{ targetId: string; sourceId: string }>,
  outlineNodes: Array<{ id: string; title: string; nodeType: string }>
) {
  const nodeMap = new Map(outlineNodes.map((node) => [node.id, node]));
  const result = new Map<string, Array<{ id: string; title: string; nodeType: string }>>();

  for (const relation of relations) {
    const node = nodeMap.get(relation.sourceId);
    if (!node) continue;

    const current = result.get(relation.targetId) ?? [];
    current.push(node);
    result.set(relation.targetId, current);
  }

  return result;
}

function CreateCharacterForm({ statusOptions }: { statusOptions: string[] }) {
  return (
    <details className="rounded-lg border border-line bg-panel p-4">
      <summary className="cursor-pointer list-none text-sm font-semibold">新建角色</summary>
      <form action={createCharacter} className="mt-4 grid gap-3">
        <CharacterFields statusOptions={statusOptions} />
        <div className="flex justify-end">
          <button className="rounded-md bg-accent px-3 py-2 text-sm font-medium text-white">
            保存新角色
          </button>
        </div>
      </form>
    </details>
  );
}

function CharacterCard({
  character,
  linkedOutlines,
  statusOptions
}: {
  character: CharacterRecord;
  linkedOutlines: Array<{ id: string; title: string; nodeType: string }>;
  statusOptions: string[];
}) {
  return (
    <article className="rounded-lg border border-line bg-panel p-4 shadow-sm">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate font-semibold">{character.name}</h3>
          <p className="mt-1 truncate text-xs text-slate-500">
            {character.identity || "身份待补充"}
          </p>
        </div>
        <span className="shrink-0 rounded-md bg-[#eef5f3] px-2 py-1 text-xs text-accent">
          {character.status}
        </span>
      </div>

      {linkedOutlines.length > 0 ? (
        <div className="mb-3 flex flex-wrap gap-2 text-xs">
          {linkedOutlines.slice(0, 4).map((node) => (
            <Link
              key={node.id}
              className="rounded-md bg-[#f0edf6] px-2 py-1 text-plum"
              href={`/outlines?selected=${node.id}`}
            >
              {node.title}
            </Link>
          ))}
        </div>
      ) : null}

      <form action={updateCharacter} className="grid gap-3">
        <input name="id" type="hidden" value={character.id} />
        <CharacterFields character={character} statusOptions={statusOptions} />
        <div className="flex justify-end">
          <button className="rounded-md bg-accent px-3 py-2 text-sm font-medium text-white">
            保存角色
          </button>
        </div>
      </form>
      <form action={deleteCharacter} className="mt-2 flex justify-start">
        <input name="id" type="hidden" value={character.id} />
        <button className="rounded-md px-3 py-2 text-sm text-rust hover:bg-[#f3e4dc]">
          删除角色
        </button>
      </form>
    </article>
  );
}

function CharacterFields({
  character,
  statusOptions
}: {
  character?: CharacterRecord;
  statusOptions: string[];
}) {
  return (
    <>
      <div className="grid grid-cols-3 gap-3">
        <TextInput label="姓名" name="name" defaultValue={character?.name} required />
        <TextInput label="别名" name="aliases" defaultValue={character?.aliases} />
        <TextInput label="年龄" name="age" defaultValue={character?.age} />
      </div>
      <div className="grid grid-cols-3 gap-3">
        <TextInput label="身份" name="identity" defaultValue={character?.identity} />
        <TextInput label="阵营" name="faction" defaultValue={character?.faction} />
        <label className="grid gap-1 text-sm">
          <span className="font-medium">状态</span>
          <select
            className="h-10 rounded-md border border-line px-3 outline-none"
            name="status"
            defaultValue={character?.status ?? "未完善"}
          >
            {statusOptions.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <TextareaField label="外貌" name="appearance" defaultValue={character?.appearance} />
        <TextareaField label="性格" name="personality" defaultValue={character?.personality} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <TextareaField label="目标" name="goal" defaultValue={character?.goal} />
        <TextareaField label="恐惧" name="fear" defaultValue={character?.fear} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <TextareaField label="秘密" name="secret" defaultValue={character?.secret} />
        <TextareaField label="弱点" name="weakness" defaultValue={character?.weakness} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <TextareaField label="人物弧光" name="arc" defaultValue={character?.arc} />
        <TextareaField label="结局状态" name="endingState" defaultValue={character?.endingState} />
      </div>
      <TextareaField label="备注" name="notes" defaultValue={character?.notes} minHeight="min-h-20" />
    </>
  );
}

function TextInput({
  label,
  name,
  defaultValue,
  required
}: {
  label: string;
  name: string;
  defaultValue?: string;
  required?: boolean;
}) {
  return (
    <label className="grid gap-1 text-sm">
      <span className="font-medium">{label}</span>
      <input
        className="h-10 rounded-md border border-line px-3 outline-none"
        name={name}
        defaultValue={defaultValue}
        required={required}
      />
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
    <label className="grid gap-1 text-sm">
      <span className="font-medium">{label}</span>
      <textarea
        className={`${minHeight} rounded-md border border-line px-3 py-2 leading-6 outline-none`}
        name={name}
        defaultValue={defaultValue}
      />
    </label>
  );
}

function CharactersSidePanel({
  total,
  visible,
  statusCounts
}: {
  total: number;
  visible: number;
  statusCounts: Record<string, number>;
}) {
  return (
    <div className="space-y-4 text-sm">
      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase text-slate-500">角色状态</h3>
        <div className="grid grid-cols-2 gap-2">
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
        <h3 className="mb-2 text-xs font-semibold uppercase text-slate-500">按状态统计</h3>
        <div className="space-y-2">
          {Object.entries(statusCounts).map(([status, count]) => (
            <div
              key={status}
              className="flex items-center justify-between rounded-md border border-line px-3 py-2"
            >
              <span>{status}</span>
              <span className="font-semibold text-accent">{count}</span>
            </div>
          ))}
        </div>
      </section>
      <section className="rounded-md border border-line px-3 py-3 text-slate-500">
        角色和大纲节点的关联仍在大纲详情右侧维护；角色卡会显示已关联节点。
      </section>
    </div>
  );
}

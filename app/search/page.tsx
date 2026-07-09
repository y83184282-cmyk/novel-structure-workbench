import Link from "next/link";
import {
  BookOpenText,
  Lightbulb,
  Network,
  Search,
  UserRound
} from "lucide-react";
import { WorkbenchShell } from "@/components/layout/workbench-shell";
import { prisma } from "@/lib/db/prisma";

export const dynamic = "force-dynamic";

const defaultProjectId = "default-project";

type SearchPageProps = {
  searchParams: Promise<{
    q?: string;
  }>;
};

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  const query = params.q?.trim() ?? "";
  const results = query ? await searchProject(query) : emptyResults();
  const total = Object.values(results).reduce((count, items) => count + items.length, 0);

  return (
    <WorkbenchShell
      title="全局搜索"
      subtitle="统一查找灵感、大纲、角色和伏笔"
      searchQuery={query}
      sidePanel={<SearchSummary query={query} total={total} results={results} />}
    >
      <div className="mx-auto max-w-5xl">
        {!query ? (
          <EmptyState
            title="输入关键词开始搜索"
            description="可搜索标题、正文、角色设定、伏笔含义和状态。"
          />
        ) : total === 0 ? (
          <EmptyState
            title={`没有找到“${query}”`}
            description="尝试角色名、事件名称、地点或更短的关键词。"
          />
        ) : (
          <div className="space-y-6">
            <SearchSection
              title="灵感"
              icon={Lightbulb}
              items={results.ideas.map((idea) => ({
                id: idea.id,
                title: idea.title,
                meta: `${idea.type} · ${idea.status}`,
                excerpt: idea.content,
                href: `/ideas?q=${encodeURIComponent(idea.title)}`
              }))}
            />
            <SearchSection
              title="大纲"
              icon={BookOpenText}
              items={results.outlines.map((outline) => ({
                id: outline.id,
                title: outline.title,
                meta: `${outline.nodeType} · ${outline.status}`,
                excerpt: outline.content,
                href: `/outlines?selected=${outline.id}`
              }))}
            />
            <SearchSection
              title="角色"
              icon={UserRound}
              items={results.characters.map((character) => ({
                id: character.id,
                title: character.name,
                meta: [character.identity, character.status].filter(Boolean).join(" · "),
                excerpt: character.notes || character.personality || character.goal,
                href: `/characters?q=${encodeURIComponent(character.name)}`
              }))}
            />
            <SearchSection
              title="伏笔"
              icon={Network}
              items={results.foreshadowings.map((hook) => ({
                id: hook.id,
                title: hook.title,
                meta: hook.status,
                excerpt: hook.surfaceMeaning || hook.trueMeaning || hook.notes,
                href: `/foreshadowing?q=${encodeURIComponent(hook.title)}`
              }))}
            />
          </div>
        )}
      </div>
    </WorkbenchShell>
  );
}

async function searchProject(query: string) {
  const [ideas, outlines, characters, foreshadowings] = await Promise.all([
    prisma.idea.findMany({
      where: {
        projectId: defaultProjectId,
        OR: [
          { title: { contains: query } },
          { content: { contains: query } },
          { type: { contains: query } },
          { status: { contains: query } },
          { tags: { contains: query } }
        ]
      },
      orderBy: { updatedAt: "desc" },
      take: 30
    }),
    prisma.outlineNode.findMany({
      where: {
        projectId: defaultProjectId,
        OR: [
          { title: { contains: query } },
          { content: { contains: query } },
          { nodeType: { contains: query } },
          { status: { contains: query } }
        ]
      },
      orderBy: { updatedAt: "desc" },
      take: 30
    }),
    prisma.character.findMany({
      where: {
        projectId: defaultProjectId,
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
      },
      orderBy: { updatedAt: "desc" },
      take: 30
    }),
    prisma.foreshadowing.findMany({
      where: {
        projectId: defaultProjectId,
        OR: [
          { title: { contains: query } },
          { surfaceMeaning: { contains: query } },
          { trueMeaning: { contains: query } },
          { status: { contains: query } },
          { notes: { contains: query } }
        ]
      },
      orderBy: { updatedAt: "desc" },
      take: 30
    })
  ]);

  return { ideas, outlines, characters, foreshadowings };
}

function emptyResults() {
  return {
    ideas: [],
    outlines: [],
    characters: [],
    foreshadowings: []
  } as Awaited<ReturnType<typeof searchProject>>;
}

function SearchSection({
  title,
  icon: Icon,
  items
}: {
  title: string;
  icon: typeof Search;
  items: Array<{
    id: string;
    title: string;
    meta: string;
    excerpt: string;
    href: string;
  }>;
}) {
  if (items.length === 0) return null;

  return (
    <section>
      <div className="mb-3 flex items-center gap-2">
        <Icon size={17} className="text-accent" />
        <h2 className="text-sm font-semibold">{title}</h2>
        <span className="text-xs text-slate-400">{items.length}</span>
      </div>
      <div className="divide-y divide-line rounded-lg border border-line bg-panel">
        {items.map((item) => (
          <Link
            key={item.id}
            href={item.href}
            className="block px-4 py-3 hover:bg-[#f8faf8]"
          >
            <div className="flex items-start justify-between gap-4">
              <h3 className="text-sm font-medium">{item.title}</h3>
              <span className="shrink-0 text-xs text-slate-400">{item.meta}</span>
            </div>
            {item.excerpt ? (
              <p className="mt-1 line-clamp-2 text-sm leading-6 text-slate-500">
                {item.excerpt}
              </p>
            ) : null}
          </Link>
        ))}
      </div>
    </section>
  );
}

function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="border-y border-line py-20 text-center">
      <Search className="mx-auto mb-3 text-slate-300" size={30} />
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="mt-2 text-sm text-slate-500">{description}</p>
    </div>
  );
}

function SearchSummary({
  query,
  total,
  results
}: {
  query: string;
  total: number;
  results: Awaited<ReturnType<typeof searchProject>>;
}) {
  return (
    <div className="space-y-4 text-sm">
      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase text-slate-500">搜索状态</h3>
        <div className="rounded-md bg-[#eef5f3] px-3 py-3">
          <div className="text-xs text-slate-500">关键词</div>
          <div className="mt-1 break-words font-medium text-accent">{query || "尚未输入"}</div>
        </div>
      </section>
      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase text-slate-500">结果统计</h3>
        <div className="grid grid-cols-2 gap-2">
          {[
            ["全部", total],
            ["灵感", results.ideas.length],
            ["大纲", results.outlines.length],
            ["角色", results.characters.length],
            ["伏笔", results.foreshadowings.length]
          ].map(([label, count]) => (
            <div key={String(label)} className="rounded-md border border-line px-3 py-2">
              <div className="text-xs text-slate-500">{label}</div>
              <div className="mt-1 text-lg font-semibold">{count}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

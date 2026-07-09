import Link from "next/link";
import type { ReactNode } from "react";
import { Boxes, Search, Sparkles } from "lucide-react";
import { WorkbenchNav } from "./workbench-nav";

type WorkbenchShellProps = {
  title: string;
  subtitle: string;
  children: ReactNode;
  sidePanel?: ReactNode;
  actionLabel?: string;
  actionHref?: string;
  searchQuery?: string;
};

export function WorkbenchShell({
  title,
  subtitle,
  children,
  sidePanel,
  actionLabel = "AI 拆分大纲",
  actionHref = "/outlines?split=1",
  searchQuery = ""
}: WorkbenchShellProps) {
  return (
    <main className="min-h-screen bg-paper text-ink">
      <div className="grid min-h-screen grid-cols-[240px_minmax(0,1fr)_320px]">
        <aside className="border-r border-line bg-mist px-4 py-5">
          <div className="mb-8 flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-accent text-white">
              <Boxes size={19} />
            </div>
            <div>
              <div className="text-sm font-semibold">小说结构工作台</div>
              <div className="text-xs text-slate-600">本地项目</div>
            </div>
          </div>

          <WorkbenchNav />
        </aside>

        <section className="flex min-w-0 flex-col">
          <header className="flex h-16 items-center justify-between border-b border-line bg-panel px-6">
            <div>
              <h1 className="text-lg font-semibold">{title}</h1>
              <p className="text-xs text-slate-500">{subtitle}</p>
            </div>
            <div className="flex items-center gap-3">
              <form action="/search" className="flex h-9 w-80 items-center rounded-md border border-line bg-white">
                <label className="flex min-w-0 flex-1 items-center gap-2 px-3 text-sm text-slate-500">
                  <Search size={16} />
                  <input
                    className="min-w-0 flex-1 border-0 bg-transparent outline-none"
                    name="q"
                    defaultValue={searchQuery}
                    placeholder="搜索灵感、大纲、角色或伏笔"
                  />
                </label>
                <button
                  className="flex h-full w-9 items-center justify-center border-l border-line text-slate-500 hover:text-accent"
                  title="搜索"
                  aria-label="搜索"
                >
                  <Search size={15} />
                </button>
              </form>
              <Link
                className="flex h-9 items-center gap-2 rounded-md bg-accent px-3 text-sm font-medium text-white"
                href={actionHref}
              >
                <Sparkles size={16} />
                {actionLabel}
              </Link>
            </div>
          </header>

          <div className="flex-1 overflow-auto p-6">{children}</div>
        </section>

        <aside className="border-l border-line bg-panel px-5 py-5">
          <h2 className="mb-4 text-sm font-semibold">关联信息</h2>
          {sidePanel ?? (
            <p className="text-sm leading-6 text-slate-500">
              选择一个条目后，这里会显示相关角色、伏笔、大纲和版本记录。
            </p>
          )}
        </aside>
      </div>
    </main>
  );
}

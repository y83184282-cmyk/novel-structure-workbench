"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type OutlineSplitFormProps = {
  hasLlmApiKey: boolean;
};

type SplitResult = {
  background: string[];
  mainGoals: string[];
  keyEvents: string[];
  characterRelations: string[];
  conflicts: string[];
  foreshadowing: string[];
  chapterSuggestions: string[];
};

const resultSections: Array<{ key: keyof SplitResult; label: string }> = [
  { key: "background", label: "背景设定" },
  { key: "mainGoals", label: "主线目标" },
  { key: "keyEvents", label: "关键事件" },
  { key: "characterRelations", label: "人物关系" },
  { key: "conflicts", label: "冲突" },
  { key: "foreshadowing", label: "伏笔" },
  { key: "chapterSuggestions", label: "章节建议" }
];

type SelectionState = Record<keyof SplitResult, boolean[]>;

export function OutlineSplitForm({ hasLlmApiKey }: OutlineSplitFormProps) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<SplitResult | null>(null);
  const [selection, setSelection] = useState<SelectionState | null>(null);
  const [meta, setMeta] = useState("");
  const [provider, setProvider] = useState("");
  const [model, setModel] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setResult(null);
    setSelection(null);
    setMeta("");

    if (!text.trim()) {
      setMessage("请先输入需要拆分的大纲文字。");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/outline-split", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          outlineText: text
        })
      });
      const data = await response.json();

      if (!response.ok) {
        setMessage(data?.message || "大纲拆分失败。");
        return;
      }

      setResult(data.result);
      setSelection(createSelectionState(data.result, true));
      setProvider(data.provider ?? "");
      setModel(data.model ?? "");
      setMeta(`${data.provider ?? "LLM"} · ${data.model ?? "unknown model"}`);
      setMessage("拆分成功。请勾选需要采用的内容，确认后才会写入大纲树。");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "大纲拆分请求失败。");
    } finally {
      setLoading(false);
    }
  }

  function toggleItem(sectionKey: keyof SplitResult, itemIndex: number) {
    setSelection((current) => {
      if (!current) return current;

      return {
        ...current,
        [sectionKey]: current[sectionKey].map((selected, index) =>
          index === itemIndex ? !selected : selected
        )
      };
    });
  }

  function toggleSection(sectionKey: keyof SplitResult, selected: boolean) {
    setSelection((current) => {
      if (!current || !result) return current;

      return {
        ...current,
        [sectionKey]: result[sectionKey].map(() => selected)
      };
    });
  }

  function toggleAll(selected: boolean) {
    if (!result) return;
    setSelection(createSelectionState(result, selected));
  }

  function cancelResult() {
    setResult(null);
    setSelection(null);
    setMeta("");
    setProvider("");
    setModel("");
    setMessage("已取消本次拆分结果，没有写入大纲树。");
  }

  async function commitResult() {
    if (!result || !selection) return;

    const selectedResult = filterSelectedResult(result, selection);
    const count = countResultItems(selectedResult);

    if (count === 0) {
      setMessage("请至少勾选一条需要采用的内容。");
      return;
    }

    setCommitting(true);
    setMessage("");

    try {
      const response = await fetch("/api/outline-split/commit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          result: selectedResult,
          provider,
          model
        })
      });
      const data = await response.json();

      if (!response.ok) {
        setMessage(data?.message || "拆分结果写入失败。");
        return;
      }

      router.push(`/outlines?selected=${data.firstNodeId}`);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "拆分结果写入失败。");
    } finally {
      setCommitting(false);
    }
  }

  const selectedCount =
    result && selection ? countSelectedItems(result, selection) : 0;
  const totalCount = result ? countResultItems(result) : 0;

  return (
    <form onSubmit={handleSubmit} className="grid gap-3 rounded-lg border border-line bg-panel p-4">
      <div>
        <h2 className="text-sm font-semibold">大纲自动拆分</h2>
        <p className="mt-1 text-sm leading-6 text-slate-500">
          将一段粗略大纲放进来，后续会拆成背景设定、主线目标、关键事件、人物关系、冲突、伏笔和章节建议。
        </p>
      </div>
      <textarea
        className="min-h-44 rounded-md border border-line px-3 py-2 text-sm leading-6 outline-none"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="粘贴一段大纲，例如：主角醒来发现自己顶替了另一个世界的同名者，第一天上班进入仓库鬼域..."
      />
      <div className="rounded-md bg-[#fff7e8] px-3 py-2 text-sm leading-6 text-[#8a5a15]">
        拆分功能会把这段文字发送给你配置的模型服务。不要输入不想上传的隐私内容；DeepSeek、OpenAI 或其他兼容 API 都会按各自规则产生费用。
      </div>
      {!hasLlmApiKey ? (
        <div className="rounded-md bg-[#f3e4dc] px-3 py-2 text-sm leading-6 text-rust">
          当前环境没有检测到 LLM_API_KEY。请在 .env 中配置 DeepSeek 或其他 OpenAI-compatible 服务。
        </div>
      ) : null}
      {message ? (
        <div className="rounded-md bg-[#eef5f3] px-3 py-2 text-sm leading-6 text-accent">
          {message}
        </div>
      ) : null}
      {result ? (
        <section className="rounded-lg border border-line bg-[#f8faf8] p-3">
          <div className="mb-3 flex items-start justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold">拆分结果预览</h3>
              <p className="mt-1 text-xs text-slate-500">
                已选择 {selectedCount} / {totalCount} 条
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                className="text-xs text-accent"
                onClick={() => toggleAll(selectedCount !== totalCount)}
              >
                {selectedCount === totalCount ? "取消全选" : "全选"}
              </button>
              <span className="text-xs text-slate-500">{meta}</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {resultSections.map((section) => {
              const sectionItems = result[section.key];
              const selectedInSection =
                selection?.[section.key].filter(Boolean).length ?? 0;
              const allSelected =
                sectionItems.length > 0 && selectedInSection === sectionItems.length;

              return (
                <div key={section.key} className="rounded-md border border-line bg-white p-3">
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <h4 className="text-xs font-semibold uppercase text-slate-500">
                      {section.label}
                    </h4>
                    {sectionItems.length > 0 ? (
                      <label className="flex cursor-pointer items-center gap-1.5 text-xs text-slate-500">
                        <input
                          type="checkbox"
                          checked={allSelected}
                          onChange={(event) =>
                            toggleSection(section.key, event.target.checked)
                          }
                        />
                        本组全选
                      </label>
                    ) : null}
                  </div>
                  {sectionItems.length > 0 ? (
                    <div className="space-y-2">
                      {sectionItems.map((item, itemIndex) => (
                        <label
                          key={`${section.key}-${itemIndex}`}
                          className="flex cursor-pointer items-start gap-2 rounded-md px-2 py-1.5 text-sm leading-6 hover:bg-[#f8faf8]"
                        >
                          <input
                            className="mt-1.5 shrink-0"
                            type="checkbox"
                            checked={selection?.[section.key][itemIndex] ?? false}
                            onChange={() => toggleItem(section.key, itemIndex)}
                          />
                          <span>{item}</span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-400">无内容</p>
                  )}
                </div>
              );
            })}
          </div>
          <div className="mt-3 flex items-center justify-end gap-2 border-t border-line pt-3">
            <button
              type="button"
              className="rounded-md border border-line bg-white px-3 py-2 text-sm"
              onClick={cancelResult}
              disabled={committing}
            >
              取消
            </button>
            <button
              type="button"
              className="rounded-md bg-accent px-3 py-2 text-sm font-medium text-white disabled:bg-slate-300"
              onClick={commitResult}
              disabled={committing || selectedCount === 0}
            >
              {committing ? "写入中..." : `采用所选内容（${selectedCount}）`}
            </button>
          </div>
        </section>
      ) : null}
      <div className="flex justify-end">
        <button
          type="submit"
          className="rounded-md bg-accent px-3 py-2 text-sm font-medium text-white disabled:bg-slate-300"
          disabled={loading || committing}
        >
          {loading ? "拆分中..." : result ? "重新拆分" : "请求拆分"}
        </button>
      </div>
    </form>
  );
}

function createSelectionState(result: SplitResult, selected: boolean): SelectionState {
  return {
    background: result.background.map(() => selected),
    mainGoals: result.mainGoals.map(() => selected),
    keyEvents: result.keyEvents.map(() => selected),
    characterRelations: result.characterRelations.map(() => selected),
    conflicts: result.conflicts.map(() => selected),
    foreshadowing: result.foreshadowing.map(() => selected),
    chapterSuggestions: result.chapterSuggestions.map(() => selected)
  };
}

function filterSelectedResult(result: SplitResult, selection: SelectionState): SplitResult {
  return {
    background: result.background.filter((_, index) => selection.background[index]),
    mainGoals: result.mainGoals.filter((_, index) => selection.mainGoals[index]),
    keyEvents: result.keyEvents.filter((_, index) => selection.keyEvents[index]),
    characterRelations: result.characterRelations.filter(
      (_, index) => selection.characterRelations[index]
    ),
    conflicts: result.conflicts.filter((_, index) => selection.conflicts[index]),
    foreshadowing: result.foreshadowing.filter(
      (_, index) => selection.foreshadowing[index]
    ),
    chapterSuggestions: result.chapterSuggestions.filter(
      (_, index) => selection.chapterSuggestions[index]
    )
  };
}

function countResultItems(result: SplitResult) {
  return Object.values(result).reduce((count, items) => count + items.length, 0);
}

function countSelectedItems(result: SplitResult, selection: SelectionState) {
  return resultSections.reduce(
    (count, section) =>
      count +
      result[section.key].filter((_, index) => selection[section.key][index]).length,
    0
  );
}

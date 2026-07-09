"use client";

import { ChangeEvent, useRef, useState } from "react";
import { Download, Upload } from "lucide-react";
import { useRouter } from "next/navigation";

export function ProjectBackupPanel() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".json")) {
      setError(true);
      setMessage("请选择 JSON 备份文件。");
      return;
    }

    const confirmed = window.confirm(
      `导入“${file.name}”会覆盖当前项目的全部资料。建议先导出当前项目备份。确定继续吗？`
    );

    if (!confirmed) return;

    setImporting(true);
    setMessage("");

    try {
      const backup = JSON.parse(await file.text());
      const response = await fetch("/api/project-import", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          confirmReplace: true,
          backup
        })
      });
      const data = await response.json();

      if (!response.ok) {
        setError(true);
        setMessage(data?.message || "项目导入失败。");
        return;
      }

      setError(false);
      setMessage(
        `导入成功：${data.counts.ideas} 条灵感、${data.counts.outlineNodes} 个大纲节点、${data.counts.characters} 个角色、${data.counts.foreshadowings} 条伏笔。`
      );
      router.refresh();
    } catch (importError) {
      setError(true);
      setMessage(importError instanceof Error ? importError.message : "项目导入失败。");
    } finally {
      setImporting(false);
    }
  }

  return (
    <section className="border-t border-line pt-5">
      <div className="mb-4">
        <h2 className="text-base font-semibold">项目备份</h2>
        <p className="mt-1 text-sm leading-6 text-slate-500">
          JSON 备份包含灵感、大纲树、版本、角色、伏笔和关联关系。API Key 不会进入备份。
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <a
          className="inline-flex h-10 items-center gap-2 rounded-md bg-accent px-3 text-sm font-medium text-white"
          href="/api/project-export"
        >
          <Download size={16} />
          导出 JSON 备份
        </a>
        <button
          type="button"
          className="inline-flex h-10 items-center gap-2 rounded-md border border-line bg-white px-3 text-sm font-medium disabled:text-slate-400"
          disabled={importing}
          onClick={() => inputRef.current?.click()}
        >
          <Upload size={16} />
          {importing ? "导入中..." : "导入 JSON 备份"}
        </button>
        <input
          ref={inputRef}
          className="hidden"
          type="file"
          accept="application/json,.json"
          onChange={handleFileChange}
        />
      </div>
      {message ? (
        <div
          className={`mt-4 rounded-md px-3 py-2 text-sm leading-6 ${
            error ? "bg-[#f3e4dc] text-rust" : "bg-[#eef5f3] text-accent"
          }`}
        >
          {message}
        </div>
      ) : null}
      <p className="mt-4 text-xs leading-5 text-slate-400">
        导入会先校验文件格式和全部关联引用；校验通过后才会整体替换当前项目。
      </p>
    </section>
  );
}

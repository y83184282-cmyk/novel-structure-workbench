import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";

export const runtime = "nodejs";

const defaultProjectId = "default-project";

const sectionDefinitions = [
  { key: "background", label: "背景设定", nodeType: "故事背景" },
  { key: "mainGoals", label: "主线目标", nodeType: "主线目标" },
  { key: "keyEvents", label: "关键事件", nodeType: "事件" },
  { key: "characterRelations", label: "人物关系", nodeType: "人物关系" },
  { key: "conflicts", label: "冲突", nodeType: "冲突" },
  { key: "foreshadowing", label: "伏笔", nodeType: "伏笔" },
  { key: "chapterSuggestions", label: "章节建议", nodeType: "章节" }
] as const;

type SectionKey = (typeof sectionDefinitions)[number]["key"];
type SelectedResult = Record<SectionKey, string[]>;

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const selectedResult = normalizeSelectedResult(body?.result);
  const provider = normalizeText(body?.provider, 80);
  const model = normalizeText(body?.model, 120);

  if (!selectedResult) {
    return NextResponse.json(
      {
        error: "invalid-selected-result",
        message: "没有可写入的拆分内容，请至少选择一项。"
      },
      { status: 400 }
    );
  }

  const selectedSections = sectionDefinitions.filter(
    (section) => selectedResult[section.key].length > 0
  );
  const selectedItemCount = selectedSections.reduce(
    (total, section) => total + selectedResult[section.key].length,
    0
  );

  const created = await prisma.$transaction(async (tx) => {
    await tx.project.upsert({
      where: { id: defaultProjectId },
      update: {},
      create: {
        id: defaultProjectId,
        name: "默认小说项目",
        description: "用于本地写作整理的默认项目。"
      }
    });

    const rootSortOrder = await tx.outlineNode.count({
      where: {
        projectId: defaultProjectId,
        parentId: null
      }
    });
    const sourceLabel = [provider, model].filter(Boolean).join(" · ");
    const rootContent = `本次采用 ${selectedItemCount} 条拆分结果${
      sourceLabel ? `，模型：${sourceLabel}` : ""
    }。`;
    const root = await createVersionedNode(tx, {
      parentId: null,
      title: `AI 拆分结果 ${formatImportTime(new Date())}`,
      content: rootContent,
      nodeType: "其他",
      sortOrder: rootSortOrder
    });

    let firstContentNodeId = "";
    let createdNodeCount = 1;

    for (const [sectionIndex, section] of selectedSections.entries()) {
      const items = selectedResult[section.key];
      const category = await createVersionedNode(tx, {
        parentId: root.id,
        title: section.label,
        content: `包含 ${items.length} 条${section.label}。`,
        nodeType: section.nodeType,
        sortOrder: sectionIndex
      });
      createdNodeCount += 1;

      for (const [itemIndex, item] of items.entries()) {
        const contentNode = await createVersionedNode(tx, {
          parentId: category.id,
          title: buildNodeTitle(item),
          content: item,
          nodeType: section.nodeType,
          sortOrder: itemIndex
        });

        firstContentNodeId ||= contentNode.id;
        createdNodeCount += 1;
      }
    }

    return {
      rootId: root.id,
      firstNodeId: firstContentNodeId || root.id,
      createdNodeCount
    };
  });

  return NextResponse.json({
    message: `已写入 ${selectedItemCount} 条拆分内容。`,
    ...created
  });
}

function normalizeSelectedResult(value: unknown): SelectedResult | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const record = value as Record<string, unknown>;
  const result = Object.fromEntries(
    sectionDefinitions.map((section) => [
      section.key,
      normalizeStringArray(record[section.key])
    ])
  ) as SelectedResult;
  const total = Object.values(result).reduce((count, items) => count + items.length, 0);

  return total > 0 && total <= 140 ? result : null;
}

function normalizeStringArray(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => normalizeText(item, 1000))
    .filter(Boolean)
    .slice(0, 20);
}

function normalizeText(value: unknown, maxLength: number) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function buildNodeTitle(content: string) {
  return content.length > 48 ? `${content.slice(0, 48)}…` : content;
}

function formatImportTime(date: Date) {
  const shifted = new Date(date.getTime() + 8 * 60 * 60 * 1000);
  const month = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const day = String(shifted.getUTCDate()).padStart(2, "0");
  const hour = String(shifted.getUTCHours()).padStart(2, "0");
  const minute = String(shifted.getUTCMinutes()).padStart(2, "0");

  return `${month}-${day} ${hour}:${minute}`;
}

async function createVersionedNode(
  tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
  input: {
    parentId: string | null;
    title: string;
    content: string;
    nodeType: string;
    sortOrder: number;
  }
) {
  const node = await tx.outlineNode.create({
    data: {
      projectId: defaultProjectId,
      parentId: input.parentId,
      title: input.title,
      content: input.content,
      nodeType: input.nodeType,
      status: "草稿",
      sortOrder: input.sortOrder
    }
  });
  const version = await tx.outlineVersion.create({
    data: {
      outlineNodeId: node.id,
      title: "AI 拆分初稿",
      content: input.content,
      source: "ai_split"
    }
  });

  return tx.outlineNode.update({
    where: { id: node.id },
    data: { currentVersionId: version.id }
  });
}

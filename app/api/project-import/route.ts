import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { defaultProjectId, parseProjectBackup } from "@/lib/project-backup";

export const runtime = "nodejs";

const maxBackupBytes = 10 * 1024 * 1024;

export async function POST(request: NextRequest) {
  const contentLength = Number(request.headers.get("content-length") ?? 0);

  if (contentLength > maxBackupBytes) {
    return NextResponse.json(
      {
        error: "backup-too-large",
        message: "备份文件不能超过 10 MB。"
      },
      { status: 413 }
    );
  }

  const text = await request.text();

  if (!text || text.length > maxBackupBytes) {
    return NextResponse.json(
      {
        error: "invalid-backup-size",
        message: "备份文件为空或超过 10 MB。"
      },
      { status: 400 }
    );
  }

  let parsedBody;
  let backup;

  try {
    parsedBody = JSON.parse(text);
  } catch (error) {
    return NextResponse.json(
      {
        error: "invalid-backup",
        message: error instanceof Error ? error.message : "备份文件无法解析。"
      },
      { status: 400 }
    );
  }

  if (
    !parsedBody ||
    typeof parsedBody !== "object" ||
    Array.isArray(parsedBody) ||
    (parsedBody as { confirmReplace?: unknown }).confirmReplace !== true
  ) {
    return NextResponse.json(
      {
        error: "missing-import-confirmation",
        message: "导入会覆盖当前项目，必须带有服务端确认字段。"
      },
      { status: 400 }
    );
  }

  try {
    backup = parseProjectBackup((parsedBody as { backup?: unknown }).backup);
  } catch (error) {
    return NextResponse.json(
      {
        error: "invalid-backup",
        message: error instanceof Error ? error.message : "备份文件无法解析。"
      },
      { status: 400 }
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.project.deleteMany({
      where: { id: defaultProjectId }
    });
    await tx.project.create({
      data: {
        id: defaultProjectId,
        name: backup.project.name,
        description: backup.project.description,
        createdAt: new Date(backup.project.createdAt),
        updatedAt: new Date(backup.project.updatedAt)
      }
    });

    if (backup.ideas.length > 0) {
      await tx.idea.createMany({
        data: backup.ideas.map((idea) => ({
          ...idea,
          projectId: defaultProjectId,
          createdAt: new Date(idea.createdAt),
          updatedAt: new Date(idea.updatedAt)
        }))
      });
    }

    if (backup.outlineNodes.length > 0) {
      await tx.outlineNode.createMany({
        data: backup.outlineNodes.map((node) => ({
          ...node,
          projectId: defaultProjectId,
          parentId: null,
          currentVersionId: null,
          createdAt: new Date(node.createdAt),
          updatedAt: new Date(node.updatedAt)
        }))
      });
    }

    if (backup.outlineVersions.length > 0) {
      await tx.outlineVersion.createMany({
        data: backup.outlineVersions.map((version) => ({
          ...version,
          createdAt: new Date(version.createdAt),
          updatedAt: new Date(version.updatedAt)
        }))
      });
    }

    for (const node of backup.outlineNodes) {
      if (node.parentId || node.currentVersionId) {
        await tx.outlineNode.update({
          where: { id: node.id },
          data: {
            parentId: node.parentId,
            currentVersionId: node.currentVersionId,
            updatedAt: new Date(node.updatedAt)
          }
        });
      }
    }

    if (backup.characters.length > 0) {
      await tx.character.createMany({
        data: backup.characters.map((character) => ({
          ...character,
          projectId: defaultProjectId,
          createdAt: new Date(character.createdAt),
          updatedAt: new Date(character.updatedAt)
        }))
      });
    }

    if (backup.foreshadowings.length > 0) {
      await tx.foreshadowing.createMany({
        data: backup.foreshadowings.map((hook) => ({
          ...hook,
          projectId: defaultProjectId,
          createdAt: new Date(hook.createdAt),
          updatedAt: new Date(hook.updatedAt)
        }))
      });
    }

    if (backup.relations.length > 0) {
      await tx.relation.createMany({
        data: backup.relations.map((relation) => ({
          ...relation,
          projectId: defaultProjectId,
          createdAt: new Date(relation.createdAt)
        }))
      });
    }
  });

  return NextResponse.json({
    message: "项目备份导入成功。",
    counts: {
      ideas: backup.ideas.length,
      outlineNodes: backup.outlineNodes.length,
      outlineVersions: backup.outlineVersions.length,
      characters: backup.characters.length,
      foreshadowings: backup.foreshadowings.length,
      relations: backup.relations.length
    }
  });
}

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import {
  backupSchema,
  backupVersion,
  defaultProjectId,
  type ProjectBackup
} from "@/lib/project-backup";

export const runtime = "nodejs";

export async function GET() {
  const project = await prisma.project.findUnique({
    where: { id: defaultProjectId }
  });

  if (!project) {
    return NextResponse.json(
      {
        error: "project-not-found",
        message: "当前项目不存在，无法导出。"
      },
      { status: 404 }
    );
  }

  const [ideas, outlineNodes, outlineVersions, characters, foreshadowings, relations] =
    await Promise.all([
      prisma.idea.findMany({
        where: { projectId: defaultProjectId },
        orderBy: { createdAt: "asc" }
      }),
      prisma.outlineNode.findMany({
        where: { projectId: defaultProjectId },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }]
      }),
      prisma.outlineVersion.findMany({
        where: { outlineNode: { projectId: defaultProjectId } },
        orderBy: { createdAt: "asc" }
      }),
      prisma.character.findMany({
        where: { projectId: defaultProjectId },
        orderBy: { createdAt: "asc" }
      }),
      prisma.foreshadowing.findMany({
        where: { projectId: defaultProjectId },
        orderBy: { createdAt: "asc" }
      }),
      prisma.relation.findMany({
        where: { projectId: defaultProjectId },
        orderBy: { createdAt: "asc" }
      })
    ]);

  const backup: ProjectBackup = {
    schema: backupSchema,
    version: backupVersion,
    exportedAt: new Date().toISOString(),
    project: serializeDates(project),
    ideas: ideas.map(({ projectId: _projectId, ...idea }) => serializeDates(idea)),
    outlineNodes: outlineNodes.map(({ projectId: _projectId, ...node }) =>
      serializeDates(node)
    ),
    outlineVersions: outlineVersions.map(serializeDates),
    characters: characters.map(({ projectId: _projectId, ...character }) =>
      serializeDates(character)
    ),
    foreshadowings: foreshadowings.map(({ projectId: _projectId, ...hook }) =>
      serializeDates(hook)
    ),
    relations: relations.map(({ projectId: _projectId, ...relation }) =>
      serializeDates(relation)
    )
  };
  const date = new Date().toISOString().slice(0, 10);

  return new NextResponse(JSON.stringify(backup, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="novel-project-backup-${date}.json"`,
      "Cache-Control": "no-store"
    }
  });
}

function serializeDates<T extends Record<string, unknown>>(value: T) {
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      key,
      item instanceof Date ? item.toISOString() : item
    ])
  ) as {
    [K in keyof T]: T[K] extends Date ? string : T[K];
  };
}

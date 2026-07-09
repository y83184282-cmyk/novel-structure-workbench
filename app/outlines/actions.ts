"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db/prisma";

const defaultProjectId = "default-project";

function readText(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

async function ensureDefaultProject() {
  await prisma.project.upsert({
    where: { id: defaultProjectId },
    update: {},
    create: {
      id: defaultProjectId,
      name: "默认小说项目",
      description: "用于本地写作整理的默认项目。"
    }
  });
}

export async function createOutlineNode(formData: FormData) {
  const title = readText(formData, "title");
  const parentId = readText(formData, "parentId") || null;
  const nodeType = readText(formData, "nodeType") || "其他";
  const status = readText(formData, "status") || "草稿";

  if (!title) {
    redirect("/outlines?error=missing-title");
  }

  await ensureDefaultProject();

  if (parentId) {
    const parent = await prisma.outlineNode.findFirst({
      where: {
        id: parentId,
        projectId: defaultProjectId
      },
      select: { id: true }
    });

    if (!parent) {
      return;
    }
  }

  const siblingCount = await prisma.outlineNode.count({
    where: {
      projectId: defaultProjectId,
      parentId
    }
  });

  await prisma.outlineNode.create({
    data: {
      projectId: defaultProjectId,
      parentId,
      title,
      nodeType,
      status,
      sortOrder: siblingCount
    }
  });

  revalidatePath("/outlines");
}

export async function updateOutlineNode(formData: FormData) {
  const id = readText(formData, "id");
  const title = readText(formData, "title");
  const content = readText(formData, "content");
  const nodeType = readText(formData, "nodeType") || "其他";
  const status = readText(formData, "status") || "草稿";

  if (!id || !title) {
    redirect("/outlines?error=missing-title");
  }

  await prisma.outlineNode.update({
    where: { id },
    data: {
      title,
      content,
      nodeType,
      status
    }
  });

  revalidatePath("/outlines");
  redirect(`/outlines?selected=${id}`);
}

export async function deleteOutlineNode(formData: FormData) {
  const id = readText(formData, "id");

  if (!id) {
    return;
  }

  await prisma.$transaction(async (tx) => {
    const node = await tx.outlineNode.findFirst({
      where: {
        id,
        projectId: defaultProjectId
      },
      select: { id: true }
    });

    if (!node) {
      return;
    }

    await tx.relation.deleteMany({
      where: {
        projectId: defaultProjectId,
        OR: [
          {
            sourceType: "outlineNode",
            sourceId: id
          },
          {
            targetType: "outlineNode",
            targetId: id
          }
        ]
      }
    });

    await tx.outlineNode.delete({
      where: { id }
    });
  });

  revalidatePath("/outlines");
  redirect("/outlines");
}

export async function addOutlineRelation(formData: FormData) {
  const outlineNodeId = readText(formData, "outlineNodeId");
  const targetType = readText(formData, "targetType");
  const targetId = readText(formData, "targetId");
  const relationType = readText(formData, "relationType") || "linked";

  if (!outlineNodeId || !targetType || !targetId) {
    return;
  }

  const sourceNode = await prisma.outlineNode.findFirst({
    where: {
      id: outlineNodeId,
      projectId: defaultProjectId
    },
    select: { id: true }
  });

  if (!sourceNode) {
    return;
  }

  const allowedTargetTypes = ["character", "foreshadowing"] as const;

  if (!allowedTargetTypes.includes(targetType as (typeof allowedTargetTypes)[number])) {
    return;
  }

  const targetExists =
    targetType === "character"
      ? await prisma.character.findFirst({
          where: {
            id: targetId,
            projectId: defaultProjectId
          },
          select: { id: true }
        })
      : await prisma.foreshadowing.findFirst({
          where: {
            id: targetId,
            projectId: defaultProjectId
          },
          select: { id: true }
        });

  if (!targetExists) {
    return;
  }

  const existing = await prisma.relation.findFirst({
    where: {
      projectId: defaultProjectId,
      sourceType: "outlineNode",
      sourceId: outlineNodeId,
      targetType,
      targetId
    },
    select: { id: true }
  });

  if (!existing) {
    await prisma.relation.create({
      data: {
        projectId: defaultProjectId,
        sourceType: "outlineNode",
        sourceId: outlineNodeId,
        targetType,
        targetId,
        relationType
      }
    });
  }

  revalidatePath("/outlines");
  redirect(`/outlines?selected=${outlineNodeId}`);
}

export async function removeOutlineRelation(formData: FormData) {
  const id = readText(formData, "id");
  const outlineNodeId = readText(formData, "outlineNodeId");

  if (!id) {
    return;
  }

  await prisma.relation.delete({
    where: { id }
  });

  revalidatePath("/outlines");
  redirect(outlineNodeId ? `/outlines?selected=${outlineNodeId}` : "/outlines");
}

export async function createOutlineVersion(formData: FormData) {
  const outlineNodeId = readText(formData, "outlineNodeId");
  const title = readText(formData, "title");
  const content = readText(formData, "content");
  const source = readText(formData, "source") || "manual";

  if (!outlineNodeId || !title) {
    redirect("/outlines?error=missing-version-title");
  }

  await prisma.outlineVersion.create({
    data: {
      outlineNodeId,
      title,
      content,
      source
    }
  });

  revalidatePath("/outlines");
  redirect(`/outlines?selected=${outlineNodeId}`);
}

export async function copyCurrentOutlineToVersion(formData: FormData) {
  const outlineNodeId = readText(formData, "outlineNodeId");
  const title = readText(formData, "title") || "复制自当前节点";

  if (!outlineNodeId) {
    return;
  }

  const node = await prisma.outlineNode.findUnique({
    where: { id: outlineNodeId },
    select: { title: true, content: true }
  });

  if (!node) {
    return;
  }

  await prisma.outlineVersion.create({
    data: {
      outlineNodeId,
      title,
      content: node.content,
      source: "copied"
    }
  });

  revalidatePath("/outlines");
  redirect(`/outlines?selected=${outlineNodeId}`);
}

export async function setCurrentOutlineVersion(formData: FormData) {
  const outlineNodeId = readText(formData, "outlineNodeId");
  const versionId = readText(formData, "versionId");

  if (!outlineNodeId || !versionId) {
    return;
  }

  const version = await prisma.outlineVersion.findUnique({
    where: { id: versionId },
    select: { title: true, content: true, outlineNodeId: true }
  });

  if (!version || version.outlineNodeId !== outlineNodeId) {
    return;
  }

  await prisma.outlineNode.update({
    where: { id: outlineNodeId },
    data: {
      content: version.content,
      currentVersionId: versionId
    }
  });

  revalidatePath("/outlines");
  redirect(`/outlines?selected=${outlineNodeId}`);
}

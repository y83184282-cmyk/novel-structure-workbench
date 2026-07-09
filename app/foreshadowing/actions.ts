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

function readOptionalId(formData: FormData, key: string) {
  return readText(formData, key) || null;
}

function readForeshadowingData(formData: FormData) {
  return {
    title: readText(formData, "title"),
    surfaceMeaning: readText(formData, "surfaceMeaning"),
    trueMeaning: readText(formData, "trueMeaning"),
    plantedOutlineNodeId: readOptionalId(formData, "plantedOutlineNodeId"),
    payoffOutlineNodeId: readOptionalId(formData, "payoffOutlineNodeId"),
    status: readText(formData, "status") || "未埋下",
    notes: readText(formData, "notes")
  };
}

async function hasOutlineNode(id: string | null) {
  if (!id) return true;

  const node = await prisma.outlineNode.findFirst({
    where: {
      id,
      projectId: defaultProjectId
    },
    select: { id: true }
  });

  return Boolean(node);
}

export async function createForeshadowing(formData: FormData) {
  const data = readForeshadowingData(formData);

  if (!data.title) {
    redirect("/foreshadowing?error=missing-title");
  }

  await ensureDefaultProject();

  if (
    !(await hasOutlineNode(data.plantedOutlineNodeId)) ||
    !(await hasOutlineNode(data.payoffOutlineNodeId))
  ) {
    return;
  }

  await prisma.foreshadowing.create({
    data: {
      projectId: defaultProjectId,
      ...data
    }
  });

  revalidatePath("/foreshadowing");
  revalidatePath("/outlines");
  redirect("/foreshadowing");
}

export async function updateForeshadowing(formData: FormData) {
  const id = readText(formData, "id");
  const data = readForeshadowingData(formData);

  if (!id || !data.title) {
    redirect("/foreshadowing?error=missing-title");
  }

  if (
    !(await hasOutlineNode(data.plantedOutlineNodeId)) ||
    !(await hasOutlineNode(data.payoffOutlineNodeId))
  ) {
    return;
  }

  await prisma.foreshadowing.update({
    where: { id },
    data
  });

  revalidatePath("/foreshadowing");
  revalidatePath("/outlines");
}

export async function deleteForeshadowing(formData: FormData) {
  const id = readText(formData, "id");

  if (!id) {
    return;
  }

  await prisma.$transaction([
    prisma.relation.deleteMany({
      where: {
        projectId: defaultProjectId,
        targetType: "foreshadowing",
        targetId: id
      }
    }),
    prisma.relation.deleteMany({
      where: {
        projectId: defaultProjectId,
        sourceType: "foreshadowing",
        sourceId: id
      }
    }),
    prisma.foreshadowing.delete({
      where: { id }
    })
  ]);

  revalidatePath("/foreshadowing");
  revalidatePath("/outlines");
}

export async function addForeshadowingCharacterRelation(formData: FormData) {
  const foreshadowingId = readText(formData, "foreshadowingId");
  const characterId = readText(formData, "characterId");

  if (!foreshadowingId || !characterId) {
    return;
  }

  const [foreshadowing, character] = await Promise.all([
    prisma.foreshadowing.findFirst({
      where: {
        id: foreshadowingId,
        projectId: defaultProjectId
      },
      select: { id: true }
    }),
    prisma.character.findFirst({
      where: {
        id: characterId,
        projectId: defaultProjectId
      },
      select: { id: true }
    })
  ]);

  if (!foreshadowing || !character) {
    return;
  }

  const existing = await prisma.relation.findFirst({
    where: {
      projectId: defaultProjectId,
      sourceType: "foreshadowing",
      sourceId: foreshadowingId,
      targetType: "character",
      targetId: characterId
    },
    select: { id: true }
  });

  if (!existing) {
    await prisma.relation.create({
      data: {
        projectId: defaultProjectId,
        sourceType: "foreshadowing",
        sourceId: foreshadowingId,
        targetType: "character",
        targetId: characterId,
        relationType: "related"
      }
    });
  }

  revalidatePath("/foreshadowing");
  redirect("/foreshadowing");
}

export async function removeForeshadowingCharacterRelation(formData: FormData) {
  const id = readText(formData, "id");

  if (!id) {
    return;
  }

  await prisma.relation.delete({
    where: { id }
  });

  revalidatePath("/foreshadowing");
}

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

function readCharacterData(formData: FormData) {
  return {
    name: readText(formData, "name"),
    aliases: readText(formData, "aliases"),
    age: readText(formData, "age"),
    identity: readText(formData, "identity"),
    faction: readText(formData, "faction"),
    appearance: readText(formData, "appearance"),
    personality: readText(formData, "personality"),
    goal: readText(formData, "goal"),
    fear: readText(formData, "fear"),
    secret: readText(formData, "secret"),
    weakness: readText(formData, "weakness"),
    arc: readText(formData, "arc"),
    endingState: readText(formData, "endingState"),
    status: readText(formData, "status") || "未完善",
    notes: readText(formData, "notes")
  };
}

export async function createCharacter(formData: FormData) {
  const data = readCharacterData(formData);

  if (!data.name) {
    redirect("/characters?error=missing-name");
  }

  await ensureDefaultProject();

  await prisma.character.create({
    data: {
      projectId: defaultProjectId,
      ...data
    }
  });

  revalidatePath("/characters");
  revalidatePath("/outlines");
  redirect("/characters");
}

export async function updateCharacter(formData: FormData) {
  const id = readText(formData, "id");
  const data = readCharacterData(formData);

  if (!id || !data.name) {
    redirect("/characters?error=missing-name");
  }

  await prisma.character.update({
    where: { id },
    data
  });

  revalidatePath("/characters");
  revalidatePath("/outlines");
}

export async function deleteCharacter(formData: FormData) {
  const id = readText(formData, "id");

  if (!id) {
    return;
  }

  await prisma.$transaction([
    prisma.relation.deleteMany({
      where: {
        projectId: defaultProjectId,
        targetType: "character",
        targetId: id
      }
    }),
    prisma.relation.deleteMany({
      where: {
        projectId: defaultProjectId,
        sourceType: "character",
        sourceId: id
      }
    }),
    prisma.character.delete({
      where: { id }
    })
  ]);

  revalidatePath("/characters");
  revalidatePath("/outlines");
}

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

export async function createIdea(formData: FormData) {
  const title = readText(formData, "title");
  const content = readText(formData, "content");
  const type = readText(formData, "type") || "其他";
  const status = readText(formData, "status") || "未整理";

  if (!title) {
    redirect("/ideas?error=missing-title");
  }

  await ensureDefaultProject();

  await prisma.idea.create({
    data: {
      projectId: defaultProjectId,
      title,
      content,
      type,
      status
    }
  });

  revalidatePath("/ideas");
  redirect("/ideas");
}

export async function updateIdea(formData: FormData) {
  const id = readText(formData, "id");
  const title = readText(formData, "title");
  const content = readText(formData, "content");
  const type = readText(formData, "type") || "其他";
  const status = readText(formData, "status") || "未整理";

  if (!id || !title) {
    redirect("/ideas?error=missing-title");
  }

  await prisma.idea.update({
    where: { id },
    data: {
      title,
      content,
      type,
      status
    }
  });

  revalidatePath("/ideas");
}

export async function deleteIdea(formData: FormData) {
  const id = readText(formData, "id");

  if (!id) {
    return;
  }

  await prisma.idea.delete({
    where: { id }
  });

  revalidatePath("/ideas");
}


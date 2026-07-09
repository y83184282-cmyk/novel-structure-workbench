process.env.DATABASE_URL ||= "file:./dev.db";

const { PrismaClient } = await import("@prisma/client");

const prisma = new PrismaClient();
const projectId = "default-project";
const marker = `risk-check-${Date.now()}`;

async function main() {
  await prisma.project.upsert({
    where: { id: projectId },
    update: {},
    create: {
      id: projectId,
      name: "Default",
      description: ""
    }
  });

  const node = await prisma.outlineNode.create({
    data: {
      projectId,
      title: marker,
      content: "temporary",
      nodeType: "test",
      status: "temporary"
    }
  });
  const character = await prisma.character.create({
    data: {
      projectId,
      name: marker,
      status: "temporary"
    }
  });
  const hook = await prisma.foreshadowing.create({
    data: {
      projectId,
      title: marker,
      status: "temporary"
    }
  });

  await prisma.relation.createMany({
    data: [
      {
        projectId,
        sourceType: "outlineNode",
        sourceId: node.id,
        targetType: "character",
        targetId: character.id,
        relationType: "test"
      },
      {
        projectId,
        sourceType: "foreshadowing",
        sourceId: hook.id,
        targetType: "outlineNode",
        targetId: node.id,
        relationType: "test"
      }
    ]
  });

  await prisma.$transaction(async (tx) => {
    const existing = await tx.outlineNode.findFirst({
      where: {
        id: node.id,
        projectId
      },
      select: { id: true }
    });

    if (!existing) return;

    await tx.relation.deleteMany({
      where: {
        projectId,
        OR: [
          {
            sourceType: "outlineNode",
            sourceId: node.id
          },
          {
            targetType: "outlineNode",
            targetId: node.id
          }
        ]
      }
    });
    await tx.outlineNode.delete({
      where: { id: node.id }
    });
  });

  const leftoverRelations = await prisma.relation.count({
    where: {
      projectId,
      OR: [
        {
          sourceType: "outlineNode",
          sourceId: node.id
        },
        {
          targetType: "outlineNode",
          targetId: node.id
        }
      ]
    }
  });

  await prisma.relation.deleteMany({
    where: {
      projectId,
      OR: [
        { sourceId: hook.id },
        { targetId: hook.id },
        { sourceId: character.id },
        { targetId: character.id }
      ]
    }
  });
  await prisma.foreshadowing.delete({
    where: { id: hook.id }
  });
  await prisma.character.delete({
    where: { id: character.id }
  });

  console.log(
    JSON.stringify({
      outlineRelationCleanup: leftoverRelations === 0,
      leftoverRelations
    })
  );

  if (leftoverRelations !== 0) {
    process.exitCode = 1;
  }
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}

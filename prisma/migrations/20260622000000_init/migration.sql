-- CreateTable
CREATE TABLE "Project" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Idea" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "projectId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL DEFAULT '',
    "type" TEXT NOT NULL DEFAULT '其他',
    "status" TEXT NOT NULL DEFAULT '未整理',
    "tags" TEXT NOT NULL DEFAULT '[]',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Idea_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "OutlineNode" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "projectId" TEXT NOT NULL,
    "parentId" TEXT,
    "currentVersionId" TEXT,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL DEFAULT '',
    "nodeType" TEXT NOT NULL DEFAULT '其他',
    "status" TEXT NOT NULL DEFAULT '草稿',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "OutlineNode_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "OutlineNode_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "OutlineNode" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "OutlineVersion" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "outlineNodeId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL DEFAULT '',
    "source" TEXT NOT NULL DEFAULT 'manual',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "OutlineVersion_outlineNodeId_fkey" FOREIGN KEY ("outlineNodeId") REFERENCES "OutlineNode" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Character" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "projectId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "aliases" TEXT NOT NULL DEFAULT '',
    "age" TEXT NOT NULL DEFAULT '',
    "identity" TEXT NOT NULL DEFAULT '',
    "faction" TEXT NOT NULL DEFAULT '',
    "appearance" TEXT NOT NULL DEFAULT '',
    "personality" TEXT NOT NULL DEFAULT '',
    "goal" TEXT NOT NULL DEFAULT '',
    "fear" TEXT NOT NULL DEFAULT '',
    "secret" TEXT NOT NULL DEFAULT '',
    "weakness" TEXT NOT NULL DEFAULT '',
    "arc" TEXT NOT NULL DEFAULT '',
    "endingState" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT '未完善',
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Character_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Foreshadowing" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "projectId" TEXT NOT NULL,
    "plantedOutlineNodeId" TEXT,
    "payoffOutlineNodeId" TEXT,
    "title" TEXT NOT NULL,
    "surfaceMeaning" TEXT NOT NULL DEFAULT '',
    "trueMeaning" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT '未埋下',
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Foreshadowing_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Foreshadowing_plantedOutlineNodeId_fkey" FOREIGN KEY ("plantedOutlineNodeId") REFERENCES "OutlineNode" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Foreshadowing_payoffOutlineNodeId_fkey" FOREIGN KEY ("payoffOutlineNodeId") REFERENCES "OutlineNode" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Relation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "projectId" TEXT NOT NULL,
    "sourceType" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "targetType" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "relationType" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Relation_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "Idea_projectId_idx" ON "Idea"("projectId");

-- CreateIndex
CREATE INDEX "Idea_type_idx" ON "Idea"("type");

-- CreateIndex
CREATE INDEX "Idea_status_idx" ON "Idea"("status");

-- CreateIndex
CREATE INDEX "OutlineNode_projectId_idx" ON "OutlineNode"("projectId");

-- CreateIndex
CREATE INDEX "OutlineNode_parentId_idx" ON "OutlineNode"("parentId");

-- CreateIndex
CREATE INDEX "OutlineNode_nodeType_idx" ON "OutlineNode"("nodeType");

-- CreateIndex
CREATE INDEX "OutlineNode_status_idx" ON "OutlineNode"("status");

-- CreateIndex
CREATE INDEX "OutlineVersion_outlineNodeId_idx" ON "OutlineVersion"("outlineNodeId");

-- CreateIndex
CREATE INDEX "OutlineVersion_source_idx" ON "OutlineVersion"("source");

-- CreateIndex
CREATE INDEX "Character_projectId_idx" ON "Character"("projectId");

-- CreateIndex
CREATE INDEX "Character_status_idx" ON "Character"("status");

-- CreateIndex
CREATE INDEX "Foreshadowing_projectId_idx" ON "Foreshadowing"("projectId");

-- CreateIndex
CREATE INDEX "Foreshadowing_plantedOutlineNodeId_idx" ON "Foreshadowing"("plantedOutlineNodeId");

-- CreateIndex
CREATE INDEX "Foreshadowing_payoffOutlineNodeId_idx" ON "Foreshadowing"("payoffOutlineNodeId");

-- CreateIndex
CREATE INDEX "Foreshadowing_status_idx" ON "Foreshadowing"("status");

-- CreateIndex
CREATE INDEX "Relation_projectId_idx" ON "Relation"("projectId");

-- CreateIndex
CREATE INDEX "Relation_sourceType_sourceId_idx" ON "Relation"("sourceType", "sourceId");

-- CreateIndex
CREATE INDEX "Relation_targetType_targetId_idx" ON "Relation"("targetType", "targetId");


export const backupSchema = "novel-structure-workbench";
export const backupVersion = 1;
export const defaultProjectId = "default-project";

export type ProjectBackup = {
  schema: typeof backupSchema;
  version: typeof backupVersion;
  exportedAt: string;
  project: {
    name: string;
    description: string;
    createdAt: string;
    updatedAt: string;
  };
  ideas: Array<{
    id: string;
    title: string;
    content: string;
    type: string;
    status: string;
    tags: string;
    createdAt: string;
    updatedAt: string;
  }>;
  outlineNodes: Array<{
    id: string;
    parentId: string | null;
    currentVersionId: string | null;
    title: string;
    content: string;
    nodeType: string;
    status: string;
    sortOrder: number;
    createdAt: string;
    updatedAt: string;
  }>;
  outlineVersions: Array<{
    id: string;
    outlineNodeId: string;
    title: string;
    content: string;
    source: string;
    createdAt: string;
    updatedAt: string;
  }>;
  characters: Array<{
    id: string;
    name: string;
    aliases: string;
    age: string;
    identity: string;
    faction: string;
    appearance: string;
    personality: string;
    goal: string;
    fear: string;
    secret: string;
    weakness: string;
    arc: string;
    endingState: string;
    status: string;
    notes: string;
    createdAt: string;
    updatedAt: string;
  }>;
  foreshadowings: Array<{
    id: string;
    plantedOutlineNodeId: string | null;
    payoffOutlineNodeId: string | null;
    title: string;
    surfaceMeaning: string;
    trueMeaning: string;
    status: string;
    notes: string;
    createdAt: string;
    updatedAt: string;
  }>;
  relations: Array<{
    id: string;
    sourceType: string;
    sourceId: string;
    targetType: string;
    targetId: string;
    relationType: string;
    createdAt: string;
  }>;
};

export function parseProjectBackup(value: unknown): ProjectBackup {
  const root = readRecord(value, "备份文件");

  if (root.schema !== backupSchema || root.version !== backupVersion) {
    throw new Error("备份文件版本不受支持。");
  }

  const project = readRecord(root.project, "项目信息");
  const ideas = readArray(root.ideas, "灵感");
  const outlineNodes = readArray(root.outlineNodes, "大纲节点");
  const outlineVersions = readArray(root.outlineVersions, "大纲版本");
  const characters = readArray(root.characters, "角色");
  const foreshadowings = readArray(root.foreshadowings, "伏笔");
  const relations = readArray(root.relations, "关联关系");

  enforceCount(ideas, 10000, "灵感");
  enforceCount(outlineNodes, 10000, "大纲节点");
  enforceCount(outlineVersions, 30000, "大纲版本");
  enforceCount(characters, 5000, "角色");
  enforceCount(foreshadowings, 10000, "伏笔");
  enforceCount(relations, 30000, "关联关系");

  const backup: ProjectBackup = {
    schema: backupSchema,
    version: backupVersion,
    exportedAt: readDate(root.exportedAt, "导出时间").toISOString(),
    project: {
      name: readText(project.name, "项目名称", 200),
      description: readOptionalText(project.description, "项目描述", 5000),
      createdAt: readDate(project.createdAt, "项目创建时间").toISOString(),
      updatedAt: readDate(project.updatedAt, "项目更新时间").toISOString()
    },
    ideas: ideas.map((item, index) => {
      const record = readRecord(item, `灵感 ${index + 1}`);
      return {
        id: readId(record.id, `灵感 ${index + 1} ID`),
        title: readText(record.title, `灵感 ${index + 1} 标题`, 500),
        content: readOptionalText(record.content, `灵感 ${index + 1} 内容`, 50000),
        type: readOptionalText(record.type, `灵感 ${index + 1} 类型`, 100),
        status: readOptionalText(record.status, `灵感 ${index + 1} 状态`, 100),
        tags: readOptionalText(record.tags, `灵感 ${index + 1} 标签`, 5000),
        createdAt: readDate(record.createdAt, `灵感 ${index + 1} 创建时间`).toISOString(),
        updatedAt: readDate(record.updatedAt, `灵感 ${index + 1} 更新时间`).toISOString()
      };
    }),
    outlineNodes: outlineNodes.map((item, index) => {
      const record = readRecord(item, `大纲节点 ${index + 1}`);
      return {
        id: readId(record.id, `大纲节点 ${index + 1} ID`),
        parentId: readNullableId(record.parentId, `大纲节点 ${index + 1} 父节点`),
        currentVersionId: readNullableId(
          record.currentVersionId,
          `大纲节点 ${index + 1} 当前版本`
        ),
        title: readText(record.title, `大纲节点 ${index + 1} 标题`, 500),
        content: readOptionalText(record.content, `大纲节点 ${index + 1} 内容`, 100000),
        nodeType: readOptionalText(record.nodeType, `大纲节点 ${index + 1} 类型`, 100),
        status: readOptionalText(record.status, `大纲节点 ${index + 1} 状态`, 100),
        sortOrder: readInteger(record.sortOrder, `大纲节点 ${index + 1} 排序`),
        createdAt: readDate(record.createdAt, `大纲节点 ${index + 1} 创建时间`).toISOString(),
        updatedAt: readDate(record.updatedAt, `大纲节点 ${index + 1} 更新时间`).toISOString()
      };
    }),
    outlineVersions: outlineVersions.map((item, index) => {
      const record = readRecord(item, `大纲版本 ${index + 1}`);
      return {
        id: readId(record.id, `大纲版本 ${index + 1} ID`),
        outlineNodeId: readId(record.outlineNodeId, `大纲版本 ${index + 1} 节点 ID`),
        title: readText(record.title, `大纲版本 ${index + 1} 标题`, 500),
        content: readOptionalText(record.content, `大纲版本 ${index + 1} 内容`, 100000),
        source: readOptionalText(record.source, `大纲版本 ${index + 1} 来源`, 100),
        createdAt: readDate(record.createdAt, `大纲版本 ${index + 1} 创建时间`).toISOString(),
        updatedAt: readDate(record.updatedAt, `大纲版本 ${index + 1} 更新时间`).toISOString()
      };
    }),
    characters: characters.map((item, index) => {
      const record = readRecord(item, `角色 ${index + 1}`);
      return {
        id: readId(record.id, `角色 ${index + 1} ID`),
        name: readText(record.name, `角色 ${index + 1} 名称`, 500),
        aliases: readOptionalText(record.aliases, `角色 ${index + 1} 别名`, 2000),
        age: readOptionalText(record.age, `角色 ${index + 1} 年龄`, 100),
        identity: readOptionalText(record.identity, `角色 ${index + 1} 身份`, 5000),
        faction: readOptionalText(record.faction, `角色 ${index + 1} 阵营`, 1000),
        appearance: readOptionalText(record.appearance, `角色 ${index + 1} 外貌`, 10000),
        personality: readOptionalText(record.personality, `角色 ${index + 1} 性格`, 10000),
        goal: readOptionalText(record.goal, `角色 ${index + 1} 目标`, 10000),
        fear: readOptionalText(record.fear, `角色 ${index + 1} 恐惧`, 10000),
        secret: readOptionalText(record.secret, `角色 ${index + 1} 秘密`, 10000),
        weakness: readOptionalText(record.weakness, `角色 ${index + 1} 弱点`, 10000),
        arc: readOptionalText(record.arc, `角色 ${index + 1} 成长线`, 20000),
        endingState: readOptionalText(record.endingState, `角色 ${index + 1} 结局`, 10000),
        status: readOptionalText(record.status, `角色 ${index + 1} 状态`, 100),
        notes: readOptionalText(record.notes, `角色 ${index + 1} 备注`, 20000),
        createdAt: readDate(record.createdAt, `角色 ${index + 1} 创建时间`).toISOString(),
        updatedAt: readDate(record.updatedAt, `角色 ${index + 1} 更新时间`).toISOString()
      };
    }),
    foreshadowings: foreshadowings.map((item, index) => {
      const record = readRecord(item, `伏笔 ${index + 1}`);
      return {
        id: readId(record.id, `伏笔 ${index + 1} ID`),
        plantedOutlineNodeId: readNullableId(
          record.plantedOutlineNodeId,
          `伏笔 ${index + 1} 埋下位置`
        ),
        payoffOutlineNodeId: readNullableId(
          record.payoffOutlineNodeId,
          `伏笔 ${index + 1} 回收位置`
        ),
        title: readText(record.title, `伏笔 ${index + 1} 标题`, 500),
        surfaceMeaning: readOptionalText(
          record.surfaceMeaning,
          `伏笔 ${index + 1} 表层含义`,
          20000
        ),
        trueMeaning: readOptionalText(
          record.trueMeaning,
          `伏笔 ${index + 1} 真实含义`,
          20000
        ),
        status: readOptionalText(record.status, `伏笔 ${index + 1} 状态`, 100),
        notes: readOptionalText(record.notes, `伏笔 ${index + 1} 备注`, 20000),
        createdAt: readDate(record.createdAt, `伏笔 ${index + 1} 创建时间`).toISOString(),
        updatedAt: readDate(record.updatedAt, `伏笔 ${index + 1} 更新时间`).toISOString()
      };
    }),
    relations: relations.map((item, index) => {
      const record = readRecord(item, `关联关系 ${index + 1}`);
      return {
        id: readId(record.id, `关联关系 ${index + 1} ID`),
        sourceType: readText(record.sourceType, `关联关系 ${index + 1} 来源类型`, 100),
        sourceId: readId(record.sourceId, `关联关系 ${index + 1} 来源 ID`),
        targetType: readText(record.targetType, `关联关系 ${index + 1} 目标类型`, 100),
        targetId: readId(record.targetId, `关联关系 ${index + 1} 目标 ID`),
        relationType: readText(record.relationType, `关联关系 ${index + 1} 关系类型`, 100),
        createdAt: readDate(record.createdAt, `关联关系 ${index + 1} 创建时间`).toISOString()
      };
    })
  };

  validateReferences(backup);
  return backup;
}

function validateReferences(backup: ProjectBackup) {
  assertUniqueIds(backup.ideas, "灵感");
  assertUniqueIds(backup.outlineNodes, "大纲节点");
  assertUniqueIds(backup.outlineVersions, "大纲版本");
  assertUniqueIds(backup.characters, "角色");
  assertUniqueIds(backup.foreshadowings, "伏笔");
  assertUniqueIds(backup.relations, "关联关系");

  const outlineIds = new Set(backup.outlineNodes.map((item) => item.id));
  const versionIds = new Set(backup.outlineVersions.map((item) => item.id));
  const characterIds = new Set(backup.characters.map((item) => item.id));
  const foreshadowingIds = new Set(backup.foreshadowings.map((item) => item.id));
  const versionNodeMap = new Map(
    backup.outlineVersions.map((version) => [version.id, version.outlineNodeId])
  );

  for (const node of backup.outlineNodes) {
    if (node.parentId && !outlineIds.has(node.parentId)) {
      throw new Error(`大纲节点“${node.title}”引用了不存在的父节点。`);
    }
    if (node.parentId === node.id) {
      throw new Error(`大纲节点“${node.title}”不能将自己设为父节点。`);
    }
    if (
      node.currentVersionId &&
      (!versionIds.has(node.currentVersionId) ||
        versionNodeMap.get(node.currentVersionId) !== node.id)
    ) {
      throw new Error(`大纲节点“${node.title}”的当前版本引用无效。`);
    }
  }

  for (const version of backup.outlineVersions) {
    if (!outlineIds.has(version.outlineNodeId)) {
      throw new Error(`大纲版本“${version.title}”引用了不存在的节点。`);
    }
  }

  for (const hook of backup.foreshadowings) {
    if (hook.plantedOutlineNodeId && !outlineIds.has(hook.plantedOutlineNodeId)) {
      throw new Error(`伏笔“${hook.title}”的埋下位置不存在。`);
    }
    if (hook.payoffOutlineNodeId && !outlineIds.has(hook.payoffOutlineNodeId)) {
      throw new Error(`伏笔“${hook.title}”的回收位置不存在。`);
    }
  }

  const entityIds: Record<string, Set<string>> = {
    outlineNode: outlineIds,
    character: characterIds,
    foreshadowing: foreshadowingIds
  };

  for (const relation of backup.relations) {
    if (!entityIds[relation.sourceType]?.has(relation.sourceId)) {
      throw new Error(`关联关系 ${relation.id} 的来源不存在。`);
    }
    if (!entityIds[relation.targetType]?.has(relation.targetId)) {
      throw new Error(`关联关系 ${relation.id} 的目标不存在。`);
    }
  }
}

function assertUniqueIds(items: Array<{ id: string }>, label: string) {
  const ids = new Set<string>();

  for (const item of items) {
    if (ids.has(item.id)) {
      throw new Error(`${label}中存在重复 ID：${item.id}`);
    }
    ids.add(item.id);
  }
}

function readRecord(value: unknown, label: string) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`${label}格式不正确。`);
  }
  return value as Record<string, unknown>;
}

function readArray(value: unknown, label: string) {
  if (!Array.isArray(value)) {
    throw new Error(`${label}列表格式不正确。`);
  }
  return value;
}

function readText(value: unknown, label: string, maxLength: number) {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${label}不能为空。`);
  }
  return value.trim().slice(0, maxLength);
}

function readOptionalText(value: unknown, label: string, maxLength: number) {
  if (value === null || value === undefined) return "";
  if (typeof value !== "string") {
    throw new Error(`${label}格式不正确。`);
  }
  return value.slice(0, maxLength);
}

function readId(value: unknown, label: string) {
  return readText(value, label, 200);
}

function readNullableId(value: unknown, label: string) {
  if (value === null || value === undefined || value === "") return null;
  return readId(value, label);
}

function readInteger(value: unknown, label: string) {
  if (typeof value !== "number" || !Number.isInteger(value)) {
    throw new Error(`${label}必须是整数。`);
  }
  return value;
}

function readDate(value: unknown, label: string) {
  if (typeof value !== "string") {
    throw new Error(`${label}格式不正确。`);
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`${label}不是有效日期。`);
  }
  return date;
}

function enforceCount(items: unknown[], max: number, label: string) {
  if (items.length > max) {
    throw new Error(`${label}数量超过允许上限 ${max}。`);
  }
}

# Architecture

## 项目结构

```text
.
├── app
│   ├── api
│   │   └── outline-split
│   │       └── route.ts
│   ├── characters
│   │   ├── actions.ts
│   │   └── page.tsx
│   ├── foreshadowing
│   │   ├── actions.ts
│   │   └── page.tsx
│   ├── globals.css
│   ├── ideas
│   │   └── page.tsx
│   ├── layout.tsx
│   ├── outlines
│   │   ├── actions.ts
│   │   ├── outline-split-form.tsx
│   │   └── page.tsx
│   ├── page.tsx
│   ├── settings
│   │   └── page.tsx
│   └── versions
│       └── page.tsx
├── components
│   └── layout
│       └── workbench-shell.tsx
├── lib
│   └── db
│       └── prisma.ts
├── memory-bank
│   ├── architecture.md
│   ├── implementation-plan.md
│   ├── product-requirements-document.md
│   ├── progress.md
│   └── tech-stack.md
├── next.config.ts
├── package-lock.json
├── package.json
├── postcss.config.mjs
├── prisma
│   ├── migrations
│   │   ├── 20260622000000_init
│   │   │   └── migration.sql
│   │   └── migration_lock.toml
│   ├── schema.prisma
│   └── seed.mjs
├── tailwind.config.ts
└── tsconfig.json
```

## 当前模块

### `app/layout.tsx`

定义应用根布局和页面 metadata。

### `app/page.tsx`

根路径页面，当前直接重定向到 `/ideas`。

### `components/layout/workbench-shell.tsx`

共享工作台布局组件。包含三栏结构：

- 左侧项目导航。
- 中间主工作区。
- 右侧关联信息面板。

该组件负责高亮当前路由，并提供顶部搜索框和 AI 拆分入口。AI 拆分入口默认跳转到 `/outlines?split=1`。

### `app/ideas/page.tsx`

灵感箱页面。当前从 SQLite 读取真实灵感数据，并支持：

- 关键词搜索。
- 类型筛选。
- 状态筛选。
- 空结果提示。
- 右侧数据统计。
- 新建灵感表单。
- 内联编辑灵感。
- 删除灵感。

该页面被标记为动态服务端页面，避免在构建阶段固化数据库查询结果。

### `app/ideas/actions.ts`

灵感箱 server actions。当前包含：

- `createIdea`
- `updateIdea`
- `deleteIdea`

这些动作直接通过 Prisma 写入 SQLite，并在写入后重新验证 `/ideas` 路径。

### `app/outlines/page.tsx`

大纲工作台页面。当前从 SQLite 读取真实大纲节点，并在服务端组装父子树。

当前支持：

- 展示父子层级。
- 使用 `details`/`summary` 展开和折叠节点。
- 点击节点后通过 `selected` 查询参数选中。
- 新建根节点。
- 在任意节点下新建子节点。
- 编辑选中节点的标题、内容、节点类型和状态。
- 删除选中节点。
- 右侧展示节点数量和根节点数量。
- 右侧展示选中节点关联的角色和伏笔。
- 右侧支持添加和移除角色/伏笔关联。
- 选中节点详情下方展示版本列表。
- 新建大纲版本。
- 复制当前节点内容为版本。
- 设置某个版本为当前采用版本。
- 当 URL 包含 `split=1` 时展示大纲自动拆分输入界面。

版本左右对比已在 `/versions` 页面实现。

### `app/outlines/outline-split-form.tsx`

大纲拆分输入组件。当前是客户端交互组件，支持：

- 输入一段粗略大纲。
- 显示费用和隐私提示。
- 点击请求拆分后进入加载状态。
- 未配置 `LLM_API_KEY` 时显示明确提示。
- 调用 `/api/outline-split` 后显示结构化返回结果，用于 Step 19 手动验收。

当前只做 API 调用和结果展示，不写入数据库；Step 20 预览确认流程需等用户验收后继续。

### `app/api/outline-split/route.ts`

大纲拆分 API Route。当前支持：

- 校验输入文本。
- 读取 `LLM_PROVIDER`、`LLM_BASE_URL`、`LLM_MODEL`、`LLM_API_KEY`。
- 调用 OpenAI-compatible `/chat/completions` 接口。
- 要求模型返回 JSON。
- 校验并归一化为背景设定、主线目标、关键事件、人物关系、冲突、伏笔、章节建议。
- API Key 缺失、模型服务错误、JSON 格式错误时返回可读错误。

当前默认配置面向 DeepSeek API，也可以通过环境变量切换到其他兼容服务。

### `app/outlines/actions.ts`

大纲工作台 server actions。当前包含：

- `createOutlineNode`
- `updateOutlineNode`
- `deleteOutlineNode`
- `addOutlineRelation`
- `removeOutlineRelation`
- `createOutlineVersion`
- `copyCurrentOutlineToVersion`
- `setCurrentOutlineVersion`

`createOutlineNode` 根据 `parentId` 决定创建根节点或子节点，并按同级节点数量设置 `sortOrder`。

`updateOutlineNode` 更新选中节点的标题、内容、节点类型和状态。

`deleteOutlineNode` 删除选中节点，并依赖 Prisma relation 的 `onDelete: SetNull` 处理其子节点。

`addOutlineRelation` 使用 `Relation` 表将大纲节点关联到角色或伏笔，避免重复添加同一目标。

`removeOutlineRelation` 删除指定关联关系。

`createOutlineVersion` 为选中大纲节点创建手写版本。

`copyCurrentOutlineToVersion` 将当前节点内容复制为一个新版本。

`setCurrentOutlineVersion` 将版本内容写回节点内容，并更新 `currentVersionId`。

### `app/characters/page.tsx`

角色资料库页面。当前从 SQLite 读取真实角色数据，并支持：

- 关键词搜索姓名、别名、身份、阵营、性格、目标、恐惧、秘密、弱点、人物弧光和备注。
- 按角色状态筛选。
- 新建角色。
- 编辑角色基础信息、目标、恐惧、秘密、弱点、人物弧光和备注。
- 删除角色，并清理关联关系。
- 展示角色卡片，包括身份、目标、秘密、性格、状态和已关联的大纲节点入口。
- 右侧展示角色总数、当前显示数量和状态统计。

该页面被标记为动态服务端页面，避免在构建阶段固化数据库查询结果。

### `app/characters/actions.ts`

角色资料库 server actions。当前包含：

- `createCharacter`
- `updateCharacter`
- `deleteCharacter`

这些动作直接通过 Prisma 写入 SQLite，并在写入后重新验证 `/characters` 和 `/outlines` 路径。

### `app/foreshadowing/page.tsx`

伏笔记录页面。当前从 SQLite 读取真实伏笔数据，并支持：

- 六列状态看板：未埋下、已埋下、待回收、已回收、需要修复、废弃。
- 按状态筛选。
- 新建伏笔。
- 编辑表面含义、真实含义、埋下位置、回收位置、状态和备注。
- 删除伏笔，并清理关联关系。
- 将伏笔关联到角色。
- 显示信息缺口提醒。
- 右侧展示伏笔总数、当前显示数量、提醒数量和状态统计。

该页面被标记为动态服务端页面，避免在构建阶段固化数据库查询结果。

### `app/foreshadowing/actions.ts`

伏笔记录 server actions。当前包含：

- `createForeshadowing`
- `updateForeshadowing`
- `deleteForeshadowing`
- `addForeshadowingCharacterRelation`
- `removeForeshadowingCharacterRelation`

这些动作直接通过 Prisma 写入 SQLite，并在写入后重新验证 `/foreshadowing` 和 `/outlines` 路径。

### `app/settings/page.tsx`

设置页面。当前展示项目名称和 AI 接入占位项。

### `app/globals.css`

定义 Tailwind 入口和全局基础样式。

### `memory-bank`

保存产品文档、技术方案、实施计划、进度记录和架构记录。

### `prisma/schema.prisma`

定义 SQLite 数据模型。当前核心模型包括：

- Project
- Idea
- OutlineNode
- OutlineVersion
- Character
- Foreshadowing
- Relation

### `prisma/migrations/20260622000000_init/migration.sql`

初始建表 SQL。当前环境中 `prisma migrate dev` 在 schema engine 阶段失败，因此初始迁移通过 `prisma migrate diff` 生成 SQL，再用 `prisma db execute` 应用。

### `prisma/seed.mjs`

创建默认项目和示例灵感，用于开发阶段验证数据库可读写。

示例灵感使用固定 ID upsert，可重复执行。seed 会清理旧版同标题示例数据，避免早期无固定 ID 的重复记录残留。

同时创建 6 个固定 ID 的大纲节点示例，覆盖卷、事件、章节和转折层级。

当前 seed 已替换为《同名者日记》项目数据：

- 项目名：同名者日记。
- 29 个大纲节点，覆盖核心定位、开篇大纲、第一次灵异事件、世界观、成长线、卷纲和主线悬念。
- 8 个角色，包括陈让、A、本世界陈让、公司负责人和同事团。
- 5 条伏笔，包括同名同貌同龄、日记本、提前盖章、A 可能早知道、旧工牌和盘点册。
- 9 条大纲节点关联关系。
- 3 个第一次任务版本，并将结构版设置为当前版本。

### `app/versions/page.tsx`

版本对比页面。当前从 SQLite 读取真实大纲版本，并支持：

- 选择有版本的大纲节点。
- 选择左侧版本。
- 选择右侧版本。
- 左右并排展示版本标题、来源、更新时间和内容。
- 标记当前采用版本。
- 将某个版本设置为当前采用版本。

### `lib/db/prisma.ts`

Prisma Client 单例封装。开发环境复用全局实例，避免 Next.js 热更新时创建过多数据库连接。

### `.gitignore`

忽略依赖、构建产物、本地环境变量和 SQLite 数据库文件。

## 后续架构方向

- 将静态首页拆分为 `components/layout` 和业务组件。
- 增加 `app/ideas`、`app/outlines`、`app/characters`、`app/foreshadowing`、`app/versions`、`app/settings` 页面。
- 增加 SQLite 和 Prisma 数据层。
- 完成拆分结果预览确认和写入大纲树。

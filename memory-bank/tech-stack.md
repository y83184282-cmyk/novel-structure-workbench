# 小说结构工作台 Tech Stack

## 1. 技术目标

本项目优先实现一个本地运行的可视化 Web App。第一版以快速验证产品结构为目标，后续可再封装为桌面软件。

技术选择原则：

- 本地优先，数据默认保存在本机。
- 易于开发可视化界面。
- 易于实现树状大纲、表单、看板和版本对比。
- AI 接入范围清晰，只用于大纲自动拆分。
- 后续可以扩展成桌面应用。

## 2. 推荐技术栈

### 2.1 前端框架

推荐：Next.js + React + TypeScript

原因：

- React 适合构建复杂交互界面。
- Next.js 方便组织页面、接口和本地应用逻辑。
- TypeScript 有助于维护复杂数据结构。
- 后续可以接入 Tauri 或 Electron。

### 2.2 UI

推荐：

- Tailwind CSS
- shadcn/ui
- lucide-react

用途：

- Tailwind CSS 用于快速构建布局和样式。
- shadcn/ui 用于表单、按钮、弹窗、标签页、下拉菜单等基础组件。
- lucide-react 用于导航和操作按钮图标。

### 2.3 数据库

推荐：SQLite

访问方式：

- Prisma ORM，或 Drizzle ORM。

原因：

- SQLite 适合本地优先应用。
- 单文件数据库方便备份和迁移。
- 小说项目、灵感、大纲、角色、伏笔等结构化数据适合关系型数据库。

第一版建议使用 Prisma 的原因：

- 数据模型清晰。
- 迁移工具成熟。
- 开发体验直接。

### 2.4 LLM 接入

推荐：OpenAI-compatible API

用途：

- 只用于大纲自动拆分。
- 当前默认验收服务使用 DeepSeek API。
- 后续可通过环境变量切换到 OpenAI 或其他兼容服务。

调用方式：

- 用户点击自动拆分按钮。
- 前端将当前文本发送到本地 API Route。
- API Route 调用配置的 OpenAI-compatible 模型服务。
- 返回结构化 JSON。
- 前端展示预览。
- 用户确认后写入数据库。

限制原则：

- 不发送整个小说项目。
- 不自动后台调用。
- 不做正文续写。
- 不做常驻聊天助手。
- 不覆盖已有大纲。

### 2.5 桌面化方案

第一版：本地 Web App。

后续：Tauri。

原因：

- Tauri 体积比 Electron 更轻。
- 可以把 Web App 包装成桌面应用。
- 适合本地优先工具。

## 3. 推荐目录结构

```text
.
├── app
│   ├── page.tsx
│   ├── ideas
│   ├── outlines
│   ├── characters
│   ├── foreshadowing
│   └── api
│       └── outline-split
├── components
│   ├── layout
│   ├── ideas
│   ├── outlines
│   ├── characters
│   ├── foreshadowing
│   └── versions
├── lib
│   ├── db
│   ├── ai
│   └── validations
├── prisma
│   └── schema.prisma
├── memory-bank
│   ├── product-requirements-document.md
│   ├── tech-stack.md
│   ├── implementation-plan.md
│   ├── progress.md
│   └── architecture.md
└── README.md
```

## 4. 数据模型建议

### 4.1 Project

小说项目。

字段：

- id
- name
- description
- createdAt
- updatedAt

### 4.2 Idea

灵感。

字段：

- id
- projectId
- title
- content
- type
- status
- tags
- createdAt
- updatedAt

### 4.3 OutlineNode

大纲节点。

字段：

- id
- projectId
- parentId
- title
- content
- nodeType
- status
- sortOrder
- currentVersionId
- createdAt
- updatedAt

### 4.4 OutlineVersion

大纲版本。

字段：

- id
- outlineNodeId
- title
- content
- source
- createdAt
- updatedAt

source 可选值：

- manual
- ai_split
- copied

### 4.5 Character

角色。

字段：

- id
- projectId
- name
- aliases
- age
- identity
- faction
- appearance
- personality
- goal
- fear
- secret
- weakness
- arc
- endingState
- status
- notes
- createdAt
- updatedAt

### 4.6 Foreshadowing

伏笔。

字段：

- id
- projectId
- title
- surfaceMeaning
- trueMeaning
- plantedOutlineNodeId
- payoffOutlineNodeId
- status
- notes
- createdAt
- updatedAt

### 4.7 Relation

通用关联关系。

字段：

- id
- projectId
- sourceType
- sourceId
- targetType
- targetId
- relationType
- createdAt

用途：

- 灵感关联大纲。
- 灵感关联角色。
- 角色关联大纲。
- 角色关联伏笔。
- 伏笔关联大纲。

## 5. AI 输出结构

大纲自动拆分建议要求 AI 返回 JSON。

目标结构：

```json
{
  "background": [
    {
      "title": "父亲旧信",
      "content": "父亲留下的旧信暗示隐藏秘密。"
    }
  ],
  "mainGoals": [
    {
      "title": "调查旧信真相",
      "content": "女主需要理解旧信背后的秘密。"
    }
  ],
  "events": [
    {
      "title": "女主被追杀",
      "content": "敌对势力因旧信开始追杀女主。"
    }
  ],
  "characterRelations": [
    {
      "title": "女主与男主",
      "content": "男主表面帮助女主，实际隐藏敌方身份。"
    }
  ],
  "conflicts": [
    {
      "title": "信任与背叛",
      "content": "女主逐渐信任男主，但男主身份存在风险。"
    }
  ],
  "foreshadowing": [
    {
      "title": "男主身份",
      "content": "男主知道敌方内部信息，暗示其真实身份。"
    }
  ],
  "chapterSuggestions": [
    {
      "title": "发现旧信",
      "content": "女主发现父亲留下的旧信。"
    }
  ]
}
```

## 6. 安全与隐私

- LLM API Key 存放在本地环境变量中。
- 前端不能直接暴露 API Key。
- 只在服务端 API Route 中调用模型服务。
- 默认不上传用户数据。
- 用户点击 AI 拆分前，应明确知道当前文本会发送到 AI 服务。

## 7. 测试策略

第一版测试重点：

- 数据能创建、读取、更新、删除。
- 刷新后数据仍然存在。
- 大纲树父子关系正确。
- 版本不会覆盖原内容。
- 伏笔状态和关联位置正确保存。
- AI 返回结果能被校验。
- AI 结果预览确认后才能写入数据库。

建议测试层级：

- 数据模型测试。
- API Route 测试。
- 组件交互测试。
- 手动端到端测试。

## 8. 环境变量

建议使用：

```text
DATABASE_URL=file:./dev.db
LLM_PROVIDER=deepseek
LLM_BASE_URL=https://api.deepseek.com
LLM_MODEL=deepseek-v4-flash
LLM_API_KEY=
```

## 9. 后续扩展方向

- 桌面版 Tauri。
- Markdown 导出。
- Word 导出。
- 世界观设定库。
- 时间线。
- 人物关系图。
- 伏笔提醒。
- 本地备份。
- 项目导入导出。

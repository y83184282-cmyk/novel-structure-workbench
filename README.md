# 小说结构工作台

小说结构工作台是一个本地优先的小说资料整理工具，适合在长篇小说、无限流、悬疑、恐怖、奇幻、群像等需要大量设定管理的项目中使用。

它的目标不是替作者自动写小说，而是帮助作者把零散灵感、大纲、角色、伏笔、版本和资料关系整理成可维护的结构。AI 只保留在一个轻量功能里：把一段粗略大纲自动拆分成几个写作模块，方便后续继续细化。

## 适合解决的问题

- 灵感很多，但分散在聊天记录、备忘录和文档里，后续很难找。
- 大纲一开始只是长段文字，后面需要拆成章节、事件、设定和人物关系。
- 同一段大纲经常会有多个版本，需要保留旧稿，方便对比和回退。
- 角色、伏笔和章节之间有关联，但普通文档很难维护这种关系。
- 希望项目优先保存在本地，不想把私人小说资料默认上传到第三方服务。

## 当前功能

### 灵感箱

用于保存零散想法，例如：

- 世界观设定
- 角色灵感
- 场景桥段
- 台词
- 冲突点
- 暂时不知道放在哪里的素材

灵感支持标题、正文、类型和状态，后续可以通过全局搜索找回。

### 大纲工作台

大纲以树状结构组织，可以逐层细化：

- 卷
- 章节
- 场景
- 事件
- 世界观模块
- 冲突模块
- 伏笔模块

每个大纲节点可以记录正文、类型、状态，并且可以继续创建子节点。

### AI 大纲拆分

把一段粗略大纲粘贴进去，系统会调用你配置的 OpenAI-compatible API，把内容拆成固定模块：

- 背景设定
- 主线目标
- 关键事件
- 人物关系
- 冲突
- 伏笔
- 章节建议

拆分结果不会自动写入数据库。页面会先展示结果，你可以勾选需要保留的条目，再点击采用。这样可以减少 AI 错误内容污染正式大纲。

### 大纲版本

同一个大纲节点可以保存多个版本，例如：

- 初稿
- AI 拆分稿
- 修改稿
- 废案
- 当前采用版

你可以把当前节点复制成一个版本，也可以把某个旧版本重新设为当前内容。

### 角色管理

角色信息包括：

- 姓名
- 别名
- 年龄
- 身份
- 阵营
- 外貌
- 性格
- 目标
- 恐惧
- 秘密
- 弱点
- 成长线
- 结局状态
- 备注

角色可以和大纲节点建立关联，方便查看某个章节或事件涉及哪些人物。

### 伏笔管理

伏笔信息包括：

- 标题
- 表层含义
- 真实含义
- 状态
- 埋下位置
- 回收位置
- 相关角色
- 备注

伏笔可以关联大纲节点和角色，用来追踪“在哪里埋下、什么时候回收、牵涉谁”。

### 全局搜索

支持跨模块搜索：

- 灵感
- 大纲
- 角色
- 伏笔

适合在资料变多后快速定位某个名字、设定、地点或关键词。

### 项目备份

设置页支持导出和导入 JSON 备份。

导出内容包括：

- 项目信息
- 灵感
- 大纲节点
- 大纲版本
- 角色
- 伏笔
- 关联关系

导出内容不包含 API Key。导入会覆盖当前项目，后端会先校验备份结构和所有关联引用，校验通过后才会替换数据。

## 技术栈

- Next.js App Router
- React
- TypeScript
- Prisma
- SQLite
- Tailwind CSS
- lucide-react
- OpenAI-compatible LLM API

## 本地运行

先安装依赖：

```bash
npm install
```

生成 Prisma Client：

```bash
npm run db:generate
```

初始化数据库：

```bash
npm run db:apply:init
npm run db:seed
```

启动开发服务器：

```bash
npm run dev
```

默认访问：

```text
http://localhost:3000
```

Windows PowerShell 如果拦截 `npm`，可以使用：

```powershell
npm.cmd run dev
```

## 环境变量

复制 `.env.example` 为 `.env`：

```powershell
Copy-Item .env.example .env
```

示例配置：

```env
DATABASE_URL="file:./dev.db"

LLM_PROVIDER="deepseek"
LLM_BASE_URL="https://api.deepseek.com"
LLM_MODEL="deepseek-v4-flash"
LLM_API_KEY=""
```

### LLM 配置说明

本项目使用 OpenAI-compatible 接口格式。只要服务商兼容 `/chat/completions`，通常都可以接入。

常见字段含义：

- `LLM_PROVIDER`：服务商标识，只用于页面展示和记录来源。
- `LLM_BASE_URL`：API 基础地址，例如 `https://api.deepseek.com`。
- `LLM_MODEL`：模型名称，例如 `deepseek-v4-flash`。
- `LLM_API_KEY`：你的 API Key，只保存在本地 `.env`。

如果不填写 `LLM_API_KEY`，网站主体功能仍然可用，只是 AI 大纲拆分不能调用。

## 桌面快捷方式

Windows 本地可以生成一个桌面快捷方式：

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\create-desktop-shortcut.ps1
```

生成后，双击桌面上的“小说结构工作台”会：

1. 进入项目目录。
2. 启动本地 Next.js 开发服务器。
3. 自动打开大纲页面。

注意：快捷方式会打开一个 PowerShell 窗口。这个窗口需要保持打开，关闭窗口后本地网站也会停止。

## 常用命令

类型检查：

```bash
npx tsc --noEmit
```

生产构建：

```bash
npm run build
```

依赖安全检查：

```bash
npm audit --audit-level=moderate
```

风险修复验证：

```bash
node scripts/validate-risk-fixes.mjs
```

## 数据与安全

这个项目默认是本地优先：

- SQLite 数据库保存在本地。
- API Key 只保存在 `.env`。
- 导出的 JSON 备份不包含 API Key。
- `.env`、数据库、构建缓存和 `node_modules` 已加入 `.gitignore`。

不要提交这些文件：

```text
.env
node_modules
.next
prisma/dev.db
tsconfig.tsbuildinfo
```

如果 API Key 曾经出现在截图、聊天记录或错误提交中，建议去服务商后台作废旧 Key，并重新生成一个新的。

## 当前限制

- 当前主要面向单人本地写作使用，没有用户登录和多人协作权限系统。
- 数据库使用 SQLite，适合本地项目，不适合直接作为多人在线生产数据库。
- AI 只用于大纲拆分，不负责全文生成。
- 目前没有完整单元测试体系，主要依赖类型检查、构建和关键脚本验证。

## 后续可扩展方向

- 更强的大纲拖拽排序。
- 大纲版本差异高亮。
- 角色关系图谱。
- 伏笔时间线。
- 多项目管理。
- 小说正文写作区。
- 导出 Markdown / Word。
- 本地模型或更多 LLM 服务商配置。
- 更完整的测试覆盖。

## 项目状态

当前版本已经具备本地 MVP 能力：

- 可以保存和整理小说资料。
- 可以拆分粗略大纲。
- 可以维护角色、伏笔和版本。
- 可以导入导出备份。
- 可以通过桌面快捷方式启动。

如果作为个人写作工具，已经可以开始使用；如果要公开部署给多人使用，还需要补充认证、权限、生产数据库和更严格的安全策略。

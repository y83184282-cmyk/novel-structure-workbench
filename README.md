# 小说结构工作台

一个本地优先的小说资料整理工具，用来管理灵感、大纲、角色、伏笔、版本和资料关联。

## 功能

- 灵感箱：保存零散设定、桥段、台词和临时想法。
- 大纲工作台：按树状结构整理章节、事件、冲突和世界观模块。
- AI 大纲拆分：把一段粗略大纲拆成背景设定、主线目标、关键事件、人物关系、冲突、伏笔和章节建议。
- 版本对比：为同一个大纲节点保存多个版本，方便回退和比较。
- 角色管理：记录角色身份、目标、秘密、弱点、成长线和备注。
- 伏笔管理：记录伏笔的表层含义、真实含义、埋下位置和回收位置。
- 全局搜索：跨灵感、大纲、角色和伏笔查找资料。
- 项目备份：导出和导入 JSON 备份，不包含 API Key。

## 技术栈

- Next.js App Router
- React
- Prisma
- SQLite
- Tailwind CSS
- OpenAI-compatible LLM API

## 本地运行

```bash
npm install
npm run db:generate
npm run db:apply:init
npm run db:seed
npm run dev
```

默认访问：

```text
http://localhost:3000
```

Windows 上如果 PowerShell 拦截 `npm`，可以使用：

```powershell
npm.cmd run dev
```

## 环境变量

复制 `.env.example` 为 `.env`，然后按需填写：

```env
DATABASE_URL="file:./dev.db"
LLM_PROVIDER="deepseek"
LLM_BASE_URL="https://api.deepseek.com"
LLM_MODEL="deepseek-v4-flash"
LLM_API_KEY=""
```

`LLM_API_KEY` 只保存在本地 `.env` 中，不应该提交到 GitHub。

## 桌面快捷方式

Windows 本地可以运行：

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\create-desktop-shortcut.ps1
```

生成的桌面快捷方式会启动本地开发服务器并打开大纲页面。

## 数据备份

在网站设置页可以导出/导入项目 JSON 备份。导入会替换当前项目，后端会先校验备份结构和关联引用，再执行覆盖。

## 安全说明

- `.env`、本地 SQLite 数据库、构建缓存和 `node_modules` 已加入 `.gitignore`。
- 不要把真实 API Key、私人小说资料数据库或临时备份文件提交到公开仓库。
- 如果 API Key 曾经在截图、聊天或提交历史中出现过，建议在服务商后台作废并重新生成。

<h1 align="center">ModelStacker · 堆积人</h1>

<p align="center">记录买过的物品，管理模型制作进度，查阅共享资料。</p>

<p align="center">
  <a href="#功能概览">功能概览</a> ·
  <a href="#快速开始">快速开始</a> ·
  <a href="#项目结构">项目结构</a> ·
  <a href="docs/roadmap.md">开发计划</a>
</p>

---

## 功能概览

从比例模型、工具辅料到日用品和五金，每一笔购入都可以记为一条私人「堆积」。资料库里已有条目时可以关联产品、厂家或店铺，缺少资料时也可以直接填写名称并保存。

| 功能 | 当前进度 |
| --- | --- |
| **我的堆积** | 支持新增、编辑、删除和连续录入，可按品类、状态、渠道及购买日期筛选。 |
| **资料提交与审核** | 用户可提交厂家或产品资料并查询进度，管理员可审核并归入资料库。 |
| **共享资料库** | 产品与厂家列表已有原型，正式列表查询、详情和补库流程按计划推进。 |
| **价格与制作记录** | 历史价格、花销统计、烂尾记录和 Excel 导入列在开发计划中。 |

功能范围和验收口径见[产品需求](docs/requirements.md)，各模块的实现状态见[开发计划](docs/roadmap.md)。

## 快速开始

使用 **Node.js 24 LTS** 和 [package.json](package.json) 指定的 pnpm 版本。以下命令在仓库根目录的 PowerShell 中执行。

### 1. 安装依赖并配置环境

```powershell
pnpm install --frozen-lockfile
if (-not (Test-Path apps/server/.env)) {
  Copy-Item apps/server/.env.example apps/server/.env
}
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

把最后一条命令生成的随机密钥填入 `apps/server/.env` 的 `JWT_SECRET`。

### 2. 构建共享包并初始化数据库

```powershell
pnpm --filter @model-stacker/data build
pnpm --filter @model-stacker/components build
pnpm --filter @model-stacker/server prisma:push
pnpm --filter @model-stacker/server build
```

`prisma:push` 根据 [Prisma schema](apps/server/prisma/schema.prisma) 同步 SQLite 并生成 Prisma Client。示例配置使用 `apps/server/prisma/dev.db`。

### 3. 创建登录账号

每次运行账号命令前，通过当前终端的环境变量 `MODEL_STACKER_ACCOUNT_PASSWORD` 提供该账号的密码，长度为 12～256 个字符。创建后可执行 `Remove-Item Env:MODEL_STACKER_ACCOUNT_PASSWORD` 清除变量。

| 账号用途 | 命令 |
| --- | --- |
| 用户端 | `pnpm --filter @model-stacker/server user:create stacker 堆积人` |
| 管理后台 | `pnpm --filter @model-stacker/server user:create reviewer 审核员 --admin` |

<details>
<summary>为已有用户绑定登录凭证</summary>

使用下面的命令绑定已有用户的 ID，保留该用户的记录与权限。将 `42` 替换为实际 ID。

```powershell
pnpm --filter @model-stacker/server user:create stacker --user-id=42
```

</details>

### 4. 启动应用

在三个终端中分别运行以下命令。

| 应用 | 命令 | 默认入口 |
| --- | --- | --- |
| 堆积人前端 | `pnpm dev:web` | [localhost:5173](http://localhost:5173) |
| 管理后台 | `pnpm dev:admin` | [localhost:5174](http://localhost:5174) |
| 服务端 | `pnpm dev:server` | [健康检查](http://localhost:3000/api/health) |

两个前端通过 Vite 将 `/api` 转发到本地 3000 端口。调整服务端口时，同步修改两个前端的 Vite 代理配置。

## 项目结构

| 工作区 | 职责 | 技术 |
| --- | --- | --- |
| [`apps/web`](apps/web/) | 面向桌面和移动浏览器的堆积人前端 | Vue 3、Vite、Vue Router、Pinia、Element Plus |
| [`apps/admin`](apps/admin/) | 资料维护与审核后台 | Vue 3、Vite、Vue Router、Pinia、Element Plus |
| [`apps/server`](apps/server/) | REST API、鉴权和数据访问 | NestJS、Prisma、SQLite |
| [`packages/data`](packages/data/) | 共享类型、枚举和中文显示表 | TypeScript |
| [`packages/components`](packages/components/) | 共享表单字段、详情组件和展示配置 | Vue 3、Vite library mode |

### 常用命令

| 命令 | 用途 |
| --- | --- |
| `pnpm build` | 按工作区依赖顺序构建 |
| `pnpm typecheck` | 检查工作区类型，首次执行前先生成共享包产物和 Prisma Client |
| `pnpm db:generate` | 单独生成 Prisma Client |
| `pnpm --filter @model-stacker/server prisma:push` | 修改 schema 后同步本地 SQLite |
| `pnpm db:studio` | 打开 Prisma Studio 查看本地数据 |

### 项目文档

- [产品需求](docs/requirements.md) · 业务规则、用户流程和验收标准
- [开发计划](docs/roadmap.md) · 实现现状、交付顺序和待定事项
- [开发约定](AGENTS.md) · 数据库工作流、共享类型和编码规范

<details>
<summary>历史记录</summary>

[描述.txt](描述.txt) 保存项目初始化时的目标，[修改.txt](修改.txt) 保存历次调整讨论。

</details>

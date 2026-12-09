# ModelStacker · 堆积人

ModelStacker 用于记录已购买的物品、管理模型制作进度、统计个人花销，以及查询共享资料库中的产品资料和历史价格。堆积可记录模型、工具辅料、日用品和五金等物品。选择资料库条目和直接录入名称都属于正常的记账方式。

- [需求与验收标准](docs/requirements.md)
- [实现现状与开发计划](docs/roadmap.md)
- [仓库开发约定](AGENTS.md)

## 工作区

| 路径 | 职责 | 技术 |
| --- | --- | --- |
| `apps/web` | 堆积人用户端，支持桌面和移动浏览器 | Vue 3、Vite、Vue Router、Pinia、Element Plus |
| `apps/admin` | 资料维护与审核后台 | Vue 3、Vite、Vue Router、Element Plus |
| `apps/server` | REST API、鉴权和数据访问 | NestJS、Prisma、SQLite |
| `packages/data` | 共享类型、枚举和中文显示表 | TypeScript |
| `packages/components` | 共享表单字段、详情组件和展示配置 | Vue 3、Vite library mode |

## 本地启动

使用 Node.js 24 LTS 和根目录 `package.json` 指定的 pnpm 版本。先在仓库根目录安装依赖，再准备服务端的本地环境文件。

```powershell
pnpm install --frozen-lockfile
if (-not (Test-Path apps/server/.env)) {
  Copy-Item apps/server/.env.example apps/server/.env
}
pnpm --filter @model-stacker/data build
pnpm --filter @model-stacker/components build
pnpm --filter @model-stacker/server prisma:push
```

`prisma:push` 按 [Prisma schema](apps/server/prisma/schema.prisma) 同步 SQLite，并生成 Prisma Client。示例配置默认使用 `apps/server/prisma/dev.db`。项目当前采用 schema 直推工作流。

在三个终端中分别执行下列命令。

| 命令 | 默认地址 |
| --- | --- |
| `pnpm dev:server` | [服务端健康检查](http://localhost:3000/api/health) |
| `pnpm dev:web` | [堆积人前端](http://localhost:5173) |
| `pnpm dev:admin` | [管理后台](http://localhost:5174) |

两个前端的 Vite 开发代理将 `/api` 转发到本地 3000 端口。调整服务端口时，同步更新两个 Vite 配置中的代理地址。用户端当前使用模拟登录与用户资料，受保护的服务端接口需要服务端签发的 JWT。完整登录联调以开发计划的第一阶段为准。

## 常用命令

| 命令 | 用途 |
| --- | --- |
| `pnpm build` | 按工作区依赖顺序构建 |
| `pnpm typecheck` | 检查工作区类型，首次执行前先生成共享包产物和 Prisma Client |
| `pnpm db:generate` | 单独生成 Prisma Client |
| `pnpm --filter @model-stacker/server prisma:push` | 修改 schema 后同步本地库 |
| `pnpm db:studio` | 打开 Prisma Studio 查看本地数据 |

## 历史记录

[描述.txt](描述.txt) 保存项目初始化时的目标，[修改.txt](修改.txt) 保存历次调整讨论。当前业务口径和后续优先级以本页关联的需求与计划为准。

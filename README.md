<p align="center">
  <img src="docs/assets/modelstacker-mark.svg" width="152" height="152" alt="ModelStacker 标识，三盒叠放的物品">
</p>

<h1 align="center">ModelStacker · 堆积人</h1>

<p align="center">
  <a href="#运行应用"><img alt="平台 · 桌面与移动浏览器" src="https://img.shields.io/badge/Platform-Desktop%20%7C%20Mobile%20Web-347E74?style=flat"></a>
  <a href="#项目结构"><img alt="语言 · TypeScript" src="https://img.shields.io/badge/Language-TypeScript-3178C6?style=flat&amp;logo=typescript&amp;logoColor=white"></a>
  <a href="pnpm-workspace.yaml"><img alt="架构 · pnpm Monorepo" src="https://img.shields.io/badge/Architecture-pnpm%20Monorepo-CB8C10?style=flat&amp;logo=pnpm&amp;logoColor=white"></a>
</p>

<p align="center">
  <a href="#项目结构"><img alt="前端 · Vue 3" src="https://img.shields.io/badge/Frontend-Vue%203-42B883?style=flat&amp;logo=vuedotjs&amp;logoColor=white"></a>
  <a href="#项目结构"><img alt="后端 · NestJS" src="https://img.shields.io/badge/Backend-NestJS-E0234E?style=flat&amp;logo=nestjs&amp;logoColor=white"></a>
  <a href="#项目结构"><img alt="数据库 · SQLite" src="https://img.shields.io/badge/Database-SQLite-357799?style=flat&amp;logo=sqlite&amp;logoColor=white"></a>
</p>

<p align="center">
  <a href="https://github.com/FarthestDistance/ht-model-stacker/stargazers"><img alt="GitHub Stars · 查看项目星标" src="https://img.shields.io/badge/GitHub-Stars-24292F?style=flat&amp;logo=github"></a>
  <a href="package.json"><img alt="项目版本 · 0.1.0" src="https://img.shields.io/badge/Version-0.1.0-D97735?style=flat"></a>
  <a href="docs/roadmap.md"><img alt="项目状态 · 开发中" src="https://img.shields.io/badge/Status-In%20development-A56428?style=flat"></a>
  <a href="#从源码启动"><img alt="安装方式 · 从源码运行" src="https://img.shields.io/badge/Install-From%20source-526A78?style=flat"></a>
</p>

<p align="center">
  ModelStacker 是一个管理已购入物品的 Web 应用，适合记录比例模型、工具辅料、日用品和五金。<br>
  每条堆积仅对本人可见。可以关联共享资料库里的产品、厂家和店铺，也可以直接填写名称。
</p>

<p align="center">
  <a href="#功能概览">功能概览</a> ·
  <a href="#运行应用">运行应用</a> ·
  <a href="#从源码启动">从源码启动</a> ·
  <a href="#docker-部署">Docker 部署</a> ·
  <a href="docs/roadmap.md">开发计划</a>
</p>

---

## 功能概览

- **我的堆积** · 新增、编辑、删除和连续录入，按品类、状态、渠道及购买日期筛选。
- **资料库** · 搜索、筛选和分页浏览已审核的产品与厂家，查看产品规格、说明书、照片和竞品。
- **资料提交** · 提交厂家或产品资料，查看审核结果。
- **管理后台** · 管理员可维护厂家资料并审核用户提交。

> [!NOTE]
> 补库流程、价格历史、花销统计、制作记录和 Excel 导入见[开发计划](docs/roadmap.md)。

## 运行应用

完成[源码初始化](#从源码启动)后，在三个终端中分别启动服务端、用户端和管理后台。

| 应用 | 命令 | 默认入口 |
| --- | --- | --- |
| 服务端 | `pnpm dev:server` | [健康检查](http://localhost:3000/api/health) |
| 堆积人前端 | `pnpm dev:web` | [localhost:5173](http://localhost:5173) |
| 管理后台 | `pnpm dev:admin` | [localhost:5174](http://localhost:5174) |

两个前端通过 Vite 将 `/api` 转发到本地 3000 端口。调整服务端口时，同步修改两个前端的 Vite 代理配置。

## 从源码启动

使用 **Node.js 24 LTS** 和 [package.json](package.json) 指定的 pnpm 版本。以下示例使用 PowerShell。

### 1. 获取源码并安装依赖

```powershell
git clone --branch destination_dev https://github.com/FarthestDistance/ht-model-stacker.git
cd ht-model-stacker
pnpm install --frozen-lockfile
```

### 2. 配置环境并初始化数据库

```powershell
if (-not (Test-Path apps/server/.env)) {
  Copy-Item apps/server/.env.example apps/server/.env
}
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

把最后一条命令生成的随机密钥填入 `apps/server/.env` 的 `JWT_SECRET`。

随后构建共享包、同步 SQLite 并构建服务端。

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

账号创建完成后，按[运行应用](#运行应用)中的命令启动各服务。

## Docker 部署

使用支持 Linux 容器的 Docker 和 Compose，在仓库根目录运行以下 PowerShell 命令。Linux 终端可用 `cp -n .env.example .env` 初始化配置。

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
docker run --rm node:24-bookworm-slim node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

把生成的密钥填入根目录 `.env` 的 `JWT_SECRET`，然后构建并启动服务。

```powershell
docker compose up --build --wait
```

默认入口为[用户端](http://127.0.0.1:8080)、[管理后台](http://127.0.0.1:8081)和 [API 健康检查](http://127.0.0.1:8080/api/health)。两个前端都通过同源 `/api` 访问服务端。`.env` 可调整宿主机端口和监听地址。对外部署时，可在宿主机通过 HTTPS 反向代理提供访问。[Compose 配置](compose.yaml) · [环境变量示例](.env.example)

首次部署可在容器内创建管理员账号。下面使用 PowerShell 7 隐藏密码输入。创建普通账号时，换用不同的账号名和密码，并省略 `--admin`。

```powershell
$env:MODEL_STACKER_ACCOUNT_PASSWORD = Read-Host -MaskInput "设置 12～256 字符的账号密码"
try {
  docker compose exec -e MODEL_STACKER_ACCOUNT_PASSWORD server node dist/auth/provision-user.js reviewer 审核员 --admin
} finally {
  Remove-Item Env:MODEL_STACKER_ACCOUNT_PASSWORD
}
```

服务端启动时按 Prisma schema 初始化或同步 SQLite，数据保存在 `sqlite-data` 命名卷。`docker compose down` 停止应用并保留数据，`docker compose down -v` 会删除数据卷。升级前备份 SQLite。若 Prisma 检测到数据丢失风险，启动会中止，可用 `docker compose logs server` 查看原因。[Docker 数据卷](https://docs.docker.com/engine/storage/volumes/)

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
- [开发参考](docs/development.md) · 产品分类示例、子树查询与部署备忘
- [开发约定](AGENTS.md) · 数据库工作流、共享类型和编码规范

<details>
<summary>历史记录</summary>

[描述.txt](描述.txt) 保存项目初始化时的目标，[修改.txt](修改.txt) 保存历次调整讨论。

</details>

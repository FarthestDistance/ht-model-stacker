# ModelStacker 项目进度记录

- **更新日期**：2026-12-09
- **记录口径**：以当前工作区代码为准（含未提交改动）；静态代码核对 + 全仓库类型检查，未做运行态端到端测试。
- **状态定义**：
  - **已开发**：主链路可用，有真实接口 / 数据支撑（允许少量边缘待完善）。
  - **部分开发**：已有页面、接口或数据结构，但依赖 mock、只覆盖搜索 / 只读，或关键字段未接通。
  - **未开发**：仅有目录、类型、表结构或占位文案，尚无可用业务功能。
- **验证结果**：`pnpm -r typecheck` 通过（6 个 workspace project，2026-12-09）。

---

## 1. 总体进度总览

| 模块 | 已开发 | 未开发 / 待完善 | 当前状态 | 主要证据 |
| --- | --- | --- | --- | --- |
| `apps/web` 堆积人前端 | 路由与布局、PC/移动端导航、亮暗主题、请求封装、堆积 CRUD、我的提交列表与提交表单；实际调用的 12 个后端端点全部与服务端对齐 | 登录与用户资料仍为 mock；资料库列表为本地示例数据；统计、模法、文章、价格、烂尾、产品分类、店铺管理、资料补充申请、404 页面、退出登录未开发 | **部分开发** | `apps/web/src/router/index.ts`、`apps/web/src/api/`、`apps/web/src/views/my/`、`apps/web/src/views/database/` |
| `apps/admin` 管理后台 | 侧边栏布局、5 条路由、提交审核（厂家/产品列表 + 通过/拒绝）全链路，6 个真实审核 API | 概览、产品管理、厂家管理、价格走势均为占位页；无后台登录/token 写入；资料补充审核、分类、店铺、文章、用户权限管理未开发 | **部分开发** | `apps/admin/src/App.vue`、`apps/admin/src/router/index.ts`、`apps/admin/src/views/submission/index.vue` |
| `apps/server` 服务端 | NestJS + Prisma + SQLite 基础框架；22 个 REST 接口；堆积 CRUD、提交审核全链路、厂家/产品/店铺搜索、JWT Guard、RolesGuard | 登录仍为调试 stub；13 张表中 Theme、PriceRecord、DataSupplementRequest、Wip、ProductRelation、Article 仅建表；无统计/汇率接口 | **部分开发** | `apps/server/src/`、`apps/server/prisma/schema.prisma` |
| `packages/data` 公共数据 | 22 个 `*Enum`、17 张中文显示表、`enumToOptions`、基础类型、分页/响应/日期类型、DataSource 解析与构造 | 5 个枚举无显示表；Article/Price/Wip/Supplement/Relation/Stats 等类型先于实现；币种换算与统计逻辑未开发 | **已开发（含大量预留类型）** | `packages/data/src/enums/`、`packages/data/src/labels.ts`、`packages/data/src/types/` |
| `packages/components` 公共组件 | 17 个派生选项、6 张标签色表、币种符号、6 个 Vue 组件，构建与 typecheck 通过 | 6 个 Vue 组件尚未被任何页面使用；缺 Stack/Wip/Shop/Article/Price/Submission/Supplement 组件；`ProductFields` 的 status 仍为 `never` 占位 | **部分开发** | `packages/components/src/index.ts`、`packages/components/src/options/index.ts`、`packages/components/src/product/ProductFields.vue` |
| 工程化 | pnpm workspace、统一 `build`/`typecheck`/`db:push` 脚本、Vite 代理、Prisma 单 schema 工作流、公共包 `dist/` 产物 | 无测试文件与 CI 配置；运行态端到端验证未纳入本次记录 | **部分开发** | `package.json`、`pnpm-workspace.yaml`、`apps/*/vite.config.ts`、`AGENTS.md` |

---

## 2. 分模块明细

### 2.1 `apps/web` 堆积人前端

| 功能 / 页面 | 状态 | 已开发内容 | 未开发 / 待完善内容 | 证据 |
| --- | --- | --- | --- | --- |
| 路由与全局布局 | 已开发 | 懒加载路由、`/` 重定向到 `my`、home 外壳、PC 左侧栏与移动端抽屉、主题切换按钮 | 无 404 兜底路由 | `apps/web/src/router/index.ts`、`apps/web/src/views/home/index.vue` |
| 请求封装与状态管理 | 已开发 | `fetch` 封装、Bearer token、15s 超时、401 清凭证并跳登录且记录来源路径、Pinia user/theme store | localStorage 只承担 token/主题，用户资料仅存内存 | `apps/web/src/api/client.ts`、`apps/web/src/stores/` |
| 登录页 | 部分开发 | 表单校验、回车登录、重定向白名单、`redirect` 回跳 | 登录/用户信息完全 mock；用户说明回调 `handleShowAgreement()` 为空函数 | `apps/web/src/views/login/index.vue`、`apps/web/src/api/auth.ts` |
| 登录鉴权接入 | 未开发 | 后端已有 `/auth/login`、`/auth/me` | web 仅在 TODO 注释中提及；mock 参数 `{account,password}` 与后端 stub 的 `userId` 契约不一致 | `apps/web/src/api/auth.ts:16-53`、`apps/server/src/auth/auth.controller.ts` |
| 个人主页 | 部分开发 | 「新增堆积」按钮可打开表单并在保存后跳转列表 | 汇率、本月、上月、累计统计全部显示 `--` | `apps/web/src/views/my/index.vue` |
| 我的堆积 | 已开发 | 真实分页列表、关键词/单状态/时间过滤、编辑、删除、列表/网格双视图、空态与分页；新增/编辑表单含厂家/产品/店铺远程搜索、保存并新增下一盒 | 种类与渠道为前端二次过滤；`categoryId` / `wipId` / `stage` 未接通 | `apps/web/src/api/stack.ts`、`apps/web/src/views/my/my-stack/index.vue`、`apps/web/src/views/my/components/stack-form.vue` |
| 我的提交 | 已开发 | 厂家/产品双 Tab、状态筛选、真实列表接口、审核意见列、厂家/产品提交表单 | 页面未接分页控件；接口支持 keyword/kind 但页面未提供 | `apps/web/src/api/submission.ts`、`apps/web/src/views/my/submissions/` |
| 资料库浏览 | 部分开发 | 厂家/产品双 Tab、卡片列表、筛选/排序/分页 UI、KeepAlive | 数据为本地 mock；详情弹窗仅 `console.log`；新增按钮禁用；后端也尚无列表接口 | `apps/web/src/views/database/index.vue`、`apps/web/src/views/database/components/*-list.vue` |
| 模法 / 文章 | 未开发 | 页面入口与标题 | 仅提示「模块开发中」，无列表、详情、接口 | `apps/web/src/views/model-magic/index.vue` |
| 详细统计 | 未开发 | 页面入口 | 仅提示「详细统计内容后续设计」 | `apps/web/src/views/my/statistics/index.vue` |
| 产品分类 / 店铺 / 价格 / 烂尾 / 资料补充申请 | 未开发 | 堆积表单中有店铺远程搜索下拉 | 无分类树 UI、无价格页、无烂尾页、无补库申请入口；web 源码无相关 API 调用 | `apps/web/src/api/`、`apps/web/src/views/` |

**接口对齐结论**：web 实际发出的 12 个请求（堆积 5、提交 4、搜索 3）后端全部存在，无“幽灵调用”；反向缺口是认证接口已有但前端未接入。

### 2.2 `apps/admin` 管理后台

| 功能 / 页面 | 状态 | 已开发内容 | 未开发 / 待完善内容 | 证据 |
| --- | --- | --- | --- | --- |
| 布局、路由与入口 | 已开发（骨架） | 侧边栏 5 个菜单、5 条路由、`router-view`、Element Plus 中文化 | 无登录路由、无权限守卫、无 404；`default-active="/"` 未显式绑定当前路由 | `apps/admin/src/App.vue`、`apps/admin/src/router/index.ts` |
| 请求封装 | 部分开发 | `fetch` + `ApiResponse` 拆包；有 token 时注入 Bearer | 无 token 写入逻辑；无 401 处理；admin 与 web 端口不同，localStorage 不共享 | `apps/admin/src/api/client.ts` |
| 提交审核 | 已开发 | 厂家/产品双 Tab、待审核/已通过/已拒绝/全部筛选、列表、通过/拒绝二次确认、ElMessage 反馈、6 个真实审核 API | 固定 `pageSize: 100` 且无分页控件；无 keyword/kind 筛选；不展示 `reviewNote`；产品审核未暴露手动指定 `manufacturerId` | `apps/admin/src/views/submission/index.vue`、`apps/admin/src/api/submission.ts` |
| 概览 | 未开发 | 页面标题 | 仅「后台数据统计概览，功能开发中。」 | `apps/admin/src/views/dashboard/index.vue` |
| 产品管理 / 厂家管理 / 价格走势 | 未开发 | 产品页仅渲染 `ProductKindEnum` 标签 | 均无 CRUD、表格、表单或接口 | `apps/admin/src/views/product/index.vue`、`manufacturer/index.vue`、`price/index.vue` |
| 资料补充审核 / 分类 / 店铺 / 文章 / 用户权限 | 未开发 | 无 | 无路由、无页面、无 API；后端亦无管理接口 | `apps/admin/src/router/index.ts`、`apps/admin/src/api/` |

### 2.3 `apps/server` 服务端

| 能力 / 模块 | 状态 | 已开发内容 | 未开发 / 待完善内容 | 证据 |
| --- | --- | --- | --- | --- |
| 基础框架 | 已开发 | NestJS、全局前缀 `/api`、CORS、统一 `ApiResponse` 包装、`PrismaService`、ConfigModule | 无接口文档 / 测试 | `apps/server/src/main.ts`、`apps/server/src/common/transform.interceptor.ts`、`apps/server/src/prisma/` |
| 认证与权限 | 部分开发 | JWT 签发/校验、JwtAuthGuard、RolesGuard 从数据库实时读取 permissions、`@Roles(ADMIN)` 仅用于提交审核、`/auth/me` | `/auth/login` 仅凭 `userId` 签 token（调试 stub）；无注册/用户管理；6 个用户端提交接口挂 RolesGuard 但无 `@Roles`，实际只校验登录 | `apps/server/src/auth/`、`apps/server/src/submission/submission.controller.ts` |
| 堆积 Stack | 已开发（核心） | 5 个接口：分页列表、详情、新增、更新、删除；本人权限隔离；自由文本厂家/产品/店铺；状态与日期过滤 | `categoryId` / `wipId` / `stage` 仅在映射层读取，DTO 与写入逻辑未覆盖 | `apps/server/src/stack/stack.controller.ts`、`stack.service.ts` |
| 提交审核 Submission | 已开发 | 10 个接口：用户提交/我的列表/管理列表/通过/拒绝；事务合并建库并回填 `linked*` ID | 无详情接口；`assertOwner()` 为死代码 | `apps/server/src/submission/submission.controller.ts`、`submission.service.ts` |
| 搜索 | 已开发 | 厂家、产品、店铺 3 个公开搜索接口，空关键字返回空数组 | 无分页；厂家/产品仅查 APPROVED；店铺无审核状态字段 | `apps/server/src/manufacturer/`、`product/`、`shop/` |
| User / Manufacturer / Product / Shop | 部分开发 | 认证读取；厂家/产品审核合并建库；三个搜索接口 | 无详情、列表、编辑、删除等管理接口 | `apps/server/src/auth/auth.service.ts`、`submission.service.ts`、各 search service |
| Theme 产品分类 | 未开发 | 表结构已有 `parentId` / `level` / `path`；提交与堆积可透传 `themeId` / `categoryId` | 无 controller/service，`prisma.theme` 零调用 | `apps/server/prisma/schema.prisma:60-80` |
| PriceRecord 价格走向 | 未开发 | 表结构 + 枚举已定义 | 无价格记录、趋势、历史最低价接口 | `apps/server/prisma/schema.prisma:129-143` |
| DataSupplementRequest 资料补充申请 | 未开发 | 表结构已扩展（type、themeId、审核字段、回填字段、binding 等） | 无提交 / 列表 / 审核接口，无法自动回填绑定来源堆积 | `apps/server/prisma/schema.prisma:279-317` |
| Wip 烂尾 | 未开发 | 表结构已重构为「来源堆积必填 + 双关系」 | 无 Wip controller/service；Stack 仅回读 `wipId` | `apps/server/prisma/schema.prisma:319-344` |
| ProductRelation / Article / 统计 / 汇率换算 | 未开发 | 竞品关系表、文章表、数据层类型与枚举已定义 | 无任何业务接口；币种换算与统计逻辑按约定暂不实现 | `apps/server/prisma/schema.prisma:346-384`、`AGENTS.md` |

**数据库工作流**：13 个 model、无 migrations 目录；`schema.prisma` 是唯一事实来源，根目录提供 `pnpm db:push` 同步脚本。

### 2.4 `packages/data` 公共数据

| 能力 | 状态 | 已开发内容 | 未开发 / 待完善内容 | 证据 |
| --- | --- | --- | --- | --- |
| 枚举与显示表 | 已开发（主体） | 22 个 `*Enum`、17 张 `Record<枚举,string>` 显示表、穷尽校验、特例文案（如 `1/87 → 1/87 (HO)`） | `PermissionEnum`、`TimeGranularityEnum`、`SupplementTypeEnum`、`WipStatusEnum`、`WipStageEnum` 无显示表/派生选项 | `packages/data/src/enums/`、`packages/data/src/labels.ts` |
| 选项派生 | 已开发 | `enumToOptions` 支持 `exclude` / `order` / `formatLabel` | 无 | `packages/data/src/labels.ts` |
| 基础类型 | 已开发 | `Id`、`DateString`、`DateTimeString`、`PageQuery`、`Pagination`、`ApiResponse`、时间戳/审核字段 | 无 | `packages/data/src/types/common.ts` |
| 数据来源约定 | 已开发 | `DataSource` 模板字面量类型、`parseDataSource`、`buildDataSource` | 后端仅当普通字符串透传，无解析/校验接口 | `packages/data/src/types/common.ts` |
| 业务类型 | 部分开发（预留为主） | Manufacturer/Product/Stack/Submission/User/Shop 等类型已被下游使用 | Article/Price/Relation/Theme/Wip/Supplement/Stats 等多为“类型先于实现”，源码注释标明预留 | `packages/data/src/types/` |
| 币种换算与统计 | 未开发 | 类型中带 `currency` 字段 | 无汇率获取、换算、花销统计实现，符合 `AGENTS.md` 当前阶段约定 | `packages/data/src/types/price.ts`、`stack.ts`、`user.ts` |

### 2.5 `packages/components` 公共组件

| 能力 | 状态 | 已开发内容 | 未开发 / 待完善内容 | 证据 |
| --- | --- | --- | --- | --- |
| 选项与 UI 配置 | 已开发 | 17 个派生选项、6 张标签色表、币种符号，统一再导出显示表 | 无 | `packages/components/src/options/index.ts` |
| 通用组件 | 已开发（未接入） | `StatusTag`、`DataSourceBadge` | 全仓无页面 import 使用 | `packages/components/src/common/` |
| 表单字段组与详情组件 | 部分开发 | `ManufacturerFields`、`ManufacturerDetail`、`ProductFields`、`ProductDetail` | 均未被页面使用；缺少 Stack/Wip/Shop/Article/Price/Submission/Supplement 组件；已有组件字段覆盖不全；`ProductFields.vue:31` 的 `status` 为 `never` 占位 | `packages/components/src/manufacturer/`、`product/` |
| 构建与类型 | 已开发 | library mode 构建、`dist/` 产物存在、typecheck 通过 | web/admin Vite 配置直连源码，`dist` 主要供 server 与类型解析使用 | `packages/components/package.json`、`vite.config.ts` |

### 2.6 工程化与质量

| 项 | 状态 | 已开发内容 | 未开发 / 待完善内容 | 证据 |
| --- | --- | --- | --- | --- |
| workspace 与脚本 | 已开发 | pnpm workspace；根脚本 `build` / `typecheck` / `dev:*` / `db:push` / `db:studio` | 无 | `package.json`、`pnpm-workspace.yaml` |
| 类型检查 | 已开发 | 全仓库 6 个 project typecheck 通过 | 无 | 本次执行 `pnpm -r typecheck` |
| 构建产物 | 已开发 | 公共包 `dist/` 存在；web/admin/server 可构建 | 未做生产构建与运行态冒烟验证 | 各 package `package.json`、`dist/` |
| 测试与 CI | 未开发 | 无 | 无测试文件、无 CI 配置 | 仓库文件清单 |

---

## 3. 跨模块业务能力矩阵

| 业务能力 | web | admin | server | data / components | 整体状态 |
| --- | --- | --- | --- | --- | --- |
| 登录与鉴权 | 部分开发（mock） | 未开发（无登录页/token 写入） | 部分开发（JWT 骨架 + 登录 stub） | `PermissionEnum` 已定义 | **部分开发** |
| 堆积 Stack | 已开发 | 不适用（用户私有记录） | 已开发（核心 CRUD） | 类型已定义 | **已开发** |
| 资料库浏览（厂家/产品） | 部分开发（mock 列表） | 未开发 | 部分开发（仅搜索 + 审核合并） | 字段组/详情组件已封装但未接入 | **部分开发** |
| 资料提交 Submission | 已开发 | 已开发 | 已开发 | 类型/状态标签已就绪 | **已开发** |
| 资料补充申请 DataSupplementRequest | 未开发 | 未开发 | 未开发（仅建表） | 类型/枚举已定义 | **未开发** |
| 产品分类 Theme | 未开发 | 未开发 | 未开发（仅建表） | 类型已定义 | **未开发** |
| 店铺 Shop | 部分开发（表单搜索下拉） | 未开发 | 部分开发（仅搜索） | 类型已定义 | **部分开发** |
| 文章 Article / 模法 | 未开发（占位页） | 未开发 | 未开发（仅建表） | 枚举/类型/显示表已就绪 | **未开发** |
| 价格走向 / 历史最低价 | 未开发 | 未开发（占位页） | 未开发（仅建表） | 枚举/类型已定义 | **未开发** |
| 花销统计 / 汇率换算 | 未开发（全 `--`） | 未开发（占位页） | 未开发 | 类型预留，按约定暂不实现 | **未开发** |
| 烂尾 Wip | 未开发 | 未开发 | 未开发（仅建表） | 枚举/类型/显示表已就绪 | **未开发** |
| 竞品关联 ProductRelation | 未开发 | 未开发 | 未开发（仅建表） | 枚举/类型已定义 | **未开发** |

---

## 4. 风险与阻塞项

| 项 | 影响 | 当前证据 | 建议处理 |
| --- | --- | --- | --- |
| 前后端登录契约不一致 | web 无法直接接入现有 `/auth/login`；mock token 也无法通过服务端 Guard | `apps/web/src/api/auth.ts`、`apps/server/src/auth/auth.service.ts` | 二选一：后端补真实账号密码校验，或 web 改为先取 userId 调试登录；随后统一替换为正式认证 |
| admin 无 token 来源 | 审核接口虽有 `@Roles(ADMIN)` 保护，后台页面无法自行获得凭证 | `apps/admin/src/api/client.ts`、`apps/admin/src/router/index.ts` | 增加后台登录页与 token 持久化，或明确外部注入 token 的运维方式 |
| 资料补充申请全链路缺失 | README/AGENTS 中“堆积与资料库解耦、事后补库并自动绑定”的核心设计尚未落地 | `apps/server/prisma/schema.prisma:279-317`，web/admin 无相关页面 | 按 web 入口 → server 提交/审核 → 自动回填 Stack → admin 审核台顺序补齐 |
| 大量“仅建表/仅类型”模块 | 数据层看似完备，但用户不可见、不可操作 | 服务端 13 张表中 6 张无 API | 在 PROGRESS 中持续区分“结构就绪”与“功能可用”，按优先级逐项补接口与页面 |
| `dev.db` 与当前 schema 同步状态未验证 | 未提交改动中的表结构调整可能尚未 push/generate | `apps/server/prisma/schema.prisma` 与 `dev.db` 静态信息 | 执行 `pnpm db:push` 后再做运行态验证 |
| 无测试与 CI | 进度变化缺少自动回归保护 | 仓库文件清单 | 为核心 service 与关键页面补充测试，接入 CI |

---

## 5. 建议推进顺序

| 优先级 | 事项 | 交付目标 |
| --- | --- | --- |
| P0 | 打通真实登录：web 登录接后端、admin 增加登录与 token 写入、替换服务端 userId stub | 三端统一认证，移除 mock token |
| P0 | 资料补充申请全链路 | 堆积可发起补库申请，管理员审核建库并自动回填来源堆积 |
| P1 | 资料库接口化 | 厂家/产品列表、详情、分类树接口；web 资料库移除 mock 数据 |
| P1 | 厂家/产品/店铺后台 CRUD | admin 概览、产品、厂家、店铺页面从占位变为可用 |
| P2 | 烂尾、价格、统计 | 按 AGENTS 约定先补业务接口，再实现页面；币种换算保持暂缓 |
| P2 | 工程质量 | 404 页、退出登录、分页控件、共享组件接入、测试与 CI |

---

> 本文件用于持续追踪进度。后续每次功能变更，请同步更新对应表格中的状态、未开发事项与证据路径。

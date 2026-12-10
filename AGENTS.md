# AGENTS.md

面向 AI 会话 / 协作者的项目约定。调整字段前务必阅读本文件。

业务范围与验收标准见 [产品需求](docs/requirements.md)，实现状态和开发顺序见 [开发计划](docs/roadmap.md)。

## 项目概览

ModelStacker（堆积人）是面向「堆积人」的物品管理与统计工具：管理已购买的所有物品（不限于比例模型 / 工具辅料，可包含日用品、五金、家具、电子产品等），查询资料库，追踪价格走向与历史最低价，记录堆积与烂尾。堆积记录与共享资料库**不强绑定**，可通过「资料补充申请」事后补全资料库条目。

## 堆积与资料库解耦（数据关系）

**堆积（Stack）是用户私有记录，资料库（Database）是共享数据，两者不强绑定：**

- **已关联**：堆积可通过 `productId`、`manufacturerId`、`shopId` 关联共享资料，通过 `categoryId` 关联产品分类。各关联字段均可选。产品展示名由后端派生为 `itemDisplayName`；自由文本原值保存在 `itemName`；
- **未关联**：可直接保存自由文本 `itemName`、`manufacturerName` 和 `shopName`，无需先通过资料库审核；此时 `itemDisplayName` 可回填为与 `itemName` 相同；
- **一键补库**：`DataSupplementRequest` 记录来源 `stackId`、申请类型和名称等信息。目标流程为管理员确认正式条目后回填 `linkedProductId` 或 `linkedManufacturerId`，并在同一事务中绑定来源堆积。当前已有类型与数据表，业务流程见开发计划。
- **入库方式（三种）**：资料库数据通过①后台直接维护（admin 增删改查），②用户提交经审核入库（「我的提交」Submission 提交完整条目，管理员审核后并入资料库并回填 `linked*Id`），③用户申请补充条目（新增表单中关联项在资料库不存在时，通过表单按钮提交「资料补充申请」，由管理员补充建库）入库；
- **产品分类**：中文统一称「产品分类」，不再使用「题材」；英文 / code 继续使用 `theme`（`Theme`、`themeId`、`Product.themeId`、`ProductSubmission.themeId` 等不变），树形结构同时用于分类产品与堆积物品（含日用品、五金、家具、电子产品等）。

**术语对照：** 堆积 Stack / 资料库 Database / 资料补充申请 DataSupplementRequest / 资料提交 Submission / 产品分类 Theme（原题材） / 店铺 Shop / 文章 Article / 烂尾 Wip（定义不变）。

**店铺（Shop）**：资料库概念之一，包含图标 `iconUrl`、名称 `name`、外号 `nickname`、位置 `location`、平台 `platform`（`ShopPlatformEnum`：淘宝 / 京东 / 闲鱼 / 亚马逊 / 线下 / 其他）与必填的 `dataUpdatedAt`；ts / schema 已就绪。
**数据更新时间（dataUpdatedAt）**：店铺必填，产品 / 厂家 / 文章可选，用于展示数据是否过期。

**产品种类与产品子类的职责**：`ProductKindEnum` 是产品的粗粒度「种类」轴（比例模型 / 工具辅料 / 日用品 / 五金 / 家具 / 电子产品），与 `themeId` 的产品分类树正交；`themeId` 指向产品分类树，承担分类轴；`Product.modelTypes` / `ProductSubmission.modelTypes` 仅作为既有模型细分标签（如坦克、飞机），`toolType` 仅用于工具辅料，其他种类不填子类字段。新代码中分类信息优先迁移到 `themeId`。时间、品牌等维度继续使用 `tags`，不要混入产品分类树。

## 技术框架

| 模块 | 技术 | 说明 |
| ---- | ---- | ---- |
| 堆积人前端 `apps/web` | Vue 3 + Vite + Vue Router + Pinia + Element Plus | H5 端，兼容手机访问；支持亮/暗主题切换 |
| 管理后台 `apps/admin` | Vue 3 + Vite + Vue Router + Element Plus | 后台管理，侧边栏布局 |
| 服务端 `apps/server` | NestJS + Prisma ORM + SQLite | RESTful API，JWT 鉴权 |
| 公共数据 `packages/data` | TypeScript | 共享类型、枚举、显示表和辅助函数 |
| 公共组件 `packages/components` | Vue 3 + Vite library mode | 表单字段组、详情展示、通用 UI 小件，admin/web 共用 |
| 包管理 | pnpm workspaces | Monorepo 依赖管理 |

## 目录结构

```
ModelStacker/
├── apps/
│   ├── web/           # 堆积人前端（H5）
│   │   └── src/
│   │       ├── api/           # 接口封装
│   │       ├── router/        # 路由定义
│   │       ├── stores/        # Pinia 状态（theme、user）
│   │       ├── themes/        # 亮/暗主题 token 定义
│   │       └── views/         # 页面（database、home、login、my 等）
│   ├── admin/         # 管理后台前端
│   │   └── src/
│   │       ├── api/           # 接口封装
│   │       ├── router/        # 路由定义
│   │       └── views/         # 页面（dashboard、manufacturer、product、price）
│   └── server/        # 服务端
│       ├── prisma/            # Prisma schema + dev.db
│       └── src/
│           ├── auth/          # JWT 鉴权（登录、Guard、Roles）
│           ├── common/        # 公共拦截器等
│           └── prisma/        # PrismaService 封装
└── packages/
    ├── data/          # 公共枚举、类型与显示表（单一来源）
    └── components/    # 公共 Vue 组件（表单字段组、详情展示、选项派生）
```

## 模块职责

| 模块 | 职责 | 关键文件/目录 |
| ---- | ---- | ------------- |
| `apps/web` | 用户端：查看资料库、发起资料补充申请（补库）、管理堆积/烂尾、个人统计 | `views/database/`（厂商/产品浏览）、`views/my/`（堆积管理） |
| `apps/admin` | 后台管理：对厂商、产品进行增删改查、审核资料补充申请 | `views/manufacturer/`、`views/product/`、`views/price/` |
| `apps/server` | 提供 RESTful API，处理鉴权、业务逻辑、数据库交互 | `src/auth/`（鉴权）、`prisma/schema.prisma`（数据模型） |
| `packages/data` | 枚举、显示表与 TypeScript 类型定义，前后端强制一致 | `src/enums/`、`src/labels.ts`、`src/types/` |
| `packages/components` | 共享 Vue 组件：表单字段组、详情展示、选项派生与 UI 配置 | `src/options/`、`src/manufacturer/`、`src/product/`、`src/common/` |

## 数据库工作流

项目**已删除 Prisma migrations 目录**,不使用迁移文件:

- **唯一事实来源是 `apps/server/prisma/schema.prisma`**,调整表结构只改这个文件;
- 改完后执行 `pnpm --filter @model-stacker/server prisma:push`，同步本地 SQLite 并生成 Prisma Client。
- **禁止**执行 `prisma migrate dev/deploy` 或提交 `migrations/*.sql`。根目录仍有迁移脚本占位，当前开发使用服务端的 `prisma:push`。
- 数据结构定稿后再安排基线迁移，并同步更新本文约定。

## 共享类型包

- 枚举与数据结构的单一来源是 `packages/data/src/`;
- 中文展示文案见 `packages/data/src/labels.ts` 的「显示表」（见下方枚举显示表约定）;
- web/admin 的 Vite 别名指向源码。服务端包解析和前端类型检查依赖 `dist/`。修改类型或显示表后执行 `pnpm --filter @model-stacker/data build`。

## 共享组件包 (`@model-stacker/components`)

admin 与 web 共用的 Vue 组件统一放在 `packages/components/src/`:

| 目录 | 内容 | 说明 |
| ------ | ------ | ------ |
| `options/` | `SelectOption<T>` / `TagType` 类型 + 由显示表派生的 `*Options`、仅存的 `*TagTypes` 颜色 / 币种符号等 UI 配置 | 消除 admin、web 中重复的 options.ts |
| `common/` | `StatusTag`、`DataSourceBadge` | 通用展示小件 |
| `manufacturer/` | `ManufacturerFields`（表单字段组）、`ManufacturerDetail`（详情展示） | 不含 el-form 容器,父级用 el-form 包裹即可 |
| `product/` | `ProductFields`（表单字段组）、`ProductDetail`（详情展示） | 按 kind 条件显示模型子类/工具子类/比例 |

### 使用方式

```ts
// Vue 模板中按需引入
import { ManufacturerFields, ProductDetail, StatusTag } from '@model-stacker/components';
// 映射/选项（label 文案来自 data 包显示表，参见「枚举显示表约定」）
import { kindLabels, productStatusOptions } from '@model-stacker/components';
```

admin / web 的 `package.json` 已声明 `"@model-stacker/components": "workspace:*"`,
Vite config 已添加源码 alias,dev 模式直连 `src/`,无需额外配置。

### 构建与类型检查

- 构建: `pnpm --filter @model-stacker/components build`（Vite library mode → `dist/`）
- 类型检查: `pnpm --filter @model-stacker/components typecheck`
- 修改组件后需重新 build,否则下游 typecheck / 生产构建用的是旧产物;

## 枚举显示表约定（重要）

**枚举类型标识符统一以 `Enum` 结尾**（如 `ArticleTypeEnum`、`StackStatusEnum`），新建枚举也必须遵守;仅类型 / 值的引用处一律使用该带后缀名。

**枚举值保持英文 code（与 DB / API 一致,字符串存储,绝不改成数字），中文展示文案统一收敛到「显示表」：**

- 显示表位于 `packages/data/src/labels.ts`,形如 `Record<枚举, string>`（键=枚举值,值=中文文案,可为任意字符串,不受 TS 标识符规则限制）:

  ```ts
  export const articleTypeLabels: Record<ArticleTypeEnum, string> = {
    [ArticleTypeEnum.TRIVIA]: '产品趣闻',
    [ArticleTypeEnum.REFERENCE]: '参考文献',
    [ArticleTypeEnum.TIPS]: '制作窍门/小技巧',
  };
  ```

- **新增枚举成员时,`Record<枚举, string>` 的穷尽校验会强制要求同步补全显示表**,不会静默漏配;
- 选项数组、取值标签统一由 `enumToOptions` 派生,页面 / 组件中**禁止手写新的 `*Options` / `*Labels` 映射**（现有页面 options 文件均为从 `@model-stacker/components` 再导出的 barrel）:

  ```ts
  import { enumToOptions, StackStatusEnum, stackStatusLabels } from '@model-stacker/data';
  export const stackStatusOptions = enumToOptions(stackStatusLabels, {
    formatLabel: (value, label) =>
      value === StackStatusEnum.UNSTARTED ? '未开封（堆积中）' : label,
  });
  ```

- `enumToOptions` 支持 `exclude`（排除）/ `order`（自定义顺序）/ `formatLabel`（选项文案增补）;
- 显示表只放「枚举值 → 中文文案」;颜色（`*TagTypes`）、币种符号等纯 UI 配置仍手写于 `packages/components/src/options/index.ts`,
  用 `Record<枚举, TagType>` 类型保证穷尽;
- 值即文案的枚举（如部分例子中的比例 `'1/12'`）也建议显式书写显示表，勿用「值自动等于文案」的推导——存在 `'1/87' → '1/87 (HO)'`、`NON_SCALE → '无比例'` 等例外;
- 修改 `labels.ts` 后需执行 `pnpm --filter @model-stacker/data build`。

## 鉴权约定

- 鉴权凭证可保存在 localStorage，用户资料与权限仅存 Pinia 内存。Web 与后台启动时通过 `/auth/me` 恢复会话。
- 服务端私有接口由 `JwtAuthGuard` 校验身份，并按用户 ID 约束数据访问。需要特定权限的接口使用 `RolesGuard` 和 `@Roles(...)`，按请求从数据库读取权限。

## 数据来源约定

数据来源字段(`dataSource`/`manualsSource`/`photosSource`)采用字符串存储,格式为 `来源类型|备注`:

- **来源类型**(`SourceTypeEnum`枚举): `ORIGINAL`(原创) / `OFFICIAL`(官网) / `EXTERNAL`(外链);
- **备注**: 官网和外链类型用于存放 URL;说明书/照片可能存在多个地址,使用**半角逗号**分隔;
- **禁止**使用符号 `|` 作为 URL 内容的一部分。

示例:

- 原创: `ORIGINAL`
- 官网: `OFFICIAL|https://example.com/product`
- 外链(多图): `EXTERNAL|https://img1.com/a.jpg,https://img2.com/b.jpg`

辅助函数位于 `packages/data/src/types/common.ts`:

- `parseDataSource(value)` → `{ type, note }`
- `buildDataSource(type, note?)` → `DataSource`
- `DataSource` 使用模板字面量类型约束为 `ORIGINAL` 或 `` `${SourceTypeEnum.OFFICIAL | SourceTypeEnum.EXTERNAL}|${string}` ``；`parseDataSource` 会校验来源类型，拒绝非法枚举值。

## 日期与时间约定（重要）

字符串字段必须严格区分「日期」与「时间」，格式均为 Day.js 格式，前后端类型、注释与 API 序列化保持一致：

- **日期**：`DateString`，仅包含年月日，格式 `YYYY-MM-DD`；
- **时间**：`DateTimeString`，包含年月日时分秒，格式 `YYYY-MM-DD HH:mm:ss`。

字段归类：

| 类型 | 字段 |
| ---- | ---- |
| 时间 | `ReviewFields.reviewDate`、`TimestampFields.createdAt` / `updatedAt`、`Article.dataUpdatedAt`、`Manufacturer.dataUpdatedAt`、`PriceRecord.recordedAt`、`Product.dataUpdatedAt`、`Stack.purchasedAt` / `shippedAt` / `receivedAt` |
| 日期 | `PriceTrendPoint.recordedAt`、`Product.releaseDate`、`Shop.dataUpdatedAt`、`ProductSubmission.releaseDate`、`Wip.startedAt` / `finishedAt` |

禁止把时间字段截成日期，也禁止把日期字段补成时间；需要展示时用 Day.js 按上表格式解析。

## 分页约定

- 查询参数统一继承 `PageQuery`（`page` / `pageSize`），分页响应统一使用 `Pagination<T>`（`items` / `total` / `page` / `pageSize`）；
- `ListXxxDto` 等服务端入参也应复用公共分页类型，避免 `{ items, total }` 与 `Pagination<T>` 两种口径混用；
- 类型先于实现时，需在注释中标注「预留」。

## 价格统计与币种换算设想（待实现）

统计页面预期提供币种下拉框（默认人民币 `CNY`）：根据用户输入的汇率，或服务端定期更新的汇率，把价格换算到所选币种后再做统计。当前阶段**暂不实现**换算与统计逻辑，仅按此方向预留类型：统计结果需带 `currency`，多币种原始价格不可直接比较。

## 编码规范

- **枚举**: 枚举类型标识符统一以 `Enum` 结尾、枚举值用英文大写 code（字符串存储）;
  中文展示文案放 `packages/data/src/labels.ts` 显示表（详见「枚举显示表约定」）。
- **样式**: 使用 SCSS 编写，文件后缀 `.scss`。
- **Vue 文件**: `<style>` 标签使用 `<style lang="scss" scoped>`，通过嵌套选择器缩短代码行数。

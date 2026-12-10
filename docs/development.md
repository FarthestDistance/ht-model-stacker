# ModelStacker 开发参考

本文整理了提交 `465271a46b429fdd1c62c55597be1d06e160883a` 从 README 移出的开发细节，供设计产品分类、维护本地数据库和实现后续功能时查阅。项目启动见 [README](../README.md)，业务验收、交付顺序和仓库规则见[产品需求](requirements.md)、[开发计划](roadmap.md)和[开发约定](../AGENTS.md)。

## 产品分类树

产品种类 `ProductKindEnum` 用于粗粒度筛选。产品的 `themeId` 和堆积的 `categoryId` 都指向 `Theme`，用于细分归类。堆积可独立选分类，也可先用自由文本保存。新功能用 `themeId` 表达产品分类，兼容已有的模型子类标签 `modelTypes` 和工具辅料子类 `toolType`。年代、品牌等检索维度使用 `tags`，竞品关系由 `ProductRelation` 表达。[产品共享类型](../packages/data/src/types/product.ts) · [Prisma schema](../apps/server/prisma/schema.prisma)

### 分级示例

分类采用固定根层和可扩展子层。旧设计借用「界、门、纲、目、科、属、种」说明从粗到细的层级，建议深度控制在 5～6 层左右。根类清单仍待确定，以下路径用于说明不同类目可以有不同深度。[分类共享类型](../packages/data/src/types/theme.ts) · [开发计划](roadmap.md)

| 物品 | 示例路径 |
| --- | --- |
| 虎式坦克 E 型 | 模型 → 载具 → 坦克 → 重型坦克 → 虎式 → 虎式 E 型 |
| 法拉利 250 GT 模型 | 模型 → 载具 → 民用车 → 轿车 |
| 双刃钳 | 工具辅料 → 手工工具 → 剪钳 → 水口钳 → 双刃钳 |
| 螺丝刀 | 五金 → 手工具 → 螺丝刀 |

汽车模型的「法拉利」和「60 年代」可作为标签。每个父节点下按同一维度划分，例如「坦克」下使用重型、中型、轻型等类型。同级名称须唯一。记录通常挂在叶节点，也可按业务需要挂在「重型坦克」等中间节点。[产品需求](requirements.md)

### 子树查询与节点维护

`Theme` 通过 `parentId` 自关联。根节点的 `parentId` 为 `null`，`level` 为 `0`。`path` 保存从根到自身的 ID 路径，首尾都带 `/`。例如 `/1/5/` 表示节点 `5`，`/1/5/9/` 表示其后代节点 `9`。按路径前缀可一次取得目标节点及其后代，无需逐层查询。[分类共享类型](../packages/data/src/types/theme.ts)

```sql
SELECT * FROM theme WHERE path LIKE '/1/5/%';
```

此例会匹配 `/1/5/` 本身及 `/1/5/9/`，并通过尾部的 `/` 区分 `/1/50/`。分类查询和维护接口待开发。实现移动时，应校验循环并在同一事务中更新受影响节点的 `level` 和 `path`。实现删除时，应检查子节点和产品、堆积、补库申请等引用。当前 schema 会级联删除子节点，并将关联记录上的分类外键置空，删除保护需由业务层实现。[Prisma schema](../apps/server/prisma/schema.prisma) · [产品需求](requirements.md)

## SQLite 与未来部署

服务端目前使用文件型 SQLite，适合本地开发和小规模单实例部署。示例配置对应 `apps/server/prisma/dev.db`，本地库文件由 Git 忽略。文件级备份可在停止访问并确认数据库状态一致后进行。修改表结构按仓库约定执行 `pnpm --filter @model-stacker/server prisma:push`。[环境变量示例](../apps/server/.env.example) · [数据库工作流](../AGENTS.md#数据库工作流)

如果部署需要多个服务实例共享数据库，可评估 PostgreSQL 或 MySQL。服务端通过 `PrismaService` 访问数据库。切换时还需评估字段兼容、历史数据搬迁和业务查询验证。[PrismaService](../apps/server/src/prisma/prisma.service.ts) · [Prisma schema](../apps/server/prisma/schema.prisma)

## 后续功能的实现备忘

- **说明书与照片** · `Product` 的 `manuals` 和 `photos` 保存文件地址，来源记录在对应的 `*Source` 字段。若后续支持自托管上传，可独立设计对象存储或静态文件服务。[产品共享类型](../packages/data/src/types/product.ts) · [数据来源约定](../AGENTS.md#数据来源约定)
- **价格走向** · 计划先交付管理员手工录入和同币种历史查询。若后续接入自动采集，可作为独立模块写入价格记录，并沿用币种、记录时间和来源字段。[开发计划](roadmap.md) · [Prisma schema](../apps/server/prisma/schema.prisma)
- **Excel 导入** · 解析库待选型。导入流程应先预览和逐行校验，确认后复用堆积保存规则，允许资料库未匹配的物品以自由文本入库。[产品需求](requirements.md) · [开发计划](roadmap.md)

## 鉴权与权限边界

用户端和管理后台已接通账号密码登录，通过 `/auth/me` 恢复会话。会话 token 可保存在 `localStorage`，用户资料与权限保存在 Pinia 内存。服务端使用 `JwtAuthGuard` 校验身份，私有记录按所属用户约束访问。管理操作由 `RolesGuard` 配合 `@Roles(...)` 校验，权限从数据库读取。[开发约定](../AGENTS.md#鉴权约定) · [服务端鉴权](../apps/server/src/auth/)

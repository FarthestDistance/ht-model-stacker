<script setup lang="ts">
import { onMounted, ref, watch } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import {
  CurrencyEnum,
  ProductKindEnum,
  PurchaseChannelEnum,
  StackStatusEnum,
} from "@model-stacker/data";
import type { Stack } from "@model-stacker/data";
import { Grid, List } from "@element-plus/icons-vue";
import { getStacks, deleteStack } from "@/api/stack";
import StackForm from "../components/stack-form.vue";
import {
  channelLabels,
  channelOptions,
  currencySymbols,
  statusLabels,
  statusOptions,
  statusTagTypes,
} from "../components/options";

type ViewMode = "list" | "grid";
type KindScope = "ALL" | ProductKindEnum;

const viewMode = ref<ViewMode>("list");
const keyword = ref("");
const kindScope = ref<KindScope>("ALL");
const loading = ref(false);

/** 更多筛选条件：状态 / 渠道 / 购买时间范围 */
const filterStatuses = ref<StackStatusEnum[]>([]);
const filterChannels = ref<PurchaseChannelEnum[]>([]);
const purchaseRange = ref<[string, string] | null>(null);

/** 折叠面板展开状态 */
const moreExpanded = ref<string[]>([]);

const page = ref(1);
const pageSize = ref(20);
const totalCount = ref(0);
const list = ref<Stack[]>([]);

function resetMoreFilters() {
  filterStatuses.value = [];
  filterChannels.value = [];
  purchaseRange.value = null;
}

// ---------------------------------------------------------------------------
// 后端分页查询
// ---------------------------------------------------------------------------

let latestRequest = 0;

async function fetchList() {
  const requestId = ++latestRequest;
  loading.value = true;
  try {
    const res = await getStacks({
      keyword: keyword.value || undefined,
      statuses: filterStatuses.value,
      channels: filterChannels.value,
      kind: kindScope.value === "ALL" ? undefined : kindScope.value,
      startDate: purchaseRange.value?.[0] || undefined,
      endDate: purchaseRange.value?.[1] || undefined,
      page: page.value,
      pageSize: pageSize.value,
    });
    if (requestId !== latestRequest) return;
    list.value = res.items;
    totalCount.value = res.total;
    const lastPage = Math.max(1, Math.ceil(res.total / pageSize.value));
    if (page.value > lastPage) page.value = lastPage;
  } catch (e) {
    if (requestId === latestRequest) ElMessage.error((e as Error).message || "加载失败");
  } finally {
    if (requestId === latestRequest) loading.value = false;
  }
}

function handleSearch() {
  if (page.value === 1) fetchList();
  else page.value = 1;
}

watch([kindScope, filterStatuses, filterChannels, purchaseRange, pageSize], handleSearch);
watch(page, fetchList);

onMounted(() => fetchList());

// ---------------------------------------------------------------------------
// 新增 / 编辑
// ---------------------------------------------------------------------------

const formVisible = ref(false);
const editingStackId = ref<number | undefined>(undefined);

function openCreate() {
  editingStackId.value = undefined;
  formVisible.value = true;
}

function openEdit(stack: Stack) {
  editingStackId.value = stack.id;
  formVisible.value = true;
}

function handleSaved() {
  fetchList();
}

function handleDeleted() {
  fetchList();
}

// ---------------------------------------------------------------------------
// 删除
// ---------------------------------------------------------------------------

async function handleDelete(stack: Stack) {
  try {
    await ElMessageBox.confirm(
      `确定删除堆积「${stack.itemDisplayName ?? "未命名"}」？删除后不可恢复。`,
      "删除确认",
      { confirmButtonText: "删除", cancelButtonText: "取消", type: "warning" },
    );
  } catch {
    return;
  }
  await deleteStack(stack.id);
  ElMessage.success("删除成功");
  fetchList();
}

// ---------------------------------------------------------------------------
// 展示
// ---------------------------------------------------------------------------

function displayName(item: Stack): string {
  return item.itemDisplayName ?? "未命名";
}

function priceText(item: Stack): string {
  if (item.purchasePrice == null) return "--";
  return `${currencySymbols[item.currency] ?? ""}${item.purchasePrice.toFixed(2)}`;
}

function dateText(item: Stack): string {
  return item.purchasedAt ?? "--";
}
</script>

<template>
  <section class="stack-page">
    <header class="list-header">
      <div class="search-row">
        <el-input
          v-model="keyword"
          placeholder="搜索产品名称 / 备注"
          clearable
          @keyup.enter="handleSearch"
        />
        <el-button type="primary" @click="handleSearch">搜索</el-button>
      </div>

      <div class="filter-row">
        <div class="scope-group">
          <el-radio-group v-model="kindScope" size="small">
            <el-radio-button value="ALL">全部</el-radio-button>
            <el-radio-button :value="ProductKindEnum.MODEL">仅模型</el-radio-button>
            <el-radio-button :value="ProductKindEnum.TOOL_SUPPLY">仅工具辅料</el-radio-button>
          </el-radio-group>
        </div>

        <el-radio-group v-model="viewMode" size="small" class="view-mode-toggle">
          <!-- 通栏 -->
          <el-radio-button value="list">
            <el-icon><List /></el-icon>
          </el-radio-button>
          <!-- 栅格 -->
          <el-radio-button value="grid">
            <el-icon><Grid /></el-icon>
          </el-radio-button>
        </el-radio-group>

        <el-collapse v-model="moreExpanded" class="more-filter">
          <el-collapse-item name="more" title="更多筛选">
            <div class="more-filter-body">
              <el-select
                v-model="filterStatuses"
                multiple
                collapse-tags
                collapse-tags-tooltip
                clearable
                placeholder="状态"
              >
                <el-option
                  v-for="o in statusOptions"
                  :key="o.value"
                  :label="o.label"
                  :value="o.value"
                />
              </el-select>

              <el-select
                v-model="filterChannels"
                multiple
                collapse-tags
                collapse-tags-tooltip
                clearable
                placeholder="渠道"
              >
                <el-option
                  v-for="o in channelOptions"
                  :key="o.value"
                  :label="o.label"
                  :value="o.value"
                />
              </el-select>

              <el-date-picker
                v-model="purchaseRange"
                type="daterange"
                value-format="YYYY-MM-DD"
                start-placeholder="购买开始"
                end-placeholder="购买结束"
              />

              <el-button @click="resetMoreFilters">清空</el-button>
            </div>
          </el-collapse-item>
        </el-collapse>
      </div>
    </header>

    <div v-loading="loading" class="list-scroll">
      <div v-if="list.length" class="card-list" :class="viewMode">
        <template v-if="viewMode === 'list'">
          <article
            v-for="item in list"
            :key="item.id"
            class="stack-card row"
            @click="openEdit(item)"
          >
            <div class="row-info">
              <div class="card-head">
                <h4 class="name">{{ displayName(item) }}</h4>
                <el-tag size="small" :type="statusTagTypes[item.status]">
                  {{ statusLabels[item.status] }}
                </el-tag>
              </div>
              <p class="meta">
                {{ dateText(item) }}
                <span v-if="item.channel"> · {{ channelLabels[item.channel] }}</span>
                <span v-if="item.modelNo"> · 货号：{{ item.modelNo }}</span>
                <span v-if="item.notes"> · {{ item.notes }}</span>
              </p>
            </div>
            <div class="row-actions">
              <span class="price">{{ priceText(item) }}</span>
              <el-button
                type="danger"
                size="small"
                text
                @click.stop="handleDelete(item)"
              >
                删除
              </el-button>
            </div>
          </article>
        </template>

        <template v-else>
          <article
            v-for="item in list"
            :key="item.id"
            class="stack-card col"
            @click="openEdit(item)"
          >
            <div class="card-head">
              <h4 class="name">{{ displayName(item) }}</h4>
            </div>
            <div class="tags">
              <el-tag size="small" :type="statusTagTypes[item.status]">
                {{ statusLabels[item.status] }}
              </el-tag>
            </div>
            <p class="meta">
              {{ dateText(item) }}
              <span v-if="item.channel"> · {{ channelLabels[item.channel] }}</span>
            </p>
            <p v-if="item.notes" class="notes">{{ item.notes }}</p>
            <div class="col-footer">
              <span class="price">{{ priceText(item) }}</span>
              <el-button
                type="danger"
                size="small"
                text
                @click.stop="handleDelete(item)"
              >
                删除
              </el-button>
            </div>
          </article>
        </template>
      </div>

      <el-empty v-else description="暂无堆积记录" />
    </div>

    <footer class="page-footer">
      <el-pagination
        v-model:current-page="page"
        v-model:page-size="pageSize"
        :total="totalCount"
        layout="total, prev, pager, next"
        background
      />

      <div class="footer-actions">
        <el-button type="primary" @click="openCreate">新增堆积</el-button>
      </div>
    </footer>

    <el-button type="primary" class="fab-add" @click="openCreate">+</el-button>

    <StackForm
      v-model="formVisible"
      :stack-id="editingStackId"
      @saved="handleSaved"
      @saved-next="handleSaved"
      @deleted="handleDeleted"
    />
  </section>
</template>

<style scoped>
/* 页面外部固定占位：顶部页头 49px + 模块横向导航(60px+12px 间距) 72px + 主区上下 padding 24px */
.stack-page {
  --stack-page-offset: 145px;
  display: flex;
  flex-direction: column;
  height: calc(100vh - var(--stack-page-offset));
  height: calc(100dvh - var(--stack-page-offset)); /* 不支持 dvh 时退回 100vh */
  overflow: hidden;
}

.list-header {
  display: flex;
  flex-direction: column;
  gap: 16px;
  flex-shrink: 0;
  margin-bottom: 12px;
  padding: 12px 12px 0;
  background: var(--app-surface-color, #fff);
}

/* 唯一可滚动区域：卡片列表 / 空态 */
.list-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  padding: 4px 12px 12px;
}

.search-row {
  display: flex;
  gap: 8px;
}

.filter-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.scope-group {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}

.more-filter {
  flex-basis: 100%;
  border-top: none;
  border-bottom: none;
}

.more-filter :deep(.el-collapse-item__header) {
  height: 28px;
  font-size: 13px;
  color: var(--app-text-secondary, #888);
  border-bottom: none;
}

.more-filter :deep(.el-collapse-item__wrap) {
  border-bottom: none;
}

.more-filter-body {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  padding-bottom: 4px;
}

.more-filter-body .el-select {
  width: 180px;
}

.more-filter-body .el-date-editor {
  width: 260px;
}

.card-list.list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.card-list.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
  gap: 12px;
}

.stack-card {
  padding: 12px 14px;
  background: var(--app-surface-color, #fff);
  border-radius: 8px;
  cursor: pointer;
  transition: box-shadow 0.15s;
}

.stack-card:hover {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.stack-card.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.card-head {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.name {
  font-size: 14px;
  font-weight: 600;
}

.tags {
  display: flex;
  gap: 6px;
  margin-top: 8px;
}

.meta {
  margin-top: 4px;
  color: var(--app-text-secondary, #888);
  font-size: 12px;
}

.notes {
  margin-top: 4px;
  color: var(--app-text-secondary, #888);
  font-size: 12px;
}

.price {
  color: var(--app-text-color, #333);
  font-weight: 600;
  white-space: nowrap;
}

.row-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.col-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 8px;
}

.page-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  flex-shrink: 0;
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid var(--el-border-color-lighter, #ebeef5);
}

.fab-add {
  display: none;
}

@media (min-width: 768px) {
  /* 主区上下 padding 20+24=44，页头 49 + 导航 72 */
  .stack-page {
    --stack-page-offset: 165px;
  }
}

@media (max-width: 767px) {
  .page-footer {
    flex-direction: column;
    align-items: stretch;
  }

  .page-footer .el-pagination {
    justify-content: center;
  }

  .footer-actions {
    display: none;
  }

  .fab-add {
    display: block;
    position: fixed;
    right: 16px;
    bottom: calc(16px + env(safe-area-inset-bottom, 0px));
    z-index: 100;
    width: 48px;
    height: 48px;
    border-radius: 50%;
    font-size: 24px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
  }
}
</style>

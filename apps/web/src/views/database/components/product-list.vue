<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { ProductKindEnum, type ModelTypeEnum, type ProductStatusEnum, type ToolTypeEnum } from "@model-stacker/data";
import { ProductDetail } from "@model-stacker/components";
import { getProduct, listProducts } from "../../../api/product";
import { searchManufacturers, type ManufacturerOption } from "../../../api/stack";
import { kindOptions, modelTypeOptions, statusOptions, toolTypeOptions } from "../options";
import { useCatalogDetail, useCatalogPage } from "../use-catalog";
import ProductItem from "./product-item.vue";

const viewMode = ref<"list" | "grid">("list");
const keyword = ref("");
const submittedKeyword = ref("");
const filterKinds = ref<ProductKindEnum[]>([]);
const filterModelTypes = ref<ModelTypeEnum[]>([]);
const filterToolTypes = ref<ToolTypeEnum[]>([]);
const filterManufacturers = ref<number[]>([]);
const filterStatuses = ref<ProductStatusEnum[]>([]);
const moreExpanded = ref<string[]>([]);

const showModelTypes = computed(() => !filterKinds.value.length || filterKinds.value.includes(ProductKindEnum.MODEL));
const showToolTypes = computed(() => !filterKinds.value.length || filterKinds.value.includes(ProductKindEnum.TOOL_SUPPLY));
watch(filterKinds, () => {
  if (!showModelTypes.value) filterModelTypes.value = [];
  if (!showToolTypes.value) filterToolTypes.value = [];
});

const filters = computed(() => ({
  keyword: submittedKeyword.value,
  kinds: filterKinds.value,
  modelTypes: filterModelTypes.value,
  toolTypes: filterToolTypes.value,
  manufacturerIds: filterManufacturers.value,
  statuses: filterStatuses.value,
}));
const hasActiveFilters = computed(() => Object.values(filters.value).some((value) => value.length > 0));
const pageSize = 10;
const { page, total, items, loading, listError, listRetry } = useCatalogPage(filters, pageSize, listProducts);
const { detailOpen, selectedId, detail, detailLoading, detailError, detailRetry, openDetail } = useCatalogDetail(getProduct);

type ManufacturerMatch = ManufacturerOption & { id: number };
const manufacturerOptions = ref<ManufacturerMatch[]>([]);
const manufacturerLoading = ref(false);
const manufacturerError = ref(false);
let manufacturerRequest = 0;

async function findManufacturers(query: string) {
  const request = ++manufacturerRequest;
  manufacturerLoading.value = true;
  manufacturerError.value = false;
  try {
    const found = await searchManufacturers(query);
    if (request !== manufacturerRequest) return;
    const options = new Map(manufacturerOptions.value
      .filter(({ id }) => filterManufacturers.value.includes(id))
      .map((option) => [option.id, option]));
    for (const option of found) {
      if (option.id !== undefined) options.set(option.id, { id: option.id, name: option.name });
    }
    manufacturerOptions.value = [...options.values()];
  } catch {
    if (request === manufacturerRequest) manufacturerError.value = true;
  } finally {
    if (request === manufacturerRequest) manufacturerLoading.value = false;
  }
}

function handleSearch() {
  page.value = 1;
  submittedKeyword.value = keyword.value.trim();
}

function resetMoreFilters() {
  filterManufacturers.value = [];
  filterStatuses.value = [];
}

function clearAllFilters() {
  keyword.value = "";
  handleSearch();
  filterKinds.value = [];
  filterModelTypes.value = [];
  filterToolTypes.value = [];
  resetMoreFilters();
}
</script>

<template>
  <section class="product-list-page">
    <header class="list-header">
      <div class="search-row">
        <el-input
          v-model="keyword"
          placeholder="搜索产品名称、厂家或货号"
          clearable
          @clear="handleSearch"
          @keyup.enter="handleSearch"
        />
        <el-button type="primary" @click="handleSearch">搜索</el-button>
      </div>

      <div class="filter-row">
        <div class="scope-group">
          <span class="group-label">种类</span>
          <el-checkbox-group v-model="filterKinds">
            <el-checkbox-button
              v-for="o in kindOptions"
              :key="o.value"
              :value="o.value"
            >
              {{ o.label }}
            </el-checkbox-button>
          </el-checkbox-group>
        </div>

        <div v-if="showModelTypes" class="scope-group">
          <span class="group-label">模型</span>
          <el-checkbox-group v-model="filterModelTypes">
            <el-checkbox-button
              v-for="o in modelTypeOptions"
              :key="o.value"
              :value="o.value"
            >
              {{ o.label }}
            </el-checkbox-button>
          </el-checkbox-group>
        </div>

        <div v-if="showToolTypes" class="scope-group">
          <span class="group-label">工具</span>
          <el-checkbox-group v-model="filterToolTypes">
            <el-checkbox-button
              v-for="o in toolTypeOptions"
              :key="o.value"
              :value="o.value"
            >
              {{ o.label }}
            </el-checkbox-button>
          </el-checkbox-group>
        </div>

        <el-radio-group v-model="viewMode">
          <el-radio-button value="list">通栏</el-radio-button>
          <el-radio-button value="grid">网格</el-radio-button>
        </el-radio-group>
      </div>

      <div class="filter-row">
        <el-collapse v-model="moreExpanded" class="more-filter">
          <el-collapse-item name="more" title="更多筛选">
            <div class="more-filter-body">
              <el-select
                v-model="filterManufacturers"
                multiple
                collapse-tags
                collapse-tags-tooltip
                clearable
                filterable
                remote
                :remote-method="findManufacturers"
                :loading="manufacturerLoading"
                placeholder="输入名称搜索厂家"
              >
                <el-option
                  v-for="option in manufacturerOptions"
                  :key="option.id"
                  :label="option.name"
                  :value="option.id"
                />
              </el-select>
              <span v-if="manufacturerError" role="status">厂家搜索失败，请重新输入名称</span>

              <el-select
                v-model="filterStatuses"
                multiple
                collapse-tags
                collapse-tags-tooltip
                clearable
                placeholder="产品状态"
              >
                <el-option
                  v-for="o in statusOptions"
                  :key="o.value"
                  :label="o.label"
                  :value="o.value"
                />
              </el-select>

              <el-button @click="resetMoreFilters">清空</el-button>
            </div>
          </el-collapse-item>
        </el-collapse>

        <el-button
          v-if="hasActiveFilters"
          link
          type="primary"
          @click="clearAllFilters"
        >
          清空全部筛选
        </el-button>
      </div>
    </header>

    <el-skeleton v-if="loading" animated :rows="3" />
    <el-empty v-else-if="listError" description="产品资料加载失败">
      <el-button @click="listRetry++">重试</el-button>
    </el-empty>
    <div v-else-if="items.length" class="card-list" :class="viewMode">
      <ProductItem
        v-for="item in items"
        :key="item.id"
        :item="item"
        :view-mode="viewMode"
        @select="openDetail(item.id)"
      />
    </div>

    <el-empty v-else description="暂无资料记录" />

    <footer v-if="total > 0 && !listError" class="page-footer">
      <el-pagination
        v-model:current-page="page"
        :page-size="pageSize"
        :total="total"
        :pager-count="5"
        layout="total, prev, pager, next"
        background
      />
    </footer>

    <el-dialog
      v-model="detailOpen"
      title="产品详情"
      width="min(640px, calc(100% - 24px))"
      @close="selectedId = undefined"
    >
      <el-skeleton v-if="detailLoading" animated :rows="3" />
      <el-empty v-else-if="detailError" description="产品详情加载失败">
        <el-button @click="detailRetry++">重试</el-button>
      </el-empty>
      <template v-else-if="detail">
        <ProductDetail :item="detail" :manufacturer-name="detail.manufacturerName" :theme-name="detail.themeName" />
        <div v-if="detail.competitors.length" class="competitors">
          <span>竞品</span>
          <el-button v-for="competitor in detail.competitors" :key="competitor.id" link type="primary" @click="openDetail(competitor.id)">
            {{ competitor.name }}
          </el-button>
        </div>
      </template>
    </el-dialog>
  </section>
</template>

<style lang="scss" scoped>
.product-list-page {
  display: flex;
  flex-direction: column;
}

.list-header {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 12px;
  padding: 12px 12px 0;
  background: var(--app-surface-color, #fff);
}

.search-row {
  display: flex;
  gap: 8px;
}

.filter-row {
  display: flex;
  align-items: flex-start;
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

.group-label {
  font-size: 13px;
  color: var(--app-text-secondary, #888);
  white-space: nowrap;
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

.card-list.list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.card-list.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 12px;
}

.page-footer {
  display: flex;
  align-items: center;
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid var(--el-border-color-lighter, #ebeef5);

  @media (max-width: 767px) {
    justify-content: center;
  }
}

.competitors {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 16px;
}
</style>

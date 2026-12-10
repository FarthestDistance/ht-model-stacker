<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import type { CommonStatusEnum, Manufacturer } from "@model-stacker/data";
import { ManufacturerDetail } from "@model-stacker/components";
import { getManufacturer, listManufacturerCountries, listManufacturers } from "../../../api/manufacturer";
import { commonStatusOptions } from "../options";
import ManufacturerItem from "./manufacturer-item.vue";

const viewMode = ref<"list" | "grid">("list");
const keyword = ref("");
const submittedKeyword = ref("");
const moreExpanded = ref<string[]>([]);
const filterStatuses = ref<CommonStatusEnum[]>([]);
const filterCountries = ref<string[]>([]);
const countries = ref<string[]>([]);
const countriesError = ref(false);
const page = ref(1);
const pageSize = 10;
const total = ref(0);
const items = ref<Manufacturer[]>([]);
const loading = ref(false);
const listError = ref(false);
const listRetry = ref(0);

const detailOpen = ref(false);
const selectedId = ref<Manufacturer["id"]>();
const detail = ref<Manufacturer>();
const detailLoading = ref(false);
const detailError = ref(false);
const detailRetry = ref(0);

const hasActiveFilters = computed(
  () => !!submittedKeyword.value || filterStatuses.value.length > 0 || filterCountries.value.length > 0,
);

async function loadCountries() {
  countriesError.value = false;
  try {
    countries.value = await listManufacturerCountries();
  } catch {
    countriesError.value = true;
  }
}

onMounted(loadCountries);

watch([filterStatuses, filterCountries], () => {
  page.value = 1;
});

watch([submittedKeyword, filterStatuses, filterCountries, page, listRetry], async (_, __, onCleanup) => {
  let stale = false;
  onCleanup(() => { stale = true; });
  loading.value = true;
  listError.value = false;
  items.value = [];
  try {
    const result = await listManufacturers({
      page: page.value,
      pageSize,
      keyword: submittedKeyword.value,
      countries: filterCountries.value,
      statuses: filterStatuses.value,
    });
    if (stale) return;
    total.value = result.total;
    const lastPage = Math.max(1, Math.ceil(result.total / pageSize));
    if (page.value > lastPage) {
      page.value = lastPage;
      return;
    }
    items.value = result.items;
  } catch {
    if (!stale) listError.value = true;
  } finally {
    if (!stale) loading.value = false;
  }
}, { immediate: true });

watch([selectedId, detailRetry], async ([id], _, onCleanup) => {
  let stale = false;
  onCleanup(() => { stale = true; });
  detail.value = undefined;
  detailError.value = false;
  detailLoading.value = id !== undefined;
  if (id === undefined) return;
  try {
    const result = await getManufacturer(id);
    if (!stale) detail.value = result;
  } catch {
    if (!stale) detailError.value = true;
  } finally {
    if (!stale) detailLoading.value = false;
  }
});

function handleSearch() {
  page.value = 1;
  submittedKeyword.value = keyword.value.trim();
}

function resetMoreFilters() {
  filterStatuses.value = [];
  filterCountries.value = [];
}

function clearAllFilters() {
  keyword.value = "";
  handleSearch();
  resetMoreFilters();
}

function handleItemClick(item: Manufacturer) {
  selectedId.value = item.id;
  detailOpen.value = true;
}
</script>

<template>
  <section class="mfr-list-page">
    <header class="list-header">
      <div class="search-row">
        <el-input
          v-model="keyword"
          placeholder="搜索厂家名称、全称或国家"
          clearable
          @clear="handleSearch"
          @keyup.enter="handleSearch"
        />
        <el-button type="primary" @click="handleSearch">搜索</el-button>
      </div>

      <div class="filter-row">
        <el-radio-group v-model="viewMode">
          <el-radio-button value="list">通栏</el-radio-button>
          <el-radio-button value="grid">网格</el-radio-button>
        </el-radio-group>

        <div class="filter-actions">
          <el-collapse v-model="moreExpanded" class="more-filter">
            <el-collapse-item name="more" title="更多筛选">
              <div class="more-filter-body">
                <el-select
                  v-model="filterCountries"
                  multiple
                  collapse-tags
                  collapse-tags-tooltip
                  clearable
                  filterable
                  placeholder="国家/地区"
                >
                  <el-option
                    v-for="c in countries"
                    :key="c"
                    :label="c"
                    :value="c"
                  />
                </el-select>
                <el-button v-if="countriesError" link type="primary" @click="loadCountries">
                  重新加载国家/地区
                </el-button>

                <el-select
                  v-model="filterStatuses"
                  multiple
                  collapse-tags
                  collapse-tags-tooltip
                  clearable
                  placeholder="状态"
                >
                  <el-option
                    v-for="o in commonStatusOptions"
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
      </div>
    </header>

    <el-skeleton v-if="loading" animated :rows="3" />
    <el-empty v-else-if="listError" description="厂家资料加载失败">
      <el-button @click="listRetry++">重试</el-button>
    </el-empty>
    <div v-else-if="items.length" class="card-list" :class="viewMode">
      <ManufacturerItem
        v-for="item in items"
        :key="item.id"
        :item="item"
        @select="handleItemClick"
      />
    </div>

    <el-empty v-else description="暂无厂家资料" />

    <footer v-if="total > 0 && !listError" class="page-footer">
      <el-pagination
        v-model:current-page="page"
        :page-size="pageSize"
        :total="total"
        layout="total, prev, pager, next"
        background
      />
    </footer>

    <el-dialog
      v-model="detailOpen"
      title="厂家详情"
      width="min(640px, calc(100% - 24px))"
      @close="selectedId = undefined"
    >
      <el-skeleton v-if="detailLoading" animated :rows="3" />
      <el-empty v-else-if="detailError" description="厂家详情加载失败">
        <el-button @click="detailRetry++">重试</el-button>
      </el-empty>
      <ManufacturerDetail v-else-if="detail" :item="detail" />
    </el-dialog>
  </section>
</template>

<style lang="scss" scoped>
.mfr-list-page {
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

.filter-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.more-filter {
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
  gap: 8px;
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
</style>

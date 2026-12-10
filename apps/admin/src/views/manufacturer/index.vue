<script setup lang="ts">
import { ref, watch } from 'vue';
import { ElMessage, ElMessageBox, type FormInstance } from 'element-plus';
import {
  ManufacturerFields, commonStatusLabels, commonStatusOptions, commonStatusTagTypes, reviewStatusLabels,
} from '@model-stacker/components';
import { CommonStatusEnum, type Manufacturer, type ManufacturerWriteInput } from '@model-stacker/data';
import { createManufacturer, deleteManufacturer, getManufacturer, listManufacturers, updateManufacturer } from '@/api/manufacturer';

function emptyForm() {
  return {
    name: '', fullName: '', country: '', website: '', description: '', logoUrl: '',
    status: CommonStatusEnum.ACTIVE as CommonStatusEnum,
  };
}

const keyword = ref('');
const submittedKeyword = ref('');
const status = ref<CommonStatusEnum>();
const page = ref(1);
const pageSize = 20;
const total = ref(0);
const rows = ref<Manufacturer[]>([]);
const loading = ref(false);
const loadError = ref('');
const refresh = ref(0);
const formRef = ref<FormInstance>();
const form = ref(emptyForm());
const editorOpen = ref(false);
const editingId = ref<number>();
const editorLoading = ref(false);
const saving = ref(false);
const saveError = ref('');
const removingId = ref<number>();
let initialForm = emptyForm();

function search() {
  page.value = 1;
  submittedKeyword.value = keyword.value.trim();
  refresh.value++;
}

watch(status, () => { page.value = 1; }, { flush: 'sync' });
watch([page, status, submittedKeyword, refresh], async ([currentPage, currentStatus, term], _, onCleanup) => {
  let stale = false;
  onCleanup(() => { stale = true; });
  loading.value = true;
  loadError.value = '';
  try {
    const result = await listManufacturers({ page: currentPage, pageSize, keyword: term, status: currentStatus });
    if (stale) return;
    total.value = result.total;
    const lastPage = Math.max(1, Math.ceil(result.total / pageSize));
    if (currentPage > lastPage) {
      page.value = lastPage;
      return;
    }
    rows.value = result.items;
  } catch (error) {
    if (!stale) {
      rows.value = [];
      loadError.value = (error as Error).message;
    }
  } finally {
    if (!stale) loading.value = false;
  }
}, { immediate: true });

async function openEditor(id?: number) {
  editingId.value = id;
  form.value = emptyForm();
  saveError.value = '';
  editorOpen.value = true;
  if (id === undefined) return;
  editorLoading.value = true;
  try {
    const row = await getManufacturer(id);
    form.value = {
      name: row.name, fullName: row.fullName ?? '', country: row.country ?? '', website: row.website ?? '',
      description: row.description ?? '', logoUrl: row.logoUrl ?? '', status: row.status,
    };
    initialForm = { ...form.value };
  } catch (error) {
    editorOpen.value = false;
    ElMessage.error((error as Error).message);
  } finally {
    editorLoading.value = false;
  }
}

async function save() {
  if (saving.value || editorLoading.value || !formRef.value) return;
  saving.value = true;
  saveError.value = '';
  try {
    if (!await formRef.value.validate().catch(() => false)) return;
    const input: ManufacturerWriteInput = { ...form.value };
    if (editingId.value === undefined) {
      await createManufacturer(input);
    } else {
      const changes = Object.fromEntries(Object.entries(input).filter(([key, value]) => value !== initialForm[key as keyof typeof initialForm]));
      if (Object.keys(changes).length) await updateManufacturer(editingId.value, changes);
    }
    editorOpen.value = false;
    ElMessage.success('厂家资料已保存');
    refresh.value++;
  } catch (error) {
    saveError.value = (error as Error).message;
  } finally {
    saving.value = false;
  }
}

async function remove(row: Manufacturer) {
  if (removingId.value !== undefined) return;
  removingId.value = row.id;
  try {
    await ElMessageBox.confirm(`确定删除「${row.name}」？`, '删除厂家', {
      confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning',
    });
    await deleteManufacturer(row.id);
    ElMessage.success('厂家已删除');
    refresh.value++;
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') ElMessage.error((error as Error).message);
  } finally {
    removingId.value = undefined;
  }
}
</script>

<template>
  <section class="page">
    <h2>厂家管理</h2>
    <div class="toolbar">
      <el-input v-model="keyword" clearable placeholder="搜索简称、全称或国家/地区" @clear="search" @keyup.enter="search" />
      <el-select v-model="status" clearable placeholder="厂家状态">
        <el-option v-for="option in commonStatusOptions" :key="option.value" :label="option.label" :value="option.value" />
      </el-select>
      <el-button @click="search">搜索</el-button>
      <el-button type="primary" @click="openEditor()">新增厂家</el-button>
    </div>

    <el-alert v-if="loadError" :title="loadError" type="error" :closable="false" />
    <el-table v-else v-loading="loading" :data="rows" row-key="id" empty-text="暂无厂家资料">
      <el-table-column prop="name" label="简称" min-width="150" />
      <el-table-column prop="fullName" label="全称" min-width="170" />
      <el-table-column prop="country" label="国家/地区" min-width="115" />
      <el-table-column label="状态" width="90">
        <template #default="{ row }">
          <el-tag :type="commonStatusTagTypes[row.status as CommonStatusEnum]">{{ commonStatusLabels[row.status as CommonStatusEnum] }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="审核状态" width="105">
        <template #default="{ row }">{{ reviewStatusLabels[row.reviewStatus as Manufacturer['reviewStatus']] }}</template>
      </el-table-column>
      <el-table-column prop="dataUpdatedAt" label="数据更新时间" min-width="168" />
      <el-table-column label="操作" width="140" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="openEditor(row.id)">编辑</el-button>
          <el-button link type="danger" :loading="removingId === row.id" @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <el-pagination v-if="total && !loadError" v-model:current-page="page" :total="total" :page-size="pageSize"
      layout="total, prev, pager, next" />

    <el-dialog v-model="editorOpen" :title="editingId === undefined ? '新增厂家' : '编辑厂家'"
      width="min(600px, calc(100% - 32px))" destroy-on-close :show-close="!saving && !editorLoading"
      :close-on-click-modal="false" :close-on-press-escape="!saving && !editorLoading">
      <el-skeleton v-if="editorLoading" animated :rows="5" />
      <el-form v-else ref="formRef" :model="form" :disabled="saving" label-width="104px" @submit.prevent="save">
        <ManufacturerFields :form="form" />
        <el-form-item label="图标地址">
          <el-input v-model="form.logoUrl" placeholder="https://..." />
        </el-form-item>
        <el-alert v-if="saveError" :title="saveError" type="error" :closable="false" />
      </el-form>
      <template #footer>
        <el-button :disabled="saving || editorLoading" @click="editorOpen = false">取消</el-button>
        <el-button type="primary" :loading="saving" :disabled="editorLoading" @click="save">保存</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<style lang="scss" scoped>
.page {
  display: flex;
  flex-direction: column;
  gap: 16px;

  h2 {
    margin: 0;
  }
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;

  .el-input {
    width: 260px;
  }

  .el-select {
    width: 140px;
  }

  .el-button + .el-button {
    margin-left: 0;
  }
}
</style>

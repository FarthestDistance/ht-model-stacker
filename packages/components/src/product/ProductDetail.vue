<script setup lang="ts">
import { computed } from 'vue';
import { ProductKindEnum, type Product } from '@model-stacker/data';
import StatusTag from '../common/StatusTag.vue';
import DataSourceBadge from '../common/DataSourceBadge.vue';
import {
  kindLabels,
  kindTagTypes,
  materialLabels,
  modelScaleLabels,
  modelTypeLabels,
  productStatusLabels,
  productStatusTagTypes,
  toolTypeLabels,
} from '../options';

const props = defineProps<{ item: Product; manufacturerName?: string; themeName?: string }>();

function webImages(images: Product['photos']) {
  return images.filter(({ url }) => /^https?:\/\//i.test(url));
}

const manuals = computed(() => webImages(props.item.manuals));
const photos = computed(() => webImages(props.item.photos));
const photoUrls = computed(() => photos.value.map(({ url }) => url));
</script>

<template>
  <div class="product-detail">
    <header class="detail-header">
      <h3 class="name">{{ item.name }}</h3>
      <StatusTag :label="kindLabels[item.kind]" :type="kindTagTypes[item.kind]" />
      <StatusTag :label="productStatusLabels[item.status]" :type="productStatusTagTypes[item.status]" />
      <DataSourceBadge :value="item.dataSource" />
    </header>

    <el-descriptions :column="2" border size="small">
      <el-descriptions-item label="官方名称">{{ item.officialName || '-' }}</el-descriptions-item>
      <el-descriptions-item label="货号/型号">{{ item.modelNo || '-' }}</el-descriptions-item>
      <el-descriptions-item label="厂家">{{ manufacturerName || '-' }}</el-descriptions-item>
      <el-descriptions-item label="产品分类">{{ themeName || '-' }}</el-descriptions-item>
      <el-descriptions-item label="发售日期">{{ item.releaseDate ?? item.year ?? '-' }}</el-descriptions-item>
      <el-descriptions-item label="比例">{{ item.scale ? modelScaleLabels[item.scale as keyof typeof modelScaleLabels] ?? item.scale : '-' }}</el-descriptions-item>
      <el-descriptions-item label="种类">{{ kindLabels[item.kind] }}</el-descriptions-item>
      <el-descriptions-item v-if="item.kind === ProductKindEnum.MODEL" label="模型子类">
        <template v-if="item.modelTypes?.length">
          <el-tag v-for="t in item.modelTypes" :key="t" size="small" class="tag">
            {{ modelTypeLabels[t as keyof typeof modelTypeLabels] ?? t }}
          </el-tag>
        </template>
        <span v-else>-</span>
      </el-descriptions-item>
      <el-descriptions-item v-if="item.kind === ProductKindEnum.TOOL_SUPPLY" label="工具子类">
        {{ item.toolType ? toolTypeLabels[item.toolType as keyof typeof toolTypeLabels] ?? item.toolType : '-' }}
      </el-descriptions-item>
      <el-descriptions-item label="材质">
        {{ item.material ? materialLabels[item.material as keyof typeof materialLabels] ?? item.material : '-' }}
      </el-descriptions-item>
      <el-descriptions-item label="简介" :span="2">{{ item.description || '-' }}</el-descriptions-item>
      <el-descriptions-item label="说明书来源" :span="2">
        <DataSourceBadge :value="item.manualsSource" />
      </el-descriptions-item>
      <el-descriptions-item label="照片来源" :span="2">
        <DataSourceBadge :value="item.photosSource" />
      </el-descriptions-item>
      <el-descriptions-item label="创建时间">{{ item.createdAt }}</el-descriptions-item>
      <el-descriptions-item label="更新时间">{{ item.updatedAt }}</el-descriptions-item>
      <el-descriptions-item v-if="item.dataUpdatedAt" label="数据更新时间">{{ item.dataUpdatedAt }}</el-descriptions-item>
    </el-descriptions>

    <div v-if="manuals.length" class="resources">
      <span class="section-label">说明书</span>
      <a v-for="(manual, index) in manuals" :key="index" :href="manual.url" target="_blank" rel="noopener noreferrer">
        {{ manual.alt || `说明书 ${index + 1}` }}
      </a>
    </div>

    <div v-if="photos.length" class="resources">
      <span class="section-label">照片</span>
      <el-image
        v-for="(photo, index) in photos"
        :key="index"
        class="photo"
        :src="photo.thumbnailUrl || photo.url"
        :alt="photo.alt || item.name"
        :preview-src-list="photoUrls"
        :initial-index="index"
        fit="cover"
        preview-teleported
        lazy
      />
    </div>

    <div v-if="item.tags?.length" class="tags-section">
      <span class="section-label">标签</span>
      <el-tag v-for="tag in item.tags" :key="tag" size="small" type="info" class="tag">
        {{ tag }}
      </el-tag>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.product-detail {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.detail-header {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.name {
  margin: 0;
  font-size: 18px;
  flex: 1;
}

.tags-section,
.resources {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.photo {
  width: 88px;
  height: 88px;
  border-radius: 6px;
}

.section-label {
  font-size: 13px;
  color: var(--el-text-color-secondary, #909399);
}

.tag {
  margin-right: 4px;
}
</style>

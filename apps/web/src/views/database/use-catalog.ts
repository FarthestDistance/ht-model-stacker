import { ref, shallowRef, watch, type ComputedRef } from 'vue';
import type { PageQuery, Pagination } from '@model-stacker/data';

export function useCatalogPage<Item, Filters>(
  filters: ComputedRef<Filters>, pageSize: number, list: (query: Filters & PageQuery) => Promise<Pagination<Item>>,
) {
  const page = ref(1);
  const total = ref(0);
  const items = shallowRef<Item[]>([]);
  const loading = ref(false);
  const listError = ref(false);
  const listRetry = ref(0);

  watch(filters, () => { page.value = 1; }, { flush: 'sync' });
  watch([filters, page, listRetry], async ([criteria, currentPage], _, onCleanup) => {
    let stale = false;
    onCleanup(() => { stale = true; });
    loading.value = true;
    listError.value = false;
    items.value = [];
    try {
      const result = await list({ ...criteria, page: currentPage, pageSize });
      if (stale) return;
      total.value = result.total;
      const lastPage = Math.max(1, Math.ceil(result.total / pageSize));
      if (currentPage > lastPage) {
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

  return { page, total, items, loading, listError, listRetry };
}

export function useCatalogDetail<Item>(getById: (id: number) => Promise<Item>) {
  const detailOpen = ref(false);
  const selectedId = ref<number>();
  const detail = shallowRef<Item>();
  const detailLoading = ref(false);
  const detailError = ref(false);
  const detailRetry = ref(0);

  watch([selectedId, detailRetry], async ([id], _, onCleanup) => {
    let stale = false;
    onCleanup(() => { stale = true; });
    detail.value = undefined;
    detailError.value = false;
    detailLoading.value = id !== undefined;
    if (id === undefined) return;
    try {
      const result = await getById(id);
      if (!stale) detail.value = result;
    } catch {
      if (!stale) detailError.value = true;
    } finally {
      if (!stale) detailLoading.value = false;
    }
  });

  function openDetail(id: number) {
    selectedId.value = id;
    detailOpen.value = true;
  }

  return { detailOpen, selectedId, detail, detailLoading, detailError, detailRetry, openDetail };
}

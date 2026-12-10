import type { Pagination, ProductCatalogDetail, ProductCatalogItem, ProductCatalogQuery } from '@model-stacker/data';
import { request } from './client';

export function listProducts(query: ProductCatalogQuery): Promise<Pagination<ProductCatalogItem>> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    for (const entry of [value ?? []].flat()) params.append(key, String(entry));
  }
  return request(`/products?${params}`);
}

export function getProduct(id: number): Promise<ProductCatalogDetail> {
  return request(`/products/${id}`);
}

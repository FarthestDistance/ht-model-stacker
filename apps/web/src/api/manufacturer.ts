import type { Manufacturer, ManufacturerQuery, Pagination } from '@model-stacker/data';
import { request } from './client';

type ManufacturerFilters = Pick<ManufacturerQuery, 'page' | 'pageSize' | 'keyword'> & {
  countries: string[];
  statuses: NonNullable<ManufacturerQuery['status']>[];
};

export function listManufacturers(filters: ManufacturerFilters) {
  const params = new URLSearchParams();
  if (filters.page !== undefined) params.set('page', String(filters.page));
  if (filters.pageSize !== undefined) params.set('pageSize', String(filters.pageSize));
  if (filters.keyword) params.set('keyword', filters.keyword);
  filters.countries.forEach((country) => params.append('countries', country));
  filters.statuses.forEach((status) => params.append('statuses', status));
  return request<Pagination<Manufacturer>>(`/manufacturers?${params}`);
}

export function listManufacturerCountries() {
  return request<string[]>('/manufacturers/countries');
}

export function getManufacturer(id: Manufacturer['id']) {
  return request<Manufacturer>(`/manufacturers/${id}`);
}

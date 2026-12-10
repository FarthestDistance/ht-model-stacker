import type { Manufacturer, ManufacturerQuery, ManufacturerWriteInput, Pagination } from '@model-stacker/data';
import { request } from './client';

const base = '/admin/manufacturers';

export function listManufacturers(query: ManufacturerQuery) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== '') params.set(key, String(value));
  }
  return request<Pagination<Manufacturer>>(`${base}?${params}`);
}

export function getManufacturer(id: number) {
  return request<Manufacturer>(`${base}/${id}`);
}

export function createManufacturer(input: ManufacturerWriteInput) {
  return request<Manufacturer>(base, { method: 'POST', body: JSON.stringify(input) });
}

export function updateManufacturer(id: number, changes: Partial<ManufacturerWriteInput>) {
  return request<Manufacturer>(`${base}/${id}`, { method: 'PATCH', body: JSON.stringify(changes) });
}

export function deleteManufacturer(id: number) {
  return request<{ id: number }>(`${base}/${id}`, { method: 'DELETE' });
}

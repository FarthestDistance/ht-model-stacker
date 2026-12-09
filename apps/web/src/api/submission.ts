import type {
  ManufacturerSubmission,
  ManufacturerSubmissionInput,
  ProductSubmission,
  ProductSubmissionInput,
  ReviewStatusEnum,
  Pagination,
} from '@model-stacker/data';
import { request } from './client';

/** 提交厂家资料 */
export function submitManufacturer(payload: ManufacturerSubmissionInput) {
  return request<ManufacturerSubmission>('/submissions/manufacturers', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/** 提交产品资料 */
export function submitProduct(payload: ProductSubmissionInput) {
  return request<ProductSubmission>('/submissions/products', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/** 我的厂家提交列表 */
export function listMyManufacturerSubmissions(params: {
  reviewStatus?: ReviewStatusEnum;
  page?: number;
  pageSize?: number;
}) {
  const qs = new URLSearchParams(params as Record<string, string>).toString();
  return request<Pagination<ManufacturerSubmission>>(`/submissions/my/manufacturers?${qs}`);
}

/** 我的产品提交列表 */
export function listMyProductSubmissions(params: {
  reviewStatus?: ReviewStatusEnum;
  page?: number;
  pageSize?: number;
}) {
  const qs = new URLSearchParams(params as Record<string, string>).toString();
  return request<Pagination<ProductSubmission>>(`/submissions/my/products?${qs}`);
}

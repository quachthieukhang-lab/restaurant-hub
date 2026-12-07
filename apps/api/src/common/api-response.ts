import type { ApiResponse, PaginationMeta } from '@restaurant-hub/shared';

export function ok<T>(data: T, meta?: PaginationMeta): ApiResponse<T> {
  return meta ? { success: true, data, error: null, meta } : { success: true, data, error: null };
}

export function fail(error: string): ApiResponse<null> {
  return { success: false, data: null, error };
}

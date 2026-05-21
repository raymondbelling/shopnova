import type { ApiResponse, PaginationMeta, PaginatedResponse } from '@shopnova/types';

export function ok<T>(data: T): ApiResponse<T> {
  return { success: true, data };
}

export function paginated<T>(data: T[], meta: PaginationMeta): PaginatedResponse<T> {
  return { success: true, data, meta };
}

export function err(message: string, code?: string, details?: Record<string, string>): ApiResponse {
  return { success: false, error: message, code, details };
}

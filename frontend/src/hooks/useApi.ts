import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../config/api";
import type { PaginatedResponse } from "../types";

export function useList<T>(
  key: string,
  url: string,
  params?: Record<string, unknown>
) {
  return useQuery<PaginatedResponse<T>>({
    queryKey: [key, params],
    queryFn: async () => {
      const { data } = await api.get(url, { params });
      return data;
    },
  });
}

export function useDetail<T>(key: string, url: string, enabled = true) {
  return useQuery<T>({
    queryKey: [key, url],
    queryFn: async () => {
      const { data } = await api.get(url);
      return data;
    },
    enabled,
  });
}

export function useCreate<TData, TResult = TData>(
  key: string,
  url: string
) {
  const qc = useQueryClient();
  return useMutation<TResult, Error, TData>({
    mutationFn: async (body) => {
      const { data } = await api.post(url, body);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [key] });
    },
  });
}

export function useUpdate<TData, TResult = TData>(
  key: string,
  url: string
) {
  const qc = useQueryClient();
  return useMutation<TResult, Error, TData>({
    mutationFn: async (body) => {
      const { data } = await api.put(url, body);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [key] });
    },
  });
}

export function useDelete(key: string, url: string) {
  const qc = useQueryClient();
  return useMutation<void, Error, void>({
    mutationFn: async () => {
      await api.delete(url);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [key] });
    },
  });
}

export function useUpload(key: string, url: string) {
  const qc = useQueryClient();
  return useMutation<unknown, Error, FormData>({
    mutationFn: async (formData) => {
      const { data } = await api.post(url, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [key] });
    },
  });
}

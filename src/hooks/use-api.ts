"use client";
import { useCallback, useEffect, useState } from "react";

export interface ApiResult<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export function useApi<T>(url: string | null, options?: RequestInit): ApiResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState<boolean>(!!url);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!url) {
      setData(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(url, {
        credentials: "include",
        headers: { "Content-Type": "application/json", ...(options?.headers || {}) },
        ...options,
      });
      if (res.status === 401) {
        setData(null);
        setError("Unauthorized");
      } else if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setError(j.error || `Request failed (${res.status})`);
      } else {
        const j = await res.json();
        setData(j);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [url]);

  useEffect(() => { fetchData(); }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
}

export async function apiPost(url: string, body?: unknown): Promise<{ ok?: boolean; error?: string; [k: string]: unknown }> {
  const res = await fetch(url, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error || `Request failed (${res.status})`);
  return j;
}

export async function apiPatch(url: string, body?: unknown): Promise<{ ok?: boolean; error?: string; [k: string]: unknown }> {
  const res = await fetch(url, {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error || `Request failed (${res.status})`);
  return j;
}

export async function apiDelete(url: string): Promise<{ ok?: boolean; error?: string; [k: string]: unknown }> {
  const res = await fetch(url, { method: "DELETE", credentials: "include" });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error || `Request failed (${res.status})`);
  return j;
}

export async function apiUpload(url: string, formData: FormData): Promise<{ ok?: boolean; error?: string; [k: string]: unknown }> {
  const res = await fetch(url, { method: "POST", credentials: "include", body: formData });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error || `Request failed (${res.status})`);
  return j;
}

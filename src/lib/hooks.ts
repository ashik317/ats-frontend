"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api, fetchAll } from "./api";
import { useAuth } from "./auth";
import type { Company } from "./types";

/** GETs `path` and re-fetches when it changes. Pass null to skip. */
export function useApi<T>(path: string | null) {
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(!!path);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!path) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    api<T>(path)
      .then((result) => !cancelled && setData(result))
      .catch((err) => !cancelled && setError(err))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [path, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { data, error, loading, reload, setData };
}

/** Runs any async loader and keeps its result; `deps` decide when it reruns. */
export function useLoader<T>(loader: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    loaderRef
      .current()
      .then((result) => !cancelled && setData(result))
      .catch((err) => !cancelled && setError(err))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { data, error, loading, reload, setData };
}

// The API lists every company to every signed-in user. A recruiter manages only
// the companies they are a member of; the members endpoint answers 404 for the
// rest, so we ask it once per company and cache the answer.
let managedCache: { key: string; promise: Promise<Company[]> } | null = null;

export function invalidateManagedCompanies() {
  managedCache = null;
}

async function loadManagedCompanies(isAdmin: boolean): Promise<Company[]> {
  const companies = await fetchAll<Company>("/company-list/");
  if (isAdmin) return companies;
  const checks = await Promise.all(
    companies.map((company) =>
      api(`/company-list/${company.alias}/members/`)
        .then(() => true)
        .catch(() => false),
    ),
  );
  return companies.filter((_, index) => checks[index]);
}

export function useManagedCompanies() {
  const { user, isAdmin, isStaff } = useAuth();
  const key = `${user?.alias}:${isAdmin}`;
  const result = useLoader<Company[]>(() => {
    if (!isStaff) return Promise.resolve([]);
    if (!managedCache || managedCache.key !== key) {
      managedCache = { key, promise: loadManagedCompanies(isAdmin) };
      managedCache.promise.catch(() => (managedCache = null));
    }
    return managedCache.promise;
  }, [key, isStaff]);
  return {
    ...result,
    reload: () => {
      invalidateManagedCompanies();
      result.reload();
    },
  };
}

/** Debounces a value, for search boxes. */
export function useDebounced<T>(value: T, delay = 350) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

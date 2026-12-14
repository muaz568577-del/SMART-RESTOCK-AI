import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useApp } from '../context/AppContext';
import type { Dataset } from '../types';
import { getDataset, type Source } from './api';
import { applyOrders } from './derive';
import { normalizeDataset } from './normalizeDataset';
import {
  fetchAllProducts,
  fetchCategories,
  fetchProductById,
  type DummyProduct,
  type DummyCategory,
} from './dummyjson';

export interface StoreData {
  dataset: Dataset | null;
  source: Source;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}

export function useStoreData(): StoreData {
  const { storeType, uploaded, orders } = useApp();
  const query = useQuery({
    queryKey: ['dataset', storeType],
    queryFn: () => getDataset(storeType),
    staleTime: 60_000,
    retry: 1,
    enabled: uploaded === null,
  });

  const dataset = useMemo(() => {
    const base = normalizeDataset(uploaded ?? query.data?.data);
    return base ? applyOrders(base, orders ?? {}) : null;
  }, [uploaded, query.data, orders]);

  return {
    dataset,
    source: uploaded ? 'demo' : (query.data?.source ?? 'demo'),
    isLoading: uploaded ? false : query.isLoading,
    error: uploaded ? null : (query.error as Error | null),
    refetch: () => void query.refetch(),
  };
}

export function useStoreRows() {
  const { dataset, ...rest } = useStoreData();
  return { dataset, ...rest };
}

export interface DummyCatalog {
  products: DummyProduct[];
  categories: DummyCategory[];
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}

export function useDummyCatalog(): DummyCatalog {
  const productsQuery = useQuery({
    queryKey: ['dummyjson', 'products'],
    queryFn: fetchAllProducts,
    staleTime: 5 * 60_000,
    retry: 1,
  });
  const categoriesQuery = useQuery({
    queryKey: ['dummyjson', 'categories'],
    queryFn: fetchCategories,
    staleTime: 60 * 60_000,
    retry: 1,
  });

  return {
    products: productsQuery.data ?? [],
    categories: categoriesQuery.data ?? [],
    isLoading: productsQuery.isLoading || categoriesQuery.isLoading,
    error: (productsQuery.error as Error | null) ?? (categoriesQuery.error as Error | null),
    refetch: () => {
      void productsQuery.refetch();
      void categoriesQuery.refetch();
    },
  };
}

export function useDummyProduct(id: string | undefined): {
  product: DummyProduct | null;
  isLoading: boolean;
  error: Error | null;
} {
  const query = useQuery({
    queryKey: ['dummyjson', 'product', id],
    queryFn: () => fetchProductById(id as string),
    enabled: Boolean(id),
    staleTime: 5 * 60_000,
    retry: 1,
  });
  return {
    product: query.data ?? null,
    isLoading: query.isLoading,
    error: (query.error as Error | null) ?? null,
  };
}

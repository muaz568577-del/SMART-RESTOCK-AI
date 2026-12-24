import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import type { Dataset } from '../types';
import { getDataset, type Source } from './api';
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
  const { storeType, uploaded, shop } = useApp();
  const { user } = useAuth();
  const query = useQuery({
    queryKey: ['dataset', storeType, user?.id ?? null, shop.name],
    queryFn: () => getDataset(storeType, shop.name),
    staleTime: 60_000,
    retry: 1,
    enabled: uploaded === null && Boolean(user),
  });

  const dataset = useMemo(() => normalizeDataset(uploaded ?? query.data?.data), [uploaded, query.data]);

  return {
    dataset,
    source: uploaded ? 'live' : (query.data?.source ?? 'empty'),
    isLoading: uploaded ? false : Boolean(user) && query.isLoading,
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

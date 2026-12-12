import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useApp } from '../context/AppContext';
import type { Dataset } from '../types';
import { getDataset, type Source } from './api';
import { applyOrders } from './derive';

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
    const base = uploaded ?? query.data?.data ?? null;
    return base ? applyOrders(base, orders) : null;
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

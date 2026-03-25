/**
 * Data Fetching Optimization Hooks
 * 
 * Custom hooks for optimized data fetching with caching, stale-while-revalidate,
 * and automatic refetch strategies
 */

import { useEffect, useState, useRef, useCallback } from 'react';

interface CacheEntry<T> {
    data: T;
    timestamp: number;
}

// Simple in-memory cache
const cache = new Map<string, CacheEntry<any>>();

interface UseCachedDataOptions {
    cacheTime?: number; // How long to cache data (ms)
    staleTime?: number; // How long before data is considered stale (ms)
    refetchOnMount?: boolean;
    refetchOnWindowFocus?: boolean;
}

/**
 * Custom hook for cached data fetching with stale-while-revalidate strategy
 */
export function useCachedData<T>(
    key: string,
    fetchFn: () => Promise<T>,
    options: UseCachedDataOptions = {}
) {
    const {
        cacheTime = 5 * 60 * 1000, // 5 minutes
        staleTime = 30 * 1000, // 30 seconds
        refetchOnMount = false,
        refetchOnWindowFocus = false
    } = options;

    const [data, setData] = useState<T | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<Error | null>(null);
    const [isStale, setIsStale] = useState(false);

    const fetchTimeoutRef = useRef<NodeJS.Timeout>();
    const isMountedRef = useRef(true);

    const fetchData = useCallback(async (showLoading = true) => {
        if (showLoading) {
            setIsLoading(true);
        }

        try {
            const result = await fetchFn();

            if (isMountedRef.current) {
                setData(result);
                setError(null);
                setIsStale(false);

                // Update cache
                cache.set(key, {
                    data: result,
                    timestamp: Date.now()
                });
            }
        } catch (err) {
            if (isMountedRef.current) {
                setError(err as Error);
            }
        } finally {
            if (isMountedRef.current) {
                setIsLoading(false);
            }
        }
    }, [key, fetchFn]);

    useEffect(() => {
        isMountedRef.current = true;

        // Check cache first
        const cached = cache.get(key);
        const now = Date.now();

        if (cached) {
            const age = now - cached.timestamp;

            // If data is fresh, use it
            if (age < staleTime) {
                setData(cached.data);
                setIsLoading(false);
                return;
            }

            // If data is stale but within cache time, show it and refetch in background
            if (age < cacheTime) {
                setData(cached.data);
                setIsLoading(false);
                setIsStale(true);
                fetchData(false); // Refetch in background
                return;
            }
        }

        // No valid cache, fetch fresh data
        if (refetchOnMount || !cached) {
            fetchData(true);
        }

        // Handle window focus refetch
        const handleFocus = () => {
            if (refetchOnWindowFocus) {
                const cached = cache.get(key);
                if (cached && Date.now() - cached.timestamp > staleTime) {
                    fetchData(false);
                }
            }
        };

        if (refetchOnWindowFocus) {
            window.addEventListener('focus', handleFocus);
        }

        return () => {
            isMountedRef.current = false;
            if (fetchTimeoutRef.current) {
                clearTimeout(fetchTimeoutRef.current);
            }
            if (refetchOnWindowFocus) {
                window.removeEventListener('focus', handleFocus);
            }
        };
    }, [key, fetchData, staleTime, cacheTime, refetchOnMount, refetchOnWindowFocus]);

    const refetch = useCallback(() => {
        return fetchData(true);
    }, [fetchData]);

    const invalidate = useCallback(() => {
        cache.delete(key);
        setIsStale(true);
    }, [key]);

    return {
        data,
        isLoading,
        error,
        isStale,
        refetch,
        invalidate
    };
}

/**
 * Clear all cache
 */
export function clearAllCache() {
    cache.clear();
}

/**
 * Clear specific cache entry
 */
export function clearCache(key: string) {
    cache.delete(key);
}

/**
 * Prefetch data and store in cache
 */
export async function prefetchData<T>(
    key: string,
    fetchFn: () => Promise<T>
): Promise<void> {
    try {
        const result = await fetchFn();
        cache.set(key, {
            data: result,
            timestamp: Date.now()
        });
    } catch (error) {
        console.error('Prefetch failed:', error);
    }
}

/**
 * Debounce function for search/filter operations
 */
export function useDebounce<T>(value: T, delay: number = 300): T {
    const [debouncedValue, setDebouncedValue] = useState<T>(value);

    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedValue(value);
        }, delay);

        return () => {
            clearTimeout(handler);
        };
    }, [value, delay]);

    return debouncedValue;
}

/**
 * Throttle function for scroll/resize events
 */
export function useThrottle<T>(value: T, limit: number = 200): T {
    const [throttledValue, setThrottledValue] = useState<T>(value);
    const lastRan = useRef(Date.now());

    useEffect(() => {
        const handler = setTimeout(() => {
            if (Date.now() - lastRan.current >= limit) {
                setThrottledValue(value);
                lastRan.current = Date.now();
            }
        }, limit - (Date.now() - lastRan.current));

        return () => {
            clearTimeout(handler);
        };
    }, [value, limit]);

    return throttledValue;
}

import { useState, useEffect, useCallback, useRef } from 'react';

type SetValue<T> = T | ((val: T) => T);

interface UseLocalStorageOptions {
  serialize?: (value: any) => string;
  deserialize?: (value: string) => any;
  initializeWithValue?: boolean;
  syncAcrossTabs?: boolean;
  removeOnWindowUnload?: boolean;
}

interface UseLocalStorageReturn<T> {
  value: T;
  setValue: (value: SetValue<T>) => void;
  removeValue: () => void;
  loading: boolean;
  error: string | null;
  isSupported: boolean;
}

function isLocalStorageSupported(): boolean {
  try {
    const testKey = '__localStorage_test__';
    window.localStorage.setItem(testKey, 'test');
    window.localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

export function useLocalStorage<T>(
  key: string,
  defaultValue: T,
  options: UseLocalStorageOptions = {}
): UseLocalStorageReturn<T> {
  const {
    serialize = JSON.stringify,
    deserialize = JSON.parse,
    initializeWithValue = true,
    syncAcrossTabs = true,
    removeOnWindowUnload = false
  } = options;

  const [value, setValue] = useState<T>(defaultValue);
  const [loading, setLoading] = useState(initializeWithValue);
  const [error, setError] = useState<string | null>(null);
  const isSupported = useRef(isLocalStorageSupported());

  // Use refs to store the latest values for event handlers
  const valueRef = useRef(value);
  const keyRef = useRef(key);
  const defaultValueRef = useRef(defaultValue);

  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  useEffect(() => {
    keyRef.current = key;
  }, [key]);

  useEffect(() => {
    defaultValueRef.current = defaultValue;
  }, [defaultValue]);

  // Read value from localStorage on mount
  useEffect(() => {
    if (!isSupported.current || !initializeWithValue) {
      setLoading(false);
      return;
    }

    try {
      const item = window.localStorage.getItem(key);
      if (item !== null) {
        const parsedValue = deserialize(item);
        setValue(parsedValue);
      }
    } catch (err) {
      console.warn(`Error reading localStorage key "${key}":`, err);
      setError(err instanceof Error ? err.message : 'Failed to read from localStorage');
    } finally {
      setLoading(false);
    }
  }, [key, deserialize, initializeWithValue]);

  // Handle storage events for cross-tab synchronization
  useEffect(() => {
    if (!isSupported.current || !syncAcrossTabs) return;

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === keyRef.current && e.storageArea === window.localStorage) {
        try {
          if (e.newValue === null) {
            setValue(defaultValueRef.current);
          } else {
            const newValue = deserialize(e.newValue);
            setValue(newValue);
          }
          setError(null);
        } catch (err) {
          console.warn(`Error parsing localStorage value for key "${keyRef.current}":`, err);
          setError(err instanceof Error ? err.message : 'Failed to parse localStorage value');
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [deserialize, syncAcrossTabs]);

  // Remove value on window unload if requested
  useEffect(() => {
    if (!isSupported.current || !removeOnWindowUnload) return;

    const handleUnload = () => {
      try {
        window.localStorage.removeItem(keyRef.current);
      } catch (err) {
        console.warn(`Error removing localStorage key "${keyRef.current}" on unload:`, err);
      }
    };

    window.addEventListener('beforeunload', handleUnload);
    return () => window.removeEventListener('beforeunload', handleUnload);
  }, [removeOnWindowUnload]);

  const setStoredValue = useCallback((newValue: SetValue<T>) => {
    if (!isSupported.current) {
      console.warn('localStorage is not supported');
      return;
    }

    try {
      // Compute the new value
      const valueToStore = newValue instanceof Function ? newValue(valueRef.current) : newValue;
      
      // Update state
      setValue(valueToStore);
      
      // Save to localStorage
      const serializedValue = serialize(valueToStore);
      window.localStorage.setItem(key, serializedValue);
      
      // Clear any previous errors
      setError(null);
    } catch (err) {
      console.warn(`Error setting localStorage key "${key}":`, err);
      setError(err instanceof Error ? err.message : 'Failed to write to localStorage');
    }
  }, [key, serialize]);

  const removeStoredValue = useCallback(() => {
    if (!isSupported.current) {
      console.warn('localStorage is not supported');
      return;
    }

    try {
      window.localStorage.removeItem(key);
      setValue(defaultValue);
      setError(null);
    } catch (err) {
      console.warn(`Error removing localStorage key "${key}":`, err);
      setError(err instanceof Error ? err.message : 'Failed to remove from localStorage');
    }
  }, [key, defaultValue]);

  return {
    value,
    setValue: setStoredValue,
    removeValue: removeStoredValue,
    loading,
    error,
    isSupported: isSupported.current
  };
}

// Specialized hooks for common use cases
export function useLocalStorageState<T>(
  key: string,
  defaultValue: T
): [T, (value: SetValue<T>) => void, () => void] {
  const { value, setValue, removeValue } = useLocalStorage(key, defaultValue);
  return [value, setValue, removeValue];
}

export function useSessionSettings<T extends Record<string, any>>(
  defaultSettings: T
): [T, (updates: Partial<T>) => void, () => void] {
  const { value: settings, setValue, removeValue } = useLocalStorage(
    'sessionSettings',
    defaultSettings,
    { syncAcrossTabs: false }
  );

  const updateSettings = useCallback((updates: Partial<T>) => {
    setValue(prev => ({ ...prev, ...updates }));
  }, [setValue]);

  return [settings, updateSettings, removeValue];
}

export function useUserPreferences<T extends Record<string, any>>(
  defaultPreferences: T
): [T, (updates: Partial<T>) => void, () => void] {
  const { value: preferences, setValue, removeValue } = useLocalStorage(
    'userPreferences',
    defaultPreferences,
    { syncAcrossTabs: true }
  );

  const updatePreferences = useCallback((updates: Partial<T>) => {
    setValue(prev => ({ ...prev, ...updates }));
  }, [setValue]);

  return [preferences, updatePreferences, removeValue];
}

export function useRecentItems<T>(
  key: string,
  maxItems: number = 10
): [T[], (item: T) => void, () => void, (item: T) => void] {
  const { value: items, setValue, removeValue } = useLocalStorage<T[]>(key, []);

  const addItem = useCallback((newItem: T) => {
    setValue(prev => {
      // Remove existing item if it exists
      const filtered = prev.filter(item => 
        JSON.stringify(item) !== JSON.stringify(newItem)
      );
      
      // Add to beginning and limit to maxItems
      return [newItem, ...filtered].slice(0, maxItems);
    });
  }, [setValue, maxItems]);

  const removeItem = useCallback((itemToRemove: T) => {
    setValue(prev => prev.filter(item => 
      JSON.stringify(item) !== JSON.stringify(itemToRemove)
    ));
  }, [setValue]);

  return [items, addItem, removeValue, removeItem];
}

export function useLocalStorageCache<T>(
  key: string,
  ttl: number = 5 * 60 * 1000 // 5 minutes default
): {
  value: T | null;
  setValue: (value: T) => void;
  removeValue: () => void;
  isExpired: boolean;
} {
  interface CacheItem<T> {
    value: T;
    timestamp: number;
    ttl: number;
  }

  const { value: cachedItem, setValue: setCachedItem, removeValue } = useLocalStorage<CacheItem<T> | null>(
    `cache_${key}`,
    null
  );

  const isExpired = cachedItem ? (Date.now() - cachedItem.timestamp) > cachedItem.ttl : true;

  const setValue = useCallback((value: T) => {
    setCachedItem({
      value,
      timestamp: Date.now(),
      ttl
    });
  }, [setCachedItem, ttl]);

  return {
    value: cachedItem && !isExpired ? cachedItem.value : null,
    setValue,
    removeValue,
    isExpired
  };
}

// Utility function to create a namespaced localStorage hook
export function createNamespacedLocalStorage(namespace: string) {
  return function useNamespacedLocalStorage<T>(
    key: string,
    defaultValue: T,
    options?: UseLocalStorageOptions
  ) {
    return useLocalStorage(`${namespace}_${key}`, defaultValue, options);
  };
}

// Hook for handling localStorage quota exceeded errors
export function useLocalStorageQuota() {
  const [usage, setUsage] = useState({ used: 0, total: 0, percentage: 0 });
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  const checkQuota = useCallback(() => {
    if (!isLocalStorageSupported()) return;

    try {
      let totalUsed = 0;
      for (let key in localStorage) {
        if (localStorage.hasOwnProperty(key)) {
          totalUsed += localStorage[key].length + key.length;
        }
      }

      // Estimate localStorage limit (usually 5-10MB)
      const estimatedLimit = 5 * 1024 * 1024; // 5MB
      const percentage = (totalUsed / estimatedLimit) * 100;

      setUsage({
        used: totalUsed,
        total: estimatedLimit,
        percentage: Math.min(percentage, 100)
      });

      setQuotaExceeded(percentage > 95);
    } catch (err) {
      console.warn('Error checking localStorage quota:', err);
    }
  }, []);

  useEffect(() => {
    checkQuota();
    
    // Check quota periodically
    const interval = setInterval(checkQuota, 30000); // Every 30 seconds
    return () => clearInterval(interval);
  }, [checkQuota]);

  const clearOldItems = useCallback((keyPattern?: RegExp) => {
    if (!isLocalStorageSupported()) return;

    try {
      const keysToRemove: string[] = [];
      
      for (let key in localStorage) {
        if (localStorage.hasOwnProperty(key)) {
          if (!keyPattern || keyPattern.test(key)) {
            // Try to parse and check if it has a timestamp
            try {
              const value = JSON.parse(localStorage[key]);
              if (value.timestamp && Date.now() - value.timestamp > 24 * 60 * 60 * 1000) {
                // Remove items older than 24 hours
                keysToRemove.push(key);
              }
            } catch {
              // If can't parse, might be old data
              keysToRemove.push(key);
            }
          }
        }
      }

      keysToRemove.forEach(key => localStorage.removeItem(key));
      checkQuota();
    } catch (err) {
      console.warn('Error clearing old localStorage items:', err);
    }
  }, [checkQuota]);

  return {
    usage,
    quotaExceeded,
    checkQuota,
    clearOldItems
  };
}
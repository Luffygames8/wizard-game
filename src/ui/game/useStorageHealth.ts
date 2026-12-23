import { useSyncExternalStore } from 'react';
import { store } from './engine';

/** Whether saving to this browser works right now; re-renders when that changes. */
export const useStorageHealth = () => useSyncExternalStore(store.subscribe, store.health, store.health);

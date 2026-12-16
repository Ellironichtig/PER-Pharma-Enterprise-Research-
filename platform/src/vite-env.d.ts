/// <reference types="vite/client" />

declare module 'virtual:offline-data' {
  import type { ResearchData } from './types/data';

  /** Embedded data in the offline single-file build; null in normal dev/build. */
  export const offlineData: ResearchData | null;
}

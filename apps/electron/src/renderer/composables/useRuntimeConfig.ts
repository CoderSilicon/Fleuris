export function useRuntimeConfig() {
  return {
    public: {
      pocketbaseUrl: String(
        import.meta.env.POCKETBASE_URL || import.meta.env.VITE_POCKETBASE_URL || 'http://localhost:8090',
      ).trim(),
    },
  }
}

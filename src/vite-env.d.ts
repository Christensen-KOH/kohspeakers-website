/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_ANON_KEY: string;
}

declare module 'virtual:static-games' {
  const games: { slug: string; title: string; url: string }[];
  export default games;
}

/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_ASSISTANT_API_KEY?: string;
  readonly VITE_ASSISTANT_API_BASE?: string;
  readonly VITE_ASSISTANT_MODEL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

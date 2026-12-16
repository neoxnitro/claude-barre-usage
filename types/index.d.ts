export type Limit = { kind: string; percentUsed: number; resetsAt?: string }

declare module 'claude-code' {
  interface PluginState {
    'barre-usage': { limits: Shaped<Limit[]>; now: number; isOpen: boolean }
  }
}

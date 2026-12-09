// Engine contract from PROJECT_SPEC.md section 6. Adapters (Chrome Summarizer API,
// Transformers.js) implement it once the M0 spike picks an engine.
export type SummaryMode = 'short' | 'key-points' | 'detailed';

export interface SummaryRequest {
  text: string;
  mode: SummaryMode;
  language?: string;
}

export interface SummaryResult {
  text: string;
  engine: string;
  elapsedMs: number;
}

export type EngineAvailability = 'ready' | 'setup-required' | 'unavailable';

export interface Summarizer {
  availability(): Promise<EngineAvailability>;
  summarize(
    request: SummaryRequest,
    signal?: AbortSignal,
  ): Promise<SummaryResult>;
}

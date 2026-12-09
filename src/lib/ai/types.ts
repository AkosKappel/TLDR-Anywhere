// Engine contract from docs/SPEC.md section 6. The Chrome Summarizer API adapter
// implements it (D07); UI tests use a fake.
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

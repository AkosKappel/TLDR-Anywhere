// Engine contract from docs/SPEC.md section 6. The Chrome Summarizer API adapter
// implements it (D07); UI tests use a fake.
export type SummaryMode = 'one-sentence' | 'short' | 'key-points' | 'detailed';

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

export interface SummarizeOptions {
  signal?: AbortSignal;
  // Summarize every part of a long text again instead of reusing them.
  fresh?: boolean;
  // Model download progress from 0 to 1, when summarizing starts a download.
  onDownloadProgress?: (fraction: number) => void;
  // The summary so far, called as the engine generates it.
  onText?: (textSoFar: string) => void;
  // Long text is summarized in parts first: called as each part starts.
  onPart?: (part: number, total: number) => void;
}

export interface Summarizer {
  // For the given language, English by default.
  availability(language?: string): Promise<EngineAvailability>;
  summarize(
    request: SummaryRequest,
    options?: SummarizeOptions,
  ): Promise<SummaryResult>;
}

// Turns Chrome Summarizer API failures into short, actionable messages (F10).
// Error names come from the API's DOMExceptions.
export interface UserError {
  message: string;
  canRetry: boolean;
}

export function describeError(error: unknown): UserError {
  const name = error instanceof Error ? error.name : '';
  switch (name) {
    case 'QuotaExceededError':
      return {
        message: 'The text is too long. Select a shorter part and try again.',
        canRetry: false,
      };
    case 'NotSupportedError':
      return {
        message: 'Chrome cannot summarize this language on this device yet.',
        canRetry: false,
      };
    case 'NotAllowedError':
      return {
        message: 'Chrome blocked on-device AI on this page. Try another page.',
        canRetry: false,
      };
    default:
      return { message: 'Something went wrong. Try again.', canRetry: true };
  }
}

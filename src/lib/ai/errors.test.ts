import { describe, expect, it } from 'vitest';
import { describeError } from './errors';

const domError = (name: string) => new DOMException('detail', name);

describe('describeError', () => {
  it('asks for a shorter selection when the input is over quota', () => {
    expect(describeError(domError('QuotaExceededError'))).toMatchObject({
      canRetry: false,
      message: expect.stringContaining('too long'),
    });
  });

  it('explains a language the device cannot summarize', () => {
    expect(describeError(domError('NotSupportedError')).message).toContain(
      'this language',
    );
  });

  it('does not offer a retry when the page blocks the API', () => {
    expect(describeError(domError('NotAllowedError')).canRetry).toBe(false);
  });

  it('offers a retry for anything else and hides raw details', () => {
    const result = describeError(new Error('internal failure 0x80'));
    expect(result.canRetry).toBe(true);
    expect(result.message).not.toContain('0x80');
  });
});

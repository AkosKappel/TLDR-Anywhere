import { expect, test } from 'vitest';
import { parseBullets } from './bullets';

test('splits bullet lines into items', () => {
  expect(parseBullets('* One\n* Two\n\n- Three\n• Four')).toEqual([
    'One',
    'Two',
    'Three',
    'Four',
  ]);
});

test('drops a bullet that is still being written', () => {
  expect(parseBullets('* One\n*')).toEqual(['One']);
  expect(parseBullets('* One\n* ')).toEqual(['One']);
});

test('leaves prose and mixed text alone', () => {
  expect(parseBullets('')).toBeNull();
  expect(parseBullets('One sentence.')).toBeNull();
  expect(parseBullets('Summary:\n* One')).toBeNull();
  expect(parseBullets('*Emphasis* at the start')).toBeNull();
});

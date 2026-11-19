import { createRoot } from 'solid-js';
import { expect, it } from 'vitest';

import { createSource } from '../../../test/source.js';
import { useComputed } from './index.js';

it('updates an accessor and releases it with the reactive root', () => {
  const initial = () => 1;
  const next = () => 2;
  const { source, unsubscribe, update } = createSource(initial);
  const root = createRoot(dispose => ({ dispose, value: useComputed(source) }));
  expect(root.value()).toBe(initial);
  update(next);
  expect(root.value()).toBe(next);
  root.dispose();
  expect(unsubscribe).toHaveBeenCalledOnce();
});

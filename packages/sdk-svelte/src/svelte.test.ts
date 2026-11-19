import { expect, it, vi } from 'vitest';

import { createSource } from '../../../test/source.js';
import { useComputed } from './index.js';

it('tracks values while observed and picks up changes between subscriptions', () => {
  const { source, unsubscribe, update } = createSource('initial');
  const store = useComputed(source);
  expect(source.subscribe).not.toHaveBeenCalled();
  const subscriber = vi.fn();
  const stop = store.subscribe(subscriber);
  expect(subscriber).toHaveBeenLastCalledWith('initial');
  update('updated');
  expect(subscriber).toHaveBeenLastCalledWith('updated');
  stop();
  expect(unsubscribe).toHaveBeenCalledOnce();
  update('while-unsubscribed');
  store.subscribe(subscriber)();
  expect(subscriber).toHaveBeenLastCalledWith('while-unsubscribed');
  expect(unsubscribe).toHaveBeenCalledTimes(2);
});

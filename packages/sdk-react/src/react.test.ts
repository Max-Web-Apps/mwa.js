// @vitest-environment happy-dom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';

import { createSource } from '../../../test/source.js';
import { useComputed } from './index.js';

it('updates a hook and unsubscribes on unmount', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const { source, unsubscribe, update } = createSource('initial');
  let value: string | undefined;
  const root = createRoot(document.createElement('div'));
  function Consumer() {
    value = useComputed(source);
    return null;
  }

  try {
    act(() => root.render(createElement(Consumer)));
    expect(value).toBe('initial');
    act(() => update('updated'));
    expect(value).toBe('updated');
  } finally {
    act(() => root.unmount());
  }
  expect(unsubscribe).toHaveBeenCalledOnce();
});

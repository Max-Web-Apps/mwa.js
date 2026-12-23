import { createSSRApp, effectScope, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { expect, it } from 'vitest';

import { createSource } from '../../../test/source.js';
import { useComputed } from './index.js';

it('updates the ref and releases its subscription with the effect scope', () => {
  const { source, unsubscribe, update } = createSource({ id: 1 });
  const scope = effectScope();
  const value = scope.run(() => useComputed(source))!;
  expect(value.value).toBe(source());
  update({ id: 2 });
  expect(value.value).toBe(source());
  scope.stop();
  expect(unsubscribe).toHaveBeenCalledOnce();
});

it('renders an SSR snapshot without retaining a subscription', async () => {
  const { source } = createSource('server value');
  const app = createSSRApp({
    setup() {
      const value = useComputed(source);
      return () => h('span', value.value);
    },
  });
  expect(await renderToString(app)).toBe('<span>server value</span>');
  expect(source.subscribe).not.toHaveBeenCalled();
});

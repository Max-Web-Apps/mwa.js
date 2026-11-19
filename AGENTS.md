# Working on mwa.js

## Purpose and structure

A standalone TypeScript SDK for MAX mini apps. Use this repository as the working root.

- `packages/bridge` implements the SDK's own MAX transport, launch parameters, methods, and managers.
- `packages/sdk` provides initialization, state, and method wrappers.
- `packages/init-data` parses and validates signed launch data on the server.
- `packages/sdk-react`, `sdk-vue`, `sdk-svelte`, and `sdk-solid` adapt the `Computed` interface to framework lifecycles.
- `apps/docs` contains the Russian-language VitePress site and type-checked TypeScript snippets.
- `scripts` contains package builds, CommonJS declaration generation, and import checks.
- `tests/browser` contains Playwright scenarios named `*.browser.ts`.

## Environment and commands

Use Node.js 24 and the pnpm version specified in the root `package.json` field `packageManager`. Run commands from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm check
```

`pnpm check` runs the build, type checking, ESLint, Vitest, and ESM/CommonJS import smoke checks in sequence. The build includes documentation. Individual commands are available as `pnpm build`, `pnpm typecheck`, `pnpm lint`, `pnpm test`, and `pnpm smoke`.

Run the separate suite for browser acceptance checks.

```sh
pnpm exec playwright install chromium
pnpm test:browser
```

Playwright serves the built documentation on port 5184 under /mwa.js/. The complete client demo and its browser scenarios live in Max-Web-Apps/max-web-app-example. To use Edge, set PLAYWRIGHT_CHANNEL=msedge. Failure artifacts stay local.

Use pnpm docs:dev, pnpm docs:build, and pnpm docs:preview to work on the documentation. See RELEASING.md for packaging and publishing.

## Implementation contracts

- The SDK uses its own Bridge. Loading the official `max-web-app.js` conflicts with project requirements.
- The public environment detection function is named `isMMA`.
- Keep imports SSR-compatible. Access browser globals inside functions that check the environment.
- Inject a mock `WebApp` through `init({ webApp })`. The SDK's iframe transport supports `targetOrigin`.
- Preserve `this`, arguments, results, and MAX error codes when calling methods.
- In iframes, validate the message source and origin. Correlate asynchronous responses using `requestId`.
- Settle requests once and release timers. Subscriptions and cleanup must handle repeated `init()` calls correctly.
- Send the raw `initData` string to the server without reserializing it. Use `initDataUnsafe` for display. Authorization relies on server-side validation.
- Return validated user and chat identifiers as decimal strings, preserving int64 precision. The default expiration period is 3600 seconds, and `expiresIn: 0` disables the age check.
- Maintain ESM, CommonJS, and both forms of type declarations. Relative TypeScript imports use the `.js` extension.
- Follow `strict`, `noUncheckedIndexedAccess`, and `exactOptionalPropertyTypes` from the shared TypeScript configuration.

## Verification and documentation

When changing transport code, check WebView, iframe, SSR, environments without MAX, errors, concurrent responses, timeouts, and handler cleanup. When changing adapters, check value updates and unsubscription.

When changing signature validation, use independently calculated fixtures and retain coverage for duplicates, encoding, special characters, expiration, null profile fields, and large identifiers.

Update the related Russian-language VitePress pages and snippets alongside public API changes. Check links by building the site. Preserve MIT notices for code ported from tma.js.

Testing in the actual MAX client requires a bot, an HTTPS URL, and client access. Report the platform and version actually tested, distinguishing client results from synthetic tests.

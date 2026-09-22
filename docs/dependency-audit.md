# Remaining frontend dependency advisories

Checked on 2026-08-31 after applying compatible `npm audit fix` updates without `--force`.

The ebook implementation passes its lint, type, test and production-build checks. The existing AI SDK dependency has a separate, unresolved audit limitation. No dependency overrides, major-version upgrades or AI feature changes were made to suppress these findings.

## Installed dependency chain

```text
ai@5.0.249
├── @ai-sdk/gateway@2.0.143
│   └── @ai-sdk/provider-utils@3.0.35
└── @ai-sdk/provider-utils@3.0.35
    └── undici@5.29.0
```

Registry checks confirm that `ai@5.0.249` is the latest published AI SDK 5 release and `@ai-sdk/provider-utils@3.0.35` is the latest published provider-utils 3 release. AI SDK 5 pins provider-utils to `3.0.35`; that package requests `undici` with the range `^5.29.0`. There is no newer compatible release in these ranges that removes the reported findings.

## Current audit result

`npm audit --json` reports four affected dependency entries, not four independent vulnerabilities:

| Dependency | Reported severity | Reason |
| --- | --- | --- |
| `undici` | High | Multiple HTTP/WebSocket denial-of-service and injection advisories affecting the installed 5.x version. |
| `@ai-sdk/provider-utils` | Moderate | Its Undici dependency and the low-severity resource-consumption advisory GHSA-866g-f22w-33x8. |
| `@ai-sdk/gateway` | Low | Transitive provider-utils findings. |
| `ai` | Low | Transitive gateway/provider-utils findings. |

Totals: **1 high, 1 moderate, 2 low, 0 critical**.

The [provider-utils advisory](https://github.com/advisories/GHSA-866g-f22w-33x8) lists affected versions through `3.0.97` and no patched version. Npm's proposed fix is `ai@7.0.85`, which is outside the application's existing `^5.0.87` range. Forcing a newer Undici major into provider-utils would bypass its declared compatibility range and would not resolve the independent provider-utils advisory.

Source inspection found no imports of `ai` or `@ai-sdk/*` in the current public frontend's `src` directory. This observation does not establish that every advisory is unreachable in every development or deployment environment. A separate dependency cleanup could confirm whether the unused AI SDK can be removed; otherwise, an explicitly tested AI SDK major-version migration is needed. The ebook reader and uploads do not use this dependency chain.

## Recheck

```sh
npm ls ai @ai-sdk/provider-utils undici --all
npm view ai@5 version
npm view ai@5.0.249 dependencies
npm view @ai-sdk/provider-utils@3 version
npm view @ai-sdk/provider-utils@3.0.35 dependencies
npm audit
```

An audit exit status of 1 remains expected while these upstream findings are unresolved; it must not be reported as a clean security audit.

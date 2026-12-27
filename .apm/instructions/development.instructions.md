---
description: 環境構築・ビルド・テスト・lint・MCP サーバーとしての起動
applyTo: "**/{package.json,pnpm-lock.yaml,tsconfig*.json,*.ts}"
---

# 開発環境

## 前提ツール

- [mise](https://mise.jdx.dev)（**node / pnpm / apm を管理**。バージョンは `mise.toml` で固定し `mise.lock` でチェックサム固定。`mise trust && mise install` で取得。tools を PATH に乗せるにはシェルで `mise activate` するか `mise exec -- <cmd>`）
- [uv](https://docs.astral.sh/uv/)（`uvx` 経由で serena / semgrep を起動。mise 管理外）

## 環境構築

```bash
git clone <repo> && cd bingo_mcp
git submodule update --init        # vendor/bingo を取得
mise trust && mise install         # node / pnpm / apm を取得（mise.toml で固定）
pnpm install --frozen-lockfile
```

## ビルド・テスト

```bash
pnpm build       # build:widget(esbuild) → dist/mcp-app.html、build:server(tsc) → dist/server
pnpm typecheck   # tsc --noEmit
pnpm test        # vp test（vitest）
pnpm check       # 整形・lint・型チェックの総合確認
```

## MCP サーバーとしての起動

`bin` の `bingo-mcp`（`dist/server/index.js`）は `StdioServerTransport` で動く stdio MCP サーバー。MCP ホスト（claude.ai web / Claude Desktop）に登録して使う。登録後、チャットで「ビンゴやりたい」と話しかけると widget が描画される。

## Lint / 整形

- Vite+（`vp`）に一本化する。Lint は Oxlint（`pnpm lint`）、整形は Oxfmt（`pnpm format`）、型チェック込みの総合確認は `pnpm check`。
- git commit 時は `.vite-hooks/pre-commit` の `vp staged` が発火する（`prepare` の `vp config` で有効化）。
- Lint・整形・テスト・staged の設定は `vite.config.ts` に集約する（一覧性優先、設定ファイルを増やさない）。
- Oxlint は独自ルールを最小化し、correctness カテゴリと旧 eslint / typescript-eslint の recommended 相当に準拠する。widget=browser / server=node でディレクトリ別に env を当てる。
- TypeScript は 7 系を使う。typescript-eslint は TypeScript 7 に未対応のため使わない。
- **APM 生成物（`.claude/` `.agents/` `.codex/` `.github/`、各階層の `AGENTS.md` / `CLAUDE.md`）と `apm_modules/`・`vendor/` は `vite.config.ts` の `ignorePatterns` で探索対象外にする**こと。テストも `include: ["src/**/*.test.ts"]` で自前テストに限定する。これを怠ると `apm install` 後に生成物が lint / test
  されて大量に失敗する。

## tsconfig

- `@tsconfig/strictest` を継承し、さらに最厳フラグ群（`isolatedDeclarations` / `verbatimModuleSyntax` / `erasableSyntaxOnly` / `noUncheckedSideEffectImports` 等）を適用。
- `tsconfig.json`（型チェック用、`noEmit`）と `tsconfig.server.json`（server 出力用）の 2 本。vendored alias は paths で配線。

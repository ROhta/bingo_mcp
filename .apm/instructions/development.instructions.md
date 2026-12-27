---
description: 環境構築・ビルド・テスト・lint・MCP サーバーとしての起動
applyTo: "**/{package.json,pnpm-lock.yaml,tsconfig*.json,*.ts}"
---

# 開発環境

## 前提ツール

- mise と node / pnpm / apm の導入は toolchain ルール、lint・整形・型チェックは vite-plus ルールに従う（どちらも `ROhta/apm-config` から配信）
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

## Lint / tsconfig の固有設定

- widget=browser / server=node でディレクトリ別に env を当てる。
- `vendor/` は lint・整形の対象外にする（`vite.config.ts` の `ignorePatterns`）。
- `tsconfig.json`（型チェック用、`noEmit`）と `tsconfig.server.json`（server 出力用）の 2 本。vendored alias は paths で配線。
- 共通の値に加えて `isolatedDeclarations` と `rewriteRelativeImportExtensions` を有効にする。

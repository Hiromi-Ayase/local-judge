# Local Judge

競技プログラミングの自習やライブラリの動作確認に使えるブラウザジャッジです。C++17（Clang）・Rust・Java・Python に対応し、コンパイルから採点までブラウザ内で行います。C++ では AtCoder Library と `<bits/stdc++.h>` を使えます。

## 起動

Node.js 24.18 以降の 24.x と pnpm 10.28.2 を使います。初回の問題データ生成には Python 3.12 以降、C++17 対応の g++、curl も必要です。

```sh
pnpm install --frozen-lockfile
pnpm problems:sync
pnpm dev
```

表示された URL を開き、「問題一覧」で問題を選びます。ソースコード欄で言語を選び、標準入出力を使う解答を書いて「提出する」を押すと、「自分の提出」で結果を確認できます。下書きと提出履歴はブラウザに保存されます。

## テストとビルド

- `pnpm test` で本番ビルドを作り、4言語の採点をテストします。
- `pnpm build` で配布用の `dist/` を作ります。`pnpm preview` でビルド結果を確認できます。

## 公開

GitHub Pages で公開するには、リポジトリの **Settings → Pages → Source** で **GitHub Actions** を選びます。`main` に push すると、テスト成功後に公開されます。[公開ワークフロー](.github/workflows/pages.yml)

Pages では共有メモリを有効にするため、初回アクセス時に Service Worker がページを再読み込みします。他の静的サーバーで配信する場合は、HTTPS と次の応答ヘッダーを設定してください。

```http
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
Cross-Origin-Resource-Policy: same-origin
```

## 問題データ

AtCoder のレート 2800 前後までの練習を想定して、Library Checker の 10 分野から 25 問を選んでいます。公式の全 524 ケースと、各問題の C++ 初期解を収録しています。Unionfind や区間和から始めて、Li Chao 木、接尾辞配列、行列式、形式的冪級数の逆元、線形漸化式の第 $k$ 項などを練習できます。[収録問題の一覧](catalog.json)

| 場所                         | 内容                                                                                                           |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------- |
| [catalog.json](catalog.json) | 分野と問題 ID の一覧、Library Checker の固定リビジョン、問題文に補う出力説明                                   |
| [library/](library/)         | 手書きの初期解。問題 ID ごとに `main.cpp`、`main.rs`、`Main.java`、`main.py` を配置                            |
| `public/problems/`           | 同期で生成する配信用データ。分野別の一覧、各問題の日英の問題文、公式の入出力、チェッカー、初期解のコピーを含む |

問題の追加や初期解の編集後は `pnpm problems:sync` を実行してください。同期時に公式の入出力を SHA-256 で検証し、`library/<問題ID>/` の初期解を `public/problems/data/<問題ID>/starters/` にコピーします。初期解がない言語のエディタは空欄から始まります。保存済みの下書きがあればそちらを開きます。

`public/problems/` は Git の管理対象外です。GitHub Actions もビルド前に同期します。複数の正解がある問題は公式チェッカーをブラウザで実行し、GitHub Pages 向けのビルドでは大きな入出力ファイルを個別に gzip 圧縮します。

## ライセンス

Local Judge 独自のコードと初期コードは [MIT License](LICENSE) で配布します。Library Checker の問題文・テストデータには Apache License 2.0 が適用されます。[問題データの出典](vendor/library-checker/NOTICE.txt)・[上流のライセンス全文](https://github.com/yosupo06/library-checker-problems/blob/9e8d25b9fe1b8eac878b3e3b6a9d205a06b6f653/LICENSE)

同梱ライブラリと実行環境には各配布元のライセンスが適用されます。ビルド後の `dist/licenses/` と `dist/toolchain/forge/notices/` にライセンス情報を収録します。[Clang・AtCoder Library などの出典](public/licenses/NOTICE.txt)

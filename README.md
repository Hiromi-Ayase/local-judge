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

Rust のコンパイラは補助スレッドに共有メモリを使います。C++・Java・Python はクロスオリジン分離のない環境でも採点できます。Pages では Rust 用に初回アクセス時に Service Worker がページを再読み込みします。他の静的サーバーで Rust も使う場合は、HTTPS と次の応答ヘッダーを設定してください。

```http
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
Cross-Origin-Resource-Policy: same-origin
```

## 採点の仕組み

言語ごとの Worker が提出を一度だけ準備します。C++ は Clang、Rust は rustc と LLD、Java は TeaVM でコンパイルします。Python は CPython で構文を確認し、ソースと標準ライブラリを実行器に渡します。

4 言語とも、ケースごとに新しい Worker で WASI プログラムを単一スレッドで実行します。標準入出力、時間・出力制限、中断、正誤判定は共通です。`@wasm-oj/toolchain-*` はコンパイラや標準ライブラリの配布元として使っています。[言語の登録](src/languages/index.ts)・[共通の実行器](src/languages/wasi.ts)

## 問題データ

AtCoder のレート 2800 前後までの練習を想定して、Library Checker の 10 分野から 25 問を選んでいます。公式の全 524 ケースと、全問の C++・Rust・Java・Python 初期解を収録しています。Unionfind や区間和から始めて、Li Chao 木、接尾辞配列、行列式、形式的冪級数の逆元、線形漸化式の第 $k$ 項などを練習できます。[収録問題の一覧](catalog.json)

| 場所                         | 内容                                                                                                           |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------- |
| [catalog.json](catalog.json) | 分野と問題 ID の一覧、Library Checker の固定リビジョン、問題文に補う出力説明                                   |
| [library/](library/)         | 手書きの初期解。問題 ID ごとに `main.cpp`、`main.rs`、`Main.java`、`main.py` を配置                            |
| `public/problems/`           | 同期で生成する配信用データ。分野別の一覧、各問題の日英の問題文、公式の入出力、チェッカー、初期解のコピーを含む |

問題の追加や初期解の編集後は `pnpm problems:sync` を実行してください。初回に各問題の公式ケース、問題文、チェッカーを準備して `.cache/library-checker/` に保存します。次回は SHA-256 を検証して再利用します。同じ上流リビジョンで問題を追加すると、新しい問題だけが生成対象になります。上流リビジョンや生成ツールを変更するとキャッシュを作り直します。

初期解は同期のたびに `library/<問題ID>/` から `public/problems/data/<問題ID>/starters/` にコピーします。保存済みの下書きがあればそちらを開きます。問題を追加したとき、初期解も下書きもない言語ではエディタは空欄になります。

初期解は各言語で公式サンプルをテストしています。Python の Range Affine Range Sum と K-th Term of Linearly Recurrent Sequence は、最大規模の入力で実行時間制限を超えることがあります。

`public/problems/` とキャッシュは Git の管理対象外です。GitHub Actions は同期前にキャッシュを復元し、カタログが変わった場合も前回のキャッシュから既存問題を利用します。複数の正解がある問題は公式チェッカーをブラウザで実行し、GitHub Pages 向けのビルドでは大きな入出力ファイルを個別に gzip 圧縮します。

## ライセンス

Local Judge 独自のコードと初期コードは [MIT License](LICENSE) で配布します。Library Checker の問題文・テストデータには Apache License 2.0 が適用されます。[問題データの出典](vendor/library-checker/NOTICE.txt)・[上流のライセンス全文](https://github.com/yosupo06/library-checker-problems/blob/9e8d25b9fe1b8eac878b3e3b6a9d205a06b6f653/LICENSE)

同梱ライブラリと実行環境には各配布元のライセンスが適用されます。ビルド後の `dist/licenses/` と `dist/toolchain/notices/` にライセンス情報を収録します。[Clang・AtCoder Library などの出典](public/licenses/NOTICE.txt)

# Google AdSense 広告枠（jouhou）運用ドキュメント

作成日: 2026-12-27
対象: jouhou（ホーム/トップページへの手動配置のみ。自動広告は使わない）

## 1.コード側の状態（実装済み）

- 広告はホーム（`/`）にのみ、**1ページ最大2枠**の手動配置（`src/components/AdSlot.tsx` を `src/pages/HomePage.tsx` に2箇所配置）。
  - 1枠目: 先頭セクションの直後（ホーム上部付近）
  - 2枠目: ページ最下部
- ログイン/登録/エラー画面、演習・クイズの一覧や問題画面、実験画面には一切出していない（テストで担保: `tests/adsense.test.ts`）。
- 自動広告（Auto ads）・アンカー広告・全画面広告は使わない。スクリプトに `enable_page_level_ads` 等は入れていない。
- 枠の直上に小さく「広告」とだけ表示（ステマ規制対応）。フォールバック時は「PR」。
- 枠コンテナはテーマのCSS変数（`--color-card` / `--color-border` / `--color-secondary-label`）に連動し、ダークモードでも固定白背景にならない。
- レイアウトシフト防止: 枠は `min-height: 250px`（768px以上で280px）を事前予約し、広告未読込・PR時も同じ高さを保つ。
- 遅延読み込み: `adsbygoogle.js` は `IntersectionObserver`（rootMargin 200px）で枠が画面に近づいてから1回だけ読み込み、その後 `adsbygoogle.push({})`。初期表示はブロックしない。publisher ID が未設定・不正な場合はスクリプトを一切読み込まない。
- **フォールバック**: `VITE_ADSENSE_PUBLISHER_ID` または枠の slot ID が未設定・形式不正のとき、その枠は branchead 系列の自社プロモーション（PR表示付き、cycload.branchead.com / oyster.branchead.com / branchead.com へのリンク）を出す。壊れた `ins` タグは出さない。

## 2.環境変数（IDを設定すると広告が有効化される）

ビルド変数として設定する（ローカルは `.env.local`、Cloudflare Pages はプロジェクトの環境変数に同じキー）。サンプルは `.env.example`。

| 変数 | 形式 | 既定 |
| --- | --- | --- |
| `VITE_ADSENSE_PUBLISHER_ID` | `ca-pub-` + 数字（8〜20桁） | 未設定（PR枠） |
| `VITE_ADSENSE_SLOT_HOME_1` | 数字（6〜20桁）。ホーム上部の枠 | 未設定（PR枠） |
| `VITE_ADSENSE_SLOT_HOME_2` | 数字（6〜20桁）。ホーム下部の枠 | 未設定（PR枠） |
| `VITE_ADSENSE_NON_PERSONALIZED` | `true` で `requestNonPersonalizedAds=1` | 未設定（通常動作） |

形式チェックは `src/lib/adsense.ts`（`parsePublisherId` / `parseSlotId` / `resolveAdSlot`）。テストは `tests/adsense.test.ts`。

## 3.藤原の作業手順

1. Google AdSense に申込む（サイトの所有権確認を含む）。
2. AdSense 管理画面で jouhou のサイトを追加し、審査を受ける。
3. 審査通過後、管理画面から **publisher ID**（`ca-pub-...`）と、ホーム用の **広告スロット ID** を2つ（ディスプレイ広告・手動配置）発行する。
4. 上記の環境変数を設定してデプロイ/ビルドし直す（Cloudflare Pages なら環境変数を設定後に再デプロイ）。
5. `ads.txt` をサイトルートに置く: `public/ads.txt` に
   ```
   google.com, pub-XXXX, DIRECT, f08c47fec0942fa0
   ```
   （`pub-XXXX` は実際の publisher ID の数字部分に置き換える。**ダミーの ads.txt は置かない。誤ったIDの ads.txt は有害**で、AdSense が「ads.txt が見つからない/不正」と警告し広告配信に影響する）。デプロイ後 `https://<ホスト>/ads.txt` で到達確認する。
6. **自動広告（Auto ads）は OFF のままにする**（コード側も enable_page_level_ads を使っていない）。手動配置のみで運用する。
7. **カテゴリブロックを設定する**（未成年利用のため必須級。§4参照）。

## 4.未成年（高校生等）への配慮 — AdSense 管理画面で設定する項目

jouhou は未成年（高校生等）の利用を想定しているため、AdSense 管理画面で次の設定を**審査前後どちらでもよいので必ず行う**:

- **カテゴリブロック（広告コンテンツのフィルタ）**: 以下のセンシティブカテゴリをブロックする
  - アルコール
  - ギャンブル（賭け・カジノ等）
  - 出会い系・デート
  - 美容整形
  - アダルト / 性的コンテンツ
  - 暴力・武器 等、管理画面にあるセンシティブ系カテゴリ全般
- これは審査（サイト追加時）の前でも後でも設定でき、設定後は配信に反映される。審査基準の「有害・不適切コンテンツの排除」にも効くため、審査前に入れておくことを推奨。
- **パーソナライズド広告の抑制（任意）**: `VITE_ADSENSE_NON_PERSONALIZED=true` を設定すると、広告リクエスト時に `requestNonPersonalizedAds=1` が立ち、パーソナライズされていない広告（NPA）のみ配信される。未成年配慮としての選択肢であり `.env.example` にも推奨として記載済み。**デフォルトは未設定（通常動作）で、最終判断は藤原に委ねる**（NPA は収益が下がる可能性があるため）。

## 5.CSP（Content-Security-Policy）の扱い

- 既存の CSP は `public/_headers` の `/*` ルール（hCaptcha のみ許可する厳格なもの）で、全ページに適用されていた。
- 広告表示に必要な最小限のドメインだけを、**ホーム（`/`）に限定した後段ルール**で追加した（Cloudflare Pages の `_headers` は複数ルールが同じパスにマッチしたとき後段の同名ヘッダが優先される）。
  - `script-src` に `https://pagead2.googlesyndication.com`
  - `frame-src` に `https://googleads.g.doubleclick.net` / `https://tpc.googlesyndication.com`
  - `img-src` / `connect-src` に `*.googlesyndication.com` / `*.doubleclick.net` / `googleads.g.doubleclick.net` / `tpc.googlesyndication.com`
- `/*` の厳格な CSP は不変で、`/quiz` など他のパスは従来どおり hCaptcha 以外の外部読み込みを禁止する。広い許可（`https:` 全許可、`unsafe-eval` 等）は入れていない。
- **SPA の制約（影響評価）**: このサイトは SPA（`public/_redirects` で `/* /index.html 200`）で、ブラウザ側では client-side 遷移しかしないため、**`/` で初回表示したセッションでは、演習画面などに遷移した後もホーム用の緩い CSP が効いたまま**になる。これは per-path ヘッダ + SPA の構造上の限界で、完全なページ別分離はできない。ただし追加したのは Google の広告配信ドメインのみで、アプリ/業務画面での hCaptcha 以外の外部通信は依然として CSP が許可していないため、リスク増は限定的と評価した。
- **デプロイ後の確認手順（藤原）**: Cloudflare Pages では `_headers` のルールはリクエストパスで評価される想定。以下で確認する:
  ```
  curl -sI https://<ホスト>/        | grep -i content-security-policy   # pagead2.googlesyndication.com を含むこと
  curl -sI https://<ホスト>/quiz     | grep -i content-security-policy   # 従来どおり pagead2 を含まないこと
  ```
  もし `/quiz` でも緩い CSP が返る（リライト後のパスで評価されている）場合は、`/*` の厳格 CSP を維持したまま広告を出さない選択、または単一CSPへの統合を検討する。**その場合も広い許可は入れない**。
- 広告が真っ白な場合、ブラウザの開発ツールのコンソールで CSP ブロックが出ていないか確認し、出ているドメインだけを最小単位で追加検討する（むやみに増やさない）。
- 参考: この `_headers` は Cloudflare Pages 用。GitHub Pages / Capacitor アプリビルドには適用されない（アプリ内には広告を出していない）。

## 6.プライバシーポリシーについて

2026-12-27 時点で、サイト内にプライバシーポリシーページ/文書は**無い**（ページ・文言ともに未整備のため、今回は新規作成していない）。将来プライバシーポリシーを作成する際は、以下の文案を追記すること:

> 本サイトでは、第三者（Google 等）による広告配信のために Cookie 等を利用する場合があります。Google によるパーソナライズド広告（個人に合わせた広告）は、Google 広告設定（https://adssettings.google.com ）で無効化できます。詳しくは「Google が広告でデータを利用する方法」（https://policies.google.com/technologies/ads ）をご覧ください。

（運営者情報はサイト共通フッターおよび設定ページに記載済みの branchead。連絡先は判明しているもののみ記載のこと。）

## 7.トラブルシュート

- 広告が出ない: 環境変数がビルドに入っているか（Cloudflare Pages の環境変数設定後は再デプロイが必要）、publisher/slot の形式が正しいか（`tests/adsense.test.ts` の基準）、ads.txt がルートで到達するか、CSP でブロックされていないか、カテゴリブロックで配信枠が細りすぎていないか、を順に確認する。
- PR枠が出たまま: いずれかの環境変数が未設定または形式不正（`ca-pub-` + 数字、slot は数字のみ）。意図したフォールバック。

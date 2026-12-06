# jouhou の UI を branchead 系列に寄せる（試行 / 案A）実装計画

- 正本: `https://github.com/yf-1229/branchead/blob/main/series/tokens.css` と同 `series/DESIGN.md`
- 対象: jouhou の新規 child worktree（`jouhou-branchead-ui`）
- 方針: 系列の正本は触らない。jouhou の中だけに系列トークンをコピーし、共有シェルと
  トップ画面を「無彩色＋ヘアライン＋18 / 24px 角丸」に寄せる。72 実験・図解・管理画面の
  内部ロジックとレイアウトは触らない。

## 1. トークンの持ち方

`src/styles/tokens.css` を「系列トークンのコピー」＋「jouhou の意味トークン」の二層にする。

- 上段: `--bh-*`。正本の値をそのままコピーする（色・フォント・字階・余白・角丸・影・
  `--bh-page-max`）。冒頭に正本への参照コメントを置く（`series/tokens.css` の指示どおり）。
- 下段: jouhou の既存トークン名（`--color-bg` / `--color-card` / `--color-border` など）を
  `var(--bh-*)` への別名にする。既存の参照箇所（範囲外のページ含む）を書き換えずに
  系列の値へ切り替えるため。
- ダークは `@media (prefers-color-scheme: dark) :root:not([data-theme="light"])` と
  `:root[data-theme="dark"]` の両方に同じ値を書く（jouhou は設定でライト固定できるため）。

対応表（ライト）:

| jouhou | 系列 | 値 |
| --- | --- | --- |
| `--color-bg` | `--bh-canvas` | `#f5f5f5` |
| `--color-surface` | `--bh-surface-alt` | `#fafafa` |
| `--color-card` | `--bh-paper` | `#ffffff` |
| `--color-fill`（新） | `--bh-canvas` | `#f5f5f5`（入力・二次面） |
| `--color-border` | `--bh-hairline` | `#e5e5e5` |
| `--color-label` | `--bh-ink` | `#0a0a0a` |
| `--color-action`（新） | `--bh-ink-soft` | `#171717`（塗りボタン） |
| `--color-action-text`（新） | `--bh-paper` | `#ffffff` |
| `--radius-card` | `--bh-r-card` | `24px` |
| `--radius-chip` | `--bh-r-pill` | `18px` |
| `--radius-nested`（新） | `--bh-r-nested` | `10px` |
| `--radius-sm`（新） | `--bh-r-sm` | `6px` |
| `--shadow-card` / `--shadow-pop`（新） | `--bh-shadow-*` | ヘアライン＋微弱オフセット |
| `--font-stack` | `--bh-font-sans` | Geist → 日本語 → system-ui |
| `--font-mono` | `--bh-font-mono` | Geist Mono → ui-monospace |

ダークは同じ系の反転（`--bh-canvas: #0a0a0a` / `--bh-paper: #171717` /
`--bh-surface-alt: #1f1f1f` / `--bh-ink: #fafafa` / `--bh-ink-soft: #ededed` /
`--bh-mid: #a3a3a3` / `--bh-hairline: rgba(255,255,255,0.2)`）。

## 2. 操作色を無彩色へ（`--color-accent` の扱い）

`--color-accent: #007aff` は系列に無い青なので、**シェルの操作色を新設の
`--color-action`（ink / ink-soft）へ移す**。`--color-accent` は削除せず、次の理由で
「図解ハイライト専用」として値を据え置く。

- `src/figures/**` と `src/labs/**` は `var(--color-accent)` を SVG の強調塗りに使い、
  その上に `#fff` の文字を置いている（例: `src/components/Figures.tsx:16-17`）。
  accent をダークで明るい無彩色にすると白文字が沈む。範囲外なので値も参照も変えない。
- 範囲外ページ（Quiz / Settings / Admin / DevFigures）も同じ理由で据え置き。

許容する代償: 図解と範囲外ページの内部に青が残る。シェル・トップ画面・カード・
ボタン・バッジ・入力はすべて無彩色になる。青を消すのは図解トークン分離の別 PR。

リンクの判別は `:not([class])` の下線、`--color-label` への色付け、太字、ヘアラインで補う。

## 3. 判断した例外（計画に残す）

1. **円形のアイコンボタンと状態ドットは `50%` を維持**（TopAppBar の戻る、HomePage の
   歯車、ui の「後で解く」、AppLayout の分野ドット）。44px のタップ領域そのものを表す
   形状で、角丸スケールの対象は「面」であり「当たり判定」ではない。円形をやめると
   タップ領域が読み取りにくくなるため、機能維持を優先する。
2. **タップ領域は 44px を優先**（系列のボタン高 36–40px より大きい）。モバイル前提の
   アプリなので `--tap-min: 44px` を維持し、ボタンの `min-height` は 44px。
3. **本文 16px / 行間 1.75 を維持**（系列は 14px / 1.43）。日本語の長文と OS の文字サイズ
   設定（`--text-size: large`）に追従する既存仕様を壊さない。系列の字階は見出し・
   キャプションの役割にだけ写す。
4. **本文カラムは 860px を維持**（`--bh-page-max: 1016px` へは寄せない）。jouhou は
   常時 1 カラムで、1016px まで広げるとカードグリッドが間延びして読み幅が崩れる。
   1016px はデスクトップアプリの幅という位置づけで、今回は採らない。
5. **ミュート文字色に `#525252` を使う（app 色）**。`--bh-mid: #737373` は白地で
   4.74:1 だがキャンバス `#f5f5f5` 上では 4.35:1 で AA に届かない。Cycload が
   `designTokens.test.js` に `525252` を app 色として登録したのと同じ対処。
   アイコンなど非テキストには `--bh-mid` をそのまま使う。
6. **入力欄の境界に `#8a8a8a`（app 色）を使う**。ヘアライン `#e5e5e5` は白地で 1.26:1 し
   かなく、WCAG SC 1.4.11（非テキスト 3:1）に届かない。入力欄の外形だけ 3:1 を満たす
   灰色にする（`#8a8a8a` = 3.45:1）。面のデザインは系列どおり「塗り＋細線」。
7. **`--color-ember` はロゴマークのみ**。サイドバーの wordmark の前に 6px の角丸
   マークを置く（装飾・状態色には使わない）。

## 4. データ色（情報を運ぶ色として許可）

系列の正本には追記しない。jouhou の逸脱検出テストの許可リストに明記する。

- 状態: success `#34c759` / `#30d158`、error `#ff3b30` / `#ff453a`、warning `#ff9500` /
  `#ffb340`、文字用 ink `#157c37` / `#d70015` / `#9a5b00`（ダーク `#63e57f` / `#ff7a72` /
  `#ffca7a`）。文字用 ink は変更しない（白地・`#fafafa` 地で 5:1 以上）。
- 分野: society `#af52de` / `#d18df0`、network `#00a2b8` / `#4cc4d6`、programming
  `#5856d6` / `#8b89ff`、data `#d63a8f` / `#f277b8`。tint は同色の低アルファ。
- 図解ハイライト: `#007aff` / `#0a84ff`（`--color-accent`、範囲外のため据え置き）。

## 5. 変更するファイルと順序

1. `src/styles/tokens.css` — 上記 1〜4。系列コピー＋別名＋app 色。
2. `src/styles/global.css` — body を canvas / ink に、見出し 600・詰めトラッキング、
   `:focus-visible` を ink の 2px リング（accent をやめる）、素の `a` に下線、
   placeholder を `--color-secondary-label`、reduced motion は現状維持。
3. `src/styles/ui.module.css` — カード（paper / hairline / 24px / `--shadow-card` /
   padding 20px）、チップ（18px ピル / 12px / 500）、セグメント（10px 入れ子・選択は
   paper＋ヘアライン、色付き影をやめる）、primaryBtn（`--color-action` 塗り 18px 44px）、
   subtleBtn（paper＋hairline 18px 44px）、dangerBtn（error-ink）、rowLink、
   note / info（色付き面をやめて hairline＋淡い面）、bottomBar のグラデーションを
   ヘアライン影へ、stars / laterBtn。
4. `src/components/TopAppBar.module.css` — 半透明 paper バー＋ヘアライン、タイトル
   18px/600、戻るは円形 44px。
5. `src/components/AppLayout.module.css` — サイドバー `--color-surface`＋ヘアライン、
   sideLink 10px（入れ子）、sideActive は ink の 2px インセット、タブラベル 12px
   （active は ink / 非 active は mid）、footer 12px、content padding 20px。
6. `src/components/FieldCard.module.css` — 24px カード、iconWrap 10px、分野色の
   バーは 6px 角丸、状態チップ 18px。
7. `src/components/LabCard.module.css` — 24px カード、accent の 4px 上辺を削除、
   `今日の実験` を ink 塗りバッジに、CTA を ink に。
8. `src/components/StreakCard.module.css` — 24px カード、数値 30px/600、CTA を
   塗りボタン（44px / 18px）。
9. `src/components/ReportDialog.module.css` — ダイアログ 24px＋`--shadow-pop`、
   種別チップ 18px、textarea は塗り＋3:1 の境界＋18px。
10. `src/pages/HomePage.module.css` — 見出し行・リード・`すべて見る` を ink 下線、
    今日の1問カードを 24px＋`--shadow-card`、CTA を ink 下線。
11. `src/styles/designTokens.test.js`（新規）— 逸脱検出。

`Segmented.tsx` / `ProgressRing.tsx` は CSS クラスとトークン参照のみで色を直書きして
いないため、コードは変えずトークン側で見た目を変える（`ProgressRing` の track 既定値は
`var(--color-border)` = ヘアライン、色は分野のデータ色）。

## 6. 逸脱検出テスト（`src/styles/designTokens.test.js`）

Cycload の `designTokens.test.js` と同じ方式で 4 つ。

1. コピーした `--bh-*` が正本の値と一致する（ライト／ダーク／メディアクエリ側の 3 ブロック）。
   ずれたら失敗。
2. シェルの CSS に現れる hex が「系列の正本値 / データ色 / 明記した app 色」の
   許可リストに収まる。リスト外の hex で失敗（コメントは空白化して行番号を保つ）。
3. シェルで使う `border-radius` が `6 / 10 / 18 / 24px / 50%` のいずれか（`var()` 解決後）。
   `50%` は上記の円形タップ領域のみ。
4. 主要な文字色ペアのコントラストが 4.5:1 以上（ライト・ダーク両方）。数値を
   テスト内で計算するので、将来トークンを動かすとここで落ちる。

## 7. 検証

1. `npm run build`（`tsc --noEmit` + functions の tsc + `vite build`）
2. `npm test`（`questions:check` / `check:figures` / `vitest run`）
3. 目視: `npm run dev` で `/`、`/labs`、`/quiz`、`/settings` をライト／ダークで確認
   （範囲外ページが破綻していないこと、44px タップ領域、reduced motion）。
4. 逸脱検出テストが意図的に落ちることも 1 回確認する（許可外 hex を一時的に入れて戻す）。

## 8. 検証結果（実施済み）

- `npm run build`（`tsc --noEmit` + functions の tsc + `vite build`）: 成功。
  `three` のチャンクが 500kB 超という警告のみ（既存の 3D 図解によるもので今回の変更と無関係）。
- `npm test`（`questions:check` / `check:figures` / `vitest run`）: 成功。
  vitest は 6 ファイル 82 テスト通過（うち新規 `designTokens.test.ts` が 7 テスト）。
  `check:figures` は「SVG内のHTML 0 / fontSize<11 0 / インラインstyle 29 件（移行中の警告）」で OK。
- 逸脱検出テストの効き目: 一時的に `#123456` と `border-radius: 7px` を HomePage に入れると
  2 テストが落ち、戻すと通ることを確認した。
- ブラウザ確認（`npm run dev`、Chrome 390x844 と 1280 幅）:
  - ライト: body `#f5f5f5`、カード `24px`＋ヘアライン＋微弱影、塗りボタンは `#171717`、
    `すべて見る`/`動かす` は下線付きの ink。
  - ダーク: canvas `#0a0a0a` / card `#171717` / hairline `rgba(255,255,255,0.2)` /
    action `#fafafa` を computed style で確認。クイズ・実験ページも破綻なし。
  - モバイル 390x844: 横スクロールなし、タップ対象 29 件すべて高さ 44px 以上、
    collapsible なタブバーは半透明 paper（`rgba(255,255,255,0.82)`）。
  - 報告ダイアログ: 24px 角丸＋`--shadow-pop`、textarea は `18px`／`1px #8a8a8a`／
    `#f5f5f5` の塗り。
- 範囲外の扱い: 実験・図解・クイズ・設定・管理画面の内部は無変更（`git status` の差分は
  シェル 10 ファイル＋計画＋テストのみ）。実験カードは CSS の 4px 上辺を消したが、
  `LabCard.tsx` が `borderTopColor` をインラインで与えているため 1px の分野色ヘアラインが
  残る。分野の識別は情報を運ぶ色なので、これは意図的に残す（`LabCard.tsx` は範囲外）。

## 9. 残った懸念

- Quiz / Settings / Admin / DevFigures のページ内アクセントと図解は青（`--color-accent`）
  のまま。シェルとトップ画面は無彩色になったが、これらの内部を系列に寄せるには
  「図解専用トークン」への分離が先に必要（別 PR）。
- 入力欄の境界 `#8a8a8a` とミュート文字 `#525252` は系列に無い app 色。系列へ正式に
  入れるなら正本の DESIGN.md に追記する PR が要る。
- worktree には `node_modules` が無いため、検証時に `npm ci` を実行した（`dist/` とも
  git 管理外）。

## 10. 触らないもの

`src/labs/**`、`src/figures/**`、HomePage 以外の `src/pages/**`、`src/content/**`、
`src/lib/**`、`functions/`、`d1/`、`question.md`、branchead とその他の系列リポジトリ。
コミット・push・PR はしない（差分を worktree に残す）。

# 機能ログ

## 2026-12-25 — Issue #8: 演習一覧に「未回答だけ」「間違えた問題だけ」の絞り込みを追加

- **機能概要**: 演習一覧（`/quiz`）に「記録で絞り込む」フィルタを追加し、「未回答だけ」「間違えた問題だけ」（該当件数つき）を選択できるようにした。既存の分野・難易度フィルタとは併用でき、URL パラメータ `?status=unanswered` / `?status=wrong` で直接開ける。0件のときはフィルタごとの空状態文言を表示する。「間違えた問題」は各問題の最新の解答結果が不正解のものを指す。学習記録ページ（`/records`）の「復習」セクションから、間違えた問題だけの一覧へ遷移できるリンクを追加した。既存の解答記録（localStorage の `jouhou.store.v1`）の形式・保存方法は変更していない。
- **利用理由への効果**: 毎回72問の中から自分で問題を選ぶ負担がなくなり、「未回答だけ」で今日やる問題をすぐ見つけられる。また「間違えた問題だけ」で復習が回せるため、間違いを放置せず継続して演習に戻ってくる理由ができる。

## 2026-12-26 — Issue #11: 間隔反復の復習キュー（今日の復習）

- **機能概要**: 解答のたびに間隔反復の次回出題日を localStorage の学習記録に保存し（不正解は1日後、正解で3日後→7日後と伸び、上限は7日ごと、再度不正解なら1日後に戻る）、期限が来た問題を「今日の復習」としてまとめた。ホームに「今日の復習 N問」を表示し、そこから `/quiz?status=due` の復習キューへ遷移できる。演習一覧の「記録で絞り込む」にも「今日の復習（N）」を追加し、学習記録ページの「復習」セクションからも遷移できる。間隔の決め方は `src/lib/spacedRepetition.ts` の定数（`REVIEW_INTERVALS_DAYS`）と純粋関数（`nextReviewState` / `isReviewDue` / `dueQuestionIds`）に切り出し、単体テスト（期限判定・間隔の伸縮・旧形式データの読み込み）を `tests/spacedRepetition.test.ts` に追加した。localStorage の既存記録（`jouhou.store.v1`、schemaVersion 1）は `reviews` フィールドを default で補う後方互換の拡張のみで、既存ユーザーの記録・エクスポート／インポート形式は変えていない。「間違えた問題だけ」（最新の解答が不正解のもの）とは意味が異なり、両方を併存させている。
- **利用理由への効果**: 「今日やる分」が毎日自動で決まるため、毎日サイトを開く理由になる。間違いが自動で間隔を空けて再出題されるため、復習のタイミングを自分で管理しなくてよくなる。

## 2026-12-26 — Issue #16: 実験の体験記録と「体験済み」バッジ

- **機能概要**: 実験ページ（`/labs/:id`）で初めて操作（クリック・入力・スライダー等）したとき、その実験を「体験済み」として localStorage の学習記録に保存する（`labExperiences` に初回操作日時 `firstTriedAt` を記録。同じ実験では初回の記録を上書きしない）。実験ページのヘッダーと、ホーム・実験一覧・分野ページの実験カードに「体験済み」バッジを表示し、ホームのリード文と学習記録ページ（`/records`）の「実験の体験」セクションに「体験済み X / 全 Y 本」を表示する（X は現存する実験のIDだけを数えるため Y を超えない）。学習記録ページからは未体験の実験・実験一覧への導線を置く。localStorage の既存記録（`jouhou.store.v1`、schemaVersion 1）は `labExperiences` フィールドを default で補う後方互換の追加のみで、既存ユーザーの記録・エクスポート／インポート形式は変えていない。
- **利用理由への効果**: 情報Iを動かして理解する学習サイトでは、実験を「体験した」という記録が達成感につながり、毎日開いて続ける理由になる。

## 2026-12-26 — Issue #18: ホームに「今日やること」ブロックを集約

- **機能概要**: ホーム画面に「今日やること」ブロック（セクション id は `home-today`）を新設し、連続学習カード（ホームでは CTA の `ctaTo` を渡さず「今日の1問へ」ボタンを出さない）、今日の復習、今日の1問カードを1つにまとめた。今日の1問への導線はこのブロック内の1枚だけにし、連続学習カードの CTA との重複を解消した。今日の復習は、件数がある日は「今日の復習 N問」の目立つリンク（`/quiz?status=due`）、0件の日は見出しを立てず1行の控えめな表示に弱めた。学習記録がある継続学習者（sessions / attempts / termReviews / labExperiences のいずれかがある、または今日の復習がある）には「今日やること」を最上部に置き、記録のない初回訪問者には従来どおり実験グリッドを最上部に置く。実験カードの顔ぶれは、今日の実験を先頭に維持したまま、他分野のカードを未体験の実験優先で選ぶようにした（その分野が全体験済みなら従来どおり先頭）。判定・選択ロジックは `src/lib/homeToday.ts` の純粋関数（`isReturningLearner` / `homeSectionOrder` / `selectHomeLabs`）に切り出し、`tests/homeToday.test.ts` で固定した。既存の localStorage 形式（`jouhou.store.v1`）と既存 URL は変更していない。
- **利用理由への効果**: 継続学習者が開いて最初に見るのが「今日の復習・今日の1問」になるため、「今日やること」が一目でわかり、毎日開いて演習・復習を続ける理由がはっきりする。復習0件の日にまで強い見出しが出ないため、まだ記録のない日の主張が過剰にならない。

## 2026-12-26 — Issue #17・#9・#15: 絞り込み文脈の引き継ぎと次問題キュー、遷移時スクロール、分野別正答率の統一

- **機能概要**: (Issue #17) 演習一覧の絞り込み（分野・難易度・記録状態）を問題ページへ URL クエリで引き継ぎ（`?field=` / `?diff=` / `?status=`。ホワイトリスト検証つきで不正値は `all` 扱い、任意の戻り先 URL は受け付けない）、問題画面に絞り込み中チップを表示し、同じキュー内の「次の問題へ（残りN問）」・キュー完了時のメッセージと一覧へ戻る導線を出すようにした。`status=wrong` で再び不正解の場合は現在の問題がキューに残るため、「すべて解き終えました」とは表示せず「まだ残っています（この問題を含む残りN問）」を出し、残り件数も実態に合わせて現在の問題を含めた数にしている。クエリの解析・直列化・次問題決定は `src/lib/quizFilter.ts` の純粋関数（`parseQuizFilter` / `serializeQuizFilter` / `questionPath` / `quizListPath` / `nextInStatusQueue` / `nextInFieldDiffQueue` / `sortForList`）に切り出し、`tests/quizFilter.test.ts` で単体テストを固定した。(Issue #9) ルート遷移時にページ先頭へスクロールする `ScrollToTop`（`src/components/ScrollToTop.tsx` + 判定純粋関数 `src/lib/scroll.ts` の `shouldScrollToTop`）を全ルートに組み込み、pathname が変わる PUSH/REPLACE でのみスクロールするようにした（POP・クエリのみの変化・ハッシュ付き・初回表示ではスクロールしない）。テストは `tests/scroll.test.ts`。(Issue #15) 学習記録ページの分野別正答率の表示%・バー幅・aria-label を `src/lib/accuracy.ts` の `accuracyView` の単一結果から生成するようにし、分母を必ず total に統一した（従来は aria-label の「◯問中」が正答数と同じ値になる誤りがあった）。テストは `tests/accuracy.test.ts`。
- **利用理由への効果**: 絞り込んだ条件のまま次々と問題を解けるため、「今日の復習」「間違えた問題だけ」を選んだあとに別の問題を探し直す手間がなくなり、復習を一気に終わらせる体験ができる。ページ遷移のたびに先頭から読めるため長い一覧の往復で迷子になりにくい。分野別正答率の数値と読み上げ文言が一致するため、自分の苦手分野を正確に把握して優先的に復習できる。
- **互換性**: localStorage の学習記録（`jouhou.store.v1`、schemaVersion 1）の形式・保存方法は変更していない。既存 URL（`/quiz`、`/quiz/:id`、`?field=` / `?diff=` / `?status=` の各パラメータ）はそのまま使え、パラメータが無い・不正な場合は従来どおり全件表示にフォールバックする。クエリはホワイトリストされた field/diff/status のみを解釈し、それ以外のパラメータ（戻り先 URL 等を含む）は無視する。

## 2026-12-27 — Issue #21: テーマ分類（分野をまたぐ横断分類）

- **機能概要**: 4分野（society / network / programming / data）とは別に、10個のテーマ（デジタル表現・情報社会・モラル・情報デザイン・問題解決・ネットワーク・セキュリティ・プログラミング・アルゴリズム・コンピュータ・データ活用）を `src/lib/themes.ts` に定義し、各実験に `themeId` を付けた。分野ページに「テーマで探す」セクションを追加し、テーマチップから `/labs?theme=...` へ遷移できるようにした。実験一覧（`/labs`）にテーマフィルタを追加し、実験カード（ホーム・一覧・分野ページ共通）にテーマチップを表示した。テーマIDは URL クエリでも使うため kebab-case で固定し、`tests/themes.test.ts` で単体テストを固定した。
- **利用理由への効果**: 「標本化・量子化・圧縮」のように分野をまたいで学びたい切り口で実験を一気に見つけられるため、興味のある話題から学習に入りやすくなる。
- **互換性**: 4分野のID・各コンテンツの分野所属・localStorage の学習記録（`jouhou.store.v1`）は変更していない。テーマは表示上の横断分類にすぎず、記録の分野集計には影響しない。既存 URL はそのまま使える（`?theme=` は新規クエリで、無い・不正な場合は全件表示にフォールバック）。

## 2026-12-27 — Issue #22: 用語を34語に拡充

- **機能概要**: 用語集（`src/content/terms.ts`）を計34語に拡充した（標本化・量子化・圧縮・解像度・個人情報・引用・バイト・16進数・プロトコル・DNS・NAT・認証・配列・関数・アルゴリズム・二分探索・計算量・相関・標準偏差・四分位・主キーなど）。各用語に図解IDと関連用語を付け、`tests/content.test.ts` の検証（ID重複なし・図解と関連用語の存在・計32語以上・各分野7語以上・必須用語の存在）を更新した。あわせて PM レビューの指摘を反映し、プロトコルの説明を「メールの送信にはSMTP」（SMTPは送信のみ）、NAT の説明に「厳密にはNAPT（IPマスカレード）と呼ばれる方式が広く使われる」の留保、標本化の説明を「標本化周波数が高い（取り出す間隔が細かい）ほど」と用語を整理した。
- **利用理由への効果**: 用語の網羅性が上がり、演習で出てくる概念を用語ページから直接調べられるようになるため、解説を読んでいて知らない言葉が出てもその場で意味を確認できる。
- **互換性**: 用語の既存ID・分野所属・図解ID・関連用語の参照先は変えていない（追加と文言の訂正のみ）。localStorage の用語記録（`jouhou.store.v1` の `termReviews`）の形式はそのまま使える。

## 2026-12-27 — Issue #23: 実験一覧の検索・絞り込み

- **機能概要**: 実験一覧（`/labs`）にキーワード検索ボックスと分野・テーマ・体験済み/未体験のフィルタを追加した。検索はタイトル・概要・takeaway・テーマ名・分野名への部分一致で、空白（半角/全角）区切りの AND 条件。URL クエリ `?q= & ?field= & ?theme= & ?status=done|undone` で直接開け、一覧の絞り込み状態を共有できる。解析・直列化・判定は `src/lib/labFilter.ts` の純粋関数（`parseLabFilter` / `serializeLabFilter` / `hasLabFilter` / `labsPath` / `queryTerms` / `labMatchesQuery` / `filterLabs`）に切り出し、field / theme / status はホワイトリスト検証（不正値は全件扱い）、`tests/labFilter.test.ts` で単体テストを固定した。あわせて PM レビューの指摘で、`parseLabFilter` の `q` に長さ上限（`LAB_QUERY_MAX` = 100文字、超過分は切り捨て）を設け、検索ボックスにも `maxLength` を付けた（テスト追加済み）。
- **利用理由への効果**: 実験が増えても目的の実験をすぐ見つけられ、「未体験」だけに絞れば次に触る実験が一目でわかるため、学習の導線が短くなる。
- **互換性**: localStorage の学習記録（`jouhou.store.v1`。体験済みは `labExperiences` のキー集合として読む）の形式は変更していない。既存 URL `/labs` はそのまま使え、クエリが無い・不正な場合は従来どおり全件表示にフォールバックする。

## 2026-12-27 — Issue #24: 運営者情報の明記

- **機能概要**: サイト共通フッター（`src/components/AppLayout.tsx`）に「運営: branchead」（https://branchead.com への外部リンク、`target="_blank" rel="noopener noreferrer"`）を追加し、既存の「本サイトは非公式の学習サイトです。大学入試センターとは関係ありません。」の注記はそのまま維持した。設定ページ（`/settings`）の「このサイトについて」に運営者情報として「jouhou は branchead の学習サイトであること」「branchead サイトへのリンク」「非公式であること（大学入試センター等とは関係ない）」を明記した。連絡先メール・住所・個人名など確認できない情報は記載していない。フッターは中央寄せのキャプション書体のままなのでモバイル幅でもレイアウトは崩れない。
- **利用理由への効果**: サイトの運営者がどこか一目でわかるため、安心して学習記録を預けられる。
- **互換性**: 表示文言の追加のみで、既存のURL・ID・localStorage 形式は一切変更していない。新しい外部依存も追加していない。

## 2026-12-27 — Issue #25: 標本化実験の元の波形の視認性

- **機能概要**: 実験 `sampling-rate`（`src/labs/societyLabs.tsx` の `SamplingRateLab`）で、元の波を従来のヘアライン色（軸と同色）から `var(--color-secondary-label)`（灰色・文字と同等のコントラスト）の線幅2に変更し、軸はヘアラインの線幅1のままとした。標本点どうしを結ぶ線はアクセント色の線幅1・不透明度0.55と細く薄くし、元の波を隠さないようにした（標本点の円はアクセント色で維持）。viewBox を `0 0 320 112` に高くし、振幅を 36 として山谷がはっきり出るようにし、凡例の文字が波と重ならない位置（y=106）に置いた。凡例文言を実態に合わせて「灰色の線 = 元の波（1kHz） ／ 青い点 = 標本点（細い線で結んだ波）」とした。aria-label は実態のまま維持。演習図解 `q-soc-13`（`src/figures/society.tsx` の `SocFig13`）は元の波が MUTED（= `var(--color-secondary-label)`、文字として使われる濃さで軸のヘアラインと十分に区別できる）で描かれており読める状態のため変更しなかった。
- **利用理由への効果**: 元の波・軸・標本点の3つがはっきり見分けられるため、「標本化が足りないと波形が崩れる」という標本化定理のポイントが視覚で納得できる。
- **互換性**: 描画色・viewBox・凡例文言の変更のみで、実験ID・URL・localStorage 形式・計算ロジックは一切変更していない。

## 2026-12-27 — Issue #12: 誤答パターン診断

- **機能概要**: 解答記録に選択肢番号を保存するようにした（`attemptSchema` に `choice` を optional 追加し、問題画面で回答時に選んだ選択肢を記録）。誤解の語彙マスタ `src/content/misconceptionTags.ts` を40語定義し（各語に label・description・関連実験ID。labIds はすべて実在する実験ID）、全72問の誤答選択肢計216箇所すべてにタグを付けた（`question.md` の「誤答タグ」セクションから自動生成、正解選択肢は null。全問網羅は `tests/misconception.test.ts` で担保）。問題画面では不正解のとき選んだ選択肢のタグを解説内に「ありがちな誤解: …」として表示し、関連実験（`/labs/{id}`）へ誘導する。学習記録ページ（`/records`）には「誤答パターン」カードを追加し、同一タグが2回以上現れたパターンを件数降順 Top3 で「〜でつまずいている」と表示して関連実験へ誘導する（純粋関数 `diagnoseMisconceptions` / `countTaggedWrongAttempts` は `src/lib/misconception.ts`）。
- **利用理由への効果**: 繰り返し間違えている原因が「〜でつまずいている」と具体的に見えるため、どの実験で確認すればよいかがすぐわかり、同じ失敗を減らして学習を進める動機になる。問題画面でも間違えた瞬間に誤解の名称と対策の実験が示されるため、復習の導線が短い。
- **互換性**: localStorage の学習記録は schemaVersion 1 のまま、`choice` の optional 追加のみ。過去の記録（choice 無し）はそのまま読み書きできて壊れないが、診断の集計対象外（choice の無い旧記録・正解の記録は集計しない）。既存URL・既存API・エクスポート／インポート形式は不変。

## 2026-12-27 — 品質修正（Issue #30〜#33）

- **機能概要**: (Issue #30) 内容の誤りを修正（q-soc-3 解説を引用の3条件に差し替え、標本化定理の「2倍ちょうどは不可」を図解・設問とも統一、二分探索の回数表記、用語の表記ゆれ、q-soc-15 の前提明記、PivotTableLab の見出し不整合など）。(Issue #31) 記録の破損時は生データを `jouhou.store.v1.corrupt` へ退避してから初期化し、保存失敗（quota等）時は設定画面に警告を表示。(Issue #32) OGP/Twitterカードのメタ追加と og.png 生成、manifest に PNG アイコン（192/512）追加と theme_color 統一、分野ページの問題数を実件数表示に、用語検索に100文字上限。(Issue #33) 報告APIの堅牢化（16KB 超は 413、CAPTCHA 検証のタイムアウト、レート制限バケツ上限時の退避）。テストは `tests/store.test.ts`・`tests/api.test.ts` に追加済み。
- **利用理由への効果**: 記録が壊れても退避されるため安心して学習記録を預けられ、保存失敗にも気づける。OGP/manifest が整うことで共有時の見栄えがよくなり、内容の誤りが減ることで学習への信頼が上がる。
- **互換性**: localStorage キー・schemaVersion 1 の形式・既存URL・報告APIの正常系はすべて不変。manifest の既存エントリは追加のみ。新規依存なし。

## 2026-12-27 — Issue #27: アンケート設計実験に「偏りで結果がゆがむ」シミュレーション表示を追加

- **機能概要**: 実験 `survey-design`（`/labs/survey-design`、`SurveyDesignLab`）に、真の値（例: 支持率50%）に対して表示結果（%とバー）が不足チェックの分だけずれるシミュレーション表示を追加した。既存の4チェックはそのままに、チェックを満たすたびにずれが減り、4つそろうと表示結果は真の値と一致する。どのチェックがどれだけずらしたかが一覧（チェック名と「±Nポイント」、合計のずれ）でわかり、「※ここでの数値は説明用の例です」の文言で教育的に誤った断定をしない形にした。計算は `src/labs/sim.ts` の純粋関数（`SURVEY_CHECK_BIASES` / `SURVEY_TRUE_RATE` / `simulateSurveyResult`）に切り出し、`tests/labs.test.ts` で単体テスト（4つそろえば一致・不足分だけずれる・0〜100に収まること・SSR描画と例示文言）を固定した。バーとラベルは flex の別アイテムとして配置し、モバイル幅でも重ならない。
- **利用理由への効果**: 「チェックリスト止まり」だった実験が、偏りが結果をゆがめる様子を数値とバーで操作しながら体感できるようになり、「動かして理解する」体験そのものが毎日開いて演習を続ける理由になる。
- **互換性**: 実験ID（`survey-design`）・URL（`/labs/survey-design`）・localStorage 形式（`jouhou.store.v1`）・関連問題（`q-soc-11`）は一切変更していない。既存の4チェックの文言と判定ロジックもそのまま。

## 2026-12-27 — Google AdSense 広告枠（ホームへの手動配置。ID未設定時はPR枠）

- **機能概要**: ホーム/トップページ（`/`）にのみ Google AdSense の手動広告枠を最大2つ配置した（`src/components/AdSlot.tsx` を `src/pages/HomePage.tsx` に配置: 1枠目は先頭セクション直後の上部付近、2枠目はページ最下部。学習操作の直前には置かない）。自動広告（enable_page_level_ads 等）は使わず、枠の直上に小さく「広告」とだけ表示（ステマ規制対応）。枠コンテナはテーマのCSS変数（`--color-card` / `--color-border` / `--color-secondary-label`）に連動しダークモード対応、`min-height` で高さを事前予約して広告未読込・フォールバック時もレイアウトシフトしない。AdSense スクリプトは IntersectionObserver で枠が画面に近づいてから1回だけ読み込み adsbygoogle.push する（初期表示非ブロック）。設定は環境変数 `VITE_ADSENSE_PUBLISHER_ID`（ca-pub-形式）と `VITE_ADSENSE_SLOT_HOME_1` / `VITE_ADSENSE_SLOT_HOME_2`（数字）で行い、形式不正・未設定の枠は広告スクリプトを一切読まず branchead 系列の自社プロモーション（PR表示付き: cycload.branchead.com / oyster.branchead.com / branchead.com）にフォールバックする。検証ロジックは `src/lib/adsense.ts` に純粋関数として切り出し、`tests/adsense.test.ts` で形式チェック・枠ごとのフォールバック判定・配置（ホームのみ2枠、演習/問題画面には非表示）を固定した。環境変数の型定義は `src/vite-env.d.ts`、サンプルは `.env.example` に記載。CSP は `public/_headers` でホーム（/）に限定して広告配信に必要な最小ドメインのみ追加し、他ページは従来の厳格な CSP のまま。未成年配慮として `VITE_ADSENSE_NON_PERSONALIZED=true` で requestNonPersonalizedAds=1 を設定でき（デフォルト通常動作、最終判断は運営者）、AdSense 管理画面でのカテゴリブロック設定は docs/adsense.md に記載。運用手順（申込〜ads.txt配置・自動広告OFF）は docs/adsense.md に集約した。
- **利用理由への効果**: 学習体験を邪魔しない位置に限定した広告枠により、サイト運営の継続資金を確保できる。ID未設定時でもPR枠で自然に自社サービスへ誘導でき、壊れた広告表示で学習の邪魔になることがない。
- **互換性**: 既存URL・localStorage 形式（`jouhou.store.v1`）・既存機能への影響なし。広告はホームのみの表示追加で、演習/問題/実験画面には一切出ない。CSP は `/` のみ緩和し（広告ドメインのみ追加、広い許可なし）、他ページは不変。

## 2026-12-28 — Issue #28: 目標日（試験日）の設定と残り日数・今日の分量の逆算

- **機能概要**: 設定画面（`/settings`）に「目標日（試験日）」セクションを追加し、日付入力で目標日を登録・変更でき、専用の「解除する」ボタンまたは日付を空にすることで解除できるようにした。保存は端末内 localStorage のみで、既存キー `jouhou.store.v1`（schemaVersion 1）に `targetDate`（YYYY-MM-DD）の optional 追加のみを行い、移行は不要。過去の記録（`targetDate` なし）はそのまま読み書きでき、未設定時はキー自体を持たないため記録の形式が変わらない。ホーム画面の「今日やること」ブロックに、目標日設定時のみ「試験まであと○日／未回答○問／今日は○問ペース」のカードを表示する。未設定・不正な日付のときは何も表示せず従来表示のまま。日数は JST の日付境界（暦日）で計算し、当日は「あと0日」、過去日は負数の日数を見せず「あと0日」＋ペースは残り未回答すべてという安全な表示にする。未回答数は既存の集計ロジック（`latestAttemptMap` / `statusCounts`）をそのまま再利用して全問題から数える。日数・ペース計算は `src/lib/targetDate.ts` の純粋関数（`parseTargetDate` / `daysUntilTarget` / `pacePerDay` / `targetDatePlan` / `formatTargetPlan`）に切り出し、当日・過去日・不正値・未回答0・ペース切り上げなどの単体テストを `tests/targetDate.test.ts` に、後方互換のテストを `tests/store.test.ts` に追加した。通知・アカウント同期は範囲外。
- **利用理由への効果**: 競合の情報Iアプリと同じように、目標日から逆算して「今日は○問ペース」が毎日自動で決まるため、「今日やる分量がわかる」ことがサイトを毎日開いて演習を続ける理由になる。
- **互換性**: localStorage の学習記録（`jouhou.store.v1`、schemaVersion 1）は `targetDate` の optional 追加のみで、過去の記録（目標日なし）はそのまま読み書きでき、エクスポート／インポート形式も不変。既存 URL はすべてそのまま使える。新規依存なし。

## 2026-12-28 — UI: 角丸スケールを oyster のデザイン言語（面8 / 操作6 / 小4）に統一

- **機能概要**: 角丸を3段スケールに統一した。正準トークンとして `src/styles/tokens.css` に `--radius-surface: 8px`（面: カード・ダイアログ・メニュー・アラート・パネル）／`--radius-control: 6px`（操作要素: ボタン・入力・セレクト・タブ）／`--radius-small: 4px`（小要素: チップ・バッジ・タグ・メニュー項目・ツールチップ）を定義し、既存エイリアスは互換のため残して正準トークンへ向けた（`--radius-card`→surface、`--radius-chip`→small、`--radius-nested`→small、`--radius-sm`→control。sm は支配的な用途がセグメント項目等の操作要素のため control で、値は 6px のまま変わらない）。系列コピーの `--bh-r-*`（6/10/18/24px）は正本一致テストの対象なので定義を変更せず、jouhou 側のエイリアスで上書きする形にした。各 module.css の直書き角丸（7/8/10/12px、3px、5px）は役割に応じて 8/6/4 のトークン参照に置き換え（面: visual・packet・cipherBox・preview・feedback・misconception・figSkeleton・pattern・report・note/info・各カード等、操作: 各ボタン・入力・検索・選択肢・セグメント・セル等、小: チップ相当・readoutItem・codeLine・凡例スウォッチ等）。円形が意味を持つものは例外として現状維持した（アバター/ロゴ丸・分野ドット・ステップドット・後で解くボタン等の `--radius-round: 50%`、高さ14pxに対して 7px のプログレスバー/メーターの丸端 8箇所）。ピル型のボタン（旧 `--radius-chip` 参照の primaryBtn / subtleBtn / rowLink）は 6px（control）へ re-point した。高さ・padding・44px タッチターゲットは一切変更していない。`src/styles/designTokens.test.ts` の角丸許可リストはスケール変更に合わせて `8/6/4px と円形のみ` に更新した（厳格な許可リストのまま。許可色一覧・コントラスト検証は無変更）。
- **利用理由への効果**: 面・操作・小要素の角丸が一貫したスケールになるため、どの画面でも「これは触れる要素か、ただの表示か」が形で直感的に読み取れ、学習画面に落ち着いた一貫性が生まれる。
- **互換性**: 見た目（CSS の角丸）のみの変更。localStorage キー・schemaVersion・問題データ・URL・API は一切変更していない。チャートのデータ色（分野色・状態色・図解アクセント）は不変。罫線（strong / line の2段）と色役割（primary=ink モノクロ、error のみ赤）は監査の結果すでに準拠していたため変更なし。`package.json`・ロックファイルは未変更。

## 2026-12-29 — Issue #36: 回答後のボタンを「解説を見る」優先に再配置

- **機能概要**: 問題ページ（`/quiz/:id`）の回答後に表示される下部固定バーで、「解説を見る」（解説展開後は「解説を隠す」）を「次の問題へ」より上（先）に置き、塗りの primary ボタン（`ui.primaryBtn`）を解説側に渡して白地の outline（`ui.subtleBtn`）の「次の問題へ」より視覚的優先度が高くなるようにした。DOM の記述順を見た目の順序と一致させたため、Tab によるフォーカス順序も視覚順序と同じ（解説 → 次へ）になる。`aria-expanded` / `aria-controls` 等の aria 属性は不変。解説展開後も下部固定バーに「次の問題へ」が見え続けるため、次へ進む導線は展開後も維持される。「次の問題へ」の遷移先・ラベル（キュー内の次問題・残り件数表示・キュー完了時の「絞り込み一覧へ戻る」「ホームへ」「学習記録を見る」導線）は一切変更していない。回答後UIは今日の1問（`/quiz/:id` 直リンク）・演習（`/quiz` の絞り込みキュー経由）・復習キュー（`?status=due` / `?status=wrong`）を含めすべて同一の `QuizQuestionPage` で描画されるため、この1箇所の変更がすべての導線に一貫して適用される。既存デザイン言語（角丸 面8/操作6/小4、既存トークンのみ）に従い、新規の色・角丸は追加していない。
- **利用理由への効果**: 「動かして理解する」学習では間違えた直後・正解した直後に解説を読むことが定着の要だが、従来は「次へ」が黒地白文字で上にあり解説を読まず進む流れが既定になっていた。解説を先に、しかも強い見た目で促すことで、回答直後に解説へ目が向き、理解の定着につながる。
- **互換性**: 表示順序とボタンの見た目（クラスの付け替え）のみの変更。既存 URL・localStorage 形式（`jouhou.store.v1`、schemaVersion 1）・解答記録・エクスポート/インポート形式・遷移先ロジックは一切変更していない。新規依存なし。

## 2026-12-30 — SEO対策記事（/articles）3本の追加と sitemap / robots.txt 整備

- **機能概要**: 共通テスト直前期の検索意図に合わせた対策記事3本（`/articles/last-two-weeks-checklist` 直前2週間チェックリスト、`/articles/programming-trace-tips` DNCLトレースのコツ、`/articles/data-analysis-key-points` データの活用の頻出ポイント）を追加した。記事データは `src/content/articles.ts` に `articleSchema`（`src/content/schema.ts`）で定義し、本文中の数値・配点・出題頻度は出典のない断定を避けて記述した（試験日の 2027年1月17日（日）は公開日程に基づく）。各セクション末尾に実在する実験・演習・用語・別記事への内部リンクを置き、関連ID（relatedLabIds / relatedQuestionIds / relatedTermIds）はすべて既存コンテンツのものだけを指す（`tests/articles.test.ts` で検証）。一覧ページ `/articles` と詳細ページ `/articles/:slug` を新設し（`src/pages/ArticlesPage.tsx` / `ArticleDetailPage.tsx`）、`src/App.tsx` にルートを追加。サイト共通フッター（`src/components/AppLayout.tsx`）に記事一覧への控えめな導線を1リンクだけ追加し、記事ページには広告枠を置いていない（AdSlot はホームのみ）。SEO 周りでは `index.html` に canonical を追加し、`public/robots.txt`（sitemap の明示と /admin・/dev/ の Disallow）と `public/sitemap.xml` を新設。sitemap は `scripts/generate-sitemap.ts`（`npm run sitemap:build`）でコンテンツ定義から決定的に生成し、生成物をコミットして配信する方針のためビルドには組み込んでいない。`/admin`・`/dev/`・`/records`・`/settings` は sitemap に含めない。検証は `tests/seo.test.ts`（robots の sitemap 参照・除外パス・全公開URLの網羅と重複なし・件数一致）と `tests/articles.test.ts`（記事3本以上・slug一意・関連ID実在・内部リンク先ルート実在・ページ描画・フッター導線1本・canonical）で固定した。
- **利用理由への効果**: 検索から来た受験生が、直前期に必要な「分野ごとの確認ポイント」「DNCLのトレース手順」「データ活用の頻出ポイント」をそのまま復習に進める導線ができ、サイト内の実験・演習・用語へ自然に回遊できるため学習の定着につながる。
- **互換性**: 既存 URL・問題/実験/用語の ID・localStorage 形式（`jouhou.store.v1`、schemaVersion 1）は一切変更していない。追加は新規ルート（`/articles`、`/articles/:slug`）とフッターの1リンクのみで、既存ページの表示・広告配置（ホームのみ）は不変。新規外部依存なし（生成スクリプトは既存の tsx で動作）。
## 2026-12-30 — 問題拡充（72問→82問。新規10問・図・テスト更新、解説充実、実験注記修正）

- **機能概要**: `question.md` に新規10問を追加し、全82問に拡充した（情報社会 q-soc-19〜21: 知的財産権の保護期間、個人情報保護法・本人の権利、情報モラル・AI生成の偽情報への対応。ネットワーク q-net-19〜21: TCP/IPの階層モデル、Webページ取得の流れ、クライアントサーバモデル。プログラミング q-pro-19〜20: 手順のトレース、バブルソート。データ活用 q-dat-19〜20: 度数分布表からの平均値、相関係数の範囲と読み方）。`npm run questions:build` で `src/content/questions.ts` を再生成し、新規10問それぞれに対応するインタラクティブ図解を `src/figures/` に追加・実装した（分野別図面の society / network / programming / data に各問の図を登録）。既存問題の解説を充実させ、実験の注記（Note）を修正した（移動平均の先頭データの扱い、引用の4条件の明記、挿入ソートの表記、著作権保護期間の終期の明記など）。テストは `tests/questions.test.ts`・`tests/figures.test.ts`・`tests/content.test.ts`・`tests/labs.test.ts`・`tests/misconception.test.ts`・`tests/codeText.test.ts` を更新し、`npm test` 317件すべて合格。
- **利用理由への効果**: 出題範囲が広がり、苦手単元を集中的に演習できる問題が増えるため、毎日の演習のバリエーションが増えて継続しやすくなる。新規問題にも図解が対応するため、「動かして理解する」体験が新しい単元でも保たれる。
- **互換性**: localStorage の学習記録（`jouhou.store.v1`、schemaVersion 1）・既存URL・既存72問のIDと内容・報告APIは不変。問題追加に伴い演習一覧・分野ページの母数のみ変わる。新規依存なし。
## 2026-12-30 — セキュリティ監査と依存更新

- **機能概要**: セキュリティ監査（Functions 全APIの認可・入力検証・レート制限・CAPTCHA・D1パラメータ化、XSS描画経路、セキュリティヘッダ/CSP、秘密露出、オープンリダイレクト、localStorage改竄経路を確認）の結果、管理系 PATCH API に POST と同等のリクエストサイズ上限（超過時は body を読まず 413）を追加した。回帰テストを `tests/api.test.ts` に追加（PATCH のサイズガード・認可・status検証・正常系・404）。依存は semver 範囲内の patch/minor のみ更新（@capacitor 各種 8.7.2、@cloudflare/workers-types、@types/node、@types/react、react-router-dom 7.18.8、tsx）。メジャー更新を要する脆弱性は実装せず要判断として報告。
- **利用理由への効果**: API の一貫した堅牢性により報告機能の悪用リスクをさらに下げ、依存の最新化で既知の問題を解消した。
- **互換性**: 既存APIの正常系・localStorage 形式（jouhou.store.v1 schemaVersion 1）・URL・エクスポート/インポート形式は不変。新規依存なし、wrangler.toml 変更なし。

## 2026-12-30 — アクセシビリティ＋パフォーマンス改善と報告APIの小追補

- **機能概要**: (1) 報告APIの追補として、POST/PATCH 共通で body を「text として最大上限まで読み、超過で 413、JSON パース失敗で従来どおり 400」に強化した（共通ヘルパ `readJsonBody` を `functions/api/_lib.ts` に新設し `reports.ts` / `reports/[id].ts` から使用。Content-Length が無い・実際と異なる場合でも読込が上限で止まる。マルチバイト文字はバイト結合後に decode）。回帰テスト4件を `tests/api.test.ts` に追加（ストリーム body で content-length 無しの超過 413、詐称 content-length で超過 413、上限以内の非JSONは 400、上限以内の正常系は従来どおり）。(2) アクセシビリティ: 共通レイアウト `AppLayout` にスキップリンク「本文へスキップ」（`#content` へ、フォーカス時のみ表示）を追加し、`<main id="content">` に `tabIndex={-1}` を付与。スキップリンクのスタイルは `AppLayout.module.css` に追加（z-index 40 でタブバー30より前面）。(3) パフォーマンス: 3D図解（`src/figures/figure3d.tsx`）の rAF ループを、IntersectionObserver（rootMargin 100px）と visibilitychange で画面外・非表示タブ時に停止・再開するようにした。表示中の見た目・挙動は不変で、three.js は従来どおり `await import('three')` の遅延読込（753KB の three チャンクは初期表示に含まれない）。
- **利用理由への効果**: キーボード操作でナビゲーションを飛ばして本文に素早く到達でき、3D図解が画面外で回り続けないため実験/解説ページの体感負荷が下がる。
- **互換性**: 既存APIの正常系・エラーメッセージ・ステータスコード・localStorage 形式（`jouhou.store.v1` schemaVersion 1）・URL・問題/実験IDは不変。見た目の変更はスキップリンク（フォーカス時のみ表示）のみ。新規依存なし、wrangler.toml 変更なし、designTokens テストの許可色・コントラスト・角丸スケール・44px タッチターゲットは無変更。

## 2026-12-31 — 日本語監査（問題・図解・実験）と共通基盤の最終修正

- **機能概要**: 日本語監査33件（必須10件／任意23件）をすべて実施した。問題文・解説は `question.md` 21件（q-soc-4/6/11/15、q-net-2/10/17、q-pro-4/8/9/12/16/19/20、q-dat-3/8/9/10/17/18）、用語集2件（quantization, variable）、誤答タグ・実験注記で「組合せ→組み合わせ」などの表記ゆれを統一し、実験注記9件（bit-ops, linear-search, sampling-size, five-parts, use-rights, privacy-scope, mfa, wifi-choice, scale-level）を修正した。代表例として、q-dat-17 は度数分布表からの平均の「階級値×度数の総和÷総度数」と「各データの総和÷総度数」の両方式を併記して両者の一致を示し、sampling-size 実験は画面内の表示（約172KB／176,400バイト）と注記の数値不一致を解消した。図解・実験の要修正17件もすべて実施した。問題図解11件: q-net-13 署名検証を「送信者の公開鍵で検証」に修正、q-net-10 注記を設問の「含めた総数=256」趣旨に修正、q-net-15 総当たり攻撃の説明から「辞書から」を除去（辞書攻撃との混同解消）、q-dat-8 fixedモードで欠損nullも除外して6人分の平均1053とstatusを一致、q-soc-1 の44px目安線を実寸44x44に修正、q-soc-3 図のチェック項目と解説の「引用の3条件」の用語差を注記で明示、q-soc-5 保護期間終了マーカーを70年位置（x=239.5）へ移動、q-soc-13 標本点を元波の位相に一致させて描画、q-soc-14 量子化の主線を波に沿った階段ポリラインに修正、q-pro-16/17 の指標を待ち時間（分）から最大待ち人数に統一（対応4分→3分で平均 2.33人→1.80人を検算）。実験6件: sampling-rate の凡例を2行化してviewBox幅320内に収めた（Issue #41対応）。実験の関連問題 questionId の付け替え5件（mfa q-net-16→q-net-14、password-strength q-net-14→q-net-15、attack-cards q-net-15→q-net-16 と玉突きで再配置、copyright-term q-soc-5→q-soc-19、histogram q-dat-2→q-dat-19）。patent-term は q-soc-4 に維持した（q-soc-19 は copyright-term が使用中のため重複不可、q-soc-20/21 より内容が近いため）。共通基盤: B-1（3Dループの停止）は統合ブランチに既含有であることを確認、B-2 として Figure3D に再生/一時停止ボタン（aria-pressed付き、reduced-motion時の静止画表示には影響しない）を追加、B-5a として3D readout に読み上げ専用の aria-live 領域（role=status, polite。約1秒間隔・一時停止/再生時に強制更新で洪水防止）を追加、B-5b として Segmented に APG radio pattern 準拠の矢印キー選択移動（純粋関数 `segmentedNextValue` を切り出しテスト追加、Tab/クリックは不変）を実装し、q-net-1 の3D readout を「256通りのうち X 番目」の自然な表現に変更、B-7 として3Dシーン3件に色分け凡例テキストを常設した。低優先度9件（q-net-17、q-soc-2/4/6、q-pro-3/7注記、q-dat-7、B-3、B-8）も実施し、q-pro-4 と B-6 は監査の結果変更不要と確認した。未確認事項: 本番相当の実表示およびモバイル実機での表示は未確認であり、次段階で試行予定である。
- **利用理由への効果**: 問題・図解・実験の日本語が監査どおりに統一され、数値や用語の不一致（平均値、保護期間、標本化、待ち人数指標など）が解消されたことで、学習者が図と解説の食い違いでつまずかず、内容への信頼を保ちながら演習を続けられる。3D図解に一時停止ボタンや適切な読み上げ・キーボード操作が備わることで、動かして理解する体験をより多くの利用者が負担なく使える。
- **互換性**: 問題ID・正解番号・localStorage の学習記録（`jouhou.store.v1`、schemaVersion 1）・既存URL・報告API・エクスポート／インポート形式は不変。`src/content/questions.ts` は `npm run questions:build` で再生成し手編集していない。実験の questionId 付け替えは関連付けのみの変更で、問題・実験のID自体は不変。新規依存なし。

## 2026-12-31 — Issue #42: プライバシーポリシーページの新設とフッター導線

- **機能概要**: コード監査（localStorage のキーと送信有無、報告API（functions/api/reports）の送信項目とD1保存・hCaptcha検証、管理者認証（Bearer ADMIN_TOKEN のみで一般ユーザーのログインなし）、AdSense手動枠の読込条件とフォールバック、アクセス解析の有無、外部スクリプト・フォント・CSP、Capacitorアプリ版の権限と報告無効化）の結果に基づき、`/privacy` にプライバシーポリシーページを新設した（制定日・最終改定日 2026-12-31。取得する情報/利用目的/第三者提供・外部送信/広告/Cookie・localStorage/アクセス解析/保持期間・削除/未成年への配慮/改定/お問い合わせの構成。既存トークン・角丸スケール 8/6/4px のみ使用）。サイト共通フッター（AppLayout）に「プライバシーポリシー」リンクを1つ追加し、`scripts/generate-sitemap.ts` に `/privacy` を追加して `public/sitemap.xml` を再生成（202件）。テストは `tests/privacy.test.ts` に新設（ルート描画・フッター導線・sitemap包含）し、`tests/pages.test.ts` と `tests/seo.test.ts` の期待パスに `/privacy` を追随した。robots.txt は `/` 全許可で /admin・/dev/ のみ Disallow のため変更不要。
- **利用理由への効果**: アプリストア申請や広告（AdSense）審査で必須となるプライバシーポリシーURLがサイト内に整備され、利用者もデータの扱いを確認できるようになる。
- **互換性**: 既存URL・localStorage 形式（`jouhou.store.v1` schemaVersion 1）・報告API・問題/実験IDは不変。新規依存なし。
## 2026-12-31 — 敵対的セキュリティテストの追加と堅牢化（tests/adversarial-security.test.ts。脆弱性の詳細は非公開のため記載しない）
## 2026-12-31 — 敵対的セキュリティテスト第2パス（tests/adversarial-security.test.ts に19件追加し計59件。脆弱性の詳細は非公開のため記載しない）
- **重点確認の観点**: レート制限（IPヘッダ欠落時フォールバック、退避時の自己リセット不可、管理系/公開系のバケツ分離、メモリ上限）、CAPTCHA（検証先のエラー/例外/不正JSON時のfail-closed、hostname検証、トークン再送時の毎回検証）、全エラー経路のヘッダと入力反射、管理GETの有界性（LIMIT 200・単一クエリ）とPATCHの404/書き込み回数、報告POSTの連投・16KB境界・偽content-length・Unicode/サロゲート、_headers/_routesの適用範囲、クライアント保存データ（破損・巨大・例外環境）。
- **結果**: 重大な問題は検出されず。軽微な堅牢性の問題1件を発見し最小修正（`loadFromStorage` と `defaultStorage` で storage アクセス例外を fallback に吸収。互換性に影響なし）＋回帰テストを追加済み。
- **互換性**: 既存API・localStorage形式は不変。

import { dateHash, todayJst } from '@/lib/dates'
import type { FieldId } from '@/lib/fields'

export type Lab = {
  id: string
  fieldId: FieldId
  title: string
  summary: string
  /** 実験のあとに読む「わかったこと」 */
  takeaway: string
  /** 関連する演習問題 */
  questionId: string
}

export const LABS: Lab[] = [
  /* ---------- 情報社会 ---------- */
  {
    id: 'citation',
    fieldId: 'society',
    title: '引用の条件をチェックする',
    summary: '4つの条件を切り替えて、引用になるか判定する',
    takeaway:
      '引用は「出所の明示」「公正な慣行」「必要な範囲」がそろって成立する。1つでも欠けると、著作権侵害になりうる。',
    questionId: 'q-soc-3',
  },
  {
    id: 'copyright-term',
    fieldId: 'society',
    title: '著作権の保護期間をたどる',
    summary: '作者の死後の年数を動かして、保護が続く範囲を見る',
    takeaway: '日本では原則、作者の死後70年まで著作権が保護される。期間が終わると、作品は広く利用できる。',
    questionId: 'q-soc-5',
  },
  {
    id: 'sampling-size',
    fieldId: 'society',
    title: '音のデータ量を計算する',
    summary: '標本化周波数・ビット数・長さから、音の容量を出す',
    takeaway: '音のデータ量は「標本化周波数 × 量子化ビット数 × 長さ ÷ 8」で求める。品質を上げるほど容量が増える。',
    questionId: 'q-soc-18',
  },
  {
    id: 'rle',
    fieldId: 'society',
    title: 'ランレングス圧縮を試す',
    summary: '同じ文字が続く文字列を、回数＋文字に置き換える',
    takeaway: '同じ値が続くデータは短くできる。逆に変化が激しいデータでは、元より長くなることがある。',
    questionId: 'q-soc-16',
  },
  {
    id: 'contrast',
    fieldId: 'society',
    title: '文字と背景のコントラストを測る',
    summary: '2色の組み合わせを変えて、読みやすさの基準と比べる',
    takeaway: '通常の文字はコントラスト比4.5:1以上が目安。色だけで情報を伝えないことも大切。',
    questionId: 'q-soc-17',
  },
  {
    id: 'quantization',
    fieldId: 'society',
    title: '量子化の段階を変える',
    summary: 'ビット数を変えて、波形が何段階で表されるか見る',
    takeaway: '量子化ビット数が増えるほど段階が細かくなり、元の波形に近づく。その分データ量も増える。',
    questionId: 'q-soc-14',
  },
  {
    id: 'tap-target',
    fieldId: 'society',
    title: 'ボタンの大きさと押しやすさ',
    summary: 'タップ領域を動かして、44pxの目安と比べる',
    takeaway: 'タップ領域は44px以上が目安。小さすぎると誤タップが増える。',
    questionId: 'q-soc-1',
  },
  {
    id: 'privacy-scope',
    fieldId: 'society',
    title: 'この写真、公開しても大丈夫？',
    summary: '許可・写っている人・公開範囲を切り替えて、リスクを見る',
    takeaway:
      '肖像権は本人の許可が基本。写っているのが自分だけ、顔を隠す、公開範囲を絞ることもリスクを下げる。',
    questionId: 'q-soc-6',
  },
  {
    id: 'personal-info',
    fieldId: 'society',
    title: 'どの項目がそろうと個人情報になる？',
    summary: '項目を切り替えて、個人を識別できるか確かめる',
    takeaway:
      '氏名や学籍番号など、特定の個人を識別できる情報は個人情報。単独で分からなくても、組合せで個人情報になりうる。',
    questionId: 'q-soc-7',
  },
  {
    id: 'credibility',
    fieldId: 'society',
    title: '情報の信ぴょう性を採点する',
    summary: '発信者・根拠・新しさ・裏づけを切り替えて、確かめる',
    takeaway: '発信者・根拠・更新日・複数の情報源を確かめる。1つだけを信じず、照らし合わせる。',
    questionId: 'q-soc-8',
  },
  {
    id: 'sampling-rate',
    fieldId: 'society',
    title: '標本化周波数を変えて波形を見る',
    summary: '1秒あたりの標本数を変えて、元の波を再現できるか見る',
    takeaway: '元の波を再現するには、波の周波数の2倍を超える標本化周波数が必要（標本化定理）。',
    questionId: 'q-soc-13',
  },
  {
    id: 'resolution',
    fieldId: 'society',
    title: '解像度とデータ量を変える',
    summary: '縦横の画素数と色の深さから、画像の容量を出す',
    takeaway: '画素数×1画素のビット数÷8が画像のデータ量。解像度を上げるほど容量が増える。',
    questionId: 'q-soc-15',
  },
  {
    id: 'patent-term',
    fieldId: 'society',
    title: '特許の保護期間をたどる',
    summary: '出願からの年数を動かして、特許が切れる位置を見る',
    takeaway: '特許権は原則、出願から20年。著作権（死後70年）とは保護の考え方が違う。',
    questionId: 'q-soc-4',
  },
  {
    id: 'survey-design',
    fieldId: 'society',
    title: 'そのアンケート、結果を信じて大丈夫？',
    summary: '選択肢や聞き方の問題を切り替えて、使える調査か判定する',
    takeaway: '選択肢は重ならず漏れなく、中立な聞き方で、偏りのない相手に聞く。1つでも欠けると結果がゆがむ。',
    questionId: 'q-soc-11',
  },
  {
    id: 'use-rights',
    fieldId: 'society',
    title: 'その使い方、許諾なしで大丈夫？',
    summary: '使い方を切り替えて、許諾が要るか引用にあたるかを判定する',
    takeaway:
      '他人の著作物は原則として許諾が必要。例外は「引用」で、出所の明示・公正な慣行・必要な範囲の要件を満たすことが条件。',
    questionId: 'q-soc-2',
  },
  {
    id: 'system-parts',
    fieldId: 'society',
    title: '情報システムを構成する要素を選ぶ',
    summary: '候補から要素を選んで、情報システムの5要素を揃える',
    takeaway:
      '情報システムは「人・機器・技術・手順・法規」で構成される。装置やプロトコル、開発工程とは区別する。',
    questionId: 'q-soc-9',
  },
  {
    id: 'solve-steps',
    fieldId: 'society',
    title: '問題解決の流れを組み立てる',
    summary: '手順を正しい順に並べて、評価・改善までの一連の流れを作る',
    takeaway:
      '問題解決は「課題把握 → 調査 → 立案 → 実行 → 評価・改善」の順。実行したら終わりではなく、評価して改善する。',
    questionId: 'q-soc-10',
  },
  {
    id: 'slander-response',
    fieldId: 'society',
    title: 'SNSでの中傷に、どう動く？',
    summary: '対応のしかたを切り替えて、状況を悪化させない行動を確かめる',
    takeaway:
      '中傷を見つけたら、URL・日時・内容を記録し、運営者への通報や大人への相談につなげる。仕返しや拡散は被害を広げる。',
    questionId: 'q-soc-12',
  },

  /* ---------- ネットワーク ---------- */
  {
    id: 'packet-loss',
    fieldId: 'network',
    title: 'パケットロスを再現する',
    summary: '損失率を変えて、再送が何回起きるか試す',
    takeaway:
      'パケットは小さく分けて送るので、一部が失われてもその分だけ再送できる。損失率が上がると、再送の回数と遅れが増える。',
    questionId: 'q-net-11',
  },
  {
    id: 'caesar',
    fieldId: 'network',
    title: 'シーザー暗号を試す',
    summary: '文字をずらして、暗号文と復号を確かめる',
    takeaway:
      'ずらす文字数（鍵）を知っていれば元に戻せる。ただし鍵の候補が少ないと、総当たりで破られやすい。',
    questionId: 'q-net-12',
  },
  {
    id: 'bit-states',
    fieldId: 'network',
    title: 'ビット数と状態の数を確かめる',
    summary: 'ビットを増やして、表せる状態が2倍ずつ増えるのを見る',
    takeaway: 'nビットで2のn乗通りの状態を表せる。1ビット増えるだけで、表現できる数は2倍になる。',
    questionId: 'q-net-1',
  },
  {
    id: 'binary-convert',
    fieldId: 'network',
    title: 'ビットを切り替えて10進数にする',
    summary: '8ビットの0と1を押して、10進数と16進数に変換する',
    takeaway: '2進数の各桁は、128・64・32…の重みを持つ。1が立っている桁の重みを足すと10進数になる。',
    questionId: 'q-net-3',
  },
  {
    id: 'bit-ops',
    fieldId: 'network',
    title: 'ビット演算を組み合わせる',
    summary: '2つのビット列をAND・OR・XORで計算する',
    takeaway: 'ビット演算は桁ごとに計算し、繰り上がりはない。ANDは両方1、ORはどちらか1、XORは違うときだけ1。',
    questionId: 'q-net-5',
  },
  {
    id: 'transfer-time',
    fieldId: 'network',
    title: '転送時間を計算する',
    summary: 'データ量と回線速度を変えて、送信にかかる時間を見る',
    takeaway: '時間 = データ量（Mbit）÷ 回線速度（Mbps）。MBとMbitを混ぜないよう、8倍して単位をそろえる。',
    questionId: 'q-net-7',
  },
  {
    id: 'password-strength',
    fieldId: 'network',
    title: 'パスワードの破られにくさを測る',
    summary: '長さと使う文字の種類から、組み合わせ数を比べる',
    takeaway: '長さを1文字増やすと、組み合わせは文字の種類の数だけ増える。長さと種類の両方が効く。',
    questionId: 'q-net-14',
  },
  {
    id: 'protocol-stack',
    fieldId: 'network',
    title: '用途ごとにプロトコルを重ねる',
    summary: 'Web・メール・DNSで、使われるプロトコルの層を見る',
    takeaway:
      '通信はアプリ・トランスポート・インターネット・リンクの層に分かれる。用途ごとにアプリ層のプロトコルが変わる。',
    questionId: 'q-net-2',
  },
  {
    id: 'hex-convert',
    fieldId: 'network',
    title: '10進数と16進数を行き来する',
    summary: '値を動かして、16進数と2進数の表し方を見る',
    takeaway: '16進数の1桁は4ビット。2桁で8ビット（0〜255）を表せる。',
    questionId: 'q-net-4',
  },
  {
    id: 'parity-check',
    fieldId: 'network',
    title: 'パリティで誤りを見つける',
    summary: '1ビット化けさせて、パリティ検査が誤りを検出するか見る',
    takeaway:
      'パリティビットで1の個数をそろえると、1ビットの誤りを検出できる。2ビット以上だと見逃すことがある。',
    questionId: 'q-net-6',
  },
  {
    id: 'effective-speed',
    fieldId: 'network',
    title: '回線速度どおりには、運べない？',
    summary: '利用率とオーバーヘッドを変えて、実際の速さを見る',
    takeaway: '実効速度は回線速度より小さい。利用率やヘッダの分だけ、実際に運べるデータは減る。',
    questionId: 'q-net-8',
  },
  {
    id: 'subnet',
    fieldId: 'network',
    title: 'サブネットマスクで範囲を区切る',
    summary: 'プレフィックス長を変えて、ネットワーク部とホスト数を見る',
    takeaway: '/n のマスクは先頭nビットをネットワーク部にする。ホスト数は 2^(32-n)-2。',
    questionId: 'q-net-10',
  },
  {
    id: 'digital-signature',
    fieldId: 'network',
    title: 'デジタル署名の検証を試す',
    summary: '文書を改ざんして、署名の検証が失敗するか見る',
    takeaway:
      'デジタル署名は、文書のダイジェストを本人の秘密鍵で暗号化したもの。改ざんすると検証に失敗する。',
    questionId: 'q-net-13',
  },
  {
    id: 'mfa',
    fieldId: 'network',
    title: '多要素認証の強さを比べる',
    summary: '認証の要素を組み合わせて、突破される確率を見る',
    takeaway: '知識・所持・生体のうち複数の要素を組み合わせると、1つ破られても突破されにくい。',
    questionId: 'q-net-16',
  },
  {
    id: 'nat',
    fieldId: 'network',
    title: 'NATで1つのIPを共有する',
    summary: '台数を増やして、プライベートIPとポートの対応を見る',
    takeaway:
      'NAT（NAPT）は、プライベートIPとポートをグローバルIPのポートに対応づけ、1つのIPを複数台で共有する。',
    questionId: 'q-net-17',
  },
  {
    id: 'protocol-roles',
    fieldId: 'network',
    title: '用途に合うプロトコルを選ぶ',
    summary: '用途を切り替えて、使われるプロトコルの対応を確かめる',
    takeaway:
      'HTTP はWebページの取得、SMTP はメールの送信、DNS は名前解決、DHCP はIPアドレスの自動割り当てに使う。',
    questionId: 'q-net-9',
  },
  {
    id: 'attack-cards',
    fieldId: 'network',
    title: '攻撃の手口に、名前をつける',
    summary: '手口の説明を選んで、フィッシングやDoSなどの名前と結びつける',
    takeaway:
      'フィッシングは偽サイトで情報を盗み、DoS攻撃は大量のリクエストで停止させ、中間者攻撃は途中で盗聴・改ざんし、総当たり攻撃はパスワードを1つずつ試す。',
    questionId: 'q-net-15',
  },
  {
    id: 'wifi-choice',
    fieldId: 'network',
    title: '公衆無線LANの暗号化を選ぶ',
    summary: '暗号化の方式を変えて、安全に使える条件を比べる',
    takeaway:
      '公衆無線LANでは暗号化方式を確認する。WPA2・WPA3は使え、古いWEPや暗号化なしが危ない。',
    questionId: 'q-net-18',
  },

  /* ---------- プログラミング ---------- */
  {
    id: 'search-race',
    fieldId: 'programming',
    title: '探索の手間を比べる',
    summary: '逐次探索と二分探索の比較回数を、データ数から見る',
    takeaway:
      '二分探索は整列済みのデータが前提だが、1回の比較で候補が半分になる。データが増えても、比較回数はゆっくりしか増えない。',
    questionId: 'q-pro-12',
  },
  {
    id: 'sum-loop',
    fieldId: 'programming',
    title: '繰り返しで合計を求める',
    summary: 'nを変えて、1からnまでの合計と繰り返し回数を見る',
    takeaway: '繰り返しは、同じ処理を決まった回数だけ行う。回数が増えると、計算にかかる時間も増える。',
    questionId: 'q-pro-5',
  },
  {
    id: 'branch-grade',
    fieldId: 'programming',
    title: '条件分岐の通る枝を見る',
    summary: '点数を動かして、どの条件に当てはまるか確認する',
    takeaway: '条件分岐は上から順に評価され、最初に当てはまった枝だけが実行される。条件の順番が結果を変える。',
    questionId: 'q-pro-4',
  },
  {
    id: 'recursion-calls',
    fieldId: 'programming',
    title: '再帰の呼び出し回数を数える',
    summary: 'nを変えて、同じ計算が何回呼ばれるか見る',
    takeaway: '素朴な再帰は同じ計算を何度も繰り返す。メモ化すると呼び出し回数を大きく減らせる。',
    questionId: 'q-pro-15',
  },
  {
    id: 'logic-gates',
    fieldId: 'programming',
    title: '論理回路の出力を確かめる',
    summary: 'AとBを切り替えて、AND・OR・XORの出力を見る',
    takeaway: '論理演算は0と1の組み合わせで決まる。ANDは両方1、ORはどちらか1、XORは違うときだけ1。',
    questionId: 'q-pro-14',
  },
  {
    id: 'dice-sim',
    fieldId: 'programming',
    title: 'サイコロを振って平均を調べる',
    summary: '試行回数を変えて、平均が期待値3.5に近づくか見る',
    takeaway: '乱数を使ったシミュレーションでは、試行回数を増やすほど結果が期待値に近づきやすくなる。',
    questionId: 'q-pro-16',
  },
  {
    id: 'filter',
    fieldId: 'programming',
    title: '条件に合うデータだけを取り出す',
    summary: 'しきい値を動かして、条件に合う件数を見る',
    takeaway: '条件に合うデータだけを取り出すには、1件ずつ条件を比べ、合うものだけを残す。',
    questionId: 'q-pro-1',
  },
  {
    id: 'max-value',
    fieldId: 'programming',
    title: '最大値を探す手順をたどる',
    summary: 'どこまで見たかを動かして、最大値と比較回数を見る',
    takeaway: '最大値は、先頭を仮の最大にして、残りと1件ずつ比べて更新する。n件なら最大n-1回比べる。',
    questionId: 'q-pro-2',
  },
  {
    id: 'swap',
    fieldId: 'programming',
    title: '2つの値を正しく入れ替える',
    summary: '一時変数あり・なしで、代入の結果を比べる',
    takeaway: '2つの値を入れ替えるには、一時変数に1つを退避する。直接代入すると、片方の値が失われる。',
    questionId: 'q-pro-3',
  },
  {
    id: 'array-index',
    fieldId: 'programming',
    title: '配列の添字で値を読み書きする',
    summary: '添字を選んで、値の読み出しと代入を試す',
    takeaway: '配列は添字で要素を指定する。多くの言語では添字は0から始まる。',
    questionId: 'q-pro-6',
  },
  {
    id: 'matrix',
    fieldId: 'programming',
    title: '二次元配列のセルを選ぶ',
    summary: '行と列を選んで、値と合計を見る',
    takeaway: '二次元配列は行と列の2つの添字で要素を指定する。表のマス目として扱える。',
    questionId: 'q-pro-7',
  },
  {
    id: 'binary-search-steps',
    fieldId: 'programming',
    title: '二分探索で比べた位置を見る',
    summary: '探す値を変えて、候補が半分ずつ絞られる様子を見る',
    takeaway: '二分探索は中央と比べるたびに候補を半分にする。整列済みのデータが必要。',
    questionId: 'q-pro-9',
  },
  {
    id: 'selection-sort',
    fieldId: 'programming',
    title: '選択ソートのパスを進める',
    summary: 'パスを進めて、最小値が先頭に集まる様子を見る',
    takeaway: '選択ソートは、残りの範囲から最小値を選んで先頭と交換する。パスごとに整列済みの部分が増える。',
    questionId: 'q-pro-10',
  },
  {
    id: 'linear-search',
    fieldId: 'programming',
    title: '逐次探索で、先頭から1個ずつ比べる',
    summary: '探す値の位置を変えて、比較回数が変わる様子を見る',
    takeaway:
      '逐次探索は先頭から1個ずつ比べる。位置によっては1回で見つかることも、n回かかることもある（平均 n/2 回）。並べ替えは不要。',
    questionId: 'q-pro-8',
  },
  {
    id: 'insertion-sort',
    fieldId: 'programming',
    title: '挿入ソートで、正しい位置へ入れる',
    summary: 'パスを進めて、整列済みの部分へ値が挿入される様子を見る',
    takeaway:
      '挿入ソートは「右の値を、左の整列済み部分の正しい位置に入れる」を繰り返す。2番目の値1を挿入し終えた時点では 1, 3, 4, 1, 5 になる。',
    questionId: 'q-pro-11',
  },
  {
    id: 'five-parts',
    fieldId: 'programming',
    title: 'コンピュータの五大装置を選ぶ',
    summary: '候補から装置を選んで、五大装置を揃える',
    takeaway:
      '五大装置は入力・出力・記憶・制御・演算。制御装置と演算装置を合わせてCPUと呼ぶ。通信装置は含まれない。',
    questionId: 'q-pro-13',
  },
  {
    id: 'queue-sim',
    fieldId: 'programming',
    title: '待ち行列のシミュレーションをくり返す',
    summary: '対応時間を変えて、並ぶ人数の最大値の分布が動く様子を見る',
    takeaway:
      'シミュレーションは確率的なので1回の結果では断定できない。くり返して傾向を読む。対応時間を短くすると最大待ち人数は小さい側へ移動する。',
    questionId: 'q-pro-17',
  },
  {
    id: 'algorithm-notation',
    fieldId: 'programming',
    title: '処理の手順を表す方法を選ぶ',
    summary: '表し方を切り替えて、アルゴリズムの表現方法を確かめる',
    takeaway:
      'アルゴリズムはフローチャート・疑似言語・プログラム言語などで表す。帳簿のような記録とは区別する。',
    questionId: 'q-pro-18',
  },

  /* ---------- データ活用 ---------- */
  {
    id: 'mean-median',
    fieldId: 'data',
    title: '平均値と中央値を動かす',
    summary: 'データを足して、外れ値への強さの違いを見る',
    takeaway:
      '平均値はすべての値を使って計算するので外れ値に引っ張られる。中央値は真ん中の値なので、外れ値が1件あってもほとんど動かない。',
    questionId: 'q-dat-1',
  },
  {
    id: 'histogram',
    fieldId: 'data',
    title: 'ヒストグラムの階級幅を変える',
    summary: '階級の幅を変えて、分布の形の見え方を比べる',
    takeaway: '同じデータでも、階級の幅を変えると山の見え方が変わる。幅を決めてから分布を読む。',
    questionId: 'q-dat-2',
  },
  {
    id: 'correlation',
    fieldId: 'data',
    title: '散布図と相関係数を見る',
    summary: '正・負・なしの散布図を切り替えて、rを確かめる',
    takeaway: '相関係数は直線的な関係の強さを表す。相関があっても因果関係があるとは限らない。',
    questionId: 'q-dat-6',
  },
  {
    id: 'boxplot',
    fieldId: 'data',
    title: '箱ひげ図と外れ値を見る',
    summary: '100点を1人足して、箱とひげがどう変わるか見る',
    takeaway: '箱ひげ図は中央値と散らばりをまとめて示す。極端な値は外れ値として、ひげの外に示す。',
    questionId: 'q-dat-4',
  },
  {
    id: 'moving-average',
    fieldId: 'data',
    title: '移動平均で変動をならす',
    summary: '平均をとる期間を変えて、折れ線の滑らかさを見る',
    takeaway: '移動平均は短い周期の変動をならし、長い傾向を見やすくする。期間を長くすると反応は遅れる。',
    questionId: 'q-dat-17',
  },
  {
    id: 'missing-data',
    fieldId: 'data',
    title: '欠損値の扱いで平均を比べる',
    summary: '除外・0で補う・平均で補うを切り替えて、結果を見る',
    takeaway: '欠損値の扱い方で平均は変わる。勝手に埋めず、どう扱ったかを記録する必要がある。',
    questionId: 'q-dat-8',
  },
  {
    id: 'mode-range',
    fieldId: 'data',
    title: '外れ値を足すと、最頻値と値域はどう変わる？',
    summary: '外れ値を足して、最頻値と値域の動きを見る',
    takeaway: '最頻値は最も多く出る値、値域は最大と最小の差。外れ値1つで値域は大きく変わる。',
    questionId: 'q-dat-3',
  },
  {
    id: 'stddev',
    fieldId: 'data',
    title: '散らばりが大きいほど、標準偏差は大きい？',
    summary: '値の散らばりを変えて、標準偏差と帯を見る',
    takeaway: '標準偏差は平均からのずれの大きさを表す。大きいほどデータが散らばっている。',
    questionId: 'q-dat-5',
  },
  {
    id: 'regression',
    fieldId: 'data',
    title: '回帰直線は、外れ値1点で変わる？',
    summary: '散布図に最小二乗の直線を重ね、外れ値の影響を見る',
    takeaway: '回帰直線は点とのずれが小さくなるように引く。外れ値1点で傾きが大きく変わることがある。',
    questionId: 'q-dat-7',
  },
  {
    id: 'scale-level',
    fieldId: 'data',
    title: 'そのデータ、どの尺度で測っている？',
    summary: 'データの例を切り替えて、できる比較を確かめる',
    takeaway: '名義・順序・間隔・比例の4つの尺度。尺度によって、平均や比を使ってよいかが変わる。',
    questionId: 'q-dat-9',
  },
  {
    id: 'primary-key',
    fieldId: 'data',
    title: '主キーが重複したら、何が起きる？',
    summary: '重複する主キーを足して、表の決まりを壊してみる',
    takeaway: '主キーは行を一意に識別する。外部キーは他の表の主キーを参照し、表どうしをつなぐ。',
    questionId: 'q-dat-10',
  },
  {
    id: 'sql',
    fieldId: 'data',
    title: 'SQLの条件を変えると、何行返る？',
    summary: '条件・並べ替え・集計を変えて、取り出される行を見る',
    takeaway: 'SQLはSELECTで列、FROMで表、WHEREで条件、ORDER BYで並び順を指定する。',
    questionId: 'q-dat-11',
  },
  {
    id: 'chart-choice',
    fieldId: 'data',
    title: '伝えたいことに合うグラフはどれ？',
    summary: '伝えたいことを切り替えて、向くグラフを確かめる',
    takeaway: '割合は円・帯、時系列は折れ線、分布はヒストグラム、2変数の関係は散布図。目的に合う形を選ぶ。',
    questionId: 'q-dat-14',
  },
  {
    id: 'class-assign',
    fieldId: 'data',
    title: '階級の区切りをずらすと、どこに入るかが変わる',
    summary: '区切りを動かして、値の階級への割り当てと度数を見る',
    takeaway:
      'ヒストグラムは連続した値を階級に分け、各区間の度数を棒の高さで表したグラフ。区切り方で度数の見え方が変わる。',
    questionId: 'q-dat-12',
  },
  {
    id: 'analysis-steps',
    fieldId: 'data',
    title: 'データ分析の流れを組み立てる',
    summary: '手順を正しい順に並べて、分析の進め方を作る',
    takeaway:
      '分析は「仮説 → 収集・整理 → 分析 → 解釈・結論」の流れ。結果が仮説と合わなければ、条件や仮説を見直して再検討する。',
    questionId: 'q-dat-13',
  },
  {
    id: 'causation-check',
    fieldId: 'data',
    title: '正の相関から、読めることはどこまで？',
    summary: '散布図を見て、相関に対する考察の当否を判定する',
    takeaway:
      '相関は「同じ方向に動く」ことを示すだけ。因果の向きの逆や、両方に影響する第3の要因も検討して初めて妥当な考察になる。',
    questionId: 'q-dat-15',
  },
  {
    id: 'pivot-table',
    fieldId: 'data',
    title: 'ピボットテーブルで、見出しを入れ替える',
    summary: '行と列の見出しを入れ替えて、集計表の読み方を変える',
    takeaway:
      'ピボットテーブルは行と列の見出しを選んで合計・平均・度数などを集計する表。同じデータを違う角度から読める。',
    questionId: 'q-dat-16',
  },
  {
    id: 'time-trend',
    fieldId: 'data',
    title: '時系列データで、前の月との差を読む',
    summary: '見る月を動かして、隣接する期間どうしの増減を比べる',
    takeaway:
      '時系列データは時間順に並んだ値の列。折れ線グラフで全体の傾向を読み、隣接する期間の差から変化を考察する。',
    questionId: 'q-dat-18',
  },
]

export function labById(id: string): Lab | undefined {
  return LABS.find((lab) => lab.id === id)
}

export function labsByField(fieldId: string): Lab[] {
  return LABS.filter((lab) => lab.fieldId === fieldId)
}

/** 「今日の実験」を日付から決定的に選ぶ */
export function pickTodaysLab(): Lab {
  return LABS[dateHash(todayJst(), LABS.length)]
}

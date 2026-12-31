import { misconceptionTagsSchema, type MisconceptionTag } from './schema'

/**
 * 誤答パターン診断のタグ語彙マスタ（Issue #12）。
 * - question.md の各問題ブロックの「誤答タグ」セクションでは、このマスタのタグIDだけを書く
 * - label は「ありがちな誤解: {label}」「{label}でつまずいている」の両方に使える平易な日本語
 * - labIds は関連実験への誘導（/labs/{id}）に使う。実在する実験IDのみ（tests で LABS と照合）
 * - 全82問の誤答選択肢（計246箇所）に付けられる粒度で設計（20〜40語）
 */
export const MISCONCEPTION_TAGS: MisconceptionTag[] = misconceptionTagsSchema.parse([
  /* ---------- デジタル表現・ネットワーク ---------- */
  {
    id: 'bit-count-power',
    label: 'ビット数と状態数（2のn乗）の計算',
    description: 'nビットで表せる状態数は 2のn乗。ビット数を1つ読み違えると答えが半分・2倍になる。',
    labIds: ['bit-states'],
  },
  {
    id: 'binary-weight',
    label: '2進数の桁の重みの読み違い',
    description: '2進数の各桁の重みは右端から 1, 2, 4, 8… と2倍ずつ。1が立っている桁の重みを足すと10進数になる。',
    labIds: ['binary-convert'],
  },
  {
    id: 'hex-digit-value',
    label: '16進数の1桁（4ビット）の値の読み違い',
    description: '16進数の1桁は4ビットに相当し、A〜Fは10〜15を表す。2桁で8ビット（0〜255）を表せる。',
    labIds: ['hex-convert'],
  },
  {
    id: 'bit-rule-confusion',
    label: 'AND・OR・XORなどビット演算の規則の混同',
    description: 'ビット演算は桁ごとに行い、繰り上がりはない。ANDは両方1、ORはどちらか1、XORは違うときだけ1。パリティは1の個数の偶奇で誤りを検出する。',
    labIds: ['bit-ops', 'logic-gates', 'parity-check'],
  },
  {
    id: 'unit-confusion',
    label: '単位の混同（MBとMbit、10進と2進）',
    description: '1バイトは8ビットなので、MBをビットに直すときは8倍する。またMBを10^6とみるか2^20とみるかも問題文の定義に合わせる。',
    labIds: ['transfer-time', 'resolution', 'sampling-size'],
  },
  {
    id: 'theoretical-vs-effective',
    label: '理論値（最大速度）と実効速度の混同',
    description: '回線の「最大100Mbps」は理論値。実際の転送には実効速度（例: 80Mbps）を使って計算する。',
    labIds: ['effective-speed'],
  },
  {
    id: 'subnet-count-confusion',
    label: 'サブネットのアドレス数（総数と割当数）の混同',
    description: '/24ならホスト部8ビットで 2^8=256 通りが表せるが、ネットワークアドレスとブロードキャストアドレスを除くと端末に割り当てられるのは254台。設問がどちらを問うかを確認する。',
    labIds: ['subnet'],
  },
  {
    id: 'protocol-role-confusion',
    label: 'プロトコルの役割（DNS・DHCP・HTTP・SMTPなど）の取り違え',
    description: 'DNSは名前解決、DHCPはIPアドレスの自動割当、HTTPはWebページの取得、SMTPはメールの送信。役割を対応づけて覚える。',
    labIds: ['protocol-roles', 'protocol-stack'],
  },
  {
    id: 'packet-purpose-confusion',
    label: 'パケット分割の目的の誤解',
    description: 'パケットに分けるのは、回線を複数人で共有でき、一部が失われてもその部分だけ再送できるため。暗号化とは別の話。',
    labIds: ['packet-loss'],
  },
  {
    id: 'key-role-confusion',
    label: '暗号の鍵（共通鍵・公開鍵・署名）の使い分けの混同',
    description: '共通鍵暗号は同じ鍵で暗号化・復号。公開鍵暗号は受信者の公開鍵で暗号化し秘密鍵で復号。署名は送信者の秘密鍵で作り公開鍵で検証する。',
    labIds: ['caesar', 'digital-signature'],
  },
  {
    id: 'auth-factor-count',
    label: '認証の要素（知識・所持・生体）の数え違い',
    description: '認証の要素は知識（パスワード）・所持（スマホ）・生体（指紋など）の3種類。パスワード＋確認コードなら2要素認証。',
    labIds: ['mfa', 'password-strength'],
  },
  {
    id: 'attack-name-confusion',
    label: '攻撃手口・防御策の名前と役割の対応の混同',
    description: 'フィッシングは偽サイトで情報を盗む、DoSは大量リクエストで停止させる、中間者攻撃は途中で盗聴・改ざん、総当たり攻撃はパスワードを1つずつ試す。防御策も役割が異なり、ファイアウォールは外部からの通信を検査して許可・遮断するアクセス制御であり、暗号化・ログ記録・ウイルス対策とは別の役割である。',
    labIds: ['attack-cards'],
  },
  {
    id: 'private-ip-meaning',
    label: 'プライベートIPアドレスの意味の誤解',
    description: '192.168.x.x などのプライベートIPアドレスは、インターネットに直接公開されない内部用の番号。NATでグローバルIPに変換して外部と通信する。暗号化や速度とは直接関係しない。',
    labIds: ['nat'],
  },
  {
    id: 'wifi-encryption-need',
    label: '無線LANで暗号化が必要な理由の誤解',
    description: '無線の通信は電波として飛ぶため第三者に傍受されうる。公衆無線LANではWPA2以上の暗号化方式を選ぶ。古いWEPは危ない。',
    labIds: ['wifi-choice'],
  },
  {
    id: 'nyquist-boundary',
    label: '標本化定理の境界（2倍ちょうどは不可）の誤解',
    description: '元の波を再現するには、波の周波数の2倍を「超える」標本化周波数が必要。2倍ちょうどでは再現できない（例: 20kHzの音には44.1kHzが選ばれる）。',
    labIds: ['sampling-rate'],
  },
  {
    id: 'quantization-levels',
    label: '量子化ビット数と段階数の関係の誤解',
    description: '量子化ビット数がnなら段階数は2のn乗。ビット数が増えるほど波形に近づくがデータ量も増える。',
    labIds: ['quantization'],
  },
  {
    id: 'lossy-vs-lossless',
    label: '可逆圧縮と不可逆圧縮の取り違え',
    description: '可逆圧縮（ランレングス等）は元に戻せるが圧縮率は低め。不可逆圧縮（JPEG・MP3等）は元に戻らないが圧縮率が高い。用途で使い分ける。',
    labIds: ['rle'],
  },

  /* ---------- 情報社会 ---------- */
  {
    id: 'quotation-conditions',
    label: '引用の成立条件の誤解',
    description: '引用には出所の明示・公正な慣行・必要最小限の範囲（主従関係）などの条件がある。URLを添えるだけでは足りない。',
    labIds: ['citation', 'use-rights'],
  },
  {
    id: 'intellectual-property-scope',
    label: '著作権・特許権の保護範囲の誤解',
    description: '著作権は原則として作者の死後70年（表示不要で自動的に成立）。特許権は出願から20年で、登録が必要。保護の考え方が異なる。',
    labIds: ['copyright-term', 'patent-term', 'use-rights'],
  },
  {
    id: 'personal-info-judgment',
    label: '個人情報・肖像権の該当判断のミス',
    description: '特定の個人を識別できる情報は個人情報。単独で分からなくても組み合わせで該当しうる。肖像権は本人の許可が基本で、公開範囲を絞ることもリスク低減になる。',
    labIds: ['personal-info', 'privacy-scope'],
  },
  {
    id: 'credibility-criteria',
    label: '情報の信ぴょう性の判断基準の誤解',
    description: '発信者・根拠・更新日・複数の情報源を確認し、1つだけを信じず照らし合わせる。',
    labIds: ['credibility'],
  },
  {
    id: 'survey-bias',
    label: 'アンケート設計の偏りの見落とし',
    description: '選択肢は重ならず漏れなく、中立な聞き方で、偏りのない相手に聞く。1つでも欠けると結果がゆがむ。',
    labIds: ['survey-design'],
  },
  {
    id: 'system-parts-confusion',
    label: '情報システムの構成要素・五大装置の誤解',
    description: '情報システムは「人・機器・技術・手順・法規」。コンピュータの五大装置は入力・出力・記憶・制御・演算で、制御＋演算がCPU。装置とシステムの要素を混同しない。',
    labIds: ['system-parts', 'five-parts'],
  },
  {
    id: 'process-order-confusion',
    label: '問題解決・データ分析の手順の順序の誤解',
    description: '問題解決は「課題把握→調査→立案→実行→評価・改善」。分析は「仮説→収集・整理→分析→解釈・結論」。実行や分析で終わりではなく、評価・見直しまでが一連の流れ。',
    labIds: ['solve-steps', 'analysis-steps'],
  },
  {
    id: 'sns-moral-response',
    label: 'SNSトラブル時の対応の誤解',
    description: '中傷を見つけたら、URL・日時・内容を記録し、運営者への通報や大人への相談につなげる。仕返しや拡散は被害を広げるので誤り。',
    labIds: ['slander-response'],
  },
  {
    id: 'universal-design',
    label: 'ユニバーサルデザインの方針の誤解',
    description: '年齢・障害・言語などの違いを超えて多くの人が使えるようにする考え方。文字サイズやコントラストを調整できるようにする、別画面に追いやらない。',
    labIds: ['contrast', 'tap-target'],
  },

  /* ---------- プログラミング ---------- */
  {
    id: 'index-zero-based',
    label: '配列の添字が0から始まることの誤解',
    description: '多くの言語で配列の添字は0から始まる。n個の配列の末尾は n-1 番目。二次元配列は行と列の2つの添字で指定する。',
    labIds: ['array-index', 'matrix'],
  },
  {
    id: 'assignment-overwrite',
    label: '代入・交換で値が上書きされることの誤解',
    description: '代入は元の値を上書きする。2つの値を交換するときは、片方を一時変数に退避してから代入する。',
    labIds: ['swap'],
  },
  {
    id: 'branch-order',
    label: '条件分岐の評価順序の誤解',
    description: '条件分岐は上から順に評価され、最初に当てはまった枝だけが実行される。条件の順番が結果を変える。',
    labIds: ['branch-grade'],
  },
  {
    id: 'loop-count',
    label: '繰り返し回数の数え違い',
    description: '繰り返しは決まった回数だけ同じ処理を行う。1からnまでならn回。回数が増えると計算時間も増える。',
    labIds: ['sum-loop'],
  },
  {
    id: 'algorithm-step-confusion',
    label: '探索・ソートの手順と回数の計算のミス',
    description: '逐次探索は平均 n/2 回・最大 n 回、二分探索は整列済みが前提で最大約 log2(n)+1 回。選択ソートは残りから最小値を選んで先頭と交換、挿入ソートは整列済み部分の正しい位置に入れる。',
    labIds: ['linear-search', 'search-race', 'binary-search-steps', 'selection-sort', 'insertion-sort', 'recursion-calls'],
  },
  {
    id: 'simulation-trials',
    label: 'シミュレーションの試行回数と結果の読み方の誤解',
    description: 'シミュレーションは確率的なので1回の結果では断定できない。試行回数を増やすほど結果は期待値に近づきやすい。',
    labIds: ['dice-sim', 'queue-sim'],
  },
  {
    id: 'algorithm-notation',
    label: 'アルゴリズムの表現方法の混同',
    description: 'アルゴリズムはフローチャート（流れ図）・疑似言語・プログラム言語などで表す。帳簿のような記録とは区別する。',
    labIds: ['algorithm-notation'],
  },

  /* ---------- データ活用 ---------- */
  {
    id: 'statistics-indicator-confusion',
    label: '代表値や散らばりの指標の混同',
    description: '平均値は外れ値に引っ張られるが中央値は動きにくい。最頻値は最も多い値、標準偏差は平均からの散らばりの大きさを表す。',
    labIds: ['mean-median', 'mode-range', 'stddev', 'boxplot'],
  },
  {
    id: 'outlier-missing-effect',
    label: '外れ値・欠損値の影響の誤解',
    description: '外れ値1点で回帰直線の傾きが大きく変わることがある。欠損値を0で補うと平均が下がり、除外や平均補完では変わらないなど、扱い方で結果が変わる。',
    labIds: ['regression', 'missing-data', 'boxplot'],
  },
  {
    id: 'correlation-causation',
    label: '相関と因果の混同',
    description: '相関係数は直線的な関係の強さを表すだけで、「片方が原因で他方が結果」とは限らない。第3の要因や因果の向きも検討する。',
    labIds: ['correlation', 'causation-check'],
  },
  {
    id: 'histogram-class-boundary',
    label: 'ヒストグラムの階級の区切り方の誤解',
    description: '階級は通常「左閉右開」（例: 40以上50未満）。区切り方を変えると同じデータでも山の見え方が変わる。',
    labIds: ['histogram', 'class-assign'],
  },
  {
    id: 'visualization-reading',
    label: 'グラフ選び・時系列データの読み方の誤解',
    description: '割合は円・帯、時系列は折れ線、分布はヒストグラム、2変数の関係は散布図。時系列は隣接する期間の差から変化を読む。ピボットテーブルは行・列の見出しを入れ替えて集計する。',
    labIds: ['chart-choice', 'pivot-table', 'time-trend', 'moving-average'],
  },
  {
    id: 'scale-level-confusion',
    label: '尺度水準と使える統計量の混同',
    description: '名義・順序・間隔・比例の4尺度。尺度によって平均や比を使ってよいかが変わる。',
    labIds: ['scale-level'],
  },
  {
    id: 'db-sql-role-confusion',
    label: '主キー・外部キーやSQLの句の役割の混同',
    description: '主キーは行を一意に識別し、外部キーは他の表の主キーを参照する。SQLはSELECTで列、FROMで表、WHEREで条件、ORDER BYで並び順を指定する。',
    labIds: ['primary-key', 'sql'],
  },
])

const tagByIdMap = new Map(MISCONCEPTION_TAGS.map((t) => [t.id, t]))

/** タグIDからマスタの1語を返す。未知のIDは undefined */
export function misconceptionTagById(id: string): MisconceptionTag | undefined {
  return tagByIdMap.get(id)
}

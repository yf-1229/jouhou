import { termsSchema, type Term } from './schema'

/** 用語図鑑（仕様書 §7.4）。図解は Figure レジストリのIDで参照 */
export const terms: Term[] = termsSchema.parse([
  {
    id: 'digital-data',
    fieldId: 'society',
    name: 'デジタルデータ',
    short: '情報を0と1の列で表したもの',
    description:
      '文字・音・画像などの情報を、0と1の並び（ビット列）に置き換えたもの。\n\n画像は小さな点（画素）ごとに色を数値に、音は一定間隔ごとの大きさを数値にして記録する。数値化することで、コンピュータで保存・複製・加工がしやすくなる。',
    figure: 'digital-data',
    related: ['bit', 'packet', 'sampling', 'quantization', 'compression', 'resolution'],
  },
  {
    id: 'encryption',
    fieldId: 'society',
    name: '暗号化',
    short: '特別な規則で読めなくして守る仕組み',
    description:
      'データをそのままでは意味が分からない形に変換すること。元に戻すには「鍵」が必要で、鍵を持つ人だけが内容を読める。\n\nログインや送金など、大切な情報をやりとりするときに使われている。',
    figure: 'encryption',
    related: ['digital-data', 'authentication'],
  },
  {
    id: 'copyright',
    fieldId: 'society',
    name: '著作権',
    short: '作品を勝手に使われないための作者の権利',
    description:
      '本・音楽・画像・プログラムなど、人が作った著作物を勝手に使われないようにする権利。著作権表示がなくても成立している。\n\nネットで見つけた画像でも、作者の許諾なしに転載・投稿するのは原則として禁止。許諾の条件を満たした「引用」は例外として認められる。',
    figure: 'copyright',
    related: ['digital-data', 'quotation'],
  },
  {
    id: 'bit',
    fieldId: 'network',
    name: 'ビット',
    short: '0か1を表す情報の最小単位',
    description:
      'ビットは0か1のどちらかを表せる、情報の最小の単位。8ビットで256通り（0〜255）の状態を表せる。\n\n画像の色や文字も、このビットの並びで表現されている。',
    figure: 'bit',
    related: ['binary', 'digital-data', 'byte'],
  },
  {
    id: 'binary',
    fieldId: 'network',
    name: '2進数',
    short: '0と1だけで数を表す方法',
    description:
      '2進数は0と1だけの2種類の数字で数を表す方法。1桁上に行くと重みが2倍になる（1, 2, 4, 8…）。\n\nコンピュータの内部では、すべての数が2進数で扱われている。',
    figure: 'binary',
    related: ['bit', 'byte', 'hexadecimal'],
  },
  {
    id: 'packet',
    fieldId: 'network',
    name: 'パケット',
    short: 'データを小分けにした送信の単位',
    description:
      '大きなデータはそのまま送らず、小さな塊（パケット）に分けて送る。各パケットには宛先や順番の情報が付いている。\n\n分けて送ることで、回線を複数人で共有しやすくなり、途中で途切れても一部分だけを送り直せる。',
    figure: 'packet',
    related: ['ip-address', 'digital-data', 'protocol'],
  },
  {
    id: 'ip-address',
    fieldId: 'network',
    name: 'IPアドレス',
    short: 'ネットワーク上の機器に付けた番号',
    description:
      'ネットワークに接続した機器を区別するための番号（住所のようなもの）。データの送り先を指定するときに使う。\n\nドメイン名（www.example.jp など）とIPアドレスの対応づけは、DNSが行っている。',
    figure: 'network',
    related: ['packet', 'protocol', 'dns', 'nat'],
  },
  {
    id: 'variable',
    fieldId: 'programming',
    name: '変数',
    short: '値を入れておいて名前で使える箱',
    description:
      '変数は値を入れておく「箱」。名前を付けておけば、プログラムの中で何度もその値を使える。\n\n代入（=）で箱の中身を入れ替える。擬似言語のプログラム表記では「=」を使う。同じ名前でも中身を変えられるから「変数」。',
    figure: 'variable',
    related: ['condition', 'iteration', 'array', 'function'],
  },
  {
    id: 'condition',
    fieldId: 'programming',
    name: '条件分岐',
    short: '条件によって動きを変える構造',
    description:
      '条件分岐は「もし〜ならばA、そうでなければB」というように、条件の結果で実行する処理を変える構造。\n\n擬似言語のプログラム表記では「もし 条件 ならば:」「そうでなければ:」と書き、処理をインデントで下げる。',
    figure: 'branch',
    related: ['variable', 'iteration'],
  },
  {
    id: 'iteration',
    fieldId: 'programming',
    name: '繰り返し',
    short: '同じ処理をまとめて行う構造',
    description:
      '繰り返しは、同じような処理を何度も書かずにすむ構造。「i を 1 から 5 まで 1 ずつ増やしながら繰り返す:」のように回数や範囲を指定し、繰り返す処理をインデントで下げる。\n\n条件が真のまま変わらないと、プログラムが止まらなくなる（無限ループ）。',
    figure: 'loop',
    related: ['condition', 'algorithm', 'array'],
  },
  {
    id: 'average',
    fieldId: 'data',
    name: '平均値',
    short: '全部足して個数で割った値',
    description:
      '平均値は、全データを足して個数で割った値。全体の「中心」を1つの数で表す。\n\n1つだけ極端に大きい（小さい）データがあると、平均はその影響を強く受ける。',
    figure: 'average',
    related: ['median', 'graph-display', 'standard-deviation', 'correlation'],
  },
  {
    id: 'median',
    fieldId: 'data',
    name: '中央値',
    short: '大きさ順に並べたときのちょうど真ん中の値',
    description:
      'データを大きさの順に並べたとき、ちょうど中央に来る値が中央値。データ数が偶数のときは、中央の2つの値の平均を取る。\n\n極端に大きなデータや小さなデータが混ざっていても、中央値はあまり影響を受けない。',
    figure: 'median',
    related: ['average', 'quartile'],
  },
  {
    id: 'graph-display',
    fieldId: 'data',
    name: 'グラフの見せ方',
    short: '軸の範囲や種類で印象が変わる',
    description:
      '同じデータでも、縦軸の始まりを0からにするか50からにするか、棒グラフにするか折れ線グラフにするかで、受ける印象が大きく変わる。\n\nグラフを読むときは「縦軸はどこから始まっているか」「増減が誇張されていないか」を確かめる。',
    figure: 'truncated-axis',
    related: ['average', 'median', 'correlation'],
  },
  {
    id: 'sampling',
    fieldId: 'society',
    name: '標本化（サンプリング）',
    short: '連続した情報を一定間隔で取り出すこと',
    description:
      '音や画像のような連続した情報（アナログ信号）をコンピュータで扱うには、一定の間隔で値を取り出す。この操作を標本化（サンプリング）という。\n\n標本化周波数が高い（取り出す間隔が細かい）ほど元の波に近く再現できる。原則として、標本化周波数の半分より高い周波数の成分は正しく再現できない（標本化定理）。',
    figure: 'sampling',
    related: ['quantization', 'digital-data', 'resolution'],
  },
  {
    id: 'quantization',
    fieldId: 'society',
    name: '量子化',
    short: '連続な値を段階的な数値に丸めること',
    description:
      '標本化で取り出した値は、まだ連続に近い値。それをいくつかの段階（レベル）に分けて、最も近い段階の数値に丸めるのが量子化。\n\n量子化ビット数が多いほど段階が細かくなり、滑らかになるが、データ量は増える。段階に丸めたことで生じた誤差を量子化誤差という。',
    figure: 'quantization',
    related: ['sampling', 'digital-data'],
  },
  {
    id: 'compression',
    fieldId: 'society',
    name: '圧縮',
    short: 'データを小さくして保存・送信しやすくすること',
    description:
      '圧縮は、データの大きさを小さくする処理。zipなどの可逆圧縮は、元のデータに完全に戻せる。\n\nJPEGやMP3のような不可逆圧縮は、人が気づきにくい情報を間引いて小さくするため、元には完全には戻らない（劣化する）。どちらを使うかは用途による。',
    figure: 'compression',
    related: ['digital-data', 'byte'],
  },
  {
    id: 'resolution',
    fieldId: 'society',
    name: '解像度・画素',
    short: '画像を構成する小さな点の細かさ',
    description:
      'デジタル画像は、小さな正方形の点（画素・ピクセル）の集まり。1枚の画像に含まれる画素の数が解像度で、「横×縦」の画素数で表す。\n\n解像度が高いほど細かい部分まで表せるが、画素数が増えるぶんデータ量（ファイル容量）は大きくなる。',
    figure: 'resolution',
    related: ['digital-data', 'compression', 'sampling'],
  },
  {
    id: 'personal-info',
    fieldId: 'society',
    name: '個人情報',
    short: '特定の個人を識別できる情報',
    description:
      '個人情報は、氏名・住所・電話番号など、特定の個人を識別できる情報。生年月日や性別など、他の情報と組み合わせると個人が特定できるものも含まれる。\n\n原則として、本人の同意なく第三者に提供してはならず、漏えいした場合は速やかな対応が求められる（個人情報保護法）。',
    figure: 'personal-info',
    related: ['copyright', 'encryption', 'authentication'],
  },
  {
    id: 'quotation',
    fieldId: 'society',
    name: '引用',
    short: '出典を明記して他人の著作物の一部を使うこと',
    description:
      '引用は、自分の著作物の中で、他人の著作物の一部を出典を明記して利用すること。著作権法で認められた例外の一つ。\n\n引用が認められるには、主従関係（引用する側が主・引用される側が従）・明瞭区別性（「」などで引用部分を明確に区別）・出所の明示の3条件を満たし、さらに公正な慣行に合致し目的上正当な範囲内であることが求められる。条件を満たさない利用は原則として作者の許諾が必要。',
    figure: 'quotation',
    related: ['copyright'],
  },
  {
    id: 'byte',
    fieldId: 'network',
    name: 'バイト',
    short: '8ビットをまとめた情報の単位',
    description:
      'バイトは、8ビットをまとめた単位。1バイトで0〜255の256通りの値を表せる。\n\nファイルサイズはふつうKB・MB・GBなどバイトを基準に表される。1KBは原則として1024バイト（文脈によっては1000バイトとされることもある）。',
    figure: 'byte',
    related: ['bit', 'binary', 'hexadecimal', 'compression'],
  },
  {
    id: 'hexadecimal',
    fieldId: 'network',
    name: '16進数',
    short: '0〜9とA〜Fの16種類の記号で数を表す方法',
    description:
      '16進数は、0〜9とA〜F（Aは10、Fは15）の16種類の記号で数を表す方法。1桁で16通りを表せるため、長い2進数を短く書くのに便利。\n\n2進数の4桁がちょうど16進数の1桁に対応する（例: 1111₂ = F₁₆）。Webページの色コード（#FF8800 など）にも使われる。',
    figure: 'hexadecimal',
    related: ['binary', 'byte', 'bit'],
  },
  {
    id: 'protocol',
    fieldId: 'network',
    name: 'プロトコル',
    short: '通信の手順や決まりごと',
    description:
      'プロトコルは、コンピュータ同士が通信するときの決まりごと。データの形式や送受信の順序などを定めている。\n\nWebページの表示にはHTTP、メールの送信にはSMTP、ファイル転送にはFTPなど、用途に応じたプロトコルが使われる。プロトコルは層（レイヤ）になって積み重なっている。',
    figure: 'protocol',
    related: ['packet', 'ip-address', 'dns', 'nat'],
  },
  {
    id: 'dns',
    fieldId: 'network',
    name: 'DNS',
    short: 'ドメイン名をIPアドレスに変換する仕組み',
    description:
      'DNS（ドメイン・ネーム・システム）は、「www.example.jp」のようなドメイン名を、対応するIPアドレスに変換する（名前解決という）仕組み。\n\n人が覚えやすい名前と、通信に必要な番号を結びつけている。DNSサーバは階層的に分散して配置されている。',
    figure: 'dns',
    related: ['ip-address', 'protocol'],
  },
  {
    id: 'nat',
    fieldId: 'network',
    name: 'NAT（プライベートIPアドレス）',
    short: '複数の機器で1つのグローバルIPアドレスを共有する技術',
    description:
      '家庭や会社のネットワーク内では、プライベートIPアドレス（例: 192.168.x.x）が機器に割り当てられる。これはインターネット上ではそのまま使えない番号。\n\nNAT（ネットワークアドレス変換）は、ルータがプライベートIPアドレスをグローバルIPアドレスに変換して通信させる技術。複数の機器で1つのグローバルIPアドレスを共有できる（厳密にはNAPT（IPマスカレード）と呼ばれる方式が広く使われる）。',
    figure: 'nat',
    related: ['ip-address', 'protocol'],
  },
  {
    id: 'authentication',
    fieldId: 'network',
    name: '認証',
    short: '相手が本人であることを確認する仕組み',
    description:
      '認証は、「あなたは本人か」を確認する仕組み。パスワードなど「知っていること」、ICカードやスマートフォンなど「持っているもの」、指紋や顔など「自分自身の特徴」を使う。\n\n複数の種類の要素を組み合わせる多要素認証のほうが、パスワードだけの場合より安全性が高いとされる。',
    figure: 'authentication',
    related: ['encryption', 'personal-info'],
  },
  {
    id: 'array',
    fieldId: 'programming',
    name: '配列',
    short: '複数の値を番号（添字）を付けて並べたもの',
    description:
      '配列は、複数の値をひとまとめに並べたデータ構造。a[0]、a[1] のように番号（添字）を指定して、値を読んだり書き換えたりする。\n\n繰り返しと組み合わせると、たくさんのデータをまとめて処理できる。多くのプログラミング言語では、配列の添字は0から始まる。',
    figure: 'array',
    related: ['variable', 'iteration', 'binary-search'],
  },
  {
    id: 'function',
    fieldId: 'programming',
    name: '関数',
    short: '決まった処理に名前を付けてまとめたもの',
    description:
      '関数は、ひとまとまりの処理に名前を付けたもの。f(x) のように値（引数）を受け取り、決まった計算をして結果（戻り値）を返す。\n\n同じ処理を何度も書かず、関数を呼ぶだけで済む。プログラムが読みやすく、直しやすくなる。',
    figure: 'function',
    related: ['variable', 'algorithm'],
  },
  {
    id: 'algorithm',
    fieldId: 'programming',
    name: 'アルゴリズム',
    short: '問題を解くための手順',
    description:
      'アルゴリズムは、問題を解くための手順を順序立てて書いたもの。入力・処理・出力がはっきりしている。\n\n同じ問題でも、アルゴリズムによって計算の手間（計算量）が大きく変わる。探索や整列など、目的に合ったアルゴリズムを選ぶことが大切。',
    figure: 'algorithm',
    related: ['function', 'iteration', 'binary-search', 'computational-complexity'],
  },
  {
    id: 'binary-search',
    fieldId: 'programming',
    name: '二分探索',
    short: '並べたデータを半分ずつに絞って探す方法',
    description:
      '二分探索は、あらかじめ大きさ順に並べたデータから目的の値を探す方法。中央の値と比べて、探す範囲を半分に絞っていく。\n\nデータ数がnのとき、比較する回数はおよそlog₂(n)回ですむ。データが多いほど、先頭から1つずつ探す逐次探索より速い。',
    figure: 'binary-search',
    related: ['algorithm', 'array', 'computational-complexity'],
  },
  {
    id: 'computational-complexity',
    fieldId: 'programming',
    name: '計算量',
    short: 'データ量に対する計算の手間の増え方',
    description:
      '計算量は、データ量が増えたときに計算時間や手間がどう増えるかを表す尺度。O(n) のように記述する。\n\nたとえばデータが2倍になったとき、O(n)なら計算時間もおよそ2倍だが、O(n²)なら4倍になる。データ量が多い処理ほど、計算量の小さいアルゴリズムが効率的。',
    figure: 'computational-complexity',
    related: ['algorithm', 'binary-search'],
  },
  {
    id: 'correlation',
    fieldId: 'data',
    name: '相関',
    short: '2つのデータの変化の関係',
    description:
      '相関は、2つのデータの間の関係。片方が大きいほどもう片方も大きい傾向を正の相関、片方が大きいほどもう片方は小さい傾向を負の相関という。\n\n相関があるからといって、必ずしも因果関係（原因と結果）があるとは限らない。散布図で分布を確かめることが大切。',
    figure: 'correlation',
    related: ['average', 'graph-display', 'standard-deviation'],
  },
  {
    id: 'standard-deviation',
    fieldId: 'data',
    name: '標準偏差',
    short: 'データの散らばりの大きさを表す値',
    description:
      '標準偏差は、データが平均値からどれだけ散らばっているかを表す値。標準偏差が大きいほど、ばらつきが大きい。\n\n正規分布に近いデータでは、おおよそ全体の68%が平均値±1標準偏差の範囲に、約95%が±2標準偏差の範囲に入る。',
    figure: 'standard-deviation',
    related: ['average', 'correlation', 'quartile'],
  },
  {
    id: 'quartile',
    fieldId: 'data',
    name: '四分位数・箱ひげ図',
    short: 'データを4分割したときの区切りの値とその図',
    description:
      '四分位数は、大きさ順に並べたデータを4等分する位置の値。小さいほうから25%の位置が第1四分位数（Q1）、中央が中央値（Q2）、75%の位置が第3四分位数（Q3）。\n\nQ1からQ3までを箱、最小値・最大値までをひげとする箱ひげ図にすると、分布の偏りや外れ値をグラフ間で比較しやすい。',
    figure: 'quartile',
    related: ['median', 'average', 'standard-deviation'],
  },
  {
    id: 'primary-key',
    fieldId: 'data',
    name: '主キー',
    short: 'データベースの各行を重複なく区別する項目',
    description:
      '主キーは、データベースの表（テーブル）で、各行（レコード）を一意に区別するための項目。学籍番号のようなIDが主キーになる。\n\n主キーの値は、表の中で重複してはならない。重複すると、どの行を指しているのか分からなくなる。',
    figure: 'primary-key',
    related: ['digital-data', 'array'],
  },
])

/**
 * SVG図解レジストリ（仕様書 §2: 図表はすべて自作）
 * - 文字選択・拡大・読み上げに有利なよう Canvas ではなく SVG + DOM で描く
 * - 各図に role="img" + aria-label（または <title>/<desc>）を付与（§10）
 */
import type { FC } from 'react'

const LABEL = 'var(--color-label)'
const MUTED = 'var(--color-secondary-label)'
const ACCENT = 'var(--color-accent)'
const BORDER = 'var(--color-border)'
const TINT = 'var(--color-accent-tint)'

const Bit = ({ x, y, v }: { x: number; y: number; v: 0 | 1 }) => (
  <g>
    <rect x={x} y={y} width={16} height={16} rx={3} fill={v ? ACCENT : TINT} stroke={BORDER} />
    <text x={x + 8} y={y + 12} fontSize={10} textAnchor="middle" fill={v ? '#fff' : LABEL}>
      {v}
    </text>
  </g>
)

const bitRow = (x0: number, y: number, bits: (0 | 1)[]) =>
  bits.map((v, i) => <Bit key={i} x={x0 + i * 20} y={y} v={v} />)

const DigitalData: FC = () => (
  <svg viewBox="0 0 200 120" role="img" aria-label="画素の集まり（画像）と、それを0と1の並びで表した様子">
    <title>デジタルデータ</title>
    <desc>画像は小さな点（画素）の集まりで、各点の明るさや色を数値化して0と1の列で記録される。</desc>
    {Array.from({ length: 16 }, (_, i) => (
      <rect
        key={i}
        x={40 + (i % 4) * 20}
        y={16 + Math.floor(i / 4) * 20}
        width={18}
        height={18}
        rx={2}
        fill={[1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1][i] ? ACCENT : TINT}
        stroke={BORDER}
      />
    ))}
    <text x={100} y={88} fontSize={10} textAnchor="middle" fill={MUTED}>
      ↓ 数値化して記録
    </text>
    {bitRow(28, 98, [1, 0, 1, 1, 0, 1, 0, 1])}
  </svg>
)

const Encryption: FC = () => (
  <svg viewBox="0 0 200 120" role="img" aria-label="平文が鍵で暗号文に変換され、鍵で元に戻る流れ">
    <title>暗号化</title>
    <desc>平文は鍵を使って暗号文に変換され、鍵を持つ人だけが元に戻せる。</desc>
    <rect x={10} y={40} width={52} height={26} rx={5} fill={TINT} stroke={BORDER} />
    <text x={36} y={57} fontSize={10} textAnchor="middle" fill={LABEL}>
      もとの文
    </text>
    <text x={78} y={57} fontSize={14} textAnchor="middle" fill={ACCENT}>
      →
    </text>
    <rect x={88} y={40} width={58} height={26} rx={5} fill={TINT} stroke={BORDER} />
    <text x={117} y={57} fontSize={12} textAnchor="middle" fill={ACCENT}>
      $#x&amp;9
    </text>
    <text x={160} y={57} fontSize={14} textAnchor="middle" fill={ACCENT}>
      →
    </text>
    <rect x={170} y={44} width={22} height={18} rx={3} fill={ACCENT} />
    <text x={181} y={58} fontSize={11} textAnchor="middle" fill="#fff">
      鍵
    </text>
    <text x={100} y={92} fontSize={10} textAnchor="middle" fill={MUTED}>
      鍵を持つ人だけが読める
    </text>
  </svg>
)

const Copyright: FC = () => (
  <svg viewBox="0 0 200 120" role="img" aria-label="著作権表示と、無断転載が禁止であることの図">
    <title>著作権</title>
    <desc>作品には©の権利があり、作者の許諾のない転載は原則禁止。</desc>
    <rect x={55} y={18} width={90} height={60} rx={6} fill={TINT} stroke={BORDER} />
    <text x={100} y={46} fontSize={18} textAnchor="middle" fill={ACCENT}>
      ©
    </text>
    <text x={100} y={62} fontSize={9} textAnchor="middle" fill={LABEL}>
      作者の作品
    </text>
    <circle cx={100} cy={100} r={13} fill="none" stroke="var(--color-error)" strokeWidth={2.5} />
    <line x1={91} y1={109} x2={109} y2={91} stroke="var(--color-error)" strokeWidth={2.5} />
    <text x={130} y={105} fontSize={10} fill="var(--color-error-ink)">
      無断転載は禁止
    </text>
  </svg>
)

const BitFig: FC = () => (
  <svg viewBox="0 0 200 120" role="img" aria-label="8個のビットが並んだビット列。1ビットは0か1のどちらか">
    <title>ビット</title>
    <desc>1ビットは0か1を表す最小単位。8ビットで256通りの状態を表せる。</desc>
    {bitRow(28, 40, [1, 0, 1, 1, 0, 0, 1, 0])}
    <text x={100} y={84} fontSize={10} textAnchor="middle" fill={MUTED}>
      8ビット = 2の8乗 = 256通り
    </text>
  </svg>
)

const Binary: FC = () => (
  <svg viewBox="0 0 200 120" role="img" aria-label="2進数の各桁の重み。8と2と1が立っているので11を表す">
    <title>2進数</title>
    <desc>上の桁ほど重みが2倍になる。1011は8+2+1で10進数の11。</desc>
    {bitRow(48, 30, [1, 0, 1, 1])}
    <text x={58} y={70} fontSize={10} textAnchor="middle" fill={MUTED}>
      8
    </text>
    <text x={78} y={70} fontSize={10} textAnchor="middle" fill={MUTED}>
      4
    </text>
    <text x={98} y={70} fontSize={10} textAnchor="middle" fill={MUTED}>
      2
    </text>
    <text x={118} y={70} fontSize={10} textAnchor="middle" fill={MUTED}>
      1
    </text>
    <text x={100} y={98} fontSize={11} textAnchor="middle" fill={LABEL}>
      8 + 2 + 1 = 11
    </text>
  </svg>
)

const Packet: FC = () => (
  <svg viewBox="0 0 200 120" role="img" aria-label="大きなデータを3つのパケットに分割して送る様子">
    <title>パケット</title>
    <desc>大きなデータは小さな塊に分けて送られる。各パケットには宛先と順番が記録される。</desc>
    <rect x={64} y={12} width={72} height={22} rx={5} fill={TINT} stroke={BORDER} />
    <text x={100} y={27} fontSize={10} textAnchor="middle" fill={LABEL}>
      データ
    </text>
    {[0, 1, 2].map((i) => (
      <g key={i}>
        <text x={100} y={52} fontSize={11} textAnchor="middle" fill={ACCENT}>
          ↓
        </text>
        <rect x={16 + i * 60} y={58} width={50} height={30} rx={5} fill={TINT} stroke={BORDER} />
        <text x={41 + i * 60} y={72} fontSize={9} textAnchor="middle" fill={LABEL}>
          {i + 1}番目
        </text>
        <text x={41 + i * 60} y={83} fontSize={8} textAnchor="middle" fill={MUTED}>
          宛先つき
        </text>
      </g>
    ))}
    <text x={100} y={110} fontSize={10} textAnchor="middle" fill={MUTED}>
      分けて送ると、一部分だけ送り直せる
    </text>
  </svg>
)

const Network: FC = () => (
  <svg viewBox="0 0 200 120" role="img" aria-label="3台の機器がルーターを通じてつながっている様子。各機器にIPアドレスが割り当てられている">
    <title>IPアドレス</title>
    <desc>ネットワーク上の機器には住所のような番号（IPアドレス）が付く。ドメイン名との対応はDNSが管理する。</desc>
    <circle cx={100} cy={58} r={17} fill={ACCENT} />
    <text x={100} y={62} fontSize={9} textAnchor="middle" fill="#fff">
      ルータ
    </text>
    {[
      { x: 26, y: 24, ip: '…1' },
      { x: 26, y: 88, ip: '…2' },
      { x: 140, y: 58, ip: '…3' },
    ].map((m) => (
      <g key={m.ip}>
        <line x1={m.x + 44} y1={m.y + 12} x2={m.x < 100 ? 84 : 116} y2={58} stroke={BORDER} />
        <rect x={m.x} y={m.y} width={44} height={24} rx={5} fill={TINT} stroke={BORDER} />
        <text x={m.x + 22} y={m.y + 16} fontSize={9} textAnchor="middle" fill={LABEL}>
          端末{m.ip}
        </text>
      </g>
    ))}
  </svg>
)

const Variable: FC = () => (
  <svg viewBox="0 0 200 120" role="img" aria-label="変数xという箱に、x = 2 + 3 の代入で値5が入る様子">
    <title>変数</title>
    <desc>変数は値を入れておく箱。代入で中身が入れ替わる。</desc>
    <text x={52} y={44} fontSize={13} textAnchor="middle" fill={LABEL}>
      x
    </text>
    <rect x={40} y={52} width={48} height={34} rx={6} fill={TINT} stroke={ACCENT} strokeWidth={2} />
    <text x={64} y={74} fontSize={15} textAnchor="middle" fill={LABEL}>
      5
    </text>
    <text x={118} y={66} fontSize={13} fill={LABEL}>
      = 2 + 3
    </text>
    <text x={100} y={104} fontSize={10} textAnchor="middle" fill={MUTED}>
      箱の中身はいつでも入れ替えられる
    </text>
  </svg>
)

const Branch: FC = () => (
  <svg viewBox="0 0 200 120" role="img" aria-label="条件分岐の流れ図。条件が真のときと偽のときで実行する処理が分かれる">
    <title>条件分岐</title>
    <desc>「もし 条件 ならば:」で、真のときと偽のときの処理に分かれる。</desc>
    <rect x={60} y={10} width={80} height={24} rx={12} fill={ACCENT} />
    <text x={100} y={26} fontSize={10} textAnchor="middle" fill="#fff">
      条件は正しい？
    </text>
    <line x1={78} y1={34} x2={54} y2={54} stroke={LABEL} />
    <line x1={122} y1={34} x2={146} y2={54} stroke={LABEL} />
    <text x={62} y={50} fontSize={9} fill="var(--color-success-ink)">
      真
    </text>
    <text x={126} y={50} fontSize={9} fill="var(--color-error-ink)">
      偽
    </text>
    <rect x={24} y={60} width={62} height={26} rx={5} fill={TINT} stroke={BORDER} />
    <text x={55} y={77} fontSize={10} textAnchor="middle" fill={LABEL}>
      真の処理
    </text>
    <rect x={114} y={60} width={62} height={26} rx={5} fill={TINT} stroke={BORDER} />
    <text x={145} y={77} fontSize={10} textAnchor="middle" fill={LABEL}>
      偽の処理
    </text>
  </svg>
)

const Loop: FC = () => (
  <svg viewBox="0 0 200 120" role="img" aria-label="繰り返しの流れ図。条件が真の間、処理を回り続ける">
    <title>繰り返し</title>
    <desc>指定した範囲の間、同じ処理をくり返す。条件が真のまま終わらないと無限ループになる。</desc>
    <rect x={64} y={16} width={72} height={24} rx={5} fill={ACCENT} />
    <text x={100} y={32} fontSize={10} textAnchor="middle" fill="#fff">
      1から5まで
    </text>
    <path d="M 100 44 L 100 56" stroke={LABEL} fill="none" />
    <rect x={58} y={58} width={84} height={26} rx={5} fill={TINT} stroke={BORDER} />
    <text x={100} y={75} fontSize={10} textAnchor="middle" fill={LABEL}>
      繰り返す処理
    </text>
    <path d="M 142 71 C 178 71 178 28 136 26" stroke={ACCENT} fill="none" strokeWidth={2} />
    <path d="M 136 26 l 8 -2 l -3 8 z" fill={ACCENT} />
  </svg>
)

const Average: FC = () => (
  <svg viewBox="0 0 200 120" role="img" aria-label="3本の棒グラフと、平均の高さを示す点線">
    <title>平均値</title>
    <desc>全部の値を足して個数で割った高さが平均。点線が平均の位置。</desc>
    <line x1={20} y1={94} x2={180} y2={94} stroke={BORDER} />
    {[
      { x: 44, h: 50 },
      { x: 90, h: 30 },
      { x: 136, h: 60 },
    ].map((b) => (
      <rect key={b.x} x={b.x} y={94 - b.h} width={26} height={b.h} rx={3} fill={TINT} stroke={BORDER} />
    ))}
    <line x1={16} y1={94 - 46} x2={184} y2={94 - 46} stroke={ACCENT} strokeDasharray="4 3" />
    <text x={184} y={44} fontSize={9} textAnchor="end" fill={ACCENT}>
      平均
    </text>
  </svg>
)

const Median: FC = () => (
  <svg viewBox="0 0 200 120" role="img" aria-label="5つの値を大きさ順に並べ、中央の値を強調した図">
    <title>中央値</title>
    <desc>大きさ順に並べて、ちょうど真ん中の値を取る。極端な値の影響を受けにくい。</desc>
    {['2', '3', '5', '7', '12'].map((v, i) => (
      <g key={v}>
        <rect
          x={22 + i * 32}
          y={40}
          width={24}
          height={30}
          rx={4}
          fill={i === 2 ? ACCENT : TINT}
          stroke={i === 2 ? ACCENT : BORDER}
        />
        <text x={34 + i * 32} y={60} fontSize={11} textAnchor="middle" fill={i === 2 ? '#fff' : LABEL}>
          {v}
        </text>
      </g>
    ))}
    <text x={100} y={94} fontSize={10} textAnchor="middle" fill={ACCENT}>
      中央 = 5
    </text>
  </svg>
)

const TruncatedAxis: FC = () => (
  <svg viewBox="0 0 200 120" role="img" aria-label="同じデータの棒グラフ2つ。左は縦軸0から、右は縦軸50から始まるため、右は変化が大きく見える">
    <title>グラフの見せ方</title>
    <desc>同じデータでも、縦軸の始まりが0なら変化は小さく、50からなら大きく見える。</desc>
    {[
      { x: 12, base: 96, from: '0から', height: (v: number) => v * 0.6 },
      { x: 106, base: 96, from: '50から', height: (v: number) => (v - 50) * 3 },
    ].map((g) => {
      const vals = [55, 60, 58, 65]
      return (
        <g key={g.x}>
          {vals.map((v, i) => {
            const h = g.height(v)
            return (
              <rect
                key={i}
                x={g.x + 6 + i * 19}
                y={g.base - h}
                width={13}
                height={Math.max(2, h)}
                rx={2}
                fill={TINT}
                stroke={BORDER}
              />
            )
          })}
          <line x1={g.x} y1={g.base} x2={g.x + 82} y2={g.base} stroke={BORDER} />
          <text x={g.x + 41} y={110} fontSize={9} textAnchor="middle" fill={MUTED}>
            縦軸{g.from}
          </text>
        </g>
      )
    })}
  </svg>
)

const Sampling: FC = () => (
  <svg viewBox="0 0 200 120" role="img" aria-label="波を一定間隔で取り出している様子。等間隔の縦線と波の交点に丸印が付く">
    <title>標本化（サンプリング）</title>
    <desc>連続した波を一定間隔で取り出す。間隔（標本化周波数）が細かいほど元の波に近くなる。</desc>
    <path
      d="M 12 60 C 32 20, 52 20, 72 60 S 112 100, 132 60 S 172 20, 190 55"
      fill="none"
      stroke={LABEL}
      strokeWidth={2}
    />
    {[32, 72, 112, 152].map((x) => (
      <g key={x}>
        <line x1={x} y1={18} x2={x} y2={100} stroke={BORDER} strokeDasharray="3 3" />
        <circle cx={x} cy={x === 32 ? 34 : x === 72 ? 60 : x === 112 ? 84 : 46} r={4} fill={ACCENT} />
      </g>
    ))}
    <text x={100} y={114} fontSize={10} textAnchor="middle" fill={MUTED}>
      一定間隔で値を取り出す
    </text>
  </svg>
)

const Quantization: FC = () => (
  <svg viewBox="0 0 200 120" role="img" aria-label="波が4段階の階段状の線に丸められている様子">
    <title>量子化</title>
    <desc>連続な値を段階（レベル）に分け、最も近い段階の数値に丸める。段階が多いほど滑らか。</desc>
    <path
      d="M 12 78 L 40 78 L 40 46 L 76 46 L 76 78 L 112 78 L 112 30 L 148 30 L 148 62 L 188 62"
      fill="none"
      stroke={ACCENT}
      strokeWidth={2.5}
    />
    {[26, 54, 88, 112].map((y) => (
      <line key={y} x1={8} y1={y} x2={192} y2={y} stroke={BORDER} strokeDasharray="2 4" />
    ))}
    <text x={100} y={18} fontSize={10} textAnchor="middle" fill={MUTED}>
      段階に丸める（量子化）
    </text>
  </svg>
)

const Compression: FC = () => (
  <svg viewBox="0 0 200 120" role="img" aria-label="長いデータが矢印で短いデータに圧縮されている様子">
    <title>圧縮</title>
    <desc>データを小さくする処理。可逆圧縮は元に完全に戻せるが、非可逆圧縮は戻らず劣化する。</desc>
    <rect x={10} y={30} width={120} height={24} rx={5} fill={TINT} stroke={BORDER} />
    <text x={70} y={46} fontSize={10} textAnchor="middle" fill={LABEL}>
      AAAAABBBBBBBCC
    </text>
    <text x={100} y={74} fontSize={13} textAnchor="middle" fill={ACCENT}>
      ↓ 圧縮
    </text>
    <rect x={52} y={84} width={96} height={24} rx={5} fill={ACCENT} />
    <text x={100} y={100} fontSize={10} textAnchor="middle" fill="#fff">
      A4B5C2
    </text>
  </svg>
)

const Resolution: FC = () => (
  <svg viewBox="0 0 200 120" role="img" aria-label="左は粗い3かける3の画素、右は細かい6かける6の画素で同じ絵を表している様子">
    <title>解像度・画素</title>
    <desc>画像は画素（ピクセル）の集まり。解像度が高いほど細かく表せるが容量は大きくなる。</desc>
    {[0, 1, 2].map((r) =>
      [0, 1, 2].map((c) => (
        <rect
          key={`a${r}${c}`}
          x={14 + c * 22}
          y={20 + r * 22}
          width={20}
          height={20}
          rx={2}
          fill={(r + c) % 2 ? ACCENT : TINT}
          stroke={BORDER}
        />
      )),
    )}
    <text x={47} y={94} fontSize={9} textAnchor="middle" fill={MUTED}>
      低解像度
    </text>
    {[0, 1, 2, 3, 4, 5].map((r) =>
      [0, 1, 2, 3, 4, 5].map((c) => (
        <rect
          key={`b${r}${c}`}
          x={112 + c * 11}
          y={20 + r * 11}
          width={10}
          height={10}
          rx={1}
          fill={(r + c) % 2 ? ACCENT : TINT}
          stroke={BORDER}
        />
      )),
    )}
    <text x={145} y={94} fontSize={9} textAnchor="middle" fill={MUTED}>
      高解像度
    </text>
    <text x={100} y={112} fontSize={10} textAnchor="middle" fill={LABEL}>
      画素が細かいほど容量は大きい
    </text>
  </svg>
)

const PersonalInfo: FC = () => (
  <svg viewBox="0 0 200 120" role="img" aria-label="身分証のようなカードに氏名や住所が書かれ、一部がマスクされている様子">
    <title>個人情報</title>
    <desc>氏名・住所など特定の個人を識別できる情報。組み合わせで個人が特定できるものも含む。</desc>
    <rect x={40} y={14} width={120} height={76} rx={8} fill={TINT} stroke={BORDER} />
    <circle cx={66} cy={40} r={12} fill={ACCENT} />
    <text x={86} y={36} fontSize={10} fill={LABEL}>
      氏名: 山田 太郎
    </text>
    <text x={86} y={52} fontSize={10} fill={LABEL}>
      住所: …県…市…
    </text>
    <text x={52} y={74} fontSize={9} fill={MUTED}>
      他の情報と組み合わせると個人が特定できる
    </text>
    <text x={100} y={106} fontSize={10} textAnchor="middle" fill={ACCENT}>
      本人の同意なく第三者に提供しない
    </text>
  </svg>
)

const Quotation: FC = () => (
  <svg viewBox="0 0 200 120" role="img" aria-label="「」でくくられた引用文と、その下に出典が明記されている様子">
    <title>引用</title>
    <desc>他人の著作物の一部を、出典を明記して自分の著作物に使う。条件を満たさない利用は許諾が必要。</desc>
    <rect x={24} y={16} width={152} height={52} rx={8} fill={TINT} stroke={BORDER} />
    <text x={100} y={38} fontSize={11} textAnchor="middle" fill={LABEL}>
      「引用部分の文章…」
    </text>
    <text x={100} y={58} fontSize={9} textAnchor="middle" fill={MUTED}>
      （必要最小限の範囲で、引用と分かるように）
    </text>
    <text x={100} y={90} fontSize={10} textAnchor="middle" fill={LABEL}>
      出典: 著者名『書名』出版社, 2024, p.30
    </text>
    <text x={100} y={110} fontSize={10} textAnchor="middle" fill={ACCENT}>
      出典の明示がない無断転載は原則禁止
    </text>
  </svg>
)

const Byte: FC = () => (
  <svg viewBox="0 0 200 120" role="img" aria-label="8個のビットがひとかたまりになり、それが1バイトであることを示す図">
    <title>バイト</title>
    <desc>1バイトは8ビット。0〜255の256通りの値を表せる。ファイルサイズの単位にも使われる。</desc>
    {bitRow(28, 30, [1, 0, 1, 1, 0, 0, 1, 0])}
    <path d="M 24 52 L 188 52 L 188 60 L 24 60 Z" fill="none" stroke={ACCENT} strokeWidth={1.5} />
    <text x={100} y={76} fontSize={11} textAnchor="middle" fill={LABEL}>
      8ビット = 1バイト
    </text>
    <text x={100} y={98} fontSize={10} textAnchor="middle" fill={MUTED}>
      1バイトで 0〜255（256通り）
    </text>
  </svg>
)

const Hexadecimal: FC = () => (
  <svg viewBox="0 0 200 120" role="img" aria-label="10進数の10と255が16進数のAとFFに対応している対応表">
    <title>16進数</title>
    <desc>0〜9とA〜Fの16種類で数を表す。2進数4桁が16進数1桁に対応する。</desc>
    <rect x={30} y={22} width={56} height={22} rx={5} fill={TINT} stroke={BORDER} />
    <text x={58} y={37} fontSize={10} textAnchor="middle" fill={LABEL}>
      10進数
    </text>
    <rect x={114} y={22} width={56} height={22} rx={5} fill={ACCENT} />
    <text x={142} y={37} fontSize={10} textAnchor="middle" fill="#fff">
      16進数
    </text>
    {[
      { d: '10', h: 'A' },
      { d: '15', h: 'F' },
      { d: '255', h: 'FF' },
    ].map((r) => (
      <g key={r.d}>
        <text x={58} y={66 + Number(r.d === '255') * 24} fontSize={11} textAnchor="middle" fill={LABEL}>
          {r.d}
        </text>
        <text x={100} y={66 + Number(r.d === '255') * 24} fontSize={12} textAnchor="middle" fill={MUTED}>
          →
        </text>
        <text x={142} y={66 + Number(r.d === '255') * 24} fontSize={11} textAnchor="middle" fill={ACCENT}>
          {r.h}
        </text>
      </g>
    ))}
    <text x={100} y={112} fontSize={9} textAnchor="middle" fill={MUTED}>
      2進数4桁 = 16進数1桁（1111 → F）
    </text>
  </svg>
)

const Protocol: FC = () => (
  <svg viewBox="0 0 200 120" role="img" aria-label="HTTP、TCP、IPの3つの層が積み重なったプロトコルスタックの図">
    <title>プロトコル</title>
    <desc>通信の決まりごと。HTTPやTCP、IPなどが層になって積み重なり、用途に応じて使い分けられる。</desc>
    {[
      { y: 16, label: 'HTTP（Webページ）' },
      { y: 46, label: 'TCP（確実な転送）' },
      { y: 76, label: 'IP（宛先へ届ける）' },
    ].map((l) => (
      <g key={l.label}>
        <rect x={40} y={l.y} width={120} height={24} rx={5} fill={TINT} stroke={BORDER} />
        <text x={100} y={l.y + 16} fontSize={10} textAnchor="middle" fill={LABEL}>
          {l.label}
        </text>
      </g>
    ))}
    <text x={100} y={114} fontSize={10} textAnchor="middle" fill={MUTED}>
      決まりごと（プロトコル）が層になっている
    </text>
  </svg>
)

const Dns: FC = () => (
  <svg viewBox="0 0 200 120" role="img" aria-label="ドメイン名がDNSを通じてIPアドレスに変換される様子">
    <title>DNS</title>
    <desc>ドメイン名をIPアドレスに変換する名前解決の仕組み。DNSサーバが対応を管理する。</desc>
    <rect x={10} y={38} width={72} height={28} rx={5} fill={TINT} stroke={BORDER} />
    <text x={46} y={56} fontSize={9} textAnchor="middle" fill={LABEL}>
      www.example.jp
    </text>
    <text x={100} y={52} fontSize={10} textAnchor="middle" fill={ACCENT}>
      → DNS →
    </text>
    <rect x={128} y={38} width={62} height={28} rx={5} fill={ACCENT} />
    <text x={159} y={50} fontSize={9} textAnchor="middle" fill="#fff">
      IPアドレス
    </text>
    <text x={159} y={62} fontSize={9} textAnchor="middle" fill="#fff">
      192.0.2.1
    </text>
    <text x={100} y={94} fontSize={10} textAnchor="middle" fill={MUTED}>
      名前解決: 人が覚えやすい名前を番号に変換
    </text>
  </svg>
)

const Nat: FC = () => (
  <svg viewBox="0 0 200 120" role="img" aria-label="プライベートIPアドレスの2台の端末がNATルータを通じて1つのグローバルIPアドレスに変換されている様子">
    <title>NAT（プライベートIPアドレス）</title>
    <desc>プライベートIPアドレスをNATがグローバルIPアドレスに変換し、複数の機器で1つを共有する。</desc>
    {[
      { y: 22, ip: '192.168.0.2' },
      { y: 62, ip: '192.168.0.3' },
    ].map((m) => (
      <g key={m.ip}>
        <rect x={8} y={m.y} width={64} height={22} rx={5} fill={TINT} stroke={BORDER} />
        <text x={40} y={m.y + 15} fontSize={8} textAnchor="middle" fill={LABEL}>
          {m.ip}
        </text>
        <line x1={72} y1={m.y + 11} x2={92} y2={52} stroke={BORDER} />
      </g>
    ))}
    <rect x={92} y={40} width={44} height={24} rx={5} fill={ACCENT} />
    <text x={114} y={55} fontSize={9} textAnchor="middle" fill="#fff">
      NAT
    </text>
    <line x1={136} y1={52} x2={158} y2={52} stroke={BORDER} />
    <rect x={158} y={36} width={34} height={32} rx={5} fill={TINT} stroke={BORDER} />
    <text x={175} y={49} fontSize={7} textAnchor="middle" fill={LABEL}>
      グローバル
    </text>
    <text x={175} y={60} fontSize={8} textAnchor="middle" fill={LABEL}>
      IP 1つ
    </text>
    <text x={100} y={94} fontSize={9} textAnchor="middle" fill={MUTED}>
      複数の機器でグローバルIPを共有
    </text>
  </svg>
)

const Authentication: FC = () => (
  <svg viewBox="0 0 200 120" role="img" aria-label="知っているもの、持っているもの、自分自身の3つの要素がそろって認証される様子">
    <title>認証</title>
    <desc>パスワードなどの知識、ICカードなどの所持物、指紋などの生体情報で本人確認を行う。</desc>
    {[
      { y: 14, label: '知っている: パスワード' },
      { y: 44, label: '持っている: ICカード・スマホ' },
      { y: 74, label: '自分自身: 指紋・顔' },
    ].map((f) => (
      <g key={f.label}>
        <rect x={16} y={f.y} width={118} height={22} rx={5} fill={TINT} stroke={BORDER} />
        <text x={75} y={f.y + 15} fontSize={9} textAnchor="middle" fill={LABEL}>
          {f.label}
        </text>
      </g>
    ))}
    <text x={152} y={60} fontSize={12} textAnchor="middle" fill={ACCENT}>
      → 本人確認
    </text>
    <text x={100} y={114} fontSize={10} textAnchor="middle" fill={MUTED}>
      複数の要素を組み合わせるとより安全（多要素認証）
    </text>
  </svg>
)

const ArrayFig: FC = () => (
  <svg viewBox="0 0 200 120" role="img" aria-label="添字0から3までの4つの箱に値が入った配列。a[2]が強調されている様子">
    <title>配列</title>
    <desc>複数の値を添字（番号）を付けて並べたもの。a[0]のように指定して読み書きする。</desc>
    {['5', '8', '3', '9'].map((v, i) => (
      <g key={i}>
        <rect
          x={24 + i * 40}
          y={36}
          width={32}
          height={32}
          rx={5}
          fill={i === 2 ? ACCENT : TINT}
          stroke={i === 2 ? ACCENT : BORDER}
        />
        <text
          x={40 + i * 40}
          y={57}
          fontSize={12}
          textAnchor="middle"
          fill={i === 2 ? '#fff' : LABEL}
        >
          {v}
        </text>
        <text x={40 + i * 40} y={82} fontSize={9} textAnchor="middle" fill={MUTED}>
          a[{i}]
        </text>
      </g>
    ))}
    <text x={100} y={104} fontSize={10} textAnchor="middle" fill={LABEL}>
      添字は0から始まる（最初は a[0]）
    </text>
  </svg>
)

const FunctionFig: FC = () => (
  <svg viewBox="0 0 200 120" role="img" aria-label="xが関数fに入り、2x+1の計算を経て結果が出てくる様子">
    <title>関数</title>
    <desc>処理に名前を付けたもの。f(x)のように値を受け取り、計算して戻り値を返す。</desc>
    <text x={22} y={64} fontSize={13} fill={LABEL}>
      x = 3
    </text>
    <text x={56} y={64} fontSize={13} textAnchor="middle" fill={ACCENT}>
      →
    </text>
    <rect x={70} y={44} width={60} height={32} rx={8} fill={ACCENT} />
    <text x={100} y={64} fontSize={11} textAnchor="middle" fill="#fff">
      関数 f
    </text>
    <text x={142} y={64} fontSize={13} textAnchor="middle" fill={ACCENT}>
      →
    </text>
    <text x={168} y={64} fontSize={13} fill={LABEL}>
      7
    </text>
    <text x={100} y={100} fontSize={10} textAnchor="middle" fill={MUTED}>
      f(x) = 2x + 1 のとき、f(3) = 7
    </text>
  </svg>
)

const Algorithm: FC = () => (
  <svg viewBox="0 0 200 120" role="img" aria-label="開始から処理1、処理2を経て終了に至る手順の流れ図">
    <title>アルゴリズム</title>
    <desc>問題を解くための手順。入力・処理・出力が順序立てて書かれている。</desc>
    <rect x={70} y={10} width={60} height={20} rx={10} fill={ACCENT} />
    <text x={100} y={24} fontSize={10} textAnchor="middle" fill="#fff">
      開始
    </text>
    <line x1={100} y1={30} x2={100} y2={40} stroke={LABEL} />
    <rect x={58} y={42} width={84} height={22} rx={5} fill={TINT} stroke={BORDER} />
    <text x={100} y={57} fontSize={10} textAnchor="middle" fill={LABEL}>
      処理1
    </text>
    <line x1={100} y1={64} x2={100} y2={74} stroke={LABEL} />
    <rect x={58} y={76} width={84} height={22} rx={5} fill={TINT} stroke={BORDER} />
    <text x={100} y={91} fontSize={10} textAnchor="middle" fill={LABEL}>
      処理2
    </text>
    <line x1={100} y1={98} x2={100} y2={106} stroke={LABEL} />
    <text x={100} y={116} fontSize={10} textAnchor="middle" fill={MUTED}>
      手順を順序立てたもの = アルゴリズム
    </text>
  </svg>
)

const BinarySearch: FC = () => (
  <svg viewBox="0 0 200 120" role="img" aria-label="並んだ9個の値のうち中央の5が選ばれ、範囲が半分に絞られている様子">
    <title>二分探索</title>
    <desc>大きさ順のデータの中央と比べて、探す範囲を半分に絞っていく探索方法。</desc>
    {['1', '3', '4', '5', '6', '7', '8', '9', '10'].map((v, i) => (
      <g key={i}>
        <rect
          x={14 + i * 19}
          y={36}
          width={16}
          height={24}
          rx={3}
          fill={i === 4 ? ACCENT : i < 4 ? TINT : '#eee'}
          stroke={i === 4 ? ACCENT : BORDER}
          opacity={i > 4 ? 0.4 : 1}
        />
        <text
          x={22 + i * 19}
          y={52}
          fontSize={9}
          textAnchor="middle"
          fill={i === 4 ? '#fff' : LABEL}
        >
          {v}
        </text>
      </g>
    ))}
    <text x={100} y={80} fontSize={10} textAnchor="middle" fill={ACCENT}>
      中央の 5 と比べる
    </text>
    <text x={100} y={98} fontSize={10} textAnchor="middle" fill={MUTED}>
      探す範囲を半分に絞る
    </text>
  </svg>
)

const Complexity: FC = () => (
  <svg viewBox="0 0 200 120" role="img" aria-label="データ量の増加に対し、O(n)はゆるやかに、O(n²)は急激に計算時間が増える2本の曲線">
    <title>計算量</title>
    <desc>データ量が増えたときの計算時間の増え方。O(n²)はO(n)よりずっと速く増える。</desc>
    <line x1={30} y1={100} x2={30} y2={16} stroke={BORDER} />
    <line x1={30} y1={100} x2={184} y2={100} stroke={BORDER} />
    <path d="M 30 100 L 184 62" fill="none" stroke={ACCENT} strokeWidth={2.5} />
    <path d="M 30 100 Q 100 98 184 20" fill="none" stroke="var(--color-error)" strokeWidth={2.5} />
    <text x={150} y={58} fontSize={10} fill={ACCENT}>
      O(n)
    </text>
    <text x={150} y={34} fontSize={10} fill="var(--color-error-ink)">
      O(n²)
    </text>
    <text x={100} y={114} fontSize={9} textAnchor="middle" fill={MUTED}>
      データ量（横軸）と計算時間（縦軸）
    </text>
  </svg>
)

const Correlation: FC = () => (
  <svg viewBox="0 0 200 120" role="img" aria-label="右上がりに点が散らばり、中央に傾きの線が引かれた散布図。正の相関を表す">
    <title>相関</title>
    <desc>2つのデータの関係を表す散布図。右上がりなら正の相関。相関があっても因果とは限らない。</desc>
    <line x1={24} y1={100} x2={184} y2={100} stroke={BORDER} />
    <line x1={24} y1={100} x2={24} y2={16} stroke={BORDER} />
    <line x1={34} y1={88} x2={176} y2={30} stroke={ACCENT} strokeDasharray="4 3" strokeWidth={2} />
    {[
      [44, 84],
      [60, 78],
      [76, 70],
      [92, 74],
      [108, 56],
      [124, 52],
      [140, 44],
      [156, 40],
      [168, 28],
    ].map(([x, y], i) => (
      <circle key={i} cx={x} cy={y} r={4} fill={ACCENT} />
    ))}
    <text x={100} y={114} fontSize={10} textAnchor="middle" fill={MUTED}>
      右上がり = 正の相関
    </text>
  </svg>
)

const StandardDeviation: FC = () => (
  <svg viewBox="0 0 200 120" role="img" aria-label="釣り鐘型の分布曲線と、平均を中心に標準偏差の範囲を示した図">
    <title>標準偏差</title>
    <desc>データの散らばりを表す値。標準偏差が大きいほど分布の幅が広い。</desc>
    <line x1={16} y1={96} x2={184} y2={96} stroke={BORDER} />
    <path d="M 16 96 Q 60 92 100 30 Q 140 92 184 96" fill="none" stroke={ACCENT} strokeWidth={2.5} />
    <line x1={100} y1={96} x2={100} y2={30} stroke={LABEL} strokeDasharray="3 3" />
    <line x1={58} y1={96} x2={142} y2={96} stroke={LABEL} strokeWidth={2} />
    <text x={100} y={110} fontSize={9} textAnchor="middle" fill={LABEL}>
      平均
    </text>
    <text x={100} y={24} fontSize={9} textAnchor="middle" fill={MUTED}>
      ±1標準偏差の範囲
    </text>
  </svg>
)

const Quartile: FC = () => (
  <svg viewBox="0 0 200 120" role="img" aria-label="最小値から最大値までの線の上に、Q1からQ3までの箱をのせた箱ひげ図">
    <title>四分位数・箱ひげ図</title>
    <desc>データを4等分する位置の値。箱がQ1〜Q3、ひげが最小値〜最大値を表す。</desc>
    <line x1={20} y1={60} x2={180} y2={60} stroke={LABEL} strokeWidth={1.5} />
    <line x1={20} y1={52} x2={20} y2={68} stroke={LABEL} strokeWidth={1.5} />
    <line x1={180} y1={52} x2={180} y2={68} stroke={LABEL} strokeWidth={1.5} />
    <rect x={60} y={46} width={80} height={28} rx={3} fill={TINT} stroke={ACCENT} strokeWidth={2} />
    <line x1={100} y1={46} x2={100} y2={74} stroke={ACCENT} strokeWidth={2} />
    <text x={20} y={86} fontSize={9} textAnchor="middle" fill={MUTED}>
      最小値
    </text>
    <text x={60} y={86} fontSize={9} textAnchor="middle" fill={MUTED}>
      Q1
    </text>
    <text x={100} y={40} fontSize={9} textAnchor="middle" fill={ACCENT}>
      中央値
    </text>
    <text x={140} y={86} fontSize={9} textAnchor="middle" fill={MUTED}>
      Q3
    </text>
    <text x={180} y={86} fontSize={9} textAnchor="middle" fill={MUTED}>
      最大値
    </text>
  </svg>
)

const PrimaryKey: FC = () => (
  <svg viewBox="0 0 200 120" role="img" aria-label="ID列が主キーとして強調された表。各行のIDは重複しない">
    <title>主キー</title>
    <desc>表の各行を一意に区別する項目。主キーの値は表の中で重複してはならない。</desc>
    <rect x={30} y={18} width={140} height={20} fill={ACCENT} />
    {['ID（主キー）', '氏名', '点数'].map((h, i) => (
      <text key={h} x={44 + i * 48} y={32} fontSize={9} fill="#fff">
        {h}
      </text>
    ))}
    {[
      ['101', '山田', '80'],
      ['102', '佐藤', '65'],
      ['103', '鈴木', '72'],
    ].map((row, r) => (
      <g key={r}>
        <rect x={30} y={38 + r * 20} width={140} height={20} fill={r % 2 ? TINT : '#fff'} stroke={BORDER} />
        {row.map((c, i) => (
          <text key={c} x={44 + i * 48} y={52 + r * 20} fontSize={9} fill={LABEL}>
            {c}
          </text>
        ))}
      </g>
    ))}
    <text x={100} y={110} fontSize={10} textAnchor="middle" fill={MUTED}>
      主キーは重複してはならない
    </text>
  </svg>
)

const REGISTRY: Record<string, FC> = {
  'digital-data': DigitalData,
  encryption: Encryption,
  copyright: Copyright,
  bit: BitFig,
  binary: Binary,
  packet: Packet,
  network: Network,
  variable: Variable,
  branch: Branch,
  loop: Loop,
  average: Average,
  median: Median,
  'truncated-axis': TruncatedAxis,
  sampling: Sampling,
  quantization: Quantization,
  compression: Compression,
  resolution: Resolution,
  'personal-info': PersonalInfo,
  quotation: Quotation,
  byte: Byte,
  hexadecimal: Hexadecimal,
  protocol: Protocol,
  dns: Dns,
  nat: Nat,
  authentication: Authentication,
  array: ArrayFig,
  function: FunctionFig,
  algorithm: Algorithm,
  'binary-search': BinarySearch,
  'computational-complexity': Complexity,
  correlation: Correlation,
  'standard-deviation': StandardDeviation,
  quartile: Quartile,
  'primary-key': PrimaryKey,
}

export const FIGURE_IDS = Object.keys(REGISTRY)

export function Figure({ id, className }: { id: string; className?: string }) {
  const C = REGISTRY[id]
  if (!C) return null
  return (
    <div className={className}>
      <C />
    </div>
  )
}

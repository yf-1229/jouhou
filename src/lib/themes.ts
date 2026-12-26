/**
 * テーマ（横断分類）の定義（Issue #21）
 * - 4分野（fields.ts）は学習記録のための分類で、ID・所属は変えない
 * - テーマは表示上の横断分類。標本化・量子化・圧縮・解像度・ビット/2進数などの
 *   「デジタル表現」は情報社会分野に属する実験もテーマとして横断して探せる
 * - テーマIDは URL クエリ（/labs?theme=...）でも使うので kebab-case で固定する
 */

export const THEME_IDS = [
  'digital',
  'society-morals',
  'design',
  'problem-solving',
  'network',
  'security',
  'programming',
  'algorithm',
  'computer',
  'data',
] as const
export type ThemeId = (typeof THEME_IDS)[number]

export function isThemeId(value: string): value is ThemeId {
  return (THEME_IDS as readonly string[]).includes(value)
}

export type Theme = {
  id: ThemeId
  name: string
  /** テーマのねらい（一覧表示用の短い説明） */
  short: string
}

export const THEMES: Theme[] = [
  {
    id: 'digital',
    name: 'デジタル表現',
    short: '標本化・量子化・圧縮・解像度・ビットと2進数など',
  },
  {
    id: 'society-morals',
    name: '情報社会・モラル',
    short: '著作権・個人情報・信ぴょう性・SNSのモラルなど',
  },
  {
    id: 'design',
    name: '情報デザイン',
    short: '読みやすさ・押しやすさなどのユニバーサルデザイン',
  },
  {
    id: 'problem-solving',
    name: '問題解決',
    short: '課題把握から評価・改善までの進め方',
  },
  {
    id: 'network',
    name: 'ネットワーク',
    short: 'プロトコル・IPアドレス・転送の仕組みなど',
  },
  {
    id: 'security',
    name: 'セキュリティ',
    short: '暗号・認証・攻撃手口と防御など',
  },
  {
    id: 'programming',
    name: 'プログラミング',
    short: '変数・条件分岐・繰り返し・配列など',
  },
  {
    id: 'algorithm',
    name: 'アルゴリズム',
    short: '探索・整列・計算量などの手順',
  },
  {
    id: 'computer',
    name: 'コンピュータ',
    short: '五大装置・論理回路・情報システムの構成など',
  },
  {
    id: 'data',
    name: 'データ活用',
    short: '集計・可視化・統計・データベース・シミュレーションなど',
  },
]

export function getTheme(id: string): Theme | undefined {
  return isThemeId(id) ? THEMES.find((t) => t.id === id) : undefined
}

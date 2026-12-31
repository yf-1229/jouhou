/** コンテンツの zod スキーマ（仕様書 §11: ビルド時検証） */
import { z } from 'zod'
import { FIELD_IDS } from '../lib/fields'

export const fieldIdSchema = z.enum(FIELD_IDS)

export const termSchema = z.object({
  id: z.string().min(1),
  fieldId: fieldIdSchema,
  name: z.string().min(1),
  short: z.string().min(1),
  description: z.string().min(1),
  /** 図解ID（figures レジストリに存在すること） */
  figure: z.string().min(1),
  related: z.array(z.string()),
})

export const questionSchema = z.object({
  id: z.string().min(1),
  fieldId: fieldIdSchema,
  difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  /** 学習テーマ（question.md の「テーマ」欄。演習一覧の絞り込み，表示用） */
  topic: z.string().min(1).optional(),
  /** 問題が扱う学習テーマや背景（question.md の「参考」欄） */
  source: z.string().min(1).optional(),
  text: z.string().min(1),
  choices: z.array(z.string()).length(4),
  answerIndex: z.number().int().min(0).max(3),
  explanation: z.string().min(1),
  /** 選択肢ごとの誤答タグID（選択肢番号順・長さ4。正解・タグなしは null。Issue #12） */
  choiceTags: z.array(z.string().nullable()).length(4).optional(),
})

/** 誤答パターン診断のタグ語彙マスタの1語（Issue #12） */
export const misconceptionTagSchema = z.object({
  /** kebab-case のタグID */
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'タグIDは kebab-case で書いてください'),
  /** 学習者向けの平易な日本語ラベル（「〜でつまずいている」診断文に使う） */
  label: z.string().min(1),
  /** 誤解の内容説明 */
  description: z.string().min(1),
  /** 関連する実験ID（LABS に実在するもの）への誘導に使う */
  labIds: z.array(z.string().min(1)).min(1),
})

/** 対策記事（/articles）の1本分。関連IDは実在するものだけを指す（テストで検証） */
export const articleLinkSchema = z.object({
  label: z.string().min(1),
  /** サイト内リンク（/labs/:id など）。先頭は必ず / */
  to: z.string().regex(/^\/[^\s]*$/, '内部リンクは / で始まるパスにしてください'),
})

export const articleSectionSchema = z.object({
  heading: z.string().min(1),
  paragraphs: z.array(z.string().min(1)).min(1),
  /** セクション末尾に出す内部リンク（実験・演習・用語などへの誘導） */
  links: z.array(articleLinkSchema).optional(),
})

export const articleSchema = z.object({
  /** URL の :slug。kebab-case */
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'slug は kebab-case で書いてください'),
  /** 検索意図を含むタイトル（usePageTitle と h1 に使う） */
  title: z.string().min(1),
  /** meta description 用の概要（120字前後） */
  description: z.string().min(1),
  /** 公開日（YYYY-MM-DD） */
  publishedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  sections: z.array(articleSectionSchema).min(1),
  relatedLabIds: z.array(z.string().min(1)),
  relatedQuestionIds: z.array(z.string().min(1)),
  relatedTermIds: z.array(z.string().min(1)),
})

export const dnclProgramSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  note: z.string().min(1),
  /** DNCL風サブセットの行リスト */
  lines: z.array(z.string()),
})

export type Term = z.infer<typeof termSchema>
export type Question = z.infer<typeof questionSchema>
export type Article = z.infer<typeof articleSchema>
export type ArticleSection = z.infer<typeof articleSectionSchema>
export type ArticleLink = z.infer<typeof articleLinkSchema>
export type DnclProgram = z.infer<typeof dnclProgramSchema>
export type MisconceptionTag = z.infer<typeof misconceptionTagSchema>

export const termsSchema = z.array(termSchema)
export const questionsSchema = z.array(questionSchema)
export const articlesSchema = z.array(articleSchema)
export const dnclProgramsSchema = z.array(dnclProgramSchema)
export const misconceptionTagsSchema = z.array(misconceptionTagSchema)

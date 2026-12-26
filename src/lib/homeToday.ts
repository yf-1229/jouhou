/**
 * ホーム画面の「今日やること」ブロックに関する判定・選択ロジック（Issue #18）。
 * store 全体には依存せず、必要な部分だけを受け取る純粋関数として切り出す。
 */

/** 継続学習者の判定に必要な、学習記録の最小限の入力 */
export type HomeRecordInput = {
  sessions: readonly unknown[]
  attempts: readonly unknown[]
  termReviews: Record<string, unknown>
  labExperiences: Record<string, unknown>
}

/**
 * 継続学習者かどうか（学習記録がある、または今日の復習がある）。
 * 記録がまったく無い初回訪問者だけ false になる。
 */
export function isReturningLearner(record: HomeRecordInput, dueCount: number): boolean {
  return (
    dueCount > 0 ||
    record.sessions.length > 0 ||
    record.attempts.length > 0 ||
    Object.keys(record.termReviews).length > 0 ||
    Object.keys(record.labExperiences).length > 0
  )
}

export type HomeSectionId = 'today' | 'labs' | 'fields'

/**
 * ホームのセクション表示順。
 * 継続学習者には「今日やること」を最上部に、初回訪問者には従来どおり実験グリッドを最上部にする。
 */
export function homeSectionOrder(hasRecord: boolean): HomeSectionId[] {
  return hasRecord ? ['today', 'labs', 'fields'] : ['labs', 'today', 'fields']
}

/**
 * ホームの実験カードに出す実験を選ぶ。
 * 「今日の実験」は先頭に固定し、他分野のカードは未体験の実験を優先する
 * （その分野の実験がすべて体験済みなら従来どおり先頭にフォールバック）。
 * 今日の実験が他分野の候補に混ざっても重複して出さない。
 */
export function selectHomeLabs<T extends { id: string }>(
  todaysLab: T,
  fieldLabs: readonly (readonly T[])[],
  experiencedIds: ReadonlySet<string>,
): T[] {
  const rest = fieldLabs.map((labs) => labs.find((lab) => !experiencedIds.has(lab.id)) ?? labs[0])
  return [todaysLab, ...rest.filter((lab) => lab != null && lab.id !== todaysLab.id)]
}

/**
 * 問題ID → インタラクティブ図解 のレジストリ。
 * QuizQuestionPage から lazy import され、解説パネルを開いたときにだけ読み込まれる。
 *
 * 「図解」タブは SVG 図解と CSS 3D（`Scene3D` / `TiltedScene3D`）を含む。
 * THREE_FIGURES に登録した問題だけ、その図解と three.js の「3Dアニメ」を
 * Segmented で切り替えられる（3Dが二重になる問題は現状なし）。
 */
import { useState, type FC } from 'react'
import { SOC_FIGURES } from './society'
import { NET_FIGURES } from './network'
import { PRO_FIGURES } from './programming'
import { DAT_FIGURES } from './data'
import { THREE_FIGURES } from './figure3d'
import { Segmented } from '@/components/Segmented'
import styles from './figures.module.css'

/** 図解が存在する問題のID一覧（全72問） */
export const QUESTION_FIGURE_IDS = [
  ...Object.keys(SOC_FIGURES),
  ...Object.keys(NET_FIGURES),
  ...Object.keys(PRO_FIGURES),
  ...Object.keys(DAT_FIGURES),
] as const

export type QuestionFigureId = (typeof QUESTION_FIGURE_IDS)[number]

const ALL_FIGURES: Record<QuestionFigureId, FC> = {
  ...SOC_FIGURES,
  ...NET_FIGURES,
  ...PRO_FIGURES,
  ...DAT_FIGURES,
}

type FigureMode = 'svg' | '3d'

/** SVG図解と3Dアニメ図解の切り替え */
const FigureSwitch: FC<{ svg: FC; three: FC }> = ({ svg: SvgFigure, three: ThreeFigure }) => {
  const [mode, setMode] = useState<FigureMode>('svg')
  return (
    <div className={styles.figureSwitch}>
      <Segmented
        label="図解の表示形式"
        value={mode}
        options={[
          { value: 'svg', label: '図解' },
          { value: '3d', label: '3Dアニメ' },
        ]}
        onChange={setMode}
      />
      {mode === 'svg' ? <SvgFigure /> : <ThreeFigure />}
    </div>
  )
}

/** 解説内に表示する、問題ごとのインタラクティブ図解 */
export default function QuestionFigure({ id }: { id: string }) {
  const Fig = (ALL_FIGURES as Record<string, FC | undefined>)[id]
  if (!Fig) return null
  const ThreeFig = THREE_FIGURES[id]
  if (ThreeFig) return <FigureSwitch svg={Fig} three={ThreeFig} />
  return <Fig />
}

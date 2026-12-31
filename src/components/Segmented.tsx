import { useId, type KeyboardEvent } from 'react'
import styles from '@/styles/ui.module.css'

type Option<T extends string> = { value: T; label: string }

type Props<T extends string> = {
  label: string
  value: T
  options: readonly Option<T>[]
  onChange: (value: T) => void
}

/**
 * APG radio pattern の矢印キー移動を純粋関数として切り出したもの。
 * ArrowRight/ArrowDown で次（末尾からは先頭へ巡回）、ArrowLeft/ArrowUp で前、
 * Home で先頭、End で末尾。それ以外のキーは null（既定の動作を壊さない）。
 */
export function segmentedNextValue<T extends string>(
  options: readonly { value: T }[],
  current: T,
  key: string,
): T | null {
  if (options.length === 0) return null
  const raw = options.findIndex((o) => o.value === current)
  const index = raw < 0 ? 0 : raw
  switch (key) {
    case 'ArrowRight':
    case 'ArrowDown':
      return options[(index + 1) % options.length]!.value
    case 'ArrowLeft':
    case 'ArrowUp':
      return options[(index - 1 + options.length) % options.length]!.value
    case 'Home':
      return options[0]!.value
    case 'End':
      return options[options.length - 1]!.value
    default:
      return null
  }
}

/** SegmentedButton（仕様書 §8: セグメントでパラメータ切替） */
export function Segmented<T extends string>({ label, value, options, onChange }: Props<T>) {
  const id = useId()
  // APG radio pattern: 矢印キーで選択を移動し、移動先のボタンにフォーカスも移す。
  // Tab 移動・クリック選択は従来どおり維持する。
  const onKeyDown = (e: KeyboardEvent) => {
    const next = segmentedNextValue(options, value, e.key)
    if (next === null) return
    e.preventDefault()
    onChange(next)
    document.getElementById(`${id}-${next}`)?.focus()
  }
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={styles.segmented}
      style={{ flexWrap: 'wrap' }}
      onKeyDown={onKeyDown}
    >
      {options.map((opt) => (
        <button
          key={opt.value}
          id={`${id}-${opt.value}`}
          type="button"
          role="radio"
          aria-checked={opt.value === value}
          className={`${styles.segmentedItem} ${opt.value === value ? styles.segmentedActive : ''}`}
          onClick={() => onChange(opt.value)}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}

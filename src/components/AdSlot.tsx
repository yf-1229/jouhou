import { useEffect, useRef } from 'react'
import { readAdsenseConfig, requestAd, type AdSlotKey } from '@/lib/adsense'
import s from './AdSlot.module.css'

/** 自社プロモーション（フォールバック）のリンク先。広告と誤認させないよう「PR」表示つき */
const PROMOS = [
  { href: 'https://cycload.branchead.com', name: 'Cycload' },
  { href: 'https://oyster.branchead.com', name: 'Oyster' },
  { href: 'https://branchead.com', name: 'branchead' },
]

/** 画面に近づいてから広告を読み込むマージン（初期表示をブロックしないため早めに発火） */
const LOAD_ROOT_MARGIN = '200px 0px'

/**
 * 手動配置の広告枠。ID 未設定・不正なら PR 枠にフォールバックする。
 * 枠の高さは広告未読込・フォールバック時も同じに保つ（レイアウトシフト防止）。
 */
export function AdSlot({ slotKey }: { slotKey: AdSlotKey }) {
  const config = readAdsenseConfig()
  const { enabled, publisherId, slotId } = config.slots[slotKey]
  const boxRef = useRef<HTMLDivElement>(null)
  const requestedRef = useRef(false)

  useEffect(() => {
    if (!enabled || !publisherId || !slotId) return
    const el = boxRef.current
    if (!el || requestedRef.current) return
    const request = () => {
      if (requestedRef.current) return
      requestedRef.current = true
      /* 広告ブロッカー等で失敗しても高さ予約の空枠のまま。レイアウトは変わらない */
      requestAd(publisherId, config.nonPersonalized).catch(() => {})
    }
    if (typeof IntersectionObserver === 'undefined') {
      request()
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect()
          request()
        }
      },
      { rootMargin: LOAD_ROOT_MARGIN },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [enabled, publisherId, slotId, config.nonPersonalized])

  return (
    <div className={s.root}>
      {/* ステマ規制対応: 枠の直上に小さく「広告」（フォールバック時は「PR」）のみ */}
      <span className={s.label}>{enabled ? '広告' : 'PR'}</span>
      {enabled && publisherId && slotId ? (
        <div className={s.box} ref={boxRef}>
          <ins
            className="adsbygoogle"
            style={{ display: 'block' }}
            data-ad-client={publisherId}
            data-ad-slot={slotId}
            data-ad-format="auto"
            data-full-width-responsive="true"
          />
        </div>
      ) : (
        <div className={`${s.box} ${s.promo}`}>
          <p className={s.promoText}>branchead の他のサービス</p>
          <ul className={s.promoList}>
            {PROMOS.map((promo) => (
              <li key={promo.href}>
                <a href={promo.href} target="_blank" rel="noopener noreferrer">
                  {promo.name}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

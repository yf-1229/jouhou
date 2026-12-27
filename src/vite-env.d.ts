/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** hCaptcha のサイトキー（クライアント側・公開情報）。ビルド時にPagesの環境変数から注入。未設定なら報告フォームは送信不可の表示になる */
  readonly VITE_HCAPTCHA_SITEKEY?: string
  /** 報告機能の有効/無効。'false' のとき通報フォームを利用不可表示にする（GitHub Pages 用） */
  readonly VITE_REPORTS_ENABLED?: string
  /** Google AdSense の publisher ID（ca-pub-... 形式）。未設定・不正なら広告枠は PR 表示にフォールバックし、スクリプトを読み込まない */
  readonly VITE_ADSENSE_PUBLISHER_ID?: string
  /** ホーム上部の広告スロット ID（数字のみ） */
  readonly VITE_ADSENSE_SLOT_HOME_1?: string
  /** ホーム下部の広告スロット ID（数字のみ） */
  readonly VITE_ADSENSE_SLOT_HOME_2?: string
  /** 'true' のとき adsbygoogle に requestNonPersonalizedAds=1 を設定する（未成年配慮の選択肢。未設定なら通常動作） */
  readonly VITE_ADSENSE_NON_PERSONALIZED?: string
}

/** hCaptcha のJavaScript API（https://js.hcaptcha.com/1/api.js）。宣言はこのファイルに一元化する */
interface HcaptchaApi {
  render: (
    el: HTMLElement,
    opts: {
      sitekey: string
      theme?: 'light' | 'dark'
      callback?: () => void
      'expired-callback'?: () => void
      'error-callback'?: () => void
    },
  ) => string
  getResponse: (id?: string) => string
  reset: (id?: string) => void
}

/** adsbygoogle.js のリクエストキュー（実体は push を持つ配列）。宣言はこのファイルに一元化する */
interface AdsbygoogleQueue extends Array<unknown> {
  requestNonPersonalizedAds?: number
}

interface Window {
  hcaptcha?: HcaptchaApi
  adsbygoogle?: AdsbygoogleQueue
}

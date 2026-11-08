import type { CapacitorConfig } from '@capacitor/cli'

/**
 * スマホアプリ（Android / iOS）設定。
 * - 既存のWebビルド（dist/）をそのままネイティブのシェルで動かす（Capacitor）
 * - アプリ内ディープリンクはWebのURL設計と同じ BrowserRouter に任せる
 * - アプリビルドでは報告機能を無効化する（VITE_REPORTS_ENABLED=false）。
 *   Pages Functions（/api）はブラウザ配信時のみ動作するため
 */
const config: CapacitorConfig = {
  appId: 'jp.yuta65504.jouhou',
  appName: 'jouhou 情報Ⅰ',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
  },
  ios: {
    contentInset: 'always',
  },
}

export default config

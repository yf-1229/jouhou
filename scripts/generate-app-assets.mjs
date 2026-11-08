import sharp from 'sharp'
import { mkdirSync } from 'node:fs'

const OUT = 'assets'
mkdirSync(OUT, { recursive: true })

const FONT = 'Noto Sans CJK JP, sans-serif'

/** アプリアイコン（1024×1024、全面塗り。角丸はOS側が付ける） */
const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <rect width="1024" height="1024" fill="#007aff"/>
  <text x="512" y="776" font-size="600" font-weight="700" font-family="${FONT}" fill="#ffffff" text-anchor="middle">情</text>
</svg>`

/** スプラッシュ（2732×2732）の櫛形。ライト/ダーク共通のレイアウト */
const splashSvg = (bg, title, sub) => `<svg xmlns="http://www.w3.org/2000/svg" width="2732" height="2732" viewBox="0 0 2732 2732">
  <rect width="2732" height="2732" fill="${bg}"/>
  <rect x="1186" y="980" width="360" height="360" rx="78" fill="#007aff"/>
  <text x="1366" y="1272" font-size="250" font-weight="700" font-family="${FONT}" fill="#ffffff" text-anchor="middle">情</text>
  <text x="1366" y="1560" font-size="130" font-weight="700" font-family="Helvetica, Arial, sans-serif" fill="${title}" text-anchor="middle">jouhou</text>
  <text x="1366" y="1730" font-size="100" font-weight="500" font-family="${FONT}" fill="${sub}" text-anchor="middle">情報Ⅰ 学習サイト</text>
</svg>`

async function main() {
  await sharp(Buffer.from(iconSvg)).resize(1024, 1024).png().toFile(`${OUT}/icon.png`)
  await sharp(Buffer.from(splashSvg('#ffffff', '#1c1c1e', '#48484a'))).resize(2732, 2732).png().toFile(`${OUT}/splash.png`)
  await sharp(Buffer.from(splashSvg('#1c1c1e', '#f2f2f7', '#a1a1a6'))).resize(2732, 2732).png().toFile(`${OUT}/splash-dark.png`)
  console.log('generated assets/')
}

await main()

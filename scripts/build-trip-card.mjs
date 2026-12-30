// The picture on the card messengers draw under a shared trip's link: public/og-trip-bg.jpg and -en.jpg (1200x630).
// The route is the card's title, so the picture says only what the link is for.
// Needs Playwright (not a dependency of the site): npx -p playwright node scripts/build-trip-card.mjs
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const { chromium } = createRequire(import.meta.url)('playwright')
const data = (file, type) => `data:${type};base64,${readFileSync(file).toString('base64')}`
const font = (set, range) => `@font-face{font-family:Manrope;font-weight:200 800;src:url(${data(`public/fonts/manrope-${set}-wght-normal.woff2`, 'font/woff2')});unicode-range:${range}}`

const card = (text) => `<!doctype html><meta charset="utf-8"><style>
${font('latin', 'U+0-3FF')}${font('cyrillic', 'U+400-4FF')}
*{box-sizing:border-box;margin:0}
body{position:relative;width:1200px;height:630px;padding:64px 80px;background:#081534;color:#F5F7FB;font-family:Manrope;overflow:hidden}
.brand{display:flex;align-items:center;gap:18px;font-size:38px;font-weight:700;letter-spacing:-.02em}
.brand img{width:68px;height:68px;border-radius:16px;background:#fff}
h1{margin-top:44px;font-size:92px;line-height:1.08;font-weight:800;letter-spacing:-.04em}
.train{position:absolute;right:300px;bottom:88px;display:flex;align-items:flex-end;gap:3px}
.train img{height:128px;display:block}
.line{position:absolute;left:0;right:0;bottom:70px;height:16px;background:#26365F}
.line i{position:absolute;inset:0 300px 0 0;background:#4C86F0}
</style><div class="brand"><img src="${data('public/icon-512.png', 'image/png')}">BulTrain</div>
<h1>${text}</h1>
<div class="line"><i></i></div>
<div class="train">${['coach-red-2', 'coach-red-2', 'coach-red-1', 'loco-44'].map((n) => `<img src="${data(`public/img/trains/${n}.svg`, 'image/svg+xml')}">`).join('')}</div>`

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
for (const [lang, text] of [['bg', 'Виж къде<br>е влакът'], ['en', 'See where<br>the train is']]) {
  await page.setContent(card(text))
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: `public/og-trip-${lang}.jpg`, type: 'jpeg', quality: 88 })
}
await browser.close()

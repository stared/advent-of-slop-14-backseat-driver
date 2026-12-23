import { chromium } from 'playwright-core'

// Stage the game's own characters for the share card without changing the playable layout.
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' })
  await page.goto(process.env.BASE || 'http://localhost:5173/')
  await page.waitForSelector('#voice')
  await page.evaluate(() => {
    for (const id of ['cockpit', 'rear']) document.getElementById(id).hidden = false
    document.getElementById('rear').classList.add('talking')
  })
  await page.evaluate(() => import('./src/preview.ts'))
  await page.addStyleTag({ content: `
    advent-badge, footer, #guide, #intro button, #rightHoof { display:none }
    * { animation:none !important }
    #intro { top:40px; left:60px; transform:none }
    h1 { font-size:76px }
    #driver { width:358px; left:0; bottom:-32px }
    #hoof { transform:translate(6px,0) }
    #spark { opacity:1 }
    #rear { left:35%; width:334px; top:203px; --level:.87 }
    #procession {filter:drop-shadow(0 0 7px #54dfff77);opacity:.94}
    #shade {background:linear-gradient(100deg,#090b21dd,transparent 65%)}
  ` })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(500)
  await page.screenshot({path: 'public/preview.png' })
} finally {
  await browser.close()
}

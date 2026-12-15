const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const path = require('node:path')

async function check() {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    page.setDefaultTimeout(4000)
    await page.goto(pathToFileURL(path.join(__dirname, 'index.html')).href)
    await page.evaluate(() => document.fonts.ready)
    assert(await page.evaluate(() => ['Huiwen', 'Zhuque', 'Cormorant'].every(name =>
      [...document.fonts].some(font => font.family === name && font.status === 'loaded'))))
    assert(await page.evaluate(() => [...document.images].filter(img => img.src).every(img => img.naturalWidth)))
    for (const [width, height] of [[1440, 900], [768, 1024], [390, 844], [844, 390], [320, 568]]) {
      await page.setViewportSize({ width, height })
      assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
      const header = await page.locator('header').boundingBox()
      const title = await page.locator('.title').boundingBox()
      assert(title.y > header.height, 'Title overlaps navigation at ' + width)
      const next = await page.locator('.cover .next').boundingBox()
      assert(next.y + next.height <= height, 'Letter controls below fold at ' + width)
    }
    await page.click('.cover .prev')
    assert.equal(await page.textContent('.letter strong'), '沿着退潮的线')
    await page.keyboard.press('ArrowRight')
    assert.equal(await page.textContent('.letter strong'), '等灯塔熄灭')
    await page.click('#sound')
    await page.waitForSelector('#sound[aria-pressed=true]')
    await page.click('#sound')
    await page.waitForSelector('#sound[aria-pressed=false]')
    await page.click('#menu')
    await page.click('#gallery')
    await page.click('#viewer .next')
    assert.equal(await page.textContent('#viewer span'), '海湾白帆')
    await page.keyboard.press('Escape')
    await page.click('.cover .prev')
    await page.click('.read')
    await page.waitForURL('**/index.html#august')
    for (const index of [1, 2, 3, 0]) {
      const detail = page.locator('.details button').nth(index)
      await detail.click()
      assert.equal(await detail.getAttribute('aria-pressed'), 'true')
      assert.equal(await page.textContent('.pool figcaption p'), await detail.getAttribute('data-note'))
      const scale = await page.locator('.pool .photo img').evaluate(img => new DOMMatrix(getComputedStyle(img).transform).a)
      assert.equal(scale > 1, index !== 0)
    }
    await page.locator('.photo').last().click()
    assert.equal(await page.textContent('#viewer span'), '潮池与蓝玻璃')
    await page.click('#viewer .close')
    for (const link of await page.locator('.prints button').all()) {
      await link.click()
      assert.equal(await page.textContent('#viewer span'), await link.textContent())
      await page.keyboard.press('Escape')
    }
    await page.click('footer [aria-controls="intro"]')
    assert(await page.isVisible('#intro'))
    await page.keyboard.press('Escape')
    await page.click('footer [href="#july"]')
    await page.waitForURL('**/index.html#july')
    const footer = page.locator('footer')
    assert.doesNotMatch(await footer.evaluate(el => getComputedStyle(el).backgroundImage), /surf\.svg/)
    await footer.scrollIntoViewIfNeeded()
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const frame = await footer.screenshot()
    await page.waitForTimeout(450)
    assert(!frame.equals(await footer.screenshot()), 'Footer surf should flow')
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}

check()

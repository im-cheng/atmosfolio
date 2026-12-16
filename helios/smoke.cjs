const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const path = require('node:path')

async function check() {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    page.setDefaultTimeout(3500)
    const errors = []
    page.on('pageerror', error => errors.push(error))
    page.on('requestfailed', request => errors.push(request.url()))
    await page.goto(pathToFileURL(path.join(__dirname, 'index.html')).href)
    await page.evaluate(() => document.fonts.ready)
    assert(await page.evaluate(() => [...document.fonts].every(font => font.status === 'loaded')))
    const dial = page.locator('.dial')
    const power = page.locator('#power')
    const kelvin = page.locator('#kelvin')
    for (const [width, height] of [
      [2560, 1080], [1920, 933], [1586, 992], [1366, 650], [1366, 768],
      [960, 768], [768, 1024], [721, 960], [720, 960], [721, 650],
      [844, 390], [568, 320], [540, 720], [412, 800], [390, 844], [375, 750], [320, 568]
    ]) {
      await page.setViewportSize({ width, height })
      assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
      await page.locator('header .launch').click()
      if (width > 960) {
        const hero = await page.locator('#studio').boundingBox()
        const presets = await page.locator('.looks').boundingBox()
        const footer = await page.locator('footer').boundingBox()
        assert(Math.abs(hero.height - height) < 1)
        assert(presets.y + presets.height <= height)
        assert(footer.height <= Math.max(width * .35, height * .8) + 1)
      }
      assert(await dial.evaluate(el => parseFloat(getComputedStyle(el).fontSize) >= 11))
      assert(await page.evaluate(() => {
        const box = s => document.querySelector(s).getBoundingClientRect()
        return box('header').left === box('footer .bar').left &&
          box('.headline').bottom < box('.dial').top &&
          Math.max(box('.dial').bottom, box('.sliders').bottom) < box('.looks').top
      }))
      await dial.press('ArrowUp')
      assert.equal(await page.locator('h1').textContent(), 'Direction 136°')
      const box = await dial.boundingBox()
      await page.mouse.move(box.x + box.width / 4, box.y + box.height / 2)
      await page.mouse.down()
      await page.mouse.move(box.x + box.width / 2, box.y + box.height * .9, { steps: 4 })
      await page.mouse.up()
      assert(Math.abs(Number(await dial.getAttribute('aria-valuenow')) - 270) <= 1)
      await power.press('ArrowLeft')
      await kelvin.press('ArrowRight')
      assert.equal(await page.locator('#intensity-value').textContent(), '74%')
      assert.equal(await page.locator('#kelvin-value').textContent(), '3550 K')
      const matrices = new Set()
      for (const button of await page.locator('.looks button').all()) {
        await button.click()
        assert.equal(await button.getAttribute('aria-pressed'), 'true')
        matrices.add(await page.locator('#matrix').getAttribute('values'))
      }
      assert.equal(matrices.size, 4)
      await page.getByRole('button', { name: 'Reset', exact: true }).click()
      assert.equal(await dial.getAttribute('aria-valuenow'), '135')
      await page.keyboard.press('Escape')
      assert.equal(await page.locator('h1').textContent(), 'Shape the light.')
      if (width > 680) {
        await page.locator('header a[href="#presets"]').click()
        assert(await page.evaluate(() => {
          const box = s => document.querySelector(s).getBoundingClientRect()
          return box('.viewer').top >= 0 && box('#observation').bottom <= innerHeight &&
            box('.viewer').width === box('.photo').width
        }))
      }
      const lights = page.locator('#presets').getByRole('radio')
      for (let i = 0; i < 4; i++) {
        await lights.nth(i).click()
        assert.equal(await page.locator('.photo span').nth(i).evaluate(el => getComputedStyle(el).opacity), '1')
        assert.equal(await page.locator('#observation').textContent(), await lights.nth(i).getAttribute('data-note'))
      }
      await page.getByLabel('Next preset').click()
      assert(await lights.first().isChecked())
      await lights.first().press('ArrowLeft')
      assert(await lights.last().isChecked())
      const scene = page.locator('.photo')
      await scene.scrollIntoViewIfNeeded()
      const frame = await scene.boundingBox()
      await page.mouse.move(frame.x + 100, frame.y + 50)
      await page.mouse.down()
      await page.mouse.move(frame.x + 30, frame.y + 50)
      await page.mouse.up()
      assert(await lights.first().isChecked())
      const portrait = page.locator('.detail')
      const zoom = () => portrait.locator('img').evaluate(el => getComputedStyle(el).transform)
      assert.equal(await zoom(), 'none')
      const views = new Set()
      for (const id of ['direction', 'intensity', 'temperature']) {
        await page.locator('#' + id + ' summary').click()
        assert.equal(await page.locator('details[open]').getAttribute('id'), id)
        views.add(await zoom())
      }
      assert(!views.has('none') && views.size === 3)
      if (width <= 540) {
        await page.waitForFunction(() => document.querySelector('.detail').getBoundingClientRect().top >= 0)
        assert(await page.locator('#temperature p').evaluate(el => el.getBoundingClientRect().bottom <= innerHeight))
      }
      await portrait.click()
      assert.equal(await zoom(), 'none')
      await portrait.press('Enter')
      assert.equal(await page.locator('details[open]').getAttribute('id'), 'direction')
      await page.locator('summary').first().press('Enter')
      assert.equal(await zoom(), 'none')
      const split = page.locator('#light-split')
      await split.press('End')
      assert.equal(await page.locator('.still').evaluate(el => el.style.getPropertyValue('--split')), '100%')
      for (const [button, focus] of [['glass', 'glass'], ['bronze', 'bronze'], ['bronze', '']]) {
        await page.locator('button[data-focus="' + button + '"]').click()
        assert.equal(await split.inputValue(), '100')
        assert.equal(await page.locator('.still').getAttribute('data-focus'), focus)
      }
      await split.press('Home')
      await page.locator('footer .launch').click()
      assert.equal(await page.evaluate(() => scrollY), 0)
      await page.getByRole('button', { name: 'Done' }).click()
    }
    const hand = page.locator('footer svg.hand')
    const clouds = page.locator('.sky .mist')
    assert.equal(await clouds.evaluate(el => el.getAnimations({ subtree: true }).length), 0)
    assert.equal(await hand.evaluate(el => el.getAnimations({ subtree: true }).length), 0)
    assert.equal(await dial.evaluate(el => el.getAnimations({ subtree: true }).length), 0)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.waitForFunction(() => document.getAnimations().some(a => a.animationName === 'cloud-drift'))
    const animations = await dial.evaluate(el => el.getAnimations({ subtree: true }).map(a => a.animationName))
    assert(animations.includes('sunlight') && animations.includes('trace-orbit'))
    await dial.press('End')
    await page.locator('[data-look="studio"]').click()
    await page.waitForFunction(() => document.querySelector('.dial').ariaValueNow === '35')
    assert.equal(await power.inputValue(), '70')
    assert.equal(await kelvin.inputValue(), '5000')
    await page.locator('[data-look="dawn"]').click()
    await page.waitForFunction(() => Number(document.querySelector('.dial').ariaValueNow) > 35)
    await dial.press('Home')
    await page.waitForTimeout(620)
    assert.equal(await dial.getAttribute('aria-valuenow'), '0')
    await hand.evaluate(el => el.getAnimations({ subtree: true }).forEach(animation => {
      animation.pause()
      animation.currentTime = 0
    }))
    const orb = hand.locator('.levitating')
    const start = await orb.boundingBox()
    await hand.evaluate(el => el.getAnimations({ subtree: true }).forEach(animation => animation.currentTime = 2800))
    assert((await orb.boundingBox()).y < start.y)
    assert.equal(await hand.locator('.glint').evaluate(el => getComputedStyle(el).opacity), '1')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.locator('#account').click()
    await page.getByRole('button', { name: 'Continue locally' }).click()
    await page.getByRole('button', { name: 'Sign out' }).waitFor()
    await power.press('End')
    await page.reload()
    assert.equal(await power.inputValue(), '100')
    await page.getByRole('button', { name: 'Sign out' }).click()
    assert.equal(await page.evaluate(() => localStorage.getItem('helios-light')), null)
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}

check().catch(error => { console.error(error); process.exitCode = 1 })

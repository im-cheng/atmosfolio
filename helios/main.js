const studio = document.querySelector('#studio')
const dial = document.querySelector('.dial')
const power = document.querySelector('#power')
const kelvin = document.querySelector('#kelvin')
const matrix = document.querySelector('#matrix')
const looks = {
  dawn: [165, 45, 4200],
  noon: [90, 95, 5600],
  golden: [135, 75, 3500],
  studio: [35, 70, 5000]
}
const account = document.querySelector('#account')
const profile = document.querySelector('dialog')
let remember = false
let angle = 135
let lightFrame
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')

for (let degrees = 0; degrees < 360; degrees += 45) {
  const tick = document.createElement('span')
  tick.textContent = degrees + '°'
  const radians = degrees * Math.PI / 180
  tick.style.left = degrees === 180 ? 'min(0%, 6.5% - 1.45em)' : 50 + 50 * Math.cos(radians) + '%'
  tick.style.top = 50 - 50 * Math.sin(radians) + '%'
  dial.append(tick)
}

function drawLight() {
  const radians = angle * Math.PI / 180
  const x = Math.cos(radians)
  const y = Math.sin(radians)
  const intensity = power.valueAsNumber / 100
  const warmth = ((studio.dataset.look === 'studio' ? 5000 : 3500) - kelvin.valueAsNumber) / 14500
  if (studio.classList.contains('editing')) document.querySelector('#title').textContent = 'Direction ' + angle + '°'
  dial.setAttribute('aria-valuenow', angle)
  dial.setAttribute('aria-valuetext', angle + ' degrees')
  dial.style.setProperty('--x', 50 + 34 * x + '%')
  dial.style.setProperty('--y', 50 - 34 * y + '%')
  dial.style.setProperty('--glow', kelvin.value < 4500 ? '#ffdab4' : '#d9ebff')
  dial.style.setProperty('--brightness', .55 + intensity * .6)
  power.style.setProperty('--amount', power.value + '%')
  document.querySelector('#intensity-value').value = power.value + '%'
  document.querySelector('#kelvin-value').value = kelvin.value + ' K'

  // The photo already contains the golden-hour light. Encode only its change around neutral gray.
  const a = .55 * (intensity * x + .75 * Math.SQRT1_2)
  const b = .55 * (intensity * y - .75 * Math.SQRT1_2)
  const c = .5 - .5 * (a + b) + .42 * (intensity - .75)
  matrix.setAttribute('values', `
    ${a} ${b} 0 0 ${c + warmth * .55}
    ${a} ${b} 0 0 ${c}
    ${a} ${b} 0 0 ${c - warmth}
    0 0 1.6 0 -.25`)
  document.querySelector('.normals').style.opacity = .87
}

function renderLight() {
  cancelAnimationFrame(lightFrame)
  drawLight()
  const settings = [angle, power.valueAsNumber, kelvin.valueAsNumber]
  document.querySelectorAll('.looks button').forEach(button => {
    button.setAttribute('aria-pressed', looks[button.dataset.look].every((v, i) => v === settings[i]))
  })
  if (remember) {
    try {
      localStorage.setItem('helios-light', JSON.stringify([studio.dataset.look, ...settings]))
    } catch {
      remember = false
      account.textContent = 'Storage unavailable'
    }
  }
}
function applyLight(look, settings = looks[look]) {
  studio.dataset.look = look
  angle = settings[0]
  power.value = settings[1]
  kelvin.value = settings[2]
  renderLight()
}

function selectLook(look) {
  if (reducedMotion.matches) return applyLight(look)
  cancelAnimationFrame(lightFrame)
  const [endAngle, endPower, endKelvin] = looks[look]
  const fromAngle = angle
  const fromPower = power.valueAsNumber
  const fromKelvin = kelvin.valueAsNumber
  const arc = (endAngle - fromAngle + 540) % 360 - 180
  const start = performance.now()
  studio.dataset.look = look
  document.querySelectorAll('.looks button').forEach(button => {
    button.setAttribute('aria-pressed', button.dataset.look === look)
  })
  function move(now) {
    const progress = Math.max(0, now - start) / 560
    if (progress >= 1 || reducedMotion.matches) return applyLight(look)
    const t = progress * progress * (3 - 2 * progress)
    angle = (Math.round(fromAngle + arc * t) + 360) % 360
    power.value = fromPower + (endPower - fromPower) * t
    kelvin.value = fromKelvin + (endKelvin - fromKelvin) * t
    drawLight()
    lightFrame = requestAnimationFrame(move)
  }
  lightFrame = requestAnimationFrame(move)
}
document.querySelectorAll('.looks button').forEach(button => {
  button.onclick = () => selectLook(button.dataset.look)
})
power.oninput = kelvin.oninput = renderLight

function aim(event) {
  const rect = dial.getBoundingClientRect()
  const dx = event.clientX - rect.left - rect.width / 2
  const dy = rect.top + rect.height / 2 - event.clientY
  if (Math.hypot(dx, dy) < 5) return
  angle = (Math.round(Math.atan2(dy, dx) * 180 / Math.PI) + 360) % 360
  renderLight()
}
dial.onpointerdown = event => {
  if (!event.isPrimary || event.button !== 0) return
  dial.setPointerCapture(event.pointerId)
  aim(event)
}
dial.onpointermove = event => {
  if (dial.hasPointerCapture(event.pointerId)) aim(event)
}
dial.onkeydown = event => {
  const delta = event.shiftKey ? 15 : 1
  const change = { ArrowLeft: -delta, ArrowDown: -delta, ArrowRight: delta, ArrowUp: delta, Home: -angle, End: 359 - angle }
  if (!Object.hasOwn(change, event.key)) return
  event.preventDefault()
  angle = (angle + change[event.key] + 360) % 360
  renderLight()
}

function setStudio(open) {
  studio.classList.toggle('editing', open)
  document.querySelector('header .launch').textContent = open ? 'Done' : 'Open studio ↗'
  account.textContent = open ? 'Reset' : remember ? 'Sign out' : 'Sign in'
  document.querySelector('#title').textContent = open ? 'Direction ' + angle + '°' : 'Shape the light.'
  document.querySelector('.headline p').textContent = open
    ? 'Drag the sun or use the arrow keys to aim.'
    : 'Move the light and watch the shadows change.'
  if (open) {
    studio.scrollIntoView()
    dial.focus({ preventScroll: true })
  }
}
document.querySelectorAll('.launch').forEach(button => {
  button.onclick = () => setStudio(button.matches('footer *') || !studio.classList.contains('editing'))
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && studio.classList.contains('editing')) setStudio(false)
})
account.onclick = () => {
  if (studio.classList.contains('editing')) return selectLook('golden')
  if (remember) {
    localStorage.removeItem('helios-light')
    remember = false
    account.textContent = 'Sign in'
    return
  }
  profile.returnValue = ''
  profile.showModal()
}
profile.onclose = () => {
  if (profile.returnValue !== 'save') return
  remember = true
  account.textContent = 'Sign out'
  renderLight()
}
function restoreLight() {
  try {
    const [look, ...values] = JSON.parse(localStorage.getItem('helios-light') || '[]')
    if (Object.hasOwn(looks, look) && values.length === 3 && values.every(Number.isFinite) && values[0] >= 0 && values[0] < 360) {
      remember = true
      account.textContent = 'Sign out'
      return applyLight(look, values)
    }
  } catch { /* Private browsing can disable storage. */ }
  applyLight('golden')
}
restoreLight()

const lights = [...document.querySelectorAll('input[name="light"]')]
const scene = document.querySelector('.photo')
const note = document.querySelector('#observation')

function showLight() {
  const index = lights.findIndex(light => light.checked)
  const light = lights[index]
  Array.from(scene.children).forEach((frame, i) => frame.classList.toggle('visible', i === index))
  scene.setAttribute('aria-label', 'Marble colonnade · ' + light.labels[0].textContent.trim())
  note.textContent = light.dataset.note
}

function step(amount) {
  const index = lights.findIndex(light => light.checked)
  lights[(index + amount + lights.length) % lights.length].click()
}

document.querySelector('.choices').addEventListener('change', showLight)
document.querySelectorAll('[data-step]').forEach(button => {
  button.onclick = () => step(Number(button.dataset.step))
})
scene.onpointerdown = event => {
  if (!event.isPrimary || event.button !== 0) return
  const start = event.clientX
  scene.setPointerCapture(event.pointerId)
  scene.onpointerup = end => {
    const distance = end.clientX - start
    if (end.pointerId === event.pointerId && Math.abs(distance) > 40) step(distance < 0 ? 1 : -1)
  }
}
window.addEventListener('pageshow', showLight)

const guide = document.querySelector('.guide')
const portrait = document.querySelector('.detail')
portrait.onclick = () => {
  const active = guide.querySelector('[open]')
  if (active) active.open = false
  else guide.querySelector('details').open = true
}
guide.addEventListener('toggle', event => {
  const zoomed = guide.querySelector('[open]')
  portrait.setAttribute('aria-label', zoomed ? 'Show full portrait' : 'Zoom in on the brow')
  guide.querySelector('.hint').textContent = zoomed ? 'Select the portrait to zoom out.' : 'Choose a study to look closer.'
  if (event.target.open) {
    if (matchMedia('(max-width: 540px)').matches) portrait.scrollIntoView()
    else event.target.scrollIntoView({ block: 'nearest' })
  }
}, true)

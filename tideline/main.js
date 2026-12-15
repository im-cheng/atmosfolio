const letter = document.querySelector('.letter')
const photos = document.querySelectorAll('.photo img')
const viewer = document.querySelector('#viewer')
const menu = document.querySelector('#menu')
const nav = document.querySelector('#nav')
const sound = document.querySelector('#sound')
let coverIndex = 0
let photoIndex = 0

function showPhoto(index) {
  photoIndex = index
  viewer.querySelector('img').src = photos[index].src
  viewer.querySelector('span').textContent = photos[index].alt
  if (!viewer.open) viewer.showModal()
}

function showLetter(index) {
  coverIndex = index
  const article = photos[index].closest('article')
  document.querySelector('.read').href = letter.href = '#' + article.id
  letter.querySelector('.date').textContent = article.querySelector('.date').textContent
  letter.querySelector('strong').textContent = article.querySelector('h3').textContent
  letter.querySelector('.excerpt').textContent = article.querySelector('h3 + p').textContent
  letter.querySelector('img').src = photos[index].src
}

function step(delta) {
  const current = viewer.open ? photoIndex : coverIndex
  const next = (current + delta + photos.length) % photos.length
  if (viewer.open) showPhoto(next)
  else showLetter(next)
}

showLetter(0)
document.querySelectorAll('.prev').forEach(button => button.onclick = () => step(-1))
document.querySelectorAll('.next').forEach(button => button.onclick = () => step(1))
const printLinks = document.querySelectorAll('.prints button')
photos.forEach((img, index) => {
  img.parentElement.onclick = printLinks[index].onclick = () => showPhoto(index)
})
document.querySelector('#gallery').onclick = () => showPhoto(coverIndex)
document.querySelectorAll('[aria-controls="intro"]').forEach(button => {
  button.onclick = () => document.querySelector('#intro').showModal()
})
document.querySelectorAll('dialog').forEach(dialog => {
  dialog.querySelector('.close').onclick = () => dialog.close()
  dialog.onclick = event => {
    if (event.target === dialog) dialog.close()
  }
})

const pool = document.querySelector('.pool')
const poolImage = pool.querySelector('.photo img')
const details = pool.querySelectorAll('.details button')
details.forEach((button, index) => {
  button.onclick = () => {
    details.forEach(item => item.setAttribute('aria-pressed', item === button))
    poolImage.style.transformOrigin = button.style.getPropertyValue('--focus')
    poolImage.style.transform = `scale(${button.style.getPropertyValue('--zoom')})`
    pool.querySelector('.detail-count').textContent = '0' + (index + 1) + ' / 04'
    pool.querySelector('figcaption p').textContent = button.dataset.note
  }
})

function toggleMenu(open) {
  nav.classList.toggle('open', open)
  menu.setAttribute('aria-expanded', open)
}

document.addEventListener('click', event => {
  toggleMenu(menu.contains(event.target) && !nav.classList.contains('open'))
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    toggleMenu(false)
    menu.focus()
  }
  if (viewer.open || document.activeElement.closest('.cover .controls')) {
    if (event.key === 'ArrowLeft') step(-1)
    if (event.key === 'ArrowRight') step(1)
  }
})

// 两组不同周期的低通噪声，模拟远处的涌浪和近处的浪花。
function createSurf() {
  const context = new AudioContext()
  for (const [frequency, period] of [[420, 9], [1600, 6.5]]) {
    const buffer = context.createBuffer(1, context.sampleRate * 5, context.sampleRate)
    const samples = buffer.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    const noise = new AudioBufferSourceNode(context, { buffer, loop: true })
    const filter = new BiquadFilterNode(context, { frequency })
    const volume = new GainNode(context, { gain: .18 })
    const swell = new OscillatorNode(context, { frequency: 1 / period })
    swell.connect(new GainNode(context, { gain: .14 })).connect(volume.gain)
    noise.connect(filter).connect(volume).connect(context.destination)
    swell.start()
    noise.start()
  }
  return context
}

let surf
sound.onclick = async () => {
  const enabled = sound.getAttribute('aria-pressed') !== 'true'
  try {
    surf ??= createSurf()
    await (enabled ? surf.resume() : surf.suspend())
    sound.setAttribute('aria-pressed', enabled)
    sound.querySelector('span').textContent = enabled ? '开' : '关'
  } catch {
    sound.textContent = '海浪声不可用'
    sound.disabled = true
  }
}

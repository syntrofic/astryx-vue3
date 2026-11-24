const popups = [...document.querySelectorAll('details.popup')]
const radios = document.querySelectorAll('input[name="appearance"]')
for (const radio of radios) {
  radio.checked = radio.value === document.documentElement.dataset.syTheme
  radio.addEventListener('change', () => {
    document.documentElement.dataset.syTheme = radio.value
    try { localStorage.setItem('syntrofic-appearance', radio.value) } catch {}
  })
}

for (const link of document.querySelectorAll('.nav-list a')) {
  if (link.origin === location.origin && link.pathname === location.pathname && link.search === location.search) {
    link.setAttribute('aria-current', 'page')
  }
}

document.addEventListener('click', event => {
  for (const popup of popups) if (popup.open && !popup.contains(event.target)) popup.open = false
})
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return
  const open = document.activeElement.closest('details[open]') || popups.findLast(popup => popup.open)
  if (open) {
    open.open = false
    open.querySelector(':scope > summary')?.focus()
  }
})

// 一张封面被移走时，保留卡片尺寸并显示底层的占位图标。
for (const image of document.querySelectorAll('.card-media img, .photo img, .row-cover, .product-thumb img, .journal-cover, .resource-cover')) {
  const fallback = () => {
    if (image.closest('.photo')) image.closest('.photo').hidden = true
    else image.hidden = true
  }
  image.addEventListener('error', fallback, { once: true })
  if (image.complete && image.naturalWidth === 0) fallback()
}

const contents = document.querySelector('.contents')
const headings = [...document.querySelectorAll('.reading-layout .prose h2')].filter(heading => heading.textContent.trim())
if (contents && headings.length > 1) {
  const list = contents.querySelector('ol')
  const links = headings.map((heading, index) => {
    if (!heading.id) {
      let id = 'section-' + (index + 1)
      while (document.getElementById(id)) id += '-'
      heading.id = id
    }
    const link = document.createElement('a')
    link.href = '#' + encodeURIComponent(heading.id)
    link.textContent = heading.textContent.trim()
    const item = document.createElement('li')
    item.append(link)
    list.append(item)
    return link
  })
  contents.hidden = false
  const masthead = document.querySelector('.masthead')
  let active = -1
  let scheduled = false
  const updateContents = () => {
    scheduled = false
    const top = (masthead?.offsetHeight || 0) + 24
    let current = 0
    for (let i = 1; i < headings.length && headings[i].getBoundingClientRect().top <= top; i++) current = i
    if (current === active) return
    links[active]?.removeAttribute('aria-current')
    links[current].setAttribute('aria-current', 'location')
    active = current
  }
  const schedule = () => {
    if (scheduled) return
    scheduled = true
    requestAnimationFrame(updateContents)
  }
  window.addEventListener('scroll', schedule, { passive: true })
  window.addEventListener('resize', schedule)
  updateContents()
}

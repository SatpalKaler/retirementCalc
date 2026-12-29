/**
 * Draws the projection as a shareable JPEG on a canvas.
 *
 * Drawing from the numbers (not screenshotting the DOM) means the image never
 * catches the count-up animation mid-way, and it needs no html2canvas-style
 * font embedding. The card height follows its content.
 */

const WIDTH = 1080
const PADDING = 80
const CONTENT_WIDTH = WIDTH - PADDING * 2
const FONT = 'Roboto, Arial, Helvetica, sans-serif'

const PALETTES = {
  dark: {
    bg: '#0E1116',
    surface: '#161B22',
    border: 'rgba(255,255,255,0.08)',
    text: '#F0F3F6',
    muted: '#9AA4AF',
    accent: '#4DB6AC',
    good: '#66BB6A',
    warn: '#FFA726',
    bad: '#EF5350',
  },
  light: {
    bg: '#F4F6F8',
    surface: '#FFFFFF',
    border: 'rgba(0,0,0,0.08)',
    text: '#14181F',
    muted: '#5B6670',
    accent: '#00897B',
    good: '#2E7D32',
    warn: '#EF6C00',
    bad: '#C62828',
  },
}

const font = (weight, px) => `${weight} ${px}px ${FONT}`

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

/** Largest font size (<= maxPx, >= minPx) at which text fits maxWidth. */
function fitFont(ctx, text, maxWidth, maxPx, minPx, weight) {
  let px = maxPx
  ctx.font = font(weight, px)
  while (px > minPx && ctx.measureText(text).width > maxWidth) {
    px -= 2
    ctx.font = font(weight, px)
  }
  return px
}

/** Splits text into lines that fit maxWidth at the context's current font. */
function wrap(ctx, text, maxWidth) {
  const words = text.split(/\s+/)
  const lines = []
  let line = ''
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word
    if (ctx.measureText(candidate).width <= maxWidth) {
      line = candidate
    } else {
      if (line) lines.push(line)
      line = word
    }
  }
  if (line) lines.push(line)
  return lines
}

/**
 * Lays out and paints the card. Returns the final cursor y, which is the card height.
 * `card` is built by the page from its computed values (see buildCard in the page).
 */
function paint(ctx, card) {
  const c = PALETTES[card.theme] ?? PALETTES.dark
  let y = PADDING

  const panel = (top, height) => {
    ctx.fillStyle = c.surface
    roundRect(ctx, PADDING, top, CONTENT_WIDTH, height, 36)
    ctx.fill()
    ctx.strokeStyle = c.border
    ctx.lineWidth = 2
    ctx.stroke()
  }

  // Header
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = c.accent
  ctx.font = font(700, 26)
  ctx.fillText('RETIREMENT CALCULATOR', PADDING, y + 26)
  y += 26 + 26

  ctx.fillStyle = c.text
  ctx.font = font(700, 58)
  ctx.fillText('Your retirement projection', PADDING, y + 58)
  y += 58 + 16

  ctx.fillStyle = c.muted
  ctx.font = font(400, 32)
  ctx.fillText(card.subtitle, PADDING, y + 32)
  y += 32 + 40

  // Hero: inflation-adjusted net worth
  const heroTop = y
  const heroH = 340
  panel(heroTop, heroH)
  const innerX = PADDING + 48
  const innerW = CONTENT_WIDTH - 96

  ctx.fillStyle = c.muted
  ctx.font = font(700, 24)
  ctx.fillText('INFLATION-ADJUSTED NET WORTH (TODAY\u2019S MONEY)', innerX, heroTop + 62)

  const heroValue = card.values.realNetWorth
  const heroPx = fitFont(ctx, heroValue, innerW, 124, 56, 700)
  ctx.fillStyle = c.accent
  ctx.font = font(700, heroPx)
  ctx.fillText(heroValue, innerX, heroTop + 62 + 24 + heroPx)

  ctx.fillStyle = c.text
  ctx.font = font(400, 30)
  ctx.fillText(`Nominal net worth ${card.values.netWorth}`, innerX, heroTop + heroH - 84)

  ctx.fillStyle = c.muted
  ctx.font = font(400, 26)
  ctx.fillText(card.heroNote, innerX, heroTop + heroH - 40)
  y = heroTop + heroH + 32

  // Breakdown tiles
  const tileGap = 32
  const tileW = (CONTENT_WIDTH - tileGap) / 2
  const tileH = 196
  const tiles = [
    { label: 'Retirement account', real: card.values.realAccount, nominal: card.values.account },
    { label: 'Investments', real: card.values.realInvestments, nominal: card.values.investments },
  ]
  tiles.forEach((tile, i) => {
    const x = PADDING + i * (tileW + tileGap)
    ctx.fillStyle = c.surface
    roundRect(ctx, x, y, tileW, tileH, 30)
    ctx.fill()
    ctx.strokeStyle = c.border
    ctx.lineWidth = 2
    ctx.stroke()

    const tx = x + 36
    const tw = tileW - 72
    ctx.fillStyle = c.muted
    ctx.font = font(400, 26)
    ctx.fillText(tile.label, tx, y + 56)

    const px = fitFont(ctx, tile.real, tw, 48, 30, 700)
    ctx.fillStyle = c.text
    ctx.font = font(700, px)
    ctx.fillText(tile.real, tx, y + 56 + 18 + px)

    ctx.fillStyle = c.muted
    ctx.font = font(400, 24)
    ctx.fillText(`Nominal ${tile.nominal}`, tx, y + tileH - 26)
  })
  y += tileH + 32

  // Passive income
  const pTop = y
  const pInnerW = CONTENT_WIDTH - 96
  const pMessageLines = (() => {
    ctx.font = font(400, 28)
    return wrap(ctx, card.passive.message, pInnerW)
  })()
  const extraLines = (() => {
    ctx.font = font(400, 26)
    return (card.passive.extra ?? []).flatMap((text) => wrap(ctx, text, pInnerW))
  })()
  // Offsets: title 62, monthly value ~150, longevity 208, extra lines in 34px steps from 242,
  // then the message in 40px steps.
  const pH = 234 + extraLines.length * 34 + pMessageLines.length * 40 + 44
  panel(pTop, pH)

  ctx.fillStyle = c.muted
  ctx.font = font(700, 24)
  ctx.fillText(card.passive.title, innerX, pTop + 62)

  const monthlyPx = fitFont(ctx, card.passive.monthlyValue, pInnerW, 64, 40, 700)
  ctx.fillStyle = c.text
  ctx.font = font(700, monthlyPx)
  ctx.fillText(card.passive.monthlyValue, innerX, pTop + 62 + 24 + monthlyPx)

  let by = pTop + 62 + 24 + monthlyPx + 58
  ctx.fillStyle = card.passive.statusColor === 'good' ? c.good
    : card.passive.statusColor === 'warn' ? c.warn
      : card.passive.statusColor === 'bad' ? c.bad
        : c.text
  ctx.font = font(700, 30)
  ctx.fillText(card.passive.longevity, innerX, by)

  ctx.fillStyle = c.muted
  ctx.font = font(400, 26)
  for (const line of extraLines) {
    by += 34
    ctx.fillText(line, innerX, by)
  }
  by += 26

  ctx.fillStyle = c.muted
  ctx.font = font(400, 28)
  for (const line of pMessageLines) {
    by += 40
    ctx.fillText(line, innerX, by)
  }
  y = pTop + pH + 40

  // Footer
  ctx.fillStyle = c.muted
  ctx.font = font(400, 24)
  const footerLines = wrap(
    ctx,
    'Estimate only, not financial advice. Assumes 5% a year on the retirement account, 10% a year on investments, 3% inflation and monthly compounding. Passive income uses the rate shown above.',
    CONTENT_WIDTH,
  )
  for (const line of footerLines) {
    ctx.fillText(line, PADDING, y)
    y += 34
  }
  y += 14
  ctx.fillStyle = c.accent
  ctx.font = font(700, 26)
  ctx.fillText(card.footerLine, PADDING, y)
  y += 26

  return y + PADDING
}

async function ensureFonts() {
  if (!document.fonts?.load) return
  try {
    await Promise.all([
      document.fonts.load(font(400, 28)),
      document.fonts.load(font(700, 48)),
    ])
  } catch {
    // Fall back to the system sans-serif; the image is still correct.
  }
}

/** Renders the card to a JPEG Blob. `card` is built by the page. */
export async function renderProjectionJpeg(card) {
  await ensureFonts()

  // Pass 1 measures the content height on a throwaway canvas.
  const probe = document.createElement('canvas')
  probe.width = WIDTH
  probe.height = 10
  const height = paint(probe.getContext('2d'), card)

  // Pass 2 draws at the real size. JPEG has no alpha, so fill the background first.
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = Math.ceil(height)
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = (PALETTES[card.theme] ?? PALETTES.dark).bg
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  paint(ctx, card)

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Could not encode the JPEG'))),
      'image/jpeg',
      0.92,
    )
  })
}

/** Triggers a browser download of the blob. */
export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

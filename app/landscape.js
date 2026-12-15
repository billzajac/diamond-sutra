// A reproducible landscape. Each ridge is built up from successive ink lines.
export function landscape() {
  const canvas = document.createElement('canvas')
  canvas.width = 2200
  canvas.height = 900
  canvas.setAttribute('aria-hidden', 'true')
  const c = canvas.getContext('2d')
  // The cover is decoration: without a 2D context the book still opens.
  if (!c) return canvas
  c.scale(2, 2)
  let seed = 292
  function rand() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const tau = Math.PI * 2
  function disc(x, y, r, color, fill = true) {
    c.beginPath()
    c.arc(x, y, r, 0, tau)
    if (fill) {
      c.fillStyle = color
      c.fill()
    } else {
      c.strokeStyle = color
      c.stroke()
    }
  }
  const sky = c.createLinearGradient(0, 0, 0, 390)
  sky.addColorStop(0, '#0d2a32')
  sky.addColorStop(0.7, '#35716a')
  sky.addColorStop(1, '#102c32')
  c.fillStyle = sky
  c.fillRect(0, 0, 1100, 450)
  for (let i = 0; i < 410; i++) disc(1100 * rand(), 280 * rand(), 0.25 + rand() ** 5, '#ffe9b4aa')
  c.lineWidth = 0.65
  for (let i of [77, 84, 110, 162, 226, 305]) disc(805, 165, i, '#e6ca8266', false)
  for (let i = 0; i < 160; i++) {
    let a = (i * tau) / 160
    disc(805 + Math.cos(a) * 102, 165 + Math.sin(a) * 102, i % 10 ? 0.65 : 1.6, '#e8ca86')
  }
  disc(805, 165, 66, '#f6d596')
  for (let i = 0; i < 8000; i++) {
    let x = rand() * 132 - 66,
      y = rand() * 132 - 66
    if (x * x + y * y < 4300) disc(805 + x, 165 + y, rand(), '#a068301f')
  }
  const levels = ['#639080', '#40756b', '#2a5857', '#173e42', '#0f3036']
  levels.forEach((color, k) => {
    let points = [],
      noise = 0
    for (let x = 0; x <= 1100; x++) {
      noise = noise * 0.975 + (rand() - 0.5) * 4
      let y =
        228 +
        23 * k -
        Math.abs(800 - x) * 0.19 +
        noise +
        21 * Math.sin(x / 57 + k * 1.5) +
        9 * Math.sin(x / 23 + k) +
        3 * Math.cos(x / 6)
      points.push(Math.min(318, y))
    }
    c.beginPath()
    c.moveTo(0, 322)
    points.forEach((y, x) => c.lineTo(x, y))
    c.lineTo(1100, 322)
    c.fillStyle = color
    c.fill()
    c.save()
    c.clip()
    c.strokeStyle = '#fdd88a50'
    for (let j = 0; j < 60; j++) {
      c.beginPath()
      for (let x = 0; x < 1100; x += 2)
        c.lineTo(x, points[Math.min(1100, x + j)] + j * 2 + Math.sin(x / 30) * j * 0.3)
      c.stroke()
    }
    c.restore()
  })
  c.fillStyle = '#153e42'
  c.fillRect(0, 321, 1100, 129)
  for (let j = 0; j < 1900; j++) {
    let x = rand() * 1100,
      y = 321 + rand() * 129
    c.fillStyle = Math.abs(x - 805) < rand() * 65 ? '#f5d292bb' : '#8db5a544'
    c.fillRect(x, y, rand() * 32, rand() * 1.3)
  }
  // A small boat, its mast and the reflection.
  c.fillStyle = '#091e26'
  const shape = (poly) => {
    c.beginPath()
    for (const [x, y] of poly) c.lineTo(x, y)
    c.fill()
  }
  shape([
    [881, 355],
    [925, 355],
    [933, 350],
    [923, 359],
    [889, 359],
  ])
  c.fillRect(906, 311, 1.3, 45)
  c.fillStyle = '#f1d198'
  shape([
    [904, 314],
    [904, 350],
    [883, 350],
  ])
  shape([
    [909, 322],
    [909, 349],
    [921, 349],
  ])
  for (let i = 0; i < 11; i++) c.fillRect(893 + rand() * 23, 361 + i * 2, rand() * 10, 0.7)
  return canvas
}

// Small illustrations for the history and the bows.
const drawings = {
  phone:
    'M-17-36H17A6 6 0 0 1 23-30V30A6 6 0 0 1 17 36H-17A6 6 0 0 1-23 30V-30A6 6 0 0 1-17-36M-6-31H6M-11 6Q-12-3-3-3Q0-11 8-7Q16-7 14 1Q20 4 14 9H-9Q-15 9-11 6M-60 32H-30M30 32H60',
  scroll:
    'M-60-30H55V30H-60Q-74 23-60 16V-30Q-74-22-60-16H55M-60 16H55Q69 23 55 30M-42-7V8M-31-7V4M-20-7V7M-9-7V5M2-7V9M13-7V4M24-7V8M35-7V5',
  sound:
    'M-7-8Q-24 0-7 8M7-8Q24 0 7 8M-22-16Q-52 0-22 16M22-16Q52 0 22 16M-36-24Q-80 0-36 24M36-24Q80 0 36 24M-51-32Q-108 0-51 32M51-32Q108 0 51 32',
  bowl: 'M-57-8Q0-26 57-8Q0 9-57-8Q-46 30 0 30Q46 30 57-8M-21 27V33H21V27M-16-22q-9-6 1-15M0-22q-9-6 1-15M16-22q-9-6 1-15',
  mountain:
    'M-110 29L-53-14L-30 0L5-34L47 7L66-6L109 29ZM-60 29L-30 0M24 29L47 7M-11-18L0-13L7-20L16-12L21-18M-85 35H94',
  mirror:
    'M0-34A29 29 0 1 1-.01-34M0-29A24 24 0 1 1-.01-29M-10 23L-16 31H16L10 23M-29 35H29M-12-3L2-17M-8 4L9-13M-1 6L6-1',
  tree: 'M-70 32Q0 25 70 32M-11 28Q-2 17-4 1Q-45 16-38-7Q-51-21-20-22Q0-44 20-22Q51-21 38-7Q45 16 4 1Q2 17 11 28M0 18V-16M0 5L-19-10M0-2L15-14',
  sun: 'M-94 4H94M-35 4A35 35 0 0 1 35 4M-69 10H40M-22 16H75M-50 22H18M-13 28H34M-26 34H4',
  light:
    'M-34 33H34M-18 33V-3Q0 2 18-3V33M0-3V-12C-20-17 1-29 0-37C4-29 18-14 0-12M-32-19H-60M32-19H60M-28-27L-44-34M28-27L44-34',
}
export function plate(type, n, name) {
  const motif =
    name ||
    (type === 'history'
      ? [
          'scroll',
          'sound',
          'scroll',
          'bowl',
          'scroll',
          'tree',
          'light',
          'mirror',
          'mountain',
          'scroll',
          'mountain',
          'sun',
        ]
      : ['tree', 'light', 'sun', 'bowl', 'sound', 'mirror'])[n - 1]
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  svg.setAttribute('viewBox', '-180 -45 360 90')
  svg.setAttribute('aria-hidden', 'true')
  const path = document.createElementNS(ns, 'path')
  path.setAttribute('d', drawings[motif])
  svg.append(path)
  return svg
}

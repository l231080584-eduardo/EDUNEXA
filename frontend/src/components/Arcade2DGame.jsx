import { useCallback, useEffect, useRef, useState } from 'react'
import { pickNoniLine, rememberNoniContext } from '../lib/noni'
import { playArcadeCallout, playDamage, playExplosion, playNavigate, playReload } from '../lib/audio'
import { getArcadeMuted, playArcadeSfx, playHeroWeaponSfx, startArcadeMusic, stopArcadeMusic, subscribeArcadeMute, toggleArcadeMuted } from '../lib/arcadeAudio'
import { random, randomChoice } from '../lib/random'
import { GEM_CATEGORIES, HERO_SPRITES } from '../data/careers'
import { ENEMY_SPRITE_SETS } from '../data/enemySprites'
import { VOCATIONAL_SCENARIOS } from '../data/vocationalScenarios'
import { prepareArcadeSprite, prepareArcadeSpriteStrip } from '../lib/spriteProcessor'
import { speakAsHero, speakAsMoros, speakAsNoni } from '../lib/voiceEngine'
import { createMetalSlugRig, PLAYER_STATE, stepMetalSlugRig } from '../lib/metalSlugRig'
import RotatePhonePrompt, { usePortraitPhone } from './RotatePhonePrompt'

const WIDTH = 960
const HEIGHT = 540
const FLOOR = 470
const HERO_WIDTH = 68
const HERO_HEIGHT = 136
const BOSS_HEIGHT = Math.round(HERO_HEIGHT * 1.34)
const MISSION_SECONDS = 90
const MAGAZINE_SIZE = 30
const CATEGORIES = ['tech', 'industry', 'construction', 'energy', 'business', 'life']
const CATEGORY_SHORT = { tech: 'TECNOLOGÍA', industry: 'INDUSTRIA', construction: 'OBRA', energy: 'ENERGÍA', business: 'NEGOCIOS', life: 'VIDA' }
const ENEMY_ARCHETYPES = [
  { type: 'forja', category: 'industry', name: 'CENTINELA DE FORJA', color: '#ff984d', speed: 31, hp: 4, openingDelay: 1750, windup: 1120, cooldown: 3000, attackName: 'BARRIDO DE ENGRANE' },
  { type: 'hacker', category: 'tech', name: 'VIRUS DE RED', color: '#8af16d', speed: 36, hp: 4, openingDelay: 1650, windup: 1080, cooldown: 2950, attackName: 'PULSO LOCALIZADOR' },
  { type: 'construccion', category: 'construction', name: 'GUARDIÁN DE OBRA', color: '#ffc05c', speed: 25, hp: 5, openingDelay: 1550, windup: 1120, cooldown: 2900, attackName: 'FALLA DEL TERRENO' },
  { type: 'energia', category: 'energy', name: 'NÚCLEO DE ENERGÍA', color: '#52c9ff', speed: 29, hp: 5, openingDelay: 1450, windup: 1080, cooldown: 2850, attackName: 'DESCARGA EN CADENA' },
  { type: 'logistica', category: 'business', name: 'CARGUERO LOGÍSTICO', color: '#ffc15e', speed: 23, hp: 6, openingDelay: 1350, windup: 1040, cooldown: 2800, attackName: 'CARGA PERDIDA' },
  { type: 'biologia', category: 'life', name: 'BIOTANQUE', color: '#72e786', speed: 28, hp: 6, openingDelay: 1250, windup: 1020, cooldown: 2750, attackName: 'NUBE DE REACTIVO' },
]
const ENEMY_ARCHETYPE_BY_TYPE = Object.fromEntries(ENEMY_ARCHETYPES.map((enemy) => [enemy.type, enemy]))
const LEVEL_COUNT = ENEMY_ARCHETYPES.length + 1
function pingPongFrameSequence(frameCount) {
  const forward = Array.from({ length: Math.max(1, frameCount) }, (_, index) => index)
  return frameCount > 2 ? [...forward, ...forward.slice(1, -1).reverse()] : forward
}
function frameFromMotionPose(pose, walkStrip, attackStrip, progress) {
  const strip = pose?.track === 'walk' ? walkStrip : attackStrip
  if (!strip?.frames?.length) return null
  const sequence = (pose?.frames || [0]).filter((index) => index >= 0 && index < strip.frames.length)
  if (!sequence.length) return null
  const normalizedProgress = Math.max(0, Math.min(.99999, progress))
  const frameIndex = Math.min(sequence.length - 1, Math.floor(normalizedProgress * sequence.length))
  return strip.frames[sequence[frameIndex]] || null
}
const ARCADE_PALETTE_FALLBACK = Object.freeze({ background: '#081A2B', secondary: '#DCE8F1', accent: '#FFB52E', moros: '#F23950' })
function readArcadePalette() {
  if (typeof document === 'undefined') return ARCADE_PALETTE_FALLBACK
  const theme = getComputedStyle(document.documentElement)
  return {
    background: theme.getPropertyValue('--palette-background').trim() || ARCADE_PALETTE_FALLBACK.background,
    secondary: theme.getPropertyValue('--palette-secondary').trim() || ARCADE_PALETTE_FALLBACK.secondary,
    accent: theme.getPropertyValue('--palette-accent').trim() || ARCADE_PALETTE_FALLBACK.accent,
    moros: theme.getPropertyValue('--palette-moros').trim() || ARCADE_PALETTE_FALLBACK.moros,
  }
}
const PASSIONS = {
  tech: ['Sistemas', 'Inteligencia artificial', 'Ciencia de Datos'], industry: ['Robótica', 'Mecatrónica', 'Procesos industriales'],
  construction: ['Arquitectura', 'Diseño Industrial', 'Infraestructura'], energy: ['Energías renovables', 'Electrónica', 'Sustentabilidad'],
  business: ['Logística', 'Gestión de proyectos', 'Emprendimiento'], life: ['Bioquímica', 'Biomédica', 'Biología'],
}
const HERO = { id: 'tech', name: 'La Guardiana del Código', area: 'Tecnología', color: '#55e8ff', icon: '⌘', sprite: HERO_SPRITES.tech }
const HERO_RUN_SPRITES = {
  tech: '/assets/heroe-tecnologia-run-strip.webp', industry: '/assets/heroe-industria-run-strip.webp',
  construction: '/assets/heroe-construccion-run-strip.webp', energy: '/assets/heroe-energia-run-strip.webp',
  business: '/assets/heroe-negocios-run-strip.webp', life: '/assets/heroe-vida-run-strip.webp',
}
const HERO_ATTACK_SPRITES = {
  tech: '/assets/heroe-tecnologia-attack-strip.webp', industry: '/assets/heroe-industria-attack-strip.webp',
  construction: '/assets/heroe-construccion-attack-strip.webp', energy: '/assets/heroe-energia-attack-strip.webp',
  business: '/assets/heroe-negocios-attack-strip.webp', life: '/assets/heroe-vida-attack-strip.webp',
}
const BOSSES = Object.fromEntries(CATEGORIES.map((category) => [category, 'MOROS · EL DEVORADOR DE FUTUROS']))
const MOROS_DIALOGUES = {
  appear: ['El campus ya está bajo mi dominio. Tu duda me abrió la puerta.', 'No necesitas elegir. Yo decidiré por ti… si me dejas.', 'Mira cómo se apagan tus opciones. ¿Aún crees que puedes cambiar el final?'],
  strike: ['Ese golpe apenas rozó mi dominio. Sigue intentando.', 'Puedes derribar una sombra; la duda sigue aquí.', 'Cada segundo que dudas fortalece mi control.', 'Tu camino no termina mientras sigas avanzando. Qué terquedad.'],
  attack: ['Elige: esquivar o rendirte. No puedes hacer ambas cosas.', 'Mi siguiente golpe cerrará otra salida.', 'Voy a cubrir el campus con mis sombras. Detenme si puedes.'],
  dash: ['No hay atajos fuera de mi dominio.', 'Corre. La duda siempre alcanza a quien deja de avanzar.', 'Te cerraré el paso. Encuentra otro camino.'],
  dodge: ['Esquivaste. Entonces todavía puedes decidir.', 'Un paso a tiempo cambia todo. No lo olvides.', 'Abriste una salida. Aprovéchala mientras dure.'],
  defeated: ['Mi dominio cae… pero la decisión sigue siendo tuya.', 'No puedo elegir por ti. Ahora explora tus opciones.', 'Esta vez avanzaste. Que tu siguiente elección también sea tuya.'],
}

function giveMorosLine(game, event, now = performance.now(), force = false) {
  if (!force && now - game.lastMorosTauntAt < 5200) return false
  game.morosLine = randomChoice(MOROS_DIALOGUES[event])
  game.morosLineUntil = now + 4300
  game.lastMorosTauntAt = now
  speakAsMoros(game.morosLine)
  return true
}

function canvasOf(width, height, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  draw(context, width, height)
  return canvas
}

function drawCover(context, image, width, height) {
  const sourceWidth = image.naturalWidth || image.width
  const sourceHeight = image.naturalHeight || image.height
  const sourceAspect = sourceWidth / sourceHeight
  const targetAspect = width / height
  if (sourceAspect > targetAspect) {
    const cropWidth = sourceHeight * targetAspect
    context.drawImage(image, (sourceWidth - cropWidth) / 2, 0, cropWidth, sourceHeight, 0, 0, width, height)
  } else {
    const cropHeight = sourceWidth / targetAspect
    context.drawImage(image, 0, (sourceHeight - cropHeight) / 2, sourceWidth, cropHeight, 0, 0, width, height)
  }
}

function makeArt(hero = HERO) {
  const skies = [
    ['#63c7ff', '#b8edff', '#fbe4af', '#fff1a6'],
    ['#fa9b70', '#f8bf8c', '#efc98f', '#ffe3a0'],
    ['#100912', '#37111f', '#21121c', '#b72d3c'],
  ].map(([top, middle, horizon, sun]) => canvasOf(WIDTH, HEIGHT, (ctx) => {
    const sky = ctx.createLinearGradient(0, 0, 0, FLOOR)
    sky.addColorStop(0, top); sky.addColorStop(.64, middle); sky.addColorStop(1, horizon)
    ctx.fillStyle = sky; ctx.fillRect(0, 0, WIDTH, FLOOR)
    ctx.fillStyle = sun; ctx.beginPath(); ctx.arc(760, 105, 43, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,.56)'
    for (const [x, y, s] of [[130, 92, 1], [390, 135, .7], [820, 220, .6]]) {
      ctx.beginPath(); ctx.ellipse(x, y, 44 * s, 13 * s, 0, 0, Math.PI * 2); ctx.ellipse(x + 28 * s, y - 8 * s, 28 * s, 18 * s, 0, 0, Math.PI * 2); ctx.ellipse(x - 25 * s, y - 6 * s, 24 * s, 16 * s, 0, 0, Math.PI * 2); ctx.fill()
    }
    ctx.fillStyle = '#6a8a88'; ctx.fillRect(0, FLOOR - 8, WIDTH, 10)
    const domain = top === '#100912'
    ctx.fillStyle = domain ? '#17131b' : '#797b78'; ctx.fillRect(0, FLOOR, WIDTH, HEIGHT - FLOOR)
    ctx.fillStyle = domain ? '#bc3447' : '#b6b3a5'; ctx.fillRect(0, FLOOR, WIDTH, 7)
    ctx.fillStyle = domain ? '#47202c' : '#d0c3a0'; for (let x = 20; x < WIDTH; x += 120) ctx.fillRect(x, FLOOR + 42, 57, 5)
  }))

  const campusBackground = canvasOf(WIDTH, HEIGHT, (ctx) => {
    const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT)
    sky.addColorStop(0, '#342a52'); sky.addColorStop(.58, '#e77762'); sky.addColorStop(1, '#34202b')
    ctx.fillStyle = sky; ctx.fillRect(0, 0, WIDTH, HEIGHT)
  })
  const campusImage = new Image()
  campusImage.decoding = 'async'
  const campusFallbackTimeout = window.setTimeout(() => campusImage.onerror?.(), 4000)
  campusImage.onload = () => {
    window.clearTimeout(campusFallbackTimeout)
    const context = campusBackground.getContext('2d')
    context.imageSmoothingEnabled = true
    context.clearRect(0, 0, WIDTH, HEIGHT)
    drawCover(context, campusImage, WIDTH, HEIGHT)
  }
  campusImage.onerror = () => {
    window.clearTimeout(campusFallbackTimeout)
    const context = campusBackground.getContext('2d')
    context.clearRect(0, 0, WIDTH, HEIGHT)
    context.drawImage(far, 0, 0, WIDTH, HEIGHT)
    context.drawImage(mid, 0, 0, WIDTH, HEIGHT)
    context.drawImage(near, 0, 0, WIDTH, HEIGHT)
  }
  // Use the compressed panorama in gameplay so phones can finish decoding it quickly.
  campusImage.src = '/assets/edunexa-campus-diurna-panorama.webp'
  const domainBackground = canvasOf(WIDTH, HEIGHT, (ctx) => {
    const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT)
    sky.addColorStop(0, '#100914'); sky.addColorStop(.7, '#30101e'); sky.addColorStop(1, '#1a1018')
    ctx.fillStyle = sky; ctx.fillRect(0, 0, WIDTH, HEIGHT)
  })
  const domainImage = new Image()
  domainImage.decoding = 'async'
  const domainFallbackTimeout = window.setTimeout(() => domainImage.onerror?.(), 4000)
  domainImage.onload = () => {
    window.clearTimeout(domainFallbackTimeout)
    const context = domainBackground.getContext('2d')
    context.imageSmoothingEnabled = true
    context.clearRect(0, 0, WIDTH, HEIGHT)
    drawCover(context, domainImage, WIDTH, HEIGHT)
  }
  domainImage.onerror = () => {
    window.clearTimeout(domainFallbackTimeout)
    const context = domainBackground.getContext('2d')
    context.clearRect(0, 0, WIDTH, HEIGHT)
    context.drawImage(domain, 0, 0, WIDTH, HEIGHT)
  }
  domainImage.src = '/assets/edunexa-campus-moros-panorama.webp'
  const campusNpcs = [
    { role: 'studentJog', x: -105, start: 0, direction: 1, speed: 124, y: 405, height: 80, stepRate: 10.5, phase: 0, stripKey: 'npcBoy', src: '/assets/npc-estudiante-hombre.webp', strip: '/assets/npc-estudiante-hombre-run-strip.png' },
    { role: 'studentBrisk', x: WIDTH + 105, start: .35, direction: -1, speed: 132, y: 405, height: 80, stepRate: 10, phase: 1.7, stripKey: 'npcGirl', src: '/assets/npc-estudiante-mujer.webp', strip: '/assets/npc-estudiante-mujer-run-strip.png' },
    { role: 'teacherPatrol', x: -115, start: 1.2, direction: 1, speed: 148, y: 410, height: 88, stepRate: 6.2, phase: 2.8, stripKey: 'npcTeacher', src: '/assets/npc-maestro.webp', strip: '/assets/npc-maestro-run-strip.png' },
  ].map((npc) => {
    const image = new Image()
    image.decoding = 'async'
    image.src = npc.src
    const character = { ...npc, image }
    return character
  })

  const far = canvasOf(1920, HEIGHT, (ctx) => {
    ctx.fillStyle = '#739d9b'; ctx.beginPath(); ctx.moveTo(0, 370); ctx.lineTo(170, 305); ctx.lineTo(315, 354); ctx.lineTo(460, 277); ctx.lineTo(640, 365); ctx.lineTo(770, 318); ctx.lineTo(980, 372); ctx.lineTo(1145, 300); ctx.lineTo(1300, 365); ctx.lineTo(1455, 288); ctx.lineTo(1620, 359); ctx.lineTo(1780, 320); ctx.lineTo(1920, 368); ctx.lineTo(1920, 470); ctx.lineTo(0, 470); ctx.closePath(); ctx.fill()
    ctx.fillStyle = '#456d64'; ctx.beginPath(); ctx.moveTo(160, 350); ctx.lineTo(315, 354); ctx.lineTo(460, 277); ctx.lineTo(640, 365); ctx.lineTo(770, 318); ctx.lineTo(980, 372); ctx.closePath(); ctx.fill()
    ctx.fillStyle = '#fff4d9'; ctx.font = 'bold 12px system-ui'; ctx.fillText('CERRO DE LA ESTRELLA', 367, 337)
    for (const x of [1020, 1590]) {
      ctx.fillStyle = '#d9e9db'; ctx.fillRect(x, 305, 104, 72); ctx.fillStyle = '#236b62'; ctx.fillRect(x + 8, 318, 88, 52); ctx.fillStyle = '#fff5d6'; ctx.font = 'bold 11px system-ui'; ctx.fillText('TecNM', x + 28, 340); ctx.font = 'bold 7px system-ui'; ctx.fillText('IZTAPALAPA', x + 22, 354)
    }
    ctx.fillStyle = '#6d9884'; ctx.fillRect(0, 402, 1920, 68)
    // Add distant rooftops, antennas and smoke silhouettes to give the parallax a lived-in city skyline.
    ctx.fillStyle = '#426e70'
    for (const [x, y, w, h] of [[80, 365, 96, 38], [260, 348, 78, 54], [710, 356, 130, 46], [880, 341, 88, 61], [1320, 354, 116, 48], [1685, 346, 102, 58]]) {
      ctx.fillRect(x, y, w, h); ctx.fillRect(x + 10, y - 9, w - 20, 10)
      ctx.fillStyle = '#34585e'
      for (let wx = x + 11; wx < x + w - 8; wx += 21) for (let wy = y + 9; wy < y + h - 4; wy += 17) ctx.fillRect(wx, wy, 6, 8)
      ctx.fillStyle = '#426e70'
    }
    ctx.fillStyle = '#314d59'
    for (const [x, y, h] of [[210, 333, 28], [640, 340, 34], [1110, 328, 39], [1500, 336, 30], [1820, 330, 42]]) { ctx.fillRect(x, y - h, 5, h); ctx.fillRect(x - 6, y - h, 17, 4) }
  })

  const mid = canvasOf(1920, HEIGHT, (ctx) => {
    for (const [x, w, h, color] of [[35, 104, 128, '#b27664'], [170, 78, 96, '#d29a68'], [296, 125, 164, '#ca7962'], [466, 93, 119, '#e0ad72'], [610, 118, 154, '#b96659'], [780, 84, 111, '#d39a69'], [935, 116, 151, '#bd7869'], [1097, 91, 113, '#d8a273'], [1240, 136, 172, '#c1705e'], [1420, 100, 126, '#dcab73'], [1570, 119, 163, '#b9685b'], [1738, 125, 120, '#d5996d']]) {
      ctx.fillStyle = color; ctx.fillRect(x, FLOOR - h, w, h); ctx.fillStyle = 'rgba(255,232,185,.7)'
      for (let wy = FLOOR - h + 18; wy < FLOOR - 12; wy += 25) for (let wx = x + 13; wx < x + w - 9; wx += 25) ctx.fillRect(wx, wy, 9, 12)
    }
    // Neon campus relay, integrated into the city rather than a flat storefront.
    ctx.fillStyle = '#172a37'; ctx.fillRect(520, 337, 118, 87); ctx.fillStyle = '#203c49'; ctx.fillRect(527, 345, 104, 73)
    ctx.fillStyle = '#46e9ed'; for (let wy = 355; wy < 405; wy += 18) for (let wx = 537; wx < 623; wx += 22) ctx.fillRect(wx, wy, 9, 8)
    ctx.fillStyle = '#311324'; ctx.fillRect(526, 325, 106, 17); ctx.fillStyle = '#ff5571'; ctx.font = 'bold 11px monospace'; ctx.fillText('NEXO-01', 548, 338)
    ctx.fillStyle = '#6f3b78'; ctx.fillRect(700, 367, 8, 54); ctx.fillStyle = '#5c8a63'
    for (const [x, y, r] of [[680, 355, 25], [709, 344, 31], [738, 358, 25]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill() }
    ctx.fillStyle = '#d79bd8'; for (const [x, y] of [[675, 345], [700, 326], [727, 345], [715, 362]]) { ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill() }
    // Layered street-level detail: rooftop tanks, cables, signs, vents and broken masonry.
    ctx.strokeStyle = '#463d3b'; ctx.lineWidth = 4
    ctx.beginPath(); ctx.moveTo(0, 331); ctx.lineTo(290, 336); ctx.lineTo(520, 327); ctx.lineTo(810, 333); ctx.lineTo(1100, 326); ctx.lineTo(1430, 334); ctx.lineTo(1920, 329); ctx.stroke()
    for (const [x, y] of [[154, 336], [430, 329], [864, 334], [1180, 328], [1640, 333]]) { ctx.fillStyle = '#39353a'; ctx.fillRect(x, y, 4, 98); ctx.fillRect(x - 9, y + 18, 22, 8) }
    for (const [x, y] of [[92, 383], [364, 388], [918, 382], [1154, 385], [1472, 379], [1810, 390]]) {
      ctx.fillStyle = '#252a31'; ctx.fillRect(x, y, 44, 25); ctx.fillStyle = '#826852'; ctx.fillRect(x + 4, y + 4, 36, 4)
      ctx.fillStyle = '#ffb450'; ctx.fillRect(x + 8, y + 12, 5, 8); ctx.fillRect(x + 20, y + 12, 5, 8); ctx.fillRect(x + 32, y + 12, 5, 8)
    }
  })

  const near = canvasOf(1920, HEIGHT, (ctx) => {
    ctx.fillStyle = '#6f984e'
    for (const x of [45, 180, 355, 845, 1010, 1320, 1535, 1790]) { ctx.beginPath(); ctx.ellipse(x, 442, 42, 18, 0, 0, Math.PI * 2); ctx.fill() }
    ctx.fillStyle = '#738078'; ctx.fillRect(0, 451, 1920, 19); ctx.fillStyle = '#d2c6a6'; ctx.fillRect(0, 452, 1920, 4)
    for (const x of [120, 580, 1060, 1600]) { ctx.fillStyle = '#263e48'; ctx.fillRect(x, 417, 84, 28); ctx.fillStyle = '#f5d265'; ctx.font = 'bold 9px system-ui'; ctx.fillText('IZTAPALAPA', x + 5, 434) }
    ctx.fillStyle = '#354144'
    for (const [x, y, w, h] of [[250, 439, 76, 12], [708, 442, 95, 9], [1220, 437, 68, 14], [1705, 441, 108, 10]]) { ctx.fillRect(x, y, w, h); ctx.fillStyle = '#92917f'; ctx.fillRect(x + 5, y + 3, w - 15, 2); ctx.fillStyle = '#354144' }
    ctx.fillStyle = '#b83e35'; for (const [x, y] of [[520, 449], [975, 446], [1385, 450], [1880, 445]]) { ctx.fillRect(x, y, 7, 2); ctx.fillRect(x + 12, y + 5, 4, 2) }
  })

  const domain = canvasOf(WIDTH, HEIGHT, (ctx) => {
    const sky = ctx.createLinearGradient(0, 0, 0, FLOOR); sky.addColorStop(0, '#07050d'); sky.addColorStop(.58, '#210b18'); sky.addColorStop(1, '#57152b')
    ctx.fillStyle = sky; ctx.fillRect(0, 0, WIDTH, FLOOR)
    ctx.fillStyle = 'rgba(213,31,57,.18)'; ctx.beginPath(); ctx.arc(710, 135, 105, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#100b13'; ctx.beginPath(); ctx.moveTo(0, 365); ctx.lineTo(145, 310); ctx.lineTo(195, 350); ctx.lineTo(278, 270); ctx.lineTo(360, 360); ctx.lineTo(510, 293); ctx.lineTo(614, 360); ctx.lineTo(756, 258); ctx.lineTo(865, 350); ctx.lineTo(960, 314); ctx.lineTo(960, 470); ctx.lineTo(0, 470); ctx.closePath(); ctx.fill()
    ctx.fillStyle = '#08070d'; ctx.beginPath(); ctx.moveTo(310, 374); ctx.lineTo(382, 278); ctx.lineTo(454, 374); ctx.closePath(); ctx.fill(); ctx.fillRect(336, 374, 92, 35)
    ctx.fillStyle = '#24202a'; ctx.fillRect(0, FLOOR, WIDTH, HEIGHT - FLOOR)
    ctx.fillStyle = '#b42d42'; ctx.fillRect(0, FLOOR, WIDTH, 5)
    ctx.strokeStyle = 'rgba(189,45,64,.55)'; ctx.lineWidth = 2
    for (const x of [80, 228, 412, 585, 744, 908]) { ctx.beginPath(); ctx.moveTo(x, 475); ctx.lineTo(x - 16, 497); ctx.lineTo(x + 9, 514); ctx.lineTo(x - 2, 540); ctx.stroke() }
    ctx.fillStyle = '#45404a'; for (let x = 18; x < WIDTH; x += 74) { ctx.beginPath(); ctx.moveTo(x, 514); ctx.lineTo(x + 15, 508); ctx.lineTo(x + 26, 517); ctx.lineTo(x + 51, 521); ctx.lineTo(x + 56, 540); ctx.lineTo(x - 4, 540); ctx.fill() }
  })

  const makeHeroSheet = (pose) => {
    const frames = Array.from({ length: 6 }, (_, frame) => canvasOf(HERO_WIDTH * 2, HERO_HEIGHT * 2, (ctx) => {
    ctx.scale(2, 2)
    const accent = hero?.color || '#55e8ff'
    const stride = pose === 'run' ? [-2, 0, 3, 5, 2, -1][frame] : 0
    const bob = pose === 'idle' ? [0, -1, -2, -1, 0, 1][frame] : pose === 'jump' ? -8 + frame : 0
    const attack = pose === 'attack'
    const fallen = pose === 'die'
    ctx.globalAlpha = fallen ? Math.max(.35, 1 - frame * .1) : 1
    if (fallen) ctx.translate(frame * 1.5, 12)
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(7, 59, 38, 4)
    ctx.fillStyle = '#263643'
    ctx.fillRect(13, 42 + stride + bob, 9, 16 - Math.max(0, stride))
    ctx.fillRect(27, 42 - stride + bob, 9, 16 + Math.max(0, stride))
    ctx.fillStyle = '#161f2c'; ctx.fillRect(9, 56 + stride + bob, 15, 6); ctx.fillRect(25, 56 - stride + bob, 15, 6)
    ctx.fillStyle = '#8d6b3e'; ctx.fillRect(10, 25 + bob, 30, 22)
    ctx.fillStyle = accent; ctx.fillRect(12, 27 + bob, 26, 18)
    ctx.fillStyle = '#172b38'; ctx.fillRect(8, 30 + bob, 9, 15)
    ctx.fillStyle = '#e6b88f'; ctx.fillRect(17, 11 + bob, 20, 18)
    ctx.fillStyle = '#1b2431'; ctx.fillRect(13, 7 + bob, 28, 9); ctx.fillRect(9, 13 + bob, 12, 4)
    ctx.fillStyle = '#7c292d'; ctx.fillRect(16, 8 + bob, 6, 4); ctx.fillRect(31, 7 + bob, 6, 5)
    ctx.fillStyle = '#fff0c2'; ctx.fillRect(23, 17 + bob, 3, 3)
    ctx.fillStyle = '#361e20'; ctx.fillRect(19, 22 + bob, 7, 2); ctx.fillRect(25, 24 + bob, 5, 2)
    if (hero?.id === 'industry') {
      ctx.fillStyle = '#9c6034'; ctx.fillRect(40, 31 + bob, 4, 16); ctx.fillStyle = '#c3a06a'; ctx.fillRect(34, 27 + bob, 14, 8); ctx.fillStyle = accent; ctx.fillRect(35, 28 + bob, 12, 2)
    } else if (hero?.id === 'construction') {
      ctx.fillStyle = '#8e6537'; ctx.fillRect(41, 32 + bob, 3, 14); ctx.fillStyle = '#d4b677'; ctx.fillRect(35, 29 + bob, 13, 14); ctx.fillStyle = '#4d4237'; ctx.fillRect(38, 32 + bob, 7, 7)
    } else if (hero?.id === 'energy') {
      ctx.fillStyle = '#80552b'; ctx.fillRect(41, 29 + bob, 3, 19); ctx.fillStyle = accent; ctx.fillRect(38, 27 + bob, 8, 4); ctx.fillRect(35, 31 + bob, 5, 4); ctx.fillRect(41, 35 + bob, 5, 4)
    } else if (hero?.id === 'business') {
      ctx.fillStyle = '#2a5546'; ctx.fillRect(41, 29 + bob, 3, 18); ctx.fillStyle = accent; ctx.fillRect(35, 28 + bob, 11, 8); ctx.fillStyle = '#d5e6bd'; ctx.fillRect(37, 30 + bob, 6, 2)
    } else if (hero?.id === 'life') {
      ctx.fillStyle = '#76582d'; ctx.fillRect(41, 27 + bob, 3, 21); ctx.fillStyle = '#76bd69'; ctx.fillRect(35, 27 + bob, 6, 4); ctx.fillRect(44, 30 + bob, 5, 4); ctx.fillRect(36, 36 + bob, 5, 3)
    } else {
      ctx.fillStyle = '#273949'; ctx.fillRect(35, 31 + bob, attack ? 10 : 13, 5); ctx.fillRect(44, (attack ? 27 : 29) + bob, 4, 6)
      ctx.fillStyle = accent; ctx.fillRect(39, 32 + bob, 7, 2)
    }
    if (hero?.id === 'life') { ctx.fillStyle = '#4f8f4f'; ctx.fillRect(12, 20 + bob, 4, 5); ctx.fillRect(37, 19 + bob, 4, 5) }
    if (hero?.id === 'energy') { ctx.fillStyle = '#fff07a'; ctx.fillRect(5, 22 + bob, 3, 6); ctx.fillRect(4, 25 + bob, 6, 3) }
    if (hero?.id === 'construction') { ctx.fillStyle = '#d5b776'; ctx.fillRect(11, 23 + bob, 28, 3) }
    if (hero?.id === 'industry') { ctx.fillStyle = '#6b6261'; ctx.fillRect(9, 36 + bob, 5, 8); ctx.fillRect(37, 36 + bob, 5, 8) }
    if (hero?.id === 'business') { ctx.fillStyle = '#53b883'; ctx.fillRect(16, 21 + bob, 17, 3) }
    }))
    const image = canvasOf(HERO_WIDTH * 2 * frames.length, HERO_HEIGHT * 2, (ctx) => frames.forEach((frame, index) => ctx.drawImage(frame, index * HERO_WIDTH * 2, 0)))
    return { image, frameCount: frames.length, frameWidth: HERO_WIDTH * 2, frameHeight: HERO_HEIGHT * 2 }
  }
  const heroFrames = { idle: makeHeroSheet('idle'), run: makeHeroSheet('run'), jump: makeHeroSheet('jump'), attack: makeHeroSheet('attack'), die: makeHeroSheet('die') }

  const shadowCore = canvasOf(136, 100, (ctx) => {
    const aura = ctx.createRadialGradient(68, 55, 4, 68, 55, 52); aura.addColorStop(0, '#c52a48a8'); aura.addColorStop(1, '#24081700'); ctx.fillStyle = aura; ctx.fillRect(10, 2, 116, 96)
    ctx.fillStyle = '#18121f'; ctx.fillRect(38, 17, 60, 44); ctx.fillRect(30, 28, 12, 29); ctx.fillRect(94, 28, 12, 29)
    ctx.fillStyle = '#392235'; ctx.fillRect(45, 10, 46, 13); ctx.fillRect(50, 5, 10, 9); ctx.fillRect(75, 5, 10, 9)
    ctx.fillStyle = '#ed385a'; ctx.fillRect(49, 34, 14, 5); ctx.fillRect(74, 34, 14, 5); ctx.fillStyle = '#fff1bd'; ctx.fillRect(53, 35, 6, 2); ctx.fillRect(78, 35, 6, 2)
    ctx.fillStyle = '#311a2d'; ctx.fillRect(44, 59, 48, 20); ctx.fillRect(39, 77, 20, 17); ctx.fillRect(77, 77, 20, 17)
    ctx.fillStyle = '#bd334c'; ctx.fillRect(63, 57, 10, 20); ctx.fillRect(33, 39, 9, 4); ctx.fillRect(94, 39, 9, 4)
  })
  const drone = canvasOf(96, 58, (ctx) => {
    ctx.fillStyle = '#751d3b'; ctx.fillRect(7, 25, 20, 7); ctx.fillRect(69, 25, 20, 7); ctx.fillRect(15, 18, 13, 5); ctx.fillRect(68, 18, 13, 5)
    ctx.fillStyle = '#25172b'; ctx.fillRect(28, 13, 40, 31); ctx.fillRect(35, 8, 25, 7); ctx.fillRect(34, 43, 8, 8); ctx.fillRect(54, 43, 8, 8)
    ctx.fillStyle = '#fa3154'; ctx.fillRect(36, 25, 9, 5); ctx.fillRect(52, 25, 9, 5); ctx.fillStyle = '#fff0c2'; ctx.fillRect(39, 26, 4, 2); ctx.fillRect(55, 26, 4, 2)
    ctx.fillStyle = '#4f2944'; ctx.fillRect(43, 34, 12, 4)
  })

  const boss = canvasOf(210, 300, (ctx) => {
    const aura = ctx.createRadialGradient(105, 150, 24, 105, 150, 145); aura.addColorStop(0, 'rgba(130,15,42,.25)'); aura.addColorStop(1, 'rgba(9,2,15,0)')
    ctx.fillStyle = aura; ctx.fillRect(0, 0, 210, 300)
    ctx.fillStyle = '#f52d4e'; ctx.shadowColor = '#ff2446'; ctx.shadowBlur = 20
    ctx.fillRect(69, 107, 25, 6); ctx.fillRect(116, 107, 25, 6)
    ctx.shadowBlur = 0; ctx.fillStyle = '#c11739'; ctx.fillRect(91, 151, 28, 6)
  })
  const bossHitFlash = canvasOf(210, 300, () => {})
  const colossus = canvasOf(190, 220, (ctx) => {
    ctx.fillStyle = '#211a28'; ctx.fillRect(43, 22, 105, 130); ctx.fillRect(25, 48, 24, 92); ctx.fillRect(142, 48, 24, 92)
    ctx.fillStyle = '#714052'; ctx.fillRect(36, 130, 48, 74); ctx.fillRect(108, 130, 48, 74)
    ctx.fillStyle = '#ff405c'; ctx.fillRect(58, 56, 26, 9); ctx.fillRect(108, 56, 26, 9)
    ctx.fillStyle = '#aab1bd'; ctx.fillRect(32, 42, 23, 18); ctx.fillRect(139, 42, 23, 18); ctx.fillRect(64, 15, 65, 19)
  })
  const colossusFlash = canvasOf(190, 220, () => {})

  const orbs = Object.fromEntries(CATEGORIES.map((category) => [category, canvasOf(144, 62, (ctx) => {
    const color = GEM_CATEGORIES[category].color
    ctx.save(); ctx.translate(27, 29); ctx.shadowColor = color; ctx.shadowBlur = 13
    ctx.fillStyle = '#101925'; ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.lineJoin = 'round'
    ctx.beginPath()
    if (category === 'tech') { ctx.moveTo(-17,-10); ctx.lineTo(-8,-18); ctx.lineTo(10,-18); ctx.lineTo(18,-8); ctx.lineTo(15,10); ctx.lineTo(4,18); ctx.lineTo(-12,14); ctx.lineTo(-19,2); ctx.closePath() }
    else if (category === 'industry') { ctx.moveTo(-16,-12); ctx.lineTo(-7,-17); ctx.lineTo(0,-11); ctx.lineTo(8,-17); ctx.lineTo(17,-10); ctx.lineTo(13,-1); ctx.lineTo(18,8); ctx.lineTo(9,16); ctx.lineTo(0,11); ctx.lineTo(-9,17); ctx.lineTo(-17,9); ctx.lineTo(-12,0); ctx.closePath() }
    else if (category === 'construction') { ctx.moveTo(0,-19); ctx.lineTo(19,14); ctx.lineTo(-18,14); ctx.closePath() }
    else if (category === 'energy') { ctx.moveTo(4,-20); ctx.lineTo(-13,3); ctx.lineTo(-2,3); ctx.lineTo(-7,20); ctx.lineTo(14,-6); ctx.lineTo(3,-6); ctx.closePath() }
    else if (category === 'business') { ctx.moveTo(-18,-12); ctx.lineTo(4,-12); ctx.lineTo(12,-4); ctx.lineTo(-10,-4); ctx.closePath(); ctx.moveTo(-7,4); ctx.lineTo(13,4); ctx.lineTo(19,12); ctx.lineTo(-1,12); ctx.closePath() }
    else { ctx.moveTo(-17,4); ctx.quadraticCurveTo(-6,-20,17,-16); ctx.quadraticCurveTo(15,9,-8,17); ctx.closePath(); ctx.moveTo(-12,12); ctx.quadraticCurveTo(-2,-2,12,-12) }
    ctx.fill(); ctx.stroke(); ctx.shadowBlur = 0
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.5
    if (category === 'tech') { ctx.beginPath(); ctx.moveTo(-7,-5); ctx.lineTo(7,-5); ctx.moveTo(-7,2); ctx.lineTo(3,2); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillRect(4,6,3,3) }
    else if (category === 'industry') { ctx.fillStyle = color; ctx.fillRect(-3,-3,6,6); ctx.strokeRect(-10,-10,20,20) }
    else if (category === 'construction') { ctx.beginPath(); ctx.moveTo(-10,8); ctx.lineTo(10,8); ctx.moveTo(-6,1); ctx.lineTo(6,1); ctx.stroke() }
    else if (category === 'energy') { ctx.beginPath(); ctx.moveTo(4,-13); ctx.lineTo(-4,0); ctx.lineTo(2,0); ctx.lineTo(-3,12); ctx.stroke() }
    else if (category === 'business') { ctx.beginPath(); ctx.moveTo(-12,0); ctx.lineTo(10,0); ctx.moveTo(4,-6); ctx.lineTo(11,0); ctx.lineTo(4,6); ctx.stroke() }
    else { ctx.beginPath(); ctx.moveTo(-11,12); ctx.quadraticCurveTo(-2,0,10,-11); ctx.stroke() }
    ctx.restore()
    ctx.fillStyle = '#eef7fb'; ctx.font = '900 8px system-ui'; ctx.textAlign = 'left'; ctx.fillText(CATEGORY_SHORT[category], 53, 32, 88)
  })]))

  prepareArcadeSprite('/assets/moros-idle.png').then((sprite) => {
    boss.width = sprite.width; boss.height = sprite.height
    const context = boss.getContext('2d')
    context.shadowColor = '#fb344c'; context.shadowBlur = 18
    context.drawImage(sprite.canvas, 0, 0)
    bossHitFlash.width = sprite.width; bossHitFlash.height = sprite.height
    bossHitFlash.getContext('2d').drawImage(sprite.hitFlashCanvas, 0, 0)
  }).catch(() => {})
  const loadIntoCanvas = async (base, target, flashTarget = null) => {
    let sprite
    for (const extension of ['.png', '.jpg', '.jpeg']) {
      try { sprite = await prepareArcadeSprite(`${base}${extension}`); break } catch { /* intenta la extensión disponible */ }
    }
    if (!sprite) return
    target.width = sprite.width; target.height = sprite.height; target.getContext('2d').imageSmoothingEnabled = false; target.getContext('2d').drawImage(sprite.canvas, 0, 0)
    if (flashTarget) { flashTarget.width = sprite.width; flashTarget.height = sprite.height; flashTarget.getContext('2d').drawImage(sprite.hitFlashCanvas, 0, 0) }
  }
  loadIntoCanvas('/assets/enemigo-soldado', shadowCore)
  loadIntoCanvas('/assets/enemigo-dron', drone)
  loadIntoCanvas('/assets/enemigo-coloso', colossus, colossusFlash)
  const enemyRunStrip = { soldier: null, drone: null, colossus: null, moros: null, npcBoy: null, npcGirl: null, npcTeacher: null }
  const enemyCombat = Object.fromEntries(ENEMY_ARCHETYPES.map((enemy) => [enemy.type, null]))
  const enemyWalk = Object.fromEntries(ENEMY_ARCHETYPES.map((enemy) => [enemy.type, null]))
  const requestedEnemyArt = new Set()
  const loadEnemyArt = (index) => {
    const enemy = ENEMY_ARCHETYPES[index]
    if (!enemy || requestedEnemyArt.has(enemy.type)) return
    requestedEnemyArt.add(enemy.type)
    const spriteSet = ENEMY_SPRITE_SETS[enemy.type]
    if (!spriteSet) return
    const attackPromise = spriteSet.attack.sources
      ? Promise.all(spriteSet.attack.sources.map((src) => prepareArcadeSprite(src).then((sprite) => sprite.canvas)))
      : prepareArcadeSpriteStrip(spriteSet.attack.src, spriteSet.attack.frameCount, { columns: spriteSet.attack.columns, rows: spriteSet.attack.rows })
        .then((strip) => strip.frames)
    Promise.all([
      prepareArcadeSpriteStrip(spriteSet.walk.src, spriteSet.walk.frameCount, { columns: spriteSet.walk.columns, rows: spriteSet.walk.rows }),
      attackPromise,
    ]).then(([walk, attackFrames]) => {
      const dimensions = { frameWidth: walk.frameWidth, frameHeight: walk.frameHeight }
      enemyCombat[enemy.type] = {
        ...dimensions,
        frames: attackFrames.length ? attackFrames : [walk.frames[0]],
        frameCount: attackFrames.length || 1,
        idleFrame: walk.frames[0],
        defeatFrame: walk.frames[walk.frames.length - 1],
      }
      enemyWalk[enemy.type] = { ...dimensions, frames: walk.frames, frameCount: walk.frameCount }
    }).catch(() => {})
  }
  // Only prepare the first encounter up front. Each next enemy is prepared
  // while its vocational question is on screen, avoiding a burst of large
  // image decodes and pixel processing on mobile.
  loadEnemyArt(0)
  const loadSupportingArt = () => {
    const jobs = [
      () => prepareArcadeSpriteStrip('/assets/enemigo-soldado-run-strip.png', 8).then((strip) => { enemyRunStrip.soldier = strip }),
      () => prepareArcadeSpriteStrip('/assets/enemigo-dron-hover-strip.png', 8).then((strip) => { enemyRunStrip.drone = strip }),
      () => prepareArcadeSpriteStrip('/assets/enemigo-coloso-walk-strip.png', 8, { normalizeHeightFrames: [0, 1, 4, 5] }).then((strip) => { enemyRunStrip.colossus = strip }),
      () => prepareArcadeSpriteStrip('/assets/moros-edunexa-attack-grid.png', 8, { columns: 4, rows: 2 }).then((strip) => { enemyRunStrip.moros = strip }),
      ...campusNpcs.map((npc) => () => prepareArcadeSpriteStrip(npc.strip, 8).then((strip) => { enemyRunStrip[npc.stripKey] = strip })),
    ]
    const runNext = () => {
      const job = jobs.shift()
      if (!job) return
      job().catch(() => {}).finally(() => {
        if (jobs.length) {
          if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(runNext, { timeout: 1600 })
          else window.setTimeout(runNext, 180)
        }
      })
    }
    if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(runNext, { timeout: 1800 })
    else window.setTimeout(runNext, 500)
  }
  loadSupportingArt()
  return { skies, campusBackground, domainBackground, far, mid, near, domain, heroFrames, shadowCore, drone, boss, bossHitFlash, colossus, colossusFlash, orbs, enemyRunStrip, enemyCombat, enemyWalk, campusNpcs, loadEnemyArt }
}

function drawWorldMotion(ctx, now, worldDistance, wave) {
  const hostile = wave === 3
  const mote = hostile ? '#ff7959' : wave === 2 ? '#ff9962' : '#bff8e4'
  for (let index = 0; index < 4; index += 1) {
    const drift = now * (.009 + index * .002) + worldDistance * .08
    const x = ((index * 287 + drift) % (WIDTH + 260)) - 130
    const y = 88 + index * 82 + Math.sin(now * .0007 + index) * 12
    const haze = ctx.createRadialGradient(x, y, 2, x, y, 138)
    haze.addColorStop(0, hostile ? 'rgba(255,64,94,.13)' : 'rgba(195,245,237,.11)')
    haze.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = haze
    ctx.beginPath(); ctx.ellipse(x, y, 138, 35, -.04, 0, Math.PI * 2); ctx.fill()
  }
  for (let index = 0; index < 22; index += 1) {
    const drift = now * (.006 + (index % 5) * .002) + worldDistance * (.14 + (index % 4) * .035)
    const x = ((index * 191 - drift) % WIDTH + WIDTH) % WIDTH
    const y = 44 + ((index * 83 + Math.sin(now * .001 + index) * 13) % 365)
    const twinkle = .25 + (Math.sin(now * .004 + index * 1.7) + 1) * .3
    ctx.globalAlpha = twinkle
    ctx.fillStyle = index % 5 === 0 ? '#fff0a8' : mote
    ctx.fillRect(Math.round(x), Math.round(y), index % 4 === 0 ? 3 : 2, 2)
    if (index % 4 === 0) ctx.fillRect(Math.round(x) - 3, Math.round(y) + 1, 8, 1)
  }
  // Chips and weeds pass faster than the campus to sell forward movement.
  for (let index = 0; index < 18; index += 1) {
    const x = ((index * 73 - worldDistance * .92) % WIDTH + WIDTH) % WIDTH
    const y = FLOOR + 10 + (index % 4) * 13
    ctx.globalAlpha = .32 + (index % 3) * .13
    ctx.fillStyle = index % 3 === 0 ? '#e9c27b' : hostile ? '#c64b54' : '#8cb29a'
    ctx.fillRect(Math.round(x), y, index % 4 + 2, 2)
    if (index % 3 === 1) ctx.fillRect(Math.round(x) + 3, y - 3, 2, 3)
  }
  ctx.globalAlpha = 1
}

// Keep the panorama at its native game dimensions while the camera advances.
// Drawing an adjacent copy fills the newly revealed edge without stretching it.
function drawPanningBackdrop(ctx, image, worldDistance) {
  if (!image) return
  const offset = ((worldDistance * .65) % WIDTH + WIDTH) % WIDTH
  const verticalOffset = 18
  ctx.drawImage(image, -offset, -verticalOffset, WIDTH, HEIGHT)
  ctx.drawImage(image, WIDTH - offset, -verticalOffset, WIDTH, HEIGHT)
}

function drawForegroundDepth(ctx, now, worldDistance, wave) {
  const hostile = wave >= 2
  const drift = (worldDistance * 1.65 + now * .012) % 130
  ctx.save()
  // One continuous street plane aligns with the character's feet. Lane marks,
  // small cracks and verge plants slide past the camera as the hero advances.
  ctx.fillStyle = hostile ? 'rgba(13,13,24,.52)' : 'rgba(16,25,31,.42)'
  ctx.fillRect(0, FLOOR, WIDTH, HEIGHT - FLOOR)
  ctx.fillStyle = hostile ? '#a34248' : '#cfad70'
  ctx.globalAlpha = .74
  ctx.fillRect(0, FLOOR - 3, WIDTH, 3)
  ctx.fillStyle = hostile ? 'rgba(238,94,84,.58)' : 'rgba(239,216,163,.58)'
  ctx.fillRect(0, FLOOR + 6, WIDTH, 2)
  ctx.globalAlpha = .58
  ctx.setLineDash([28, 33]); ctx.lineDashOffset = -drift
  ctx.strokeStyle = hostile ? 'rgba(232,91,82,.55)' : 'rgba(226,191,122,.58)'
  ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, FLOOR + 43); ctx.lineTo(WIDTH, FLOOR + 43); ctx.stroke()
  ctx.setLineDash([])
  for (let index = -1; index < 9; index += 1) {
    const x = index * 134 - drift
    ctx.strokeStyle = hostile ? 'rgba(185,85,83,.3)' : 'rgba(185,166,132,.28)'
    ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, FLOOR + 16); ctx.lineTo(x + 9, FLOOR + 18); ctx.lineTo(x + 14, FLOOR + 23); ctx.stroke()
    const sway = Math.sin(now / 220 + index) * 2
    ctx.fillStyle = hostile ? '#394044' : '#546b5b'
    ctx.beginPath(); ctx.moveTo(x + 45, FLOOR + 10); ctx.lineTo(x + 42, FLOOR + 2 + sway); ctx.lineTo(x + 47, FLOOR + 6); ctx.lineTo(x + 50, FLOOR - 1 + sway); ctx.lineTo(x + 51, FLOOR + 10); ctx.closePath(); ctx.fill()
  }
  ctx.restore()
}

function drawHeroProjectile(ctx, bullet, now) {
  const x = bullet.x; const y = bullet.y; const pulse = Math.sin(now * .026 + x * .07)
  const color = bullet.color
  ctx.save()
  if (bullet.direction < 0) { ctx.translate(x * 2, 0); ctx.scale(-1, 1) }
  ctx.globalCompositeOperation = 'lighter'
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  const trail = ctx.createLinearGradient(x - 36, y, x + 3, y)
  trail.addColorStop(0, 'rgba(255,255,255,0)'); trail.addColorStop(.52, color); trail.addColorStop(1, '#fff8d8')
  ctx.strokeStyle = trail; ctx.lineWidth = bullet.family === 'industry' ? 5 : 3; ctx.shadowColor = color; ctx.shadowBlur = 12
  ctx.beginPath(); ctx.moveTo(x - 31, y); ctx.lineTo(x + 1, y); ctx.stroke()
  ctx.fillStyle = color; ctx.strokeStyle = '#fff5cf'; ctx.lineWidth = 1.5; ctx.shadowBlur = 16
  if (bullet.family === 'tech') {
    ctx.beginPath(); ctx.moveTo(x + 8, y); ctx.lineTo(x, y - 6); ctx.lineTo(x - 8, y); ctx.lineTo(x, y + 6); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.beginPath(); ctx.ellipse(x, y, 13, 8 + pulse, now * .004, 0, Math.PI * 2); ctx.stroke()
  } else if (bullet.family === 'industry') {
    ctx.translate(x, y); ctx.rotate(now * .009)
    ctx.beginPath(); for (let tooth = 0; tooth < 12; tooth += 1) { const a = tooth * Math.PI / 6; const radius = tooth % 2 ? 5 : 9; ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius) }
    ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 2.5, 0, Math.PI * 2); ctx.fillStyle = '#fff4c5'; ctx.fill()
  } else if (bullet.family === 'construction') {
    ctx.beginPath(); ctx.moveTo(x + 9, y); ctx.lineTo(x + 2, y - 8); ctx.lineTo(x - 9, y - 5); ctx.lineTo(x - 5, y + 1); ctx.lineTo(x - 9, y + 6); ctx.lineTo(x + 2, y + 8); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.beginPath(); ctx.arc(x, y, 12, -.7, .7); ctx.stroke()
  } else if (bullet.family === 'energy') {
    ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 13, y + 3); ctx.lineTo(x - 5, y - 5 + pulse * 2); ctx.lineTo(x, y + 1); ctx.lineTo(x + 5, y - 7); ctx.lineTo(x + 13, y - 2); ctx.stroke()
    ctx.strokeStyle = '#fffce7'; ctx.lineWidth = 1.1; ctx.stroke()
  } else if (bullet.family === 'business') {
    ctx.beginPath(); ctx.moveTo(x + 12, y); ctx.lineTo(x + 2, y - 5); ctx.lineTo(x - 10, y - 2); ctx.lineTo(x - 4, y + 1); ctx.lineTo(x - 10, y + 5); ctx.lineTo(x + 2, y + 4); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.strokeStyle = '#d6ff92'; ctx.lineWidth = 1.2
    ctx.beginPath(); ctx.moveTo(x - 19, y - 5 + pulse); ctx.lineTo(x - 7, y - 2); ctx.moveTo(x - 20, y + 5 - pulse); ctx.lineTo(x - 7, y + 2); ctx.stroke()
  } else {
    ctx.translate(x, y); ctx.rotate(-.35 + pulse * .08)
    ctx.beginPath(); ctx.moveTo(-10, 0); ctx.quadraticCurveTo(-3, -11, 8, -2); ctx.quadraticCurveTo(5, 7, -10, 0); ctx.fill(); ctx.stroke()
    ctx.strokeStyle = '#eaffd9'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(6, -2); ctx.stroke()
  }
  ctx.restore()
}

function drawEnemyProjectile(ctx, bullet, now) {
  const { x, y, radius, color, ownerType } = bullet
  const pulse = 1 + Math.sin(now * .025 + x) * .14
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  ctx.strokeStyle = color; ctx.shadowColor = color; ctx.shadowBlur = ownerType === 'boss' ? 18 : 12
  ctx.lineWidth = ownerType === 'boss' ? 4 : 3
  if (ownerType !== 'bossRain' && ownerType !== 'energy' && ownerType !== 'logistics') {
    ctx.beginPath(); ctx.moveTo(x + radius * .3, y); ctx.lineTo(x + radius * 3.6, y + Math.sin(now * .02 + x) * 2); ctx.stroke()
  }
    if (ownerType === 'bossRain') {
    ctx.translate(x, y); ctx.fillStyle = '#ff344f'; ctx.strokeStyle = '#fff1b0'; ctx.lineWidth = 2
    ctx.shadowBlur = 24; ctx.beginPath(); ctx.ellipse(0, 0, radius * .72, radius * 1.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    ctx.strokeStyle = '#ff6071'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, -radius * 2.5); ctx.lineTo(0, -radius * .6); ctx.stroke()
    } else if (ownerType === 'boss') {
    ctx.translate(x, y); ctx.rotate(Math.PI + (bullet.angle || 0))
    ctx.fillStyle = color; ctx.strokeStyle = '#ffd89b'; ctx.lineWidth = 2
    ctx.beginPath(); ctx.moveTo(radius * 1.15, 0); ctx.lineTo(radius * .35, -radius * .38); ctx.lineTo(-radius * .72, -radius * .78); ctx.lineTo(-radius * .3, -radius * .08); ctx.lineTo(-radius * .88, radius * .58); ctx.lineTo(radius * .18, radius * .36); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.globalAlpha = .55; ctx.strokeStyle = '#ff5367'; ctx.lineWidth = 2 + pulse
    ctx.beginPath(); ctx.moveTo(radius * .55, -radius * .1); ctx.lineTo(-radius * 1.2, -radius * .7); ctx.stroke()
  } else if (ownerType === 'colossus') {
    ctx.translate(x, y); ctx.rotate(Math.PI + .18)
    ctx.fillStyle = '#ffce6e'; ctx.strokeStyle = '#ff543f'; ctx.lineWidth = 3
    ctx.beginPath(); ctx.moveTo(radius * 1.8, 0); ctx.lineTo(radius * .6, -radius * .65); ctx.lineTo(-radius * .9, -radius * .48); ctx.lineTo(-radius * 1.5, 0); ctx.lineTo(-radius * .9, radius * .48); ctx.lineTo(radius * .6, radius * .65); ctx.closePath(); ctx.fill(); ctx.stroke()
  } else if (ownerType === 'drone') {
    ctx.translate(x, y); ctx.rotate(Math.PI / 2)
    ctx.fillStyle = '#ff3e61'; ctx.strokeStyle = '#ffd8e1'; ctx.lineWidth = 1.5
    ctx.beginPath(); ctx.moveTo(radius * 1.45, 0); ctx.lineTo(-radius * .85, -radius * .75); ctx.lineTo(-radius * .48, 0); ctx.lineTo(-radius * .85, radius * .75); ctx.closePath(); ctx.fill(); ctx.stroke()
  } else if (ownerType === 'hacker') {
    ctx.translate(x, y); ctx.fillStyle = '#a9ff7b'; ctx.strokeStyle = '#efffd3'; ctx.lineWidth = 2
    ctx.beginPath(); ctx.arc(0, 0, radius * pulse, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(-radius * 1.8, 0); ctx.lineTo(radius * 1.8, 0); ctx.moveTo(0, -radius * 1.8); ctx.lineTo(0, radius * 1.8); ctx.stroke()
  } else if (ownerType === 'energy') {
    ctx.translate(x, y); ctx.strokeStyle = '#dcfaff'; ctx.lineWidth = 4; ctx.shadowBlur = 18
    ctx.beginPath(); ctx.moveTo(0, -radius * 2.2); ctx.lineTo(-radius * .6, -radius * .8); ctx.lineTo(radius * .45, -radius * .35); ctx.lineTo(-radius * .45, radius * .45); ctx.lineTo(radius * .6, radius * 2.2); ctx.stroke()
    ctx.strokeStyle = color; ctx.lineWidth = 9; ctx.globalAlpha = .68; ctx.beginPath(); ctx.moveTo(0, -radius * 2.2); ctx.lineTo(-radius * .6, -radius * .8); ctx.lineTo(radius * .45, -radius * .35); ctx.lineTo(-radius * .45, radius * .45); ctx.lineTo(radius * .6, radius * 2.2); ctx.stroke()
  } else if (ownerType === 'logistics') {
    ctx.translate(x, y); ctx.rotate(Math.sin(now * .02 + x) * .22)
    ctx.fillStyle = '#9a6a37'; ctx.strokeStyle = '#ffe0a0'; ctx.lineWidth = 2.5; ctx.shadowBlur = 10
    ctx.fillRect(-radius, -radius * .78, radius * 2, radius * 1.56); ctx.strokeRect(-radius, -radius * .78, radius * 2, radius * 1.56)
    ctx.strokeStyle = '#4c2c19'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-radius * .55, -radius * .65); ctx.lineTo(-radius * .55, radius * .65); ctx.moveTo(radius * .55, -radius * .65); ctx.lineTo(radius * .55, radius * .65); ctx.stroke()
  } else {
    ctx.translate(x, y); ctx.rotate(Math.PI); ctx.fillStyle = '#ff4762'; ctx.strokeStyle = '#fff0cc'; ctx.lineWidth = 1.5
    ctx.beginPath(); ctx.moveTo(radius * 1.3, 0); ctx.lineTo(-radius * .75, -radius * .72); ctx.lineTo(-radius * .4, 0); ctx.lineTo(-radius * .75, radius * .72); ctx.closePath(); ctx.fill(); ctx.stroke()
  }
  ctx.restore()
}

function initialGame() {
  return {
    started: false, done: false, missionFinishPending: false, countdownZeroUntil: 0, paused: false, pauseStartedAt: 0, pauseWallAt: 0, timeOffset: 0, startTime: 0, missionEndAt: 0, lastCountdownSecond: null, finalCountdownStarted: false, lastTime: 0, worldDistance: 0, score: 0, xp: 0, freedom: 0, lives: 5,
    rig: createMetalSlugRig(),
    shots: 0, hits: 0, ammo: MAGAZINE_SIZE, x: 220, playerWidth: HERO_WIDTH, playerHeight: HERO_HEIGHT, worldWidth: WIDTH * 3, y: FLOOR - HERO_HEIGHT, vy: 0, onGround: true,
    invulnerableUntil: 0, flashUntil: 0, damageFlashUntil: 0, nextShotAt: 0, muzzleFlashUntil: 0, recoilOffset: 0, nextId: 1, spawnTimer: 0,
    targets: new Map(), liveIds: new Set(), bullets: [], enemyBullets: [], enemyMarkers: [], groundHazards: [], grenades: [], grenadesLeft: 3, weaponMode: 'rifle', weaponUntil: 0, aidSpawnIndex: 0, nextAidAt: 0, shells: [], dust: [], particles: [], explosions: [], shockwaves: [], lastDustAt: 0, gemCounts: Object.fromEntries(CATEGORIES.map((key) => [key, 0])), levelIndex: 0, levelTransitionUntil: 0, nextPickupAt: 0, enemyDefeats: 0, scenarioQuestionIndex: 0, scenarioAnswers: {}, activeScenarioQueued: false,
    passionHits: 0, streak: 0, lowLivesNotified: false, lastReloadLine: -Infinity,
    input: { left: false, right: false, fire: false, jump: false }, keyInput: { left: false, right: false, fire: false, jump: false }, touchInput: { left: false, right: false, fire: false, jump: false }, gamepadInput: { left: false, right: false, fire: false, jump: false, grenade: false }, facing: 1,
    wave: 1, waveTransitionAt: 0, banner: null, boss: null, bossSpawned: false, colossusSpawned: false, bossDefeatPending: false, lastBossLineAt: -Infinity, bossNextAttackAt: 0,
    morosLine: '', morosLineUntil: 0, lastMorosTauntAt: -Infinity, deathAt: 0,
    shakeUntil: 0, shakeDuration: 0, shakeMagnitude: 0,
    noniLine: 'NONI: Lista para acompañarte. Presiona JUGAR cuando quieras iniciar.',
  }
}

function randomPassion() {
  // Keep career signals neutral: the selected hero must not rig what appears.
  return randomChoice(CATEGORIES)
}

function formatArcadeTime(seconds) {
  const minutes = Math.floor(seconds / 60)
  const remainder = seconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`
}

export default function Arcade2DGame({ hero = HERO, profile = null, onGameComplete = null, onExit = null }) {
  const canvasRef = useRef(null)
  const gameRef = useRef(initialGame())
  const callbackRef = useRef({ onGameComplete })
  const artRef = useRef(null)
  const heroSpriteRef = useRef(null)
  const heroRunStripRef = useRef(null)
  const heroAttackStripRef = useRef(null)
  const startNoniTimerRef = useRef(0)
  const orientationPausedRef = useRef(false)
  const portraitMode = usePortraitPhone()
  const portraitModeRef = useRef(portraitMode)
  portraitModeRef.current = portraitMode
  const [started, setStarted] = useState(false)
  const [musicMuted, setMusicMuted] = useState(getArcadeMuted)
  const [gamepadConnected, setGamepadConnected] = useState(() => typeof navigator !== 'undefined' && Boolean(Array.from(navigator.getGamepads?.() || []).some(Boolean)))
  const [showGameOver, setShowGameOver] = useState(false)
  const [activeScenarioIndex, setActiveScenarioIndex] = useState(null)
  const [selectedScenarioCategory, setSelectedScenarioCategory] = useState(null)
  const pendingGameStatsRef = useRef(null)
  const [hud, setHud] = useState({ time: MISSION_SECONDS, score: 0, xp: 0, freedom: 0, lives: 5, ammo: MAGAZINE_SIZE, grenades: 3, weaponMode: 'rifle', weaponSeconds: 0, wave: 1, level: 1, progress: 0, bossHP: 12, bossMaxHP: 12, bossDefeated: false, bossName: BOSSES.tech, noniLine: gameRef.current.noniLine, done: false })
  callbackRef.current = { onGameComplete }

  useEffect(() => subscribeArcadeMute(setMusicMuted), [])

  // Warm the campus panorama and first encounter while the start card is
  // visible, so pressing JUGAR does not trigger all image work at once.
  useEffect(() => {
    artRef.current = makeArt(hero)
  }, [hero?.id, hero?.sprite])

  useEffect(() => {
    const game = gameRef.current
    if (!game.started || game.done) return
    if (portraitMode && !game.paused) {
      const wallNow = performance.now()
      game.paused = true
      game.pauseWallAt = wallNow
      game.pauseStartedAt = wallNow - game.timeOffset
      orientationPausedRef.current = true
      stopArcadeMusic()
    } else if (!portraitMode && orientationPausedRef.current && game.paused) {
      const wallNow = performance.now()
      game.timeOffset += wallNow - game.pauseWallAt
      game.paused = false
      game.lastTime = wallNow - game.timeOffset
      orientationPausedRef.current = false
      startArcadeMusic(game.wave >= 3 ? 'boss' : 'battle')
    }
  }, [portraitMode, started])

  useEffect(() => {
    const syncGamepads = () => setGamepadConnected(typeof navigator !== 'undefined' && Boolean(Array.from(navigator.getGamepads?.() || []).some(Boolean)))
    window.addEventListener('gamepadconnected', syncGamepads)
    window.addEventListener('gamepaddisconnected', syncGamepads)
    syncGamepads()
    return () => {
      window.removeEventListener('gamepadconnected', syncGamepads)
      window.removeEventListener('gamepaddisconnected', syncGamepads)
    }
  }, [])

  useEffect(() => {
    let active = true
    heroSpriteRef.current = null
    heroRunStripRef.current = null
    heroAttackStripRef.current = null
    const selectedSprite = prepareArcadeSprite(hero?.sprite || HERO_SPRITES[hero?.id] || HERO_SPRITES.tech)
    selectedSprite.then((sprite) => {
      if (!active) return
      heroSpriteRef.current = sprite
    }).catch(() => {})
    Promise.all([
      prepareArcadeSpriteStrip(HERO_RUN_SPRITES[hero?.id] || HERO_RUN_SPRITES.tech, 8),
      prepareArcadeSpriteStrip(HERO_ATTACK_SPRITES[hero?.id] || HERO_ATTACK_SPRITES.tech, 6),
    ]).then(([runStrip, attackStrip]) => {
        if (!active) return
        heroRunStripRef.current = runStrip
        heroAttackStripRef.current = attackStrip
        const game = gameRef.current
        game.playerWidth = Math.max(54, Math.min(150, Math.round((runStrip.frameWidth / runStrip.frameHeight) * HERO_HEIGHT)))
        game.x = Math.min(game.x, WIDTH - game.playerWidth - 24)
      })
      .catch(() => {})
    return () => { active = false }
  }, [hero?.id, hero?.sprite])

  const say = useCallback((event, fixedLine = null) => {
    const game = gameRef.current
    const line = fixedLine || pickNoniLine(event, { nickname: profile?.nickname || profile?.nombre || 'piloto', hero: hero?.id || 'tech' })
    game.noniLine = `NONI: ${line}`
    window.dispatchEvent(new CustomEvent('edunexa:noni', { detail: { text: line, id: performance.now() } }))
  }, [hero, profile])

  const finishGame = useCallback(() => {
    const game = gameRef.current
    if (game.done) return
    // Defeating MOROS completes the mission even if the last hit also used the
    // player's final life. The outcome must follow the objective, not lives alone.
    const missionWon = Boolean(game.bossDefeatPending)
    game.done = true
    window.clearTimeout(startNoniTimerRef.current)
    game.input.left = false; game.input.right = false; game.input.fire = false
    if (missionWon) { say('gameComplete'); speakAsNoni('¡Lo lograste! Ya puedes revisar todo lo que descubriste de ti.') }
    else { const line = game.lives === 0 ? 'Sigue estudiando. Una caída no borra lo que descubriste; puedes intentarlo de nuevo.' : 'El tiempo terminó. Tu brújula vocacional sigue lista para ayudarte a elegir tu camino.'; say('gameComplete', line); speakAsNoni(line) }
    stopArcadeMusic()
    const categoryHits = Object.fromEntries(CATEGORIES.map((category) => [category, Math.max(0, Number(game.gemCounts[category]) || 0)]))
    const scenarioCounts = Object.fromEntries(CATEGORIES.map((category) => [category, 0]))
    Object.values(game.scenarioAnswers).forEach((category) => { if (scenarioCounts[category] !== undefined) scenarioCounts[category] += 1 })
    const scenarioTotal = Object.keys(game.scenarioAnswers).length
    const scenarioScores = Object.fromEntries(CATEGORIES.map((category) => [category, scenarioTotal ? Math.min(1, scenarioCounts[category] / 3) : 0]))
    const stats = { won: missionWon, gemCounts: categoryHits, scenarioAnswers: { ...game.scenarioAnswers }, scenarioScores, totalXp: Math.max(0, game.xp), score: Math.max(0, game.score), freedom: Math.max(0, game.freedom), livesRemaining: Math.max(0, game.lives), categoryHits, hero: hero?.id || 'tech', accuracy: game.shots > 0 ? Math.max(0, Math.min(1, game.hits / game.shots)) : 0 }
    if (!missionWon) { pendingGameStatsRef.current = stats; setShowGameOver(true) }
    else callbackRef.current.onGameComplete?.(stats)
  }, [hero, say])

  const startGame = useCallback(() => {
    const game = gameRef.current
    if (game.started || game.done) return
    setActiveScenarioIndex(null)
    // Keep both calls synchronous inside the user gesture for iOS audio unlock.
    playArcadeSfx('confirm')
    startArcadeMusic('battle')
    speakAsHero(hero?.id, hero?.line || `Soy ${hero?.name || 'tu guardián'}. Vamos a abrirnos paso.`)
    game.started = true
    if (window.matchMedia('(max-width: 760px) and (orientation: portrait)').matches) {
      const requestLandscape = async () => {
        // The touch controls are siblings of the canvas. Fullscreen the whole
        // cabinet so browsers keep both the game and its controls in the top layer.
        const gameSurface = canvasRef.current?.closest('.arcade-cabinet')
        try { if (!document.fullscreenElement && gameSurface?.requestFullscreen) await gameSurface.requestFullscreen() } catch { /* En iOS el navegador puede bloquear pantalla completa. */ }
        try { await screen.orientation?.lock?.('landscape') } catch { /* El aviso guía el giro manual si el navegador no permite bloquear orientación. */ }
      }
      requestLandscape()
    }
    game.startTime = performance.now()
    game.timeOffset = 0
    game.paused = false
    game.missionEndAt = game.startTime + MISSION_SECONDS * 1000
    game.lastTime = game.startTime
    game.wave = 1
    game.levelIndex = 0
    game.levelTransitionUntil = game.startTime + 700
    game.nextAidAt = game.startTime + 8500
    game.banner = { title: 'NIVEL 1 · EL CAMPUS', subtitle: 'DERROTA AL VILLANO Y RESUELVE EL CASO', color: '#ffdf62', until: game.startTime + 2600 }
    setStarted(true)
    rememberNoniContext({ nickname: profile?.nickname || profile?.nombre || 'piloto', hero: hero?.id || 'tech' })
    playArcadeCallout('¡MISIÓN INICIADA!')
    window.clearTimeout(startNoniTimerRef.current)
    startNoniTimerRef.current = window.setTimeout(() => say('start'), 1450)
  }, [hero, profile, say])

  useEffect(() => {
    if (!started) return undefined
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return undefined
    const palette = readArcadePalette()
    const game = gameRef.current
    let stopped = false
    let raf = 0
    let hudTimer = 0
    let spawnInterval = 0
    let gameplayCameraShiftY = 0
    artRef.current ||= makeArt(hero)
    const art = artRef.current

    const resize = () => {
      const dpr = Math.min(1.35, window.devicePixelRatio || 1)
      canvas.width = Math.round(WIDTH * dpr)
      canvas.height = Math.round(HEIGHT * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      // Keep the playfield floor above the floating touch controls on short
      // landscape screens. The canvas stays full-screen so the background
      // does not end early and leave a dead black band below it.
      gameplayCameraShiftY = 0
      if (window.matchMedia('(pointer: coarse) and (orientation: landscape)').matches) {
        const canvasBounds = canvas.getBoundingClientRect()
        const controls = canvas.closest('.arcade-cabinet')?.querySelector('.arcade-control-panel')
        const controlsBounds = controls?.getBoundingClientRect()
        if (canvasBounds.height > 0 && controlsBounds) {
          const scaleY = canvasBounds.height / HEIGHT
          const currentFloor = FLOOR * scaleY
          // Place the floor above the floating controls. Do not subtract a
          // downward bias here: on short phones it clamps the shift to zero,
          // leaving the player and enemies behind the control row.
          // Keep the playable characters close to the touch buttons so they
          // sit lower in the foreground; slight overlap is intentional.
          const targetFloor = controlsBounds.top - canvasBounds.top + 18
          gameplayCameraShiftY = Math.max(0, Math.min(125, (currentFloor - targetFloor) / scaleY))
        }
      }
    }
    resize()
    window.addEventListener('resize', resize)
    window.visualViewport?.addEventListener('resize', resize)

    const spawn = () => {
      if (stopped || game.done || game.bossDefeatPending) return
      if (game.paused) return
      const now = performance.now() - game.timeOffset
      if (now < game.levelTransitionUntil) return
      if (game.levelIndex >= ENEMY_ARCHETYPES.length && !game.bossSpawned) {
        const bossName = BOSSES[hero?.id] || BOSSES.tech
        const bossHeight = BOSS_HEIGHT
        const bossStrip = art.enemyRunStrip.moros
        const bossAspect = bossStrip ? bossStrip.frameWidth / Math.max(1, bossStrip.frameHeight) : art.boss.width / Math.max(1, art.boss.height)
        const bossWidth = bossHeight * bossAspect
        // MOROS enters already readable inside the camera; the portal and banner
        // sell the arrival without making the player wait for a sprite off-screen.
        game.boss = { id: game.nextId++, type: 'boss', x: WIDTH - bossWidth - 28, y: FLOOR - bossHeight, baseY: FLOOR - bossHeight, w: bossWidth, h: bossHeight, speed: 16, hp: 14, maxHp: 14, nextHitAt: 0, name: bossName, retreatUntil: 0, entryUntil: now + 1500, nextDashAt: now + 5900, dashUntil: 0, nextJumpAt: now + 4700, jumpStartedAt: 0, jumpUntil: 0, nextTeleportAt: now + 10700, flashUntil: 0, shootUntil: 0, recoveryUntil: 0, recoveryStartedAt: 0, attackStartedAt: 0, attackPattern: 0, attackPatternIndex: 0, volleyFired: true }
        game.bossNextAttackAt = now + 4200
        game.targets.set(game.boss.id, game.boss)
        game.liveIds.add(game.boss.id)
        game.bossSpawned = true
        game.lastBossLineAt = now
        game.banner = { title: 'MOROS ROMPE EL DOMINIO', subtitle: 'JEFE FINAL · PREPÁRATE PARA ESQUIVAR', color: palette.moros, until: now + 2300 }
        game.flashUntil = now + 180
        game.shakeUntil = now + 420; game.shakeDuration = 420; game.shakeMagnitude = 8
        say('bossAppear')
        giveMorosLine(game, 'appear', now, true)
      }
      if (game.levelIndex < ENEMY_ARCHETYPES.length) {
        const archetype = ENEMY_ARCHETYPES[game.levelIndex]
        const activeVillain = [...game.targets.values()].some((target) => target.type === archetype.type)
        if (!activeVillain) {
          const id = game.nextId++
          const appearance = art.enemyCombat[archetype.type] || art.enemyWalk[archetype.type]
          const enemyHeight = 130
          const enemyWidth = appearance ? enemyHeight * appearance.frameWidth / Math.max(1, appearance.frameHeight) : 156
          const difficulty = game.levelIndex
          const enemyHp = archetype.hp + 1 + Math.floor(difficulty / 3)
          const attackWindup = Math.max(860, archetype.windup - 80 - difficulty * 15)
          const attackCooldown = Math.max(2300, archetype.cooldown - 220 - difficulty * 30)
          const openingDelay = Math.max(850, archetype.openingDelay - difficulty * 35)
          const target = { id, type: archetype.type, x: WIDTH - enemyWidth - 18, y: FLOOR - enemyHeight, h: enemyHeight, w: enemyWidth, speed: archetype.speed * (.98 + difficulty * .025), hp: enemyHp, maxHp: enemyHp, nextHitAt: 0, state: 'approach', stateUntil: 0, attackStartedAt: 0, attackWindup, attackCooldown, nextAttackAt: now + openingDelay, nextFootstepAt: now + 420, entryUntil: now + 420, attackFired: false, defeated: false, phase: random() * Math.PI * 2 }
          game.targets.set(id, target)
          game.liveIds.add(id)
        }
      }
      const activeAid = [...game.targets.values()].some((target) => target.type === 'fieldMedic' || target.type === 'weaponRunner')
      if (now >= game.nextAidAt && !activeAid && game.levelIndex < ENEMY_ARCHETYPES.length) {
        const type = game.aidSpawnIndex % 2 === 0 ? 'fieldMedic' : 'weaponRunner'
        const helper = art.campusNpcs.find((npc) => npc.role === 'teacherPatrol')
        const helperFrame = art.enemyRunStrip.npcTeacher
        const aidHeight = 112
        const aidWidth = helperFrame ? aidHeight * helperFrame.frameWidth / Math.max(1, helperFrame.frameHeight) : helper?.image?.naturalWidth ? aidHeight * helper.image.naturalWidth / helper.image.naturalHeight : 56
        const id = game.nextId++
        game.targets.set(id, { id, type, x: WIDTH + 36, y: FLOOR - aidHeight, h: aidHeight, w: aidWidth, speed: type === 'fieldMedic' ? 128 : 108, phase: random() * Math.PI * 2 })
        game.liveIds.add(id)
        game.aidSpawnIndex += 1
        game.nextAidAt = now + 18000
      }
      if (now >= game.nextPickupAt && game.targets.size < 3) {
        const category = randomPassion()
        const heights = [430, 330, 380]
        const y = heights[Math.floor(random() * heights.length)]
        const id = game.nextId++
        game.targets.set(id, { id, type: 'passion', category, label: randomChoice(PASSIONS[category]), x: WIDTH + 10, y, baseY: y, phase: random() * Math.PI * 2, w: 120, h: 60, speed: 22 })
        game.liveIds.add(id)
        game.nextPickupAt = now + 4800
      }
    }

    const removeTarget = (target) => {
      game.targets.delete(target.id)
      game.liveIds.delete(target.id)
    }

    const reload = (now) => {
      if (game.ammo === 12) return
      game.ammo = MAGAZINE_SIZE
      game.nextShotAt = Math.max(game.nextShotAt, now + 220)
      playReload()
      if (now - game.lastReloadLine >= 8000) { game.lastReloadLine = now; say('reload') }
    }

    const spawnPixelBurst = (x, y, color, now, count = 5) => {
      for (let index = 0; index < count && game.particles.length < 60; index += 1) {
        const angle = (Math.PI * 2 * index) / count + random() * .35
        const speed = 45 + random() * 125
        game.particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 35, size: 3 + Math.floor(random() * 4), end: now + 260 + random() * 180, color })
      }
    }

    const queueVocationalScenario = (now) => {
      if (game.scenarioQuestionIndex >= VOCATIONAL_SCENARIOS.length || game.activeScenarioQueued) return
      art.loadEnemyArt(game.levelIndex + 1)
      const wallNow = performance.now()
      game.activeScenarioQueued = true
      game.paused = true
      game.pauseWallAt = wallNow
      game.pauseStartedAt = now
      for (const target of [...game.targets.values()]) if (target.type === 'passion') removeTarget(target)
      game.enemyBullets.length = 0
      game.enemyMarkers.length = 0
      game.groundHazards.length = 0
      game.shockwaves.length = 0
      game.input.left = false; game.input.right = false; game.input.fire = false; game.input.jump = false
      game.keyInput.left = false; game.keyInput.right = false; game.keyInput.fire = false; game.keyInput.jump = false
      game.touchInput.left = false; game.touchInput.right = false; game.touchInput.fire = false; game.touchInput.jump = false
      startArcadeMusic('select')
      setSelectedScenarioCategory(null)
      setActiveScenarioIndex(game.scenarioQuestionIndex)
    }

    const hitTarget = (target, now, fromGrenade = false) => {
      game.hits += 1
      if (target.type === 'colossus') {
        if (now < target.nextHitAt) return
        target.hp -= 1; target.nextHitAt = now + 160; game.score += 80
        target.x += 4; game.explosions.push({ x: target.x + target.w / 2, y: target.y + target.h * .52, start: now, duration: 280, color: palette.moros })
        spawnPixelBurst(target.x + target.w / 2, target.y + target.h * .5, palette.moros, now, 6)
        if (target.hp <= 0) { removeTarget(target); game.shockwaves.push({ x: target.x + target.w / 2, y: FLOOR - 13, radius: 18, vx: (target.facingDirection || -1) * 250, end: now + 1200, color: '#ff794f' }); playExplosion() }
        else playArcadeSfx('bossHit')
        return
      }
      if (target.type === 'boss') {
        if (target.hp <= 0 || game.bossDefeatPending) return
        if (now < target.nextHitAt) return
        const damage = (now < target.recoveryUntil ? 2 : 1) + (fromGrenade ? 2 : 0)
        target.hp = Math.max(0, target.hp - damage)
        if (!target.dashUntil) target.x += 7
        target.nextHitAt = now + (damage > 1 ? 380 : 580)
        target.flashUntil = now + 150
        game.score += damage > 1 ? 390 : 250
        game.shakeUntil = now + 90
        game.shakeDuration = 90
        game.shakeMagnitude = 3
        playArcadeSfx('bossHit')
        spawnPixelBurst(target.x + target.w / 2, target.y + target.h * .52, '#ff7894', now, 8)
        game.explosions.push({ x: target.x + target.w / 2, y: target.y + target.h * .52, start: now, duration: 400, color: palette.moros })
        if (target.hp <= 0) {
          game.bossDefeatPending = true
          game.lastDefeatedVillain = 'MOROS'
          game.input.fire = false
          playExplosion()
          game.banner = { title: '¡MOROS DERROTADO!', subtitle: 'EL DOMINIO SE DISUELVE', color: '#69f5d8', until: now + 3600 }
          say('bossDefeated')
          giveMorosLine(game, 'defeated', now, true)
          game.missionFinishPending = true
          game.countdownZeroUntil = now + 850
        } else if (target.hp > 1 && now - game.lastBossLineAt >= 2000) {
          game.lastBossLineAt = now
          say('bossHit')
          giveMorosLine(game, 'strike', now)
        }
        return
      }
      const archetype = ENEMY_ARCHETYPE_BY_TYPE[target.type]
      if (archetype) {
        if (now < target.nextHitAt || target.defeated) return
        const damage = (target.state === 'recovery' ? 2 : 1) + (fromGrenade ? 3 : 0)
        target.hp = Math.max(0, target.hp - damage)
        target.nextHitAt = now + 190
        target.flashUntil = now + 135
        target.x += 11
        game.score += damage === 2 ? 210 : 90
        game.shakeUntil = now + 82; game.shakeDuration = 82; game.shakeMagnitude = 2.8
        spawnPixelBurst(target.x + target.w / 2, target.y + target.h * .48, archetype.color, now, 8)
        game.explosions.push({ x: target.x + target.w / 2, y: target.y + target.h * .48, start: now, duration: 220, color: archetype.color, maxRadius: 15 })
        if (target.hp <= 0) {
          target.defeated = true
          target.deathAt = now
          target.deathUntil = now + 720
          target.queueScenarioAfterDeath = true
          target.state = 'defeated'
          game.lastDefeatedVillain = archetype.name
          game.gemCounts[archetype.category] += 1
          game.enemyDefeats += 1
          game.xp += 220
          game.freedom += 90
          game.streak = Math.min(game.streak + 1, 8)
          game.explosions.push({ x: target.x + target.w / 2, y: target.y + target.h / 2, start: now, duration: 360, color: archetype.color })
          playExplosion()
        } else {
          playArcadeSfx('bossHit')
        }
        return
      }
      if (target.type === 'passion') {
        game.gemCounts[target.category] += 1
        game.passionHits += 1
        game.score += 500
        game.xp += 500
        game.streak += 1
        if (game.passionHits % 2 === 0) say('passionHit')
        if (game.streak === 3) say('streak')
      } else if (target.type === 'shadow' || target.type === 'drone') {
        game.score += 100
        game.freedom += 75
        game.streak = 0
        say('shadowHit')
      }
      playExplosion()
      game.explosions.push({ x: target.x + target.w / 2, y: target.y + target.h / 2, start: now, duration: 330, color: target.type === 'passion' ? GEM_CATEGORIES[target.category].color : palette.moros })
      removeTarget(target)
      spawnPixelBurst(target.x + target.w / 2, target.y + target.h / 2, target.type === 'passion' ? GEM_CATEGORIES[target.category].color : palette.moros, now)
    }

    const throwGrenade = () => {
      const now = simulationNow()
      if (game.done || game.paused || !game.started || game.grenadesLeft <= 0) return
      const direction = game.facing || 1
      game.grenadesLeft -= 1
      game.grenades.push({ x: game.x + game.playerWidth * .62, y: game.y + HERO_HEIGHT * .52, vx: direction * 330, vy: -350, fuseAt: now + 760, bounced: false })
      playArcadeSfx('confirm')
    }

    const detonateGrenade = (grenade, now) => {
      const radius = 205
      game.explosions.push({ x: grenade.x, y: grenade.y, start: now, duration: 520, color: palette.accent, maxRadius: radius })
      game.shakeUntil = now + 180; game.shakeDuration = 180; game.shakeMagnitude = 4
      playExplosion()
      for (const target of [...game.targets.values()]) {
        if (!['shadow', 'drone', 'colossus', 'boss'].includes(target.type) && !ENEMY_ARCHETYPE_BY_TYPE[target.type]) continue
        const centerX = target.x + target.w / 2
        const centerY = target.y + target.h / 2
        if (Math.hypot(centerX - grenade.x, centerY - grenade.y) <= radius) hitTarget(target, now, true)
      }
      game.enemyBullets = game.enemyBullets.filter((bullet) => Math.hypot(bullet.x - grenade.x, bullet.y - grenade.y) > radius)
      spawnPixelBurst(grenade.x, grenade.y, palette.accent, now, 18)
    }

    const beginEnemyAttack = (target, now) => {
      const archetype = ENEMY_ARCHETYPE_BY_TYPE[target.type]
      if (!archetype) return
      target.state = 'windup'
      target.attackStartedAt = now
      target.stateUntil = now + target.attackWindup
      target.attackFired = false
      const playerCenter = game.x + game.playerWidth / 2
      const enemyCenter = target.x + target.w / 2
      target.facingDirection = playerCenter <= enemyCenter ? -1 : 1
      target.attackDirection = target.facingDirection
      const marker = (x, shape, width = 42, y = FLOOR - 9) => ({ x, y, shape, width, color: archetype.color, startAt: now, until: target.stateUntil, ownerId: target.id })
      if (target.type === 'forja') {
        target.attackMarkerX = Math.max(40, Math.min(WIDTH - 40, target.x + (target.attackDirection < 0 ? -26 : target.w + 26)))
        game.enemyMarkers.push(marker(target.attackMarkerX, 'gearSweep', 94))
      } else if (target.type === 'hacker') {
        target.attackMarkerX = playerCenter
        target.attackMarkerY = Math.max(70, game.y + HERO_HEIGHT * .55)
        game.enemyMarkers.push(marker(target.attackMarkerX, 'target', 60, target.attackMarkerY))
      } else if (target.type === 'construccion') {
        target.attackMarkerX = Math.max(100, Math.min(WIDTH - 100, playerCenter + (random() < .5 ? -125 : 125)))
        game.enemyMarkers.push(marker(target.attackMarkerX, 'faultZone', 86))
      } else if (target.type === 'energia') {
        target.attackLanes = [-105, 0, 105].map((offset) => Math.max(34, Math.min(WIDTH - 34, playerCenter + offset)))
        target.attackLanes.forEach((x) => game.enemyMarkers.push(marker(x, 'column', 40, 225)))
      } else if (target.type === 'logistica') {
        target.attackMarkerX = Math.max(80, Math.min(WIDTH - 80, playerCenter + (random() < .5 ? 90 : -90)))
        game.enemyMarkers.push(marker(target.attackMarkerX, 'cargoDrop', 78))
      } else {
        target.attackMarkerX = Math.max(90, Math.min(WIDTH - 90, playerCenter + (random() < .5 ? 105 : -105)))
        game.enemyMarkers.push(marker(target.attackMarkerX, 'sporeCloud', 112))
      }
      playArcadeSfx('bossAttack')
    }

    const launchEnemyAttack = (target, now) => {
      const archetype = ENEMY_ARCHETYPE_BY_TYPE[target.type]
      if (!archetype || target.attackFired) return
      target.attackFired = true
      const source = { type: target.type, x: target.x, speed: target.speed }
      if (target.type === 'forja') {
        game.shockwaves.push({ x: target.attackMarkerX, y: FLOOR - 16, vx: (target.attackDirection || -1) * 275, radius: 17, end: now + 2350, color: archetype.color, source, style: 'forja-gear' })
      } else if (target.type === 'hacker') {
        const startX = target.x + (target.attackDirection < 0 ? -10 : target.w + 10); const startY = target.y + target.h * .42
        const dx = target.attackMarkerX - startX; const dy = target.attackMarkerY - startY
        const length = Math.max(1, Math.hypot(dx, dy)); const speed = 245
        game.enemyBullets.push({ x: startX, y: startY, vx: dx / length * speed, vy: dy / length * speed, radius: 10, color: archetype.color, ownerType: 'hacker' })
      } else if (target.type === 'construccion') {
        game.groundHazards.push({ type: 'rockRidge', x: target.attackMarkerX - 39, y: FLOOR - 40, w: 78, h: 40, activeAt: now + 180, endAt: now + 1750, color: archetype.color, source, hitHero: false })
      } else if (target.type === 'energia') {
        target.attackLanes.forEach((x, index) => game.enemyBullets.push({ x, y: 225, vx: 0, vy: 350 + (index === 1 ? 20 : 0), radius: 11, color: archetype.color, ownerType: 'energy' }))
      } else if (target.type === 'logistica') {
        const startX = target.x + (target.attackDirection < 0 ? -12 : target.w + 12)
        const startY = FLOOR - 58
        const landingX = target.attackMarkerX
        const flightTime = Math.max(.42, Math.min(.82, Math.abs(startX - landingX) / 245))
        const gravity = 520
        const vy = (FLOOR - 18 - startY - .5 * gravity * flightTime * flightTime) / flightTime
        game.enemyBullets.push({ x: startX, y: startY, vx: (landingX - startX) / flightTime, vy, gravity, radius: 21, bounces: 0, color: archetype.color, ownerType: 'logistics' })
      } else if (target.type === 'biologia') {
        game.groundHazards.push({ type: 'toxicMist', x: target.attackMarkerX - 56, y: FLOOR - 44, w: 112, h: 44, activeAt: now + 170, endAt: now + 2250, color: archetype.color, source, hitHero: false })
      }
    }

    const takeDamage = (target, now) => {
      if (now < game.invulnerableUntil) return
      game.lives = Math.max(0, game.lives - 1)
      game.invulnerableUntil = now + 1450
      game.flashUntil = now + 260
      game.damageFlashUntil = now + 205
      game.shakeUntil = now + 150
      game.shakeDuration = 150
      game.shakeMagnitude = 5
      game.x = Math.max(40, game.x - 24)
      game.rig.vx = -185
      game.rig.hurtUntil = now + 260
      game.rig.vy = -155
      game.onGround = false
      game.streak = 0
      if (target.type === 'boss') {
        target.x = WIDTH + 100
        target.speed = 0
        target.retreatUntil = now + 650
      } else if (ENEMY_ARCHETYPE_BY_TYPE[target.type]) {
        target.x = Math.max(game.x + game.playerWidth + 12, target.x + 58)
        target.speed = ENEMY_ARCHETYPE_BY_TYPE[target.type].speed * (1.06 + game.levelIndex * .045)
        target.state = 'recovery'
        target.stateUntil = now + 950
        target.nextAttackAt = now + 2200
        target.attackFired = true
        game.enemyMarkers = game.enemyMarkers.filter((marker) => marker.ownerId !== target.id)
      } else {
        target.x = game.x + 18
        target.speed = 0
      }
      playDamage()
      if (game.lives > 1) say('damage')
      if (game.lives === 1 && !game.lowLivesNotified) { game.lowLivesNotified = true; say('lowLives') }
      if (game.lives === 0 && !game.deathAt) game.deathAt = now
      if (game.deathAt && now - game.deathAt > 760) finishGame()
    }

    const syncInput = () => {
      for (const action of ['left', 'right', 'fire', 'jump']) game.input[action] = Boolean(game.keyInput[action] || game.touchInput[action] || game.gamepadInput[action])
    }
    const simulationNow = () => performance.now() - game.timeOffset
    const triggerDash = () => {
      const now = simulationNow()
      const rig = game.rig
      if (game.done || game.paused || now < rig.dashCooldownUntil) return
      const axis = Number(game.input.right) - Number(game.input.left)
      rig.dashDirection = axis || game.facing || 1
      rig.dashUntil = now + 190
      rig.dashCooldownUntil = now + 900
      game.invulnerableUntil = Math.max(game.invulnerableUntil, now + 220)
      game.dashFlashUntil = now + 230
      playArcadeSfx('dash')
    }
    const togglePause = (wallNow = performance.now()) => {
      if (game.done || game.activeScenarioQueued || portraitModeRef.current) return
      if (!game.paused) {
        game.paused = true
        game.pauseWallAt = wallNow
        game.pauseStartedAt = wallNow - game.timeOffset
        stopArcadeMusic()
      } else {
        game.timeOffset += wallNow - game.pauseWallAt
        game.paused = false
        game.lastTime = wallNow - game.timeOffset
        startArcadeMusic(game.wave >= 3 ? 'boss' : 'battle')
      }
    }
    let startWasPressed = false
    let gamepadWasConnected = false
    const updateGamepad = (wallNow) => {
      const gamepad = typeof navigator !== 'undefined' ? Array.from(navigator.getGamepads?.() || []).find(Boolean) : null
      const connected = Boolean(gamepad)
      if (connected !== gamepadWasConnected) {
        gamepadWasConnected = connected
        game.gamepadConnected = connected
        if (!connected) { game.gamepadInput.left = false; game.gamepadInput.right = false; game.gamepadInput.fire = false; game.gamepadInput.jump = false }
      }
      if (!gamepad) { syncInput(); return }
      const buttons = gamepad.buttons || []
      const pressed = (index) => Boolean(buttons[index]?.pressed || (buttons[index]?.value || 0) > .5)
      const axis = Number(gamepad.axes?.[0]) || 0
      const wasJumping = game.gamepadInput.jump
      const wasDashing = game.gamepadInput.dash
      const wasThrowing = game.gamepadInput.grenade
      game.gamepadInput.left = axis < -.28 || pressed(14)
      game.gamepadInput.right = axis > .28 || pressed(15)
      game.gamepadInput.jump = pressed(0)
      game.gamepadInput.fire = pressed(2) || pressed(7)
      game.gamepadInput.dash = pressed(1)
      game.gamepadInput.grenade = pressed(3)
      if (game.gamepadInput.dash && !wasDashing) triggerDash()
      if (game.gamepadInput.grenade && !wasThrowing) throwGrenade()
      if (game.gamepadInput.jump && !wasJumping && !game.done && !game.paused) {
        game.rig.jumpQueued = true; game.rig.jumpQueuedAt = wallNow - game.timeOffset; playArcadeSfx('jump')
      }
      const startPressed = pressed(9)
      if (startPressed && !startWasPressed) togglePause(wallNow)
      startWasPressed = startPressed
      if (game.paused) {
        game.gamepadInput.left = false; game.gamepadInput.right = false; game.gamepadInput.fire = false; game.gamepadInput.jump = false
      }
      syncInput()
    }
    const keyDown = (event) => {
      const key = event.key.toLowerCase()
      if (['arrowleft', 'arrowright', 'arrowup', ' ', 'a', 'd', 'w', 'r', 'g', 'escape', 'shift'].includes(key)) event.preventDefault()
      if (key === 'arrowleft' || key === 'a') game.keyInput.left = true
      if (key === 'arrowright' || key === 'd') game.keyInput.right = true
      if (key === ' ') game.keyInput.fire = true
      if (key === 'shift' && !event.repeat) triggerDash()
      if (key === 'g' && !event.repeat) throwGrenade()
      if ((key === 'arrowup' || key === 'w') && !game.done && !game.input.jump) { game.keyInput.jump = true; game.rig.jumpQueued = true; game.rig.jumpQueuedAt = simulationNow(); playArcadeSfx('jump') }
      if (key === 'escape') togglePause()
      syncInput()
      if (key === 'r') reload(simulationNow())
    }
    const keyUp = (event) => {
      const key = event.key.toLowerCase()
      if (key === 'arrowleft' || key === 'a') game.keyInput.left = false
      if (key === 'arrowright' || key === 'd') game.keyInput.right = false
      if (key === ' ') game.keyInput.fire = false
      if (key === 'arrowup' || key === 'w') game.keyInput.jump = false
      syncInput()
    }
    const control = (event) => {
      const { action, phase } = typeof event.detail === 'string' ? { action: event.detail, phase: 'tap' } : event.detail
      if (action === 'reload' && phase !== 'up') { reload(simulationNow()); return }
      if (action === 'dash' && phase !== 'up') { triggerDash(); return }
      if (action === 'grenade' && phase !== 'up') { throwGrenade(); return }
      if (action === 'up') {
        const wasJumping = game.input.jump
        game.touchInput.jump = phase !== 'up'
        syncInput()
        if (!wasJumping && game.input.jump && !game.done) { game.rig.jumpQueued = true; game.rig.jumpQueuedAt = simulationNow(); playArcadeSfx('jump') }
        if (phase === 'tap') window.setTimeout(() => { game.touchInput.jump = false; syncInput() }, 140)
        return
      }
      const pressed = phase !== 'up'
      if (action === 'left') game.touchInput.left = pressed
      if (action === 'right') game.touchInput.right = pressed
      if (action === 'fire') game.touchInput.fire = pressed
      syncInput()
      if (phase === 'tap') window.setTimeout(() => {
        if (action === 'left') game.touchInput.left = false
        if (action === 'right') game.touchInput.right = false
        if (action === 'fire') game.touchInput.fire = false
        syncInput()
      }, 180)
    }
    window.addEventListener('keydown', keyDown)
    window.addEventListener('keyup', keyUp)
    window.addEventListener('edunexa:arcade-control', control)
    spawnInterval = window.setInterval(spawn, 1320)
    const stopHandle = () => stopArcadeMusic()
    window.addEventListener('pagehide', stopHandle)

    const draw = (wallNow) => {
      if (stopped) return
      updateGamepad(wallNow)
      const now = game.paused ? game.pauseStartedAt : wallNow - game.timeOffset
      // Let motion catch up on slower laptops while bounding large tab-switch stalls.
      const dt = Math.min(.065, Math.max(0, (now - game.lastTime) / 1000))
      const elapsedTime = game.startTime ? (now - game.startTime) / 1000 : 0
      game.lastTime = now
      if (game.weaponMode === 'spread' && now >= game.weaponUntil) game.weaponMode = 'rifle'
      ctx.imageSmoothingEnabled = false
      if (game.missionFinishPending && !game.done && !game.paused && now >= game.countdownZeroUntil) finishGame()
      if (!game.done && !game.paused && !game.missionFinishPending) {
        const wave = game.levelIndex < 2 ? 1 : game.levelIndex < ENEMY_ARCHETYPES.length ? 2 : 3
        if (wave !== game.wave) {
          game.wave = wave
          if (wave === 2) { game.waveTransitionAt = now; startArcadeMusic('battle'); game.banner = { title: 'EL DOMINIO AVANZA', subtitle: 'LOS CASOS TE ABREN CAMINO · MOROS SE ACERCA', color: palette.moros, until: now + 2200 }; game.flashUntil = now + 140; game.shakeUntil = now + 360; game.shakeDuration = 360; game.shakeMagnitude = 4; playNavigate(); say('wave2') }
          if (wave === 3) { startArcadeMusic('boss'); game.banner = { title: `NIVEL ${LEVEL_COUNT} · MOROS`, subtitle: 'JEFE FINAL · ESQUIVA Y ATACA AL EXPONERSE', color: palette.moros, until: now + 2600 }; playNavigate(); say('wave3') }
        }
        if (now >= game.missionEndAt && !game.missionFinishPending) {
          game.missionFinishPending = true
          game.countdownZeroUntil = now + 850
          game.input.left = false; game.input.right = false; game.input.fire = false; game.input.jump = false
          game.banner = { title: game.bossDefeatPending ? '¡MISIÓN COMPLETADA!' : '¡FIN DEL TIEMPO!', subtitle: game.bossDefeatPending ? 'CAMPUS ESTABILIZADO · BUEN TRABAJO' : 'ELIGE TU CAMINO Y VUELVE A INTENTARLO', color: palette.accent, until: now + 850 }
        }
        if (!game.done && !game.missionFinishPending) {
          const rigFrame = stepMetalSlugRig(game, dt, now, 1, WIDTH)
          if (rigFrame.scrollDelta) {
            game.worldDistance = Math.max(0, game.worldDistance + rigFrame.scrollDelta)
            for (const target of game.targets.values()) target.x -= rigFrame.scrollDelta
            for (const list of [game.bullets, game.enemyBullets, game.enemyMarkers, game.groundHazards, game.shells, game.dust, game.particles, game.explosions, game.shockwaves]) for (const item of list) item.x -= rigFrame.scrollDelta
          }
          const secondsLeft = Math.ceil((game.missionEndAt - now) / 1000)
          if (secondsLeft <= 10 && secondsLeft > 0) {
            if (!game.finalCountdownStarted) {
              game.finalCountdownStarted = true
              game.banner = { title: game.bossDefeatPending ? '¡EXTRACCIÓN INMINENTE!' : '¡COLAPSO INMINENTE!', subtitle: 'ABANDONA EL CAMPUS · 10 SEGUNDOS', color: palette.moros, until: now + 2500 }
            }
            if (game.lastCountdownSecond !== secondsLeft) {
              game.lastCountdownSecond = secondsLeft
              playArcadeSfx('countdown')
              if (secondsLeft <= 3) { game.shakeUntil = now + 120; game.shakeDuration = 120; game.shakeMagnitude = 3 }
            }
          }
          if (game.input.fire && now >= game.nextShotAt) {
            if (game.ammo === 0) reload(now)
            else {
              const spreadShot = game.weaponMode === 'spread' && now < game.weaponUntil
              game.ammo -= 1
              game.shots += 1
              game.nextShotAt = now + (spreadShot ? 290 : 165)
              game.recoilOffset = 9
              game.rig.shotRecoil = 14
              game.muzzleFlashUntil = now + 118
              game.shells.push({ x: game.x + game.playerWidth * .72, y: game.y + HERO_HEIGHT * .5, vx: -75 - random() * 55, vy: -155 - random() * 45, rotation: 0, spin: 8 + random() * 8, bounces: 0 })
              const direction = game.facing || 1
              const originX = game.x + game.playerWidth * (direction > 0 ? .86 : .14)
              const originY = game.y + HERO_HEIGHT * .5
              const spreadAngles = spreadShot ? [-.17, 0, .17] : [0]
              spreadAngles.forEach((angle) => game.bullets.push({ x: originX, y: originY, vx: 850 * direction, vy: angle * 850, direction, color: spreadShot ? palette.accent : hero?.color || '#55e8ff', family: hero?.id || 'tech' }))
              playHeroWeaponSfx(hero?.id || 'tech')
            }
          }
          for (const bullet of game.bullets) { bullet.x += bullet.vx * dt; bullet.y += (bullet.vy || 0) * dt }
          game.bullets = game.bullets.filter((bullet) => bullet.x > -60 && bullet.x < WIDTH + 60)
          for (let index = game.grenades.length - 1; index >= 0; index -= 1) {
            const grenade = game.grenades[index]
            grenade.x += grenade.vx * dt
            grenade.y += grenade.vy * dt
            grenade.vy += 690 * dt
            grenade.vx *= Math.max(.96, 1 - dt * .5)
            if (grenade.y >= FLOOR - 12 && !grenade.bounced) { grenade.y = FLOOR - 12; grenade.vy *= -.38; grenade.vx *= .58; grenade.bounced = true }
            if (now >= grenade.fuseAt) { detonateGrenade(grenade, now); game.grenades.splice(index, 1) }
          }
          const minionAttackBusy = [...game.targets.values()].some((target) => target.type !== 'boss' && (target.state === 'windup' || target.state === 'attack'))
          if (game.boss && game.boss.hp > 0 && !minionAttackBusy && !(game.boss.retreatUntil && now < game.boss.retreatUntil) && now >= game.boss.recoveryUntil && now >= game.bossNextAttackAt && game.boss.shootUntil <= now) {
            game.boss.attackStartedAt = now
            game.boss.volleyFired = false
            game.boss.attackPattern = game.boss.attackPatternIndex % (game.boss.hp <= 7 ? 4 : 3)
            game.boss.attackPatternIndex += 1
            game.boss.shootUntil = now + 1450
            game.bossNextAttackAt = now + (game.boss.hp <= 2 ? 2400 : 3150)
            playArcadeSfx('bossAttack')
            const warnings = [
              ['MOROS CARGA SU BRAZO ELÉCTRICO', 'MUÉVETE PARA ROMPER EL RASTREO'],
              ['MOROS LEVANTA EL ESCUDO', 'SALTA EL IMPACTO DEL SUELO'],
              ['EL NÚCLEO MARCA EL CAMPUS', 'SAL DE LAS LÍNEAS ROJAS'],
              ['EL NÚCLEO SE DESBORDA', 'ESQUIVA LAS DOS DESCARGAS'],
            ][game.boss.attackPattern]
            game.banner = { title: warnings[0], subtitle: warnings[1], color: palette.moros, until: now + 1450 }
            if (game.boss.attackPattern === 2 || game.boss.attackPattern === 3) {
              const center = game.x + game.playerWidth / 2
              const offsets = game.boss.attackPattern === 3 ? [-82, 82] : [-112, 0, 112]
              offsets.forEach((offset) => game.enemyMarkers.push({ x: Math.max(34, Math.min(WIDTH - 34, center + offset)), y: 86, shape: 'column', width: 42, color: game.boss.attackPattern === 3 ? palette.accent : palette.moros, startAt: now, until: now + 890 }))
            }
            giveMorosLine(game, 'attack', now)
          }
          if (game.boss && game.boss.hp > 0 && game.boss.shootUntil > now && !game.boss.volleyFired && now - game.boss.attackStartedAt >= 890) {
            game.boss.volleyFired = true
            const pattern = game.boss.attackPattern
            if (pattern === 0) {
              ;[-24, 0, 24].forEach((offset, index) => game.enemyBullets.push({ x: game.boss.x + game.boss.w * .18, y: game.boss.y + game.boss.h * .56 + offset, vx: -295 - index * 12, vy: (index - 1) * 62, radius: index === 1 ? 15 : 12, angle: (index - 1) * .24, color: index === 1 ? '#79f5ff' : '#45cce8', ownerType: 'boss' }))
            } else if (pattern === 1) {
              game.shockwaves.push({ x: game.boss.x + game.boss.w * .12, y: FLOOR - 11, vx: -300, radius: 26, end: now + 2300, color: palette.accent, source: game.boss })
            } else {
              const center = game.x + game.playerWidth / 2
              const offsets = pattern === 3 ? [-82, 82] : [-112, 0, 112]
              offsets.forEach((offset, index) => game.enemyBullets.push({ x: Math.max(32, Math.min(WIDTH - 32, center + offset)), y: 78, vx: 0, vy: pattern === 3 ? 315 : 285, radius: pattern === 3 ? 14 : 12, color: pattern === 3 ? palette.accent : '#ff344f', ownerType: 'bossRain' }))
            }
          }
          if (game.boss && game.boss.attackStartedAt && game.boss.shootUntil <= now && game.boss.recoveryStartedAt !== game.boss.attackStartedAt) {
            game.boss.recoveryStartedAt = game.boss.attackStartedAt
            game.boss.recoveryUntil = now + 760
          }
          for (const bullet of game.enemyBullets) {
            bullet.x += bullet.vx * dt
            bullet.y += (bullet.vy || 0) * dt
            if (bullet.gravity) bullet.vy += bullet.gravity * dt
            if (bullet.ownerType === 'logistics' && bullet.y >= FLOOR - bullet.radius && bullet.bounces < 1) {
              bullet.y = FLOOR - bullet.radius; bullet.vy = -125; bullet.vx *= .66; bullet.bounces += 1
            }
          }
          game.enemyBullets = game.enemyBullets.filter((bullet) => bullet.x > -60 && bullet.y > -60 && bullet.y < HEIGHT + 60 && !(bullet.ownerType === 'logistics' && bullet.bounces > 0 && bullet.y >= FLOOR - bullet.radius && Math.abs(bullet.vx) < 28))
          for (const bullet of game.enemyBullets) {
              if (bullet.x + bullet.radius > game.x + 6 && bullet.x - bullet.radius < game.x + game.playerWidth - 6 && bullet.y + bullet.radius > game.y + 6 && bullet.y - bullet.radius < game.y + HERO_HEIGHT - 5) {
              bullet.x = -100
              const source = bullet.ownerType === 'boss' && game.boss ? game.boss : { type: bullet.ownerType || 'shadow', x: game.x, speed: 0 }
              takeDamage(source, now)
            }
          }
          for (const shell of game.shells) {
            shell.x += shell.vx * dt; shell.y += shell.vy * dt; shell.vy += 520 * dt; shell.rotation += shell.spin * dt
            if (shell.y >= FLOOR - 4 && shell.bounces < 1) { shell.y = FLOOR - 4; shell.vy *= -.34; shell.vx *= .55; shell.bounces += 1 }
          }
          game.shells = game.shells.filter((shell) => shell.y < HEIGHT + 20 && Math.abs(shell.vx) > 4)
          game.recoilOffset += (0 - game.recoilOffset) * Math.min(1, dt * 22)
          if ((game.input.left || game.input.right) && game.onGround && now - game.lastDustAt > 85) {
            game.lastDustAt = now
            game.dust.push({ x: game.x + game.playerWidth / 2 + (random() - .5) * 24, y: FLOOR - 3, vx: (random() - .7) * 35, vy: -14 - random() * 28, end: now + 320, size: 2 + Math.floor(random() * 3) })
          }
          for (const particle of game.dust) { particle.x += particle.vx * dt; particle.y += particle.vy * dt; particle.vy += 72 * dt }
          game.dust = game.dust.filter((particle) => particle.end > now)
          for (const wave of game.shockwaves) {
            wave.x += wave.vx * dt
            if (!wave.hitHero && game.onGround && wave.x < game.x + game.playerWidth && wave.x + wave.radius > game.x && wave.y > game.y + HERO_HEIGHT - 18) { wave.hitHero = true; takeDamage(wave.source || { type: 'shadow', x: game.x, speed: 0 }, now) }
          }
          game.shockwaves = game.shockwaves.filter((wave) => wave.end > now && wave.x > -40)
          game.enemyMarkers = game.enemyMarkers.filter((marker) => marker.until > now)
          game.groundHazards = game.groundHazards.filter((hazard) => hazard.endAt > now)
          for (const hazard of game.groundHazards) {
            const overlap = game.x + game.playerWidth - 8 > hazard.x && game.x + 8 < hazard.x + hazard.w && game.y + HERO_HEIGHT > hazard.y && game.y < hazard.y + hazard.h
            if (!hazard.hitHero && now >= hazard.activeAt && overlap && (game.onGround || game.y + HERO_HEIGHT > hazard.y + 6)) {
              hazard.hitHero = true
              takeDamage(hazard.source, now)
            }
          }
          for (const target of game.targets.values()) {
            if (target.defeated) {
              if (now >= target.deathUntil) {
                removeTarget(target)
                if (target.queueScenarioAfterDeath) queueVocationalScenario(now)
              }
              continue
            }
            if ((target.type === 'boss' || target.type === 'colossus') && target.hp <= 0) continue
            const archetype = ENEMY_ARCHETYPE_BY_TYPE[target.type]
            if (archetype) {
              const enemyMotion = ENEMY_SPRITE_SETS[target.type]?.motion
              const walkArt = art.enemyWalk[target.type]
              if (walkArt && !target.artSized) {
                const height = 130
                const width = Math.round(height * walkArt.frameWidth / Math.max(1, walkArt.frameHeight))
                const previousRight = target.x + target.w
                target.w = width
                target.h = height
                target.x = Math.min(WIDTH - width - 18, Math.max(-width * .2, previousRight - width))
                target.y = FLOOR - height
                target.artSized = true
              }
              const playerCenter = game.x + game.playerWidth / 2
              const enemyCenter = target.x + target.w / 2
              // Hold the attack's facing through windup and impact so the sprite,
              // muzzle effects, and projectile all point in the same direction.
              if (target.state === 'windup' || target.state === 'attack') {
                target.facingDirection = target.attackDirection || target.facingDirection || -1
              } else {
                target.facingDirection = playerCenter <= enemyCenter ? -1 : 1
              }
              const anotherEnemyAttacking = [...game.targets.values()].some((other) => other.id !== target.id && (other.state === 'windup' || other.state === 'attack'))
              const bossBusy = Boolean(game.boss && (game.boss.shootUntil > now || game.boss.dashUntil > now || game.boss.jumpUntil > now))
              const distanceToHero = Math.abs(enemyCenter - playerCenter)
              if (target.state === 'approach' && distanceToHero < 720 && now >= target.nextAttackAt && !anotherEnemyAttacking && !bossBusy) beginEnemyAttack(target, now)
              if (target.state === 'windup' && now >= target.stateUntil - 150 && !target.attackFired) {
                launchEnemyAttack(target, now)
                target.state = 'attack'
                target.strikeStartedAt = now
                target.stateUntil = now + (enemyMotion?.attack?.strikeMs || 400)
                game.enemyMarkers = game.enemyMarkers.filter((marker) => marker.ownerId !== target.id)
              }
              if (target.state === 'attack' && now >= target.stateUntil) {
                target.state = 'recovery'
                target.stateUntil = now + (enemyMotion?.attack?.recoveryMs || 760)
                target.recoveryStartedAt = now
              } else if (target.state === 'recovery' && now >= target.stateUntil) {
                target.state = 'approach'
                target.nextAttackAt = now + target.attackCooldown
              }
              if (target.state === 'approach') {
                const stopDistance = game.playerWidth / 2 + target.w / 2 + 46
                const gap = Math.max(0, distanceToHero - stopDistance)
                const approachSpeed = Math.min(target.speed, gap * 2.4)
                target.approachSpeed = approachSpeed
                if (approachSpeed > 0) target.x += target.facingDirection * approachSpeed * dt
                const stepLength = enemyMotion?.stride || Math.max(34, target.w * .32)
                target.walkPhase = (target.walkPhase || 0) + (approachSpeed * dt / stepLength) * Math.PI * 2
                const walkPhase = target.walkPhase + target.phase * 1.6
                target.y = FLOOR - target.h
                if (approachSpeed > 1 && now >= target.nextFootstepAt) {
                  const stepInterval = Math.max(240, Math.min(620, stepLength * .5 / Math.max(1, approachSpeed) * 1000))
                  target.nextFootstepAt = now + stepInterval * (.9 + random() * .2)
                  if (game.dust.length < 70) game.dust.push({ x: target.x + target.w * (Math.sin(walkPhase) > 0 ? .34 : .66), y: FLOOR - 2, vx: -target.facingDirection * (18 + random() * 24), vy: -10 - random() * 18, end: now + 250, size: 2 + Math.floor(random() * 2), color: archetype.color })
                }
              }
            }
            if ((target.type === 'shadow' || target.type === 'drone' || target.type === 'colossus') && now >= (target.nextShotAt || 0)) {
              target.nextShotAt = now + (target.type === 'colossus' ? 2600 : target.type === 'drone' ? 3200 : 3800)
              target.shootUntil = now + 145
              if (target.type === 'drone') game.enemyBullets.push({ x: target.x + target.w / 2, y: target.y + target.h, vx: -12, vy: 190, radius: 10, color: palette.moros, ownerType: 'drone' })
              else if (target.type === 'colossus') game.enemyBullets.push({ x: target.x + 10, y: FLOOR - 15, vx: -235, vy: 0, radius: 14, color: palette.accent, ownerType: 'colossus' })
              else game.enemyBullets.push({ x: target.x + 10, y: target.y + 62, vx: -190, vy: 0, radius: 9, color: palette.moros, ownerType: 'shadow' })
            }
            if (target.type === 'boss' && target.retreatUntil && now < target.retreatUntil) target.x = WIDTH - target.w * .4
            else {
              if (target.type === 'boss' && target.retreatUntil) { target.retreatUntil = 0; target.x = Math.min(target.x, WIDTH - target.w * .38); target.speed = 22 }
              if (target.type === 'boss' && !target.dashUntil && now >= target.nextDashAt && now >= target.recoveryUntil && target.shootUntil <= now && !minionAttackBusy) {
                target.dashUntil = now + 520; target.nextDashAt = now + (target.hp <= 2 ? 1750 : 2250); target.speed = target.hp <= 2 ? 445 : 360
                game.banner = { title: '¡MOROS CARGA!', subtitle: 'SALTA O MUÉVETE PARA ESQUIVAR', color: palette.moros, until: now + 650 }
                giveMorosLine(game, 'dash', now)
              } else if (target.type === 'boss' && target.dashUntil && now >= target.dashUntil) {
                if (game.y < FLOOR - HERO_HEIGHT - 18 || game.x + game.playerWidth < target.x - 28) giveMorosLine(game, 'dodge', now)
                target.dashUntil = 0; target.speed = -78
              }
              if (target.type === 'boss' && now >= target.nextTeleportAt && !target.dashUntil && !target.jumpUntil && now >= target.recoveryUntil && target.shootUntil <= now && !minionAttackBusy) {
                target.x = 540 + random() * 120
                target.nextTeleportAt = now + 4800
                target.flashUntil = now + 240
                game.shakeUntil = now + 120; game.shakeDuration = 120; game.shakeMagnitude = 4
              }
              if (target.type === 'boss' && !target.jumpUntil && now >= target.nextJumpAt && now >= target.recoveryUntil && target.shootUntil <= now && !minionAttackBusy) {
                target.jumpStartedAt = now; target.jumpUntil = now + 900; target.nextJumpAt = now + 3050; target._wasJumping = true
              }
              if (target.type === 'boss' && target.jumpUntil) {
                if (now < target.jumpUntil) {
                  const phase = Math.min(1, (now - target.jumpStartedAt) / (target.jumpUntil - target.jumpStartedAt))
                    target.y = target.baseY - Math.sin(phase * Math.PI) * target.h * .55
                } else {
                  target.jumpUntil = 0; target.y = target.baseY; target.landedUntil = now + 260
                  if (target._wasJumping) {
                    target._wasJumping = false
                    game.shockwaves.push({ x: target.x + target.w / 2, y: FLOOR - 13, radius: 13, vx: (target.facingDirection || -1) * 300, end: now + 1800, color: palette.moros })
                    game.shakeUntil = now + 260; game.shakeDuration = 260; game.shakeMagnitude = 8
                    for (let dustIndex = 0; dustIndex < 12; dustIndex += 1) game.particles.push({ x: target.x + target.w / 2 + (random() - .5) * 100, y: FLOOR - 9, end: now + 400, color: palette.moros })
                  }
                }
              }
              // Archetype villains move in the facing-relative approach block above.
              // Keep the legacy leftward lane motion only for the older enemy set.
              if (!archetype && target.type !== 'fieldMedic' && target.type !== 'weaponRunner') {
                target.x -= target.speed * dt * (target.state === 'recovery' ? .38 : 1)
              }
            }
            if (target.type === 'passion') target.y = target.baseY + Math.sin(now / 360 + target.phase) * 8
            if (target.type === 'fieldMedic' || target.type === 'weaponRunner') target.x -= target.speed * dt
            if (target.type === 'shadow') target.y = FLOOR - target.h + Math.sin(now / 230 + target.phase) * 8
            if (target.type === 'drone') target.y = target.baseY + Math.sin(now / 180 + target.phase) * 22
            const heroBox = { left: game.x + 7, right: game.x + game.playerWidth - 7, top: game.y + 7, bottom: game.y + HERO_HEIGHT - 2 }
            const aidRunner = target.type === 'fieldMedic' || target.type === 'weaponRunner'
            const targetBox = aidRunner
              ? { left: target.x + 6, right: target.x + target.w - 6, top: target.y + 5, bottom: target.y + target.h }
              : target.type === 'boss' || target.type === 'colossus' || archetype
              ? { left: target.x + target.w * .2, right: target.x + target.w * .8, top: target.y + 10, bottom: target.y + target.h }
              : target.type === 'shadow'
              ? { left: target.x + target.w * .2, right: target.x + target.w * .82, top: target.y + 8, bottom: target.y + target.h }
              : target.type === 'drone'
              ? { left: target.x + 8, right: target.x + target.w - 8, top: target.y + 5, bottom: target.y + target.h }
              : { left: target.x + 1, right: target.x + 53, top: target.y + 2, bottom: target.y + 54 }
            const overlap = heroBox.left < targetBox.right && heroBox.right > targetBox.left && heroBox.top < targetBox.bottom && heroBox.bottom > targetBox.top
            if (overlap && aidRunner) {
              if (target.type === 'fieldMedic') {
                if (game.lives < 5) {
                  game.lives = Math.min(5, game.lives + 1)
                  game.banner = { title: '¡APOYO DEL CAMPUS!', subtitle: '+1 VIDA · BOTIQUÍN RECIBIDO', color: palette.accent, until: now + 2100 }
                } else {
                  game.ammo = Math.min(MAGAZINE_SIZE, game.ammo + 10)
                  game.grenadesLeft = Math.min(3, game.grenadesLeft + 1)
                  game.banner = { title: '¡SUMINISTROS RECIBIDOS!', subtitle: '+10 BALAS · +1 GRANADA', color: palette.accent, until: now + 2100 }
                }
              } else {
                game.weaponMode = 'spread'
                game.weaponUntil = Math.max(now, game.weaponUntil) + 14000
                game.banner = { title: '¡ARMA DISPERSORA!', subtitle: 'DISPARA EN ABANICO · 14 SEGUNDOS', color: palette.accent, until: now + 2300 }
              }
              removeTarget(target)
              playArcadeSfx('confirm')
              spawnPixelBurst(target.x + target.w / 2, target.y + target.h / 2, target.type === 'fieldMedic' ? palette.accent : palette.accent, now, 12)
              continue
            }
            if (aidRunner && target.x < -target.w) { removeTarget(target); continue }
            if (overlap && (target.type === 'shadow' || target.type === 'drone' || target.type === 'boss' || target.type === 'colossus' || archetype) && (game.onGround || game.vy > 0)) takeDamage(target, now)
            for (let index = aidRunner ? -1 : game.bullets.length - 1; index >= 0; index -= 1) {
              const bullet = game.bullets[index]
              if (bullet.x >= targetBox.left - 26 && bullet.x <= targetBox.right + 26 && bullet.y >= targetBox.top - 26 && bullet.y <= targetBox.bottom + 26) {
                game.bullets.splice(index, 1)
                hitTarget(target, now)
                break
              }
            }
            if (target.type !== 'boss' && target.x < -target.w) removeTarget(target)
          }
          for (const particle of game.particles) { particle.x += (particle.vx || 0) * dt; particle.y += (particle.vy || 0) * dt; if (particle.vy != null) particle.vy += 170 * dt }
          game.particles = game.particles.filter((particle) => particle.end > now)
          game.explosions = game.explosions.filter((explosion) => now - explosion.start < explosion.duration)
        }
      }

      ctx.clearRect(0, 0, WIDTH, HEIGHT)
      const shake = now < game.shakeUntil ? game.shakeMagnitude * ((game.shakeUntil - now) / game.shakeDuration) : 0
      const shakeX = shake ? (random() * 2 - 1) * shake : 0
      const shakeY = shake ? (random() * 2 - 1) * shake : 0
      ctx.save()
      ctx.translate(shakeX, shakeY)
      const sceneCameraOffset = game.worldDistance
      ctx.imageSmoothingEnabled = true
      drawPanningBackdrop(ctx, art.campusBackground, sceneCameraOffset)
      const domainMix = game.wave === 1 ? 0 : game.wave === 2 ? Math.min(1, Math.max(0, (now - game.waveTransitionAt) / 1600)) : 1
      if (domainMix > 0) {
        ctx.save(); ctx.globalAlpha = domainMix; drawPanningBackdrop(ctx, art.domainBackground, sceneCameraOffset); ctx.restore()
      }
      ctx.translate(0, -gameplayCameraShiftY)
      ctx.imageSmoothingEnabled = false
      if (game.wave >= 2) {
        ctx.save(); ctx.globalAlpha = domainMix * (.1 + (Math.sin(now / 420) + 1) * .045); ctx.fillStyle = palette.moros; ctx.fillRect(0, 0, WIDTH, HEIGHT); ctx.restore()
      }
      if (game.wave >= 3) {
        for (let ember = 0; ember < 38; ember += 1) {
          const x = (ember * 263 + Math.floor(now / 27) * (ember % 3 + 1)) % WIDTH
          const y = (ember * 97 + Math.floor(now / 19) * (ember % 2 + 1)) % FLOOR
          ctx.globalAlpha = .25 + (ember % 5) * .12; ctx.fillStyle = ember % 4 ? palette.moros : '#ffac55'; ctx.fillRect(x, y, ember % 3 + 1, ember % 3 + 1)
        }
        ctx.globalAlpha = 1
      }
      drawWorldMotion(ctx, now, game.worldDistance, game.wave)
      drawForegroundDepth(ctx, now, game.worldDistance, game.wave)
      if (game.boss && game.boss.shootUntil > now && game.boss.attackPattern === 2) {
        const attackProgress = now - game.boss.attackStartedAt
        if (attackProgress > 150 && attackProgress < 610) {
          const aimX = game.x + game.playerWidth / 2
          ctx.save(); ctx.globalAlpha = .28 + Math.sin(now / 45) * .08
          for (const laneOffset of [-105, 0, 105]) {
            const x = Math.max(32, Math.min(WIDTH - 32, aimX + laneOffset))
            const lane = ctx.createLinearGradient(x - 18, 0, x + 18, 0)
            lane.addColorStop(0, 'rgba(255,40,70,0)'); lane.addColorStop(.5, palette.moros); lane.addColorStop(1, 'rgba(255,40,70,0)')
            ctx.fillStyle = lane; ctx.fillRect(x - 18, 58, 36, FLOOR - 58)
            ctx.fillStyle = palette.moros; ctx.fillRect(x - 18, FLOOR - 12, 36, 7)
          }
          ctx.restore()
        }
      }
      if (game.wave === 1 && elapsedTime < 9.6) {
        for (const npc of art.campusNpcs) {
          if (!npc.image.complete || !npc.image.naturalWidth) continue
          if (elapsedTime < npc.start) continue
          const walkPhase = (elapsedTime - npc.start) * npc.stepRate + npc.phase
          const worldX = npc.x + npc.direction * npc.speed * (elapsedTime - npc.start)
          const height = npc.height
          const strip = art.enemyRunStrip[npc.stripKey]
          const walkFrame = strip?.frames[Math.floor(walkPhase / (Math.PI * 2) * (strip.frameCount || 8)) % (strip.frameCount || 8)]
          const image = walkFrame || npc.image
          const width = height * image.width / Math.max(1, image.height)
          const bobAmount = npc.role === 'teacherPatrol' ? 1.8 : 3.2
          const bob = Math.abs(Math.sin(walkPhase * 2)) * bobAmount
          const screenX = Math.round(worldX - sceneCameraOffset)
          if (screenX + width < -16 || screenX > WIDTH + 16) continue
          const stepDust = (Math.sin(walkPhase * 2) + 1) / 2
          ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1
          ctx.fillStyle = 'rgba(22,31,37,.32)'
          ctx.beginPath(); ctx.ellipse(screenX + width / 2, npc.y + 2, width * (.22 + stepDust * .025), 3.2, 0, 0, Math.PI * 2); ctx.fill()
          ctx.translate(screenX + width / 2, npc.y - bob)
          const teacherNod = npc.role === 'teacherPatrol' ? Math.sin(walkPhase * .4) * .012 : 0
          ctx.rotate(Math.sin(walkPhase) * (npc.role === 'teacherPatrol' ? .006 : .014) + teacherNod)
          if (npc.direction < 0) ctx.scale(-1, 1)
          ctx.drawImage(image, -width / 2, -height, width, height)
          if (npc.role === 'studentJog' && stepDust > .94) {
            ctx.fillStyle = 'rgba(222,218,195,.3)'
            ctx.beginPath(); ctx.ellipse(-width * .22, -2, 4, 1.5, -.2, 0, Math.PI * 2); ctx.fill()
          } else if (npc.role === 'studentBrisk' && stepDust > .97) {
            ctx.fillStyle = 'rgba(255,226,154,.42)'
            ctx.beginPath(); ctx.ellipse(width * .2, -2, 2.1, 1.3, 0, 0, Math.PI * 2); ctx.fill()
          } else if (npc.role === 'teacherPatrol' && Math.sin(now * .0014 + npc.phase) > .965) {
            ctx.fillStyle = 'rgba(255,231,161,.8)'
            ctx.beginPath(); ctx.moveTo(width * .12, -height * .58 - 3); ctx.lineTo(width * .12 + 2, -height * .58); ctx.lineTo(width * .12, -height * .58 + 3); ctx.lineTo(width * .12 - 2, -height * .58); ctx.closePath(); ctx.fill()
          }
          ctx.restore()
        }
      }
      for (const target of game.targets.values()) {
        if (target.type === 'boss') {
          if (target.hp > 0 && target.x < WIDTH + 360) {
            const charging = now < target.shootUntil
            const attackProgress = charging ? Math.max(0, now - target.attackStartedAt) : 0
            const bossStrip = art.enemyRunStrip.moros
            const pattern = target.attackPattern || 0
            const isPhaseTwoAttack = pattern >= 2 && target.hp <= 7
            const chargeProgress = Math.min(1, attackProgress / 890)
            const attackFrame = charging
              ? isPhaseTwoAttack ? (chargeProgress < .84 ? 6 : 7)
                : pattern === 0 ? (chargeProgress < .84 ? 1 : 2)
                  : pattern === 1 ? (chargeProgress < .78 ? 3 : 4) : (chargeProgress < .84 ? 6 : 7)
              : now < target.recoveryUntil || now < target.flashUntil ? 5 : target.landedUntil > now ? 4 : target.dashUntil > now ? 2 : target.jumpUntil > now ? 6 : 0
            const bossFrame = bossStrip?.frames[attackFrame]
            const bossArt = bossFrame || art.boss
            const drawHeight = target.h
            // Every pose stays inside the same anchored box: attack-sheet cells have
            // different transparent margins, so deriving the size per frame makes
            // MOROS visibly jump and change scale during a move.
            const drawWidth = target.w
            const drawX = target.x
            const morosPhase = now * .0022 + target.id
            const idleBob = Math.sin(morosPhase) * 2.3 + (charging ? Math.sin(chargeProgress * Math.PI) * 5 : 0)
            const idleSway = Math.sin(morosPhase * .72) * 2.6
            const attackLean = charging
              ? (pattern === 0 ? -.055 : pattern === 1 ? .035 : -.025) * Math.sin(chargeProgress * Math.PI)
              : target.dashUntil > now ? -.07 : Math.sin(morosPhase * .6) * .018
            const bodyBreath = 1 + Math.sin(morosPhase * .8) * .012
            if (target.entryUntil > now) {
              const reveal = Math.min(1, (target.entryUntil - now) / 1250)
              const portalX = drawX + drawWidth * .52
              const portalY = FLOOR - drawHeight * .53
              ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .22 + reveal * .3
              ctx.strokeStyle = palette.moros; ctx.shadowColor = palette.moros; ctx.shadowBlur = 30
              ctx.lineWidth = 4
              ctx.beginPath(); ctx.ellipse(portalX, portalY, drawWidth * (.35 + reveal * .08), drawHeight * (.58 + reveal * .06), 0, 0, Math.PI * 2); ctx.stroke()
              ctx.lineWidth = 2; ctx.strokeStyle = '#ffc15f'
              for (let shard = 0; shard < 7; shard += 1) {
                const angle = now * .002 + shard * Math.PI * 2 / 7
                const inner = drawHeight * .22; const outer = drawHeight * (.38 + .06 * Math.sin(now / 55 + shard))
                ctx.beginPath(); ctx.moveTo(portalX + Math.cos(angle) * inner, portalY + Math.sin(angle) * inner)
                ctx.lineTo(portalX + Math.cos(angle) * outer, portalY + Math.sin(angle) * outer); ctx.stroke()
              }
              ctx.restore()
            }
            ctx.save(); ctx.imageSmoothingEnabled = false
            ctx.fillStyle = 'rgba(13,7,17,.48)'
            ctx.beginPath(); ctx.ellipse(drawX + drawWidth * .5, FLOOR - 2, drawWidth * .34, 7, 0, 0, Math.PI * 2); ctx.fill()
            ctx.shadowColor = charging ? '#ffae45' : palette.moros; ctx.shadowBlur = target.dashUntil > now ? 32 : charging ? 26 : 18
            ctx.translate(drawX + drawWidth / 2 + idleSway, target.y + drawHeight + idleBob)
            ctx.rotate(attackLean)
            ctx.scale(1, bodyBreath)
            if (now < target.flashUntil) ctx.filter = 'brightness(1.9) saturate(1.4)'
          ctx.drawImage(bossArt, -drawWidth / 2, -drawHeight, drawWidth, drawHeight)
            ctx.filter = 'none'
          if (!charging && target.recoveryUntil > now) {
            ctx.save(); ctx.textAlign = 'center'; ctx.font = '900 9px ui-monospace, Consolas, monospace'; ctx.fillStyle = '#ffe29b'; ctx.shadowColor = palette.accent; ctx.shadowBlur = 12
            ctx.fillText('NÚCLEO EXPUESTO · DAÑO DOBLE', 0, -drawHeight - 12, 240); ctx.restore()
          }
            if (charging) {
              const charge = Math.min(1, attackProgress / 600)
              if (target.attackPattern === 0) {
                ctx.translate(-drawWidth / 2 + drawWidth * .23, -drawHeight * .58)
                ctx.globalAlpha = .35 + charge * .5; ctx.strokeStyle = '#ffd064'; ctx.fillStyle = 'rgba(220,32,57,.32)'; ctx.lineWidth = 3; ctx.shadowBlur = 18
                ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(12, 0); ctx.lineTo(0, 12); ctx.lineTo(-12, 0); ctx.closePath(); ctx.fill(); ctx.stroke()
                ctx.rotate(now * .006); ctx.beginPath(); ctx.rect(-9 - charge * 9, -9 - charge * 9, 18 + charge * 18, 18 + charge * 18); ctx.stroke()
                for (let bolt = 0; bolt < 3; bolt += 1) {
                  const angle = now * .008 + bolt * Math.PI * 2 / 3
                  const orbit = 22 + charge * 10
                  ctx.fillStyle = bolt === 1 ? '#fff1b0' : '#55eaff'
                  ctx.beginPath(); ctx.arc(Math.cos(angle) * orbit, Math.sin(angle) * orbit, 3 + charge * 2, 0, Math.PI * 2); ctx.fill()
                  ctx.beginPath(); ctx.moveTo(Math.cos(angle) * 12, Math.sin(angle) * 12); ctx.lineTo(Math.cos(angle) * orbit, Math.sin(angle) * orbit); ctx.stroke()
                }
              } else if (target.attackPattern === 1) {
                ctx.translate(-drawWidth / 2 + drawWidth * .12, -7)
                ctx.globalAlpha = charge; ctx.strokeStyle = '#ff853e'; ctx.lineWidth = 5; ctx.shadowBlur = 22
                ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-8, 14); ctx.lineTo(4, 24); ctx.lineTo(-7, 38); ctx.stroke()
                ctx.globalAlpha = .25 + charge * .6; ctx.lineWidth = 3
                for (let ring = 0; ring < 3; ring += 1) {
                  const radius = drawWidth * (.16 + ring * .1 + charge * .12)
                  ctx.beginPath(); ctx.ellipse(-drawWidth * .12, 4, radius, 5 + ring * 2, 0, Math.PI, Math.PI * 2); ctx.stroke()
                }
              } else {
                ctx.translate(-drawWidth / 2 + drawWidth * .28, -drawHeight * .47)
                ctx.globalAlpha = .3 + charge * .7; ctx.fillStyle = palette.moros; ctx.shadowColor = palette.moros; ctx.shadowBlur = 26
                ctx.beginPath(); ctx.arc(0, 0, 7 + charge * 13, 0, Math.PI * 2); ctx.fill()
                ctx.strokeStyle = '#ffc15e'; ctx.lineWidth = 2
                for (let shard = 0; shard < (pattern === 3 ? 8 : 5); shard += 1) {
                  const angle = now * .004 + shard * Math.PI * 2 / (pattern === 3 ? 8 : 5)
                  const inner = 17 + charge * 4; const outer = 29 + charge * 12
                  ctx.beginPath(); ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner); ctx.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer); ctx.stroke()
                }
                ctx.beginPath(); ctx.arc(0, 0, 20 + charge * 17, now * .004, now * .004 + Math.PI * 1.25); ctx.stroke()
              }
            }
            ctx.restore()
          }
          continue
        }
        const archetype = ENEMY_ARCHETYPE_BY_TYPE[target.type]
        if (archetype) {
          const spriteSet = ENEMY_SPRITE_SETS[target.type]
          const strip = art.enemyCombat[target.type]
          const walkStrip = art.enemyWalk[target.type]
          const attackFrames = strip?.frames || []
          const walkFrameCount = walkStrip?.frameCount || 4
          const motion = spriteSet?.motion
          const attackMotion = motion?.attack
          const walkPhase = (target.walkPhase || 0) + target.phase * 1.6
          const walkSequence = (motion?.walkOrder || pingPongFrameSequence(walkFrameCount))
            .filter((index) => index >= 0 && index < walkFrameCount)
          const cycleProgress = ((walkPhase % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI * 2)
          const walkFrameIndex = Math.floor(cycleProgress * Math.max(1, walkSequence.length))
          const isAdvancing = (target.approachSpeed || 0) > 1
          const walkFrame = isAdvancing
            ? walkStrip?.frames[walkSequence[((walkFrameIndex % walkSequence.length) + walkSequence.length) % walkSequence.length]]
            : walkStrip?.frames[0]
          const windupProgress = target.state === 'windup'
            ? Math.max(0, Math.min(1, (now - target.attackStartedAt) / Math.max(1, target.attackWindup)))
            : 0
          const strikeDuration = attackMotion?.strikeMs || 400
          const strikeProgress = target.state === 'attack'
            ? Math.max(0, Math.min(1, (now - (target.strikeStartedAt || now)) / strikeDuration))
            : 0
          const recoveryDuration = attackMotion?.recoveryMs || 760
          const recoveryProgress = target.state === 'recovery'
            ? Math.max(0, Math.min(1, (now - (target.recoveryStartedAt || now)) / recoveryDuration))
            : 0
          const windupFrame = frameFromMotionPose(attackMotion?.windup, walkStrip, strip, windupProgress)
          const strikeFrame = frameFromMotionPose(attackMotion?.strike, walkStrip, strip, strikeProgress)
          const recoveryFrame = frameFromMotionPose(attackMotion?.recovery, walkStrip, strip, recoveryProgress)
          const frame = target.state === 'approach'
            ? walkFrame
            : target.state === 'windup'
              ? windupFrame || walkFrame
              : target.state === 'attack'
                ? strikeFrame || attackFrames[0] || walkFrame
                : target.state === 'recovery'
                  ? recoveryFrame || walkFrame
                  : walkFrame
          const source = frame || art.shadowCore
          const enemyHeight = target.h
          const enemyWidth = target.w
          const sourceAspect = source.width / Math.max(1, source.height)
          const sourceDrawWidth = enemyHeight * sourceAspect
          const direction = target.facingDirection || -1
          const sourceFacesLeft = motion?.sourceFacing !== 'right'
          const facingScale = sourceFacesLeft === (direction < 0) ? 1 : -1
          if (target.defeated) {
            const progress = Math.max(0, Math.min(1, (now - target.deathAt) / Math.max(1, target.deathUntil - target.deathAt)))
            const fall = progress * enemyHeight * .16
            const deathFrame = strip?.defeatFrame || walkFrame || art.shadowCore
            ctx.save(); ctx.imageSmoothingEnabled = false
            ctx.globalAlpha = 1 - progress * .92
            ctx.translate(target.x + enemyWidth / 2, FLOOR + fall)
            ctx.rotate(progress * .62)
            ctx.scale(facingScale, 1)
            ctx.drawImage(deathFrame, -enemyWidth / 2, -enemyHeight, enemyWidth, enemyHeight)
            ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (1 - progress) * .65
            ctx.fillStyle = archetype.color; ctx.shadowColor = archetype.color; ctx.shadowBlur = 12
            for (let shard = 0; shard < 5; shard += 1) {
              const phase = now * .007 + target.phase + shard * Math.PI * 2 / 5
              const radius = 18 + progress * 44 + Math.sin(phase) * 4
              ctx.fillRect(Math.cos(phase) * radius, -enemyHeight * .44 + Math.sin(phase) * radius, 3, 3)
            }
            ctx.restore()
            continue
          }
          const footfall = target.state === 'approach' && isAdvancing ? Math.pow(Math.sin(walkPhase), 2) : 0
          const idleBreath = target.state === 'approach' && !isAdvancing ? Math.sin(now / 285 + target.phase) * 1.25 : 0
          const bob = footfall * (motion?.bob || 2.4) + idleBreath
          let bodyOffsetX = direction * footfall * 1.5
          let bodyTilt = target.state === 'approach'
            ? isAdvancing
              ? direction * (.018 + Math.sin(walkPhase) * (motion?.tilt || .018))
              : Math.sin(now / 410 + target.phase) * .006
            : 0
          let bodyScaleX = 1 - footfall * .012
          let bodyScaleY = 1 + footfall * .018
          if (target.state === 'windup') {
            const charge = .5 - Math.cos(windupProgress * Math.PI * 2.2) * .5
            bodyOffsetX = -direction * (4 + windupProgress * 7)
            bodyTilt = -direction * (.016 + charge * .028)
            bodyScaleX = 1 + charge * .025
            bodyScaleY = 1 - charge * .055
          } else if (target.state === 'attack') {
            const lunge = Math.sin(Math.min(1, strikeProgress * 1.7) * Math.PI / 2)
            bodyOffsetX = direction * 13 * lunge
            bodyTilt = direction * .075 * lunge
            bodyScaleX = 1 + .04 * lunge
            bodyScaleY = 1 - .07 * lunge
          } else if (target.state === 'recovery') {
            const recoil = (1 - recoveryProgress) * Math.exp(-recoveryProgress * 2)
            bodyOffsetX = -direction * 4 * recoil
            bodyTilt = -direction * .055 * recoil
            bodyScaleX = 1 - .022 * recoil
            bodyScaleY = 1 + .032 * recoil
          }
          ctx.save(); ctx.imageSmoothingEnabled = false
          ctx.fillStyle = 'rgba(10,8,13,.42)'
          ctx.beginPath(); ctx.ellipse(target.x + enemyWidth * .5 + bodyOffsetX * .25, FLOOR - 2, enemyWidth * (.36 - footfall * .035), 5, 0, 0, Math.PI * 2); ctx.fill()
          if (target.state === 'approach') {
            ctx.globalAlpha = .28 + footfall * .24
            ctx.fillStyle = archetype.color
            ctx.fillRect(target.x + enemyWidth * (Math.sin(walkPhase) > 0 ? .25 : .62), FLOOR - 8, 9 + footfall * 3, 2)
            ctx.globalAlpha = 1
          }
          if (target.state === 'windup') { ctx.shadowColor = archetype.color; ctx.shadowBlur = 18 }
          if (now < target.flashUntil) ctx.filter = 'brightness(1.8) saturate(1.2)'
          if (target.entryUntil > now) ctx.globalAlpha = 1 - (target.entryUntil - now) / 840
          ctx.save()
          ctx.translate(target.x + enemyWidth / 2 + bodyOffsetX, FLOOR - bob)
          ctx.rotate(bodyTilt)
          ctx.scale(facingScale * bodyScaleX, bodyScaleY)
          ctx.drawImage(source, -sourceDrawWidth / 2, -enemyHeight, sourceDrawWidth, enemyHeight)
          ctx.restore()
          ctx.globalAlpha = 1; ctx.filter = 'none'; ctx.shadowBlur = 0
          if (target.state === 'windup' || target.state === 'attack') {
            const attackX = target.x + enemyWidth * (direction < 0 ? .16 : .84)
            const attackY = target.y + enemyHeight * .43
            const attackProgress = target.state === 'windup'
              ? Math.max(0, Math.min(1, (now - target.attackStartedAt) / Math.max(1, target.attackWindup)))
              : strikeProgress
            const strike = target.state === 'attack'
            ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = strike ? .95 : .38 + attackProgress * .42
            ctx.strokeStyle = archetype.color; ctx.fillStyle = archetype.color; ctx.shadowColor = archetype.color
            ctx.shadowBlur = strike ? 24 : 10 + attackProgress * 12; ctx.lineWidth = strike ? 4 : 2
            if (direction > 0) { ctx.translate(attackX * 2, 0); ctx.scale(-1, 1) }
            if (target.type === 'forja') {
              ctx.translate(attackX, attackY); ctx.rotate(now * .012)
              ctx.beginPath(); ctx.arc(0, 0, 8 + attackProgress * 9, 0, Math.PI * 2); ctx.stroke()
              for (let tooth = 0; tooth < 8; tooth += 1) {
                const angle = tooth * Math.PI / 4
                ctx.beginPath(); ctx.moveTo(Math.cos(angle) * 7, Math.sin(angle) * 7); ctx.lineTo(Math.cos(angle) * 15, Math.sin(angle) * 15); ctx.stroke()
              }
            } else if (target.type === 'hacker') {
              ctx.translate(attackX, attackY); const size = 8 + attackProgress * 12
              ctx.strokeRect(-size, -size, size * 2, size * 2)
              ctx.beginPath(); ctx.moveTo(-size, 0); ctx.lineTo(size, 0); ctx.moveTo(0, -size); ctx.lineTo(0, size); ctx.stroke()
              ctx.fillRect(-2, -2, 4, 4)
            } else if (target.type === 'construccion') {
              ctx.translate(attackX, attackY); ctx.beginPath(); ctx.moveTo(-3, -4); ctx.lineTo(3, 1); ctx.lineTo(-2, 7); ctx.lineTo(5, 14 + attackProgress * 5); ctx.stroke()
            } else if (target.type === 'energia') {
              ctx.translate(attackX, attackY); ctx.beginPath(); ctx.moveTo(-13, 4); ctx.lineTo(-6, -7); ctx.lineTo(0, 0); ctx.lineTo(7, -13); ctx.lineTo(13, -4); ctx.stroke()
              ctx.beginPath(); ctx.arc(0, 0, 5 + attackProgress * 8, 0, Math.PI * 2); ctx.stroke()
            } else if (target.type === 'logistica') {
              ctx.translate(attackX, attackY); ctx.rotate(-.08 + attackProgress * .16)
              ctx.strokeRect(-10, -8, 20, 16); ctx.beginPath(); ctx.moveTo(-6, -8); ctx.lineTo(-6, 8); ctx.moveTo(6, -8); ctx.lineTo(6, 8); ctx.stroke()
            } else {
              ctx.translate(attackX, attackY); ctx.beginPath()
              for (let spore = 0; spore < 5; spore += 1) {
                const angle = spore * Math.PI * 2 / 5 + now * .003
                const orbit = 5 + attackProgress * 12
                ctx.moveTo(Math.cos(angle) * orbit, Math.sin(angle) * orbit)
                ctx.arc(Math.cos(angle) * orbit, Math.sin(angle) * orbit, strike ? 3 : 2 + attackProgress, 0, Math.PI * 2)
              }
              ctx.stroke()
            }
            ctx.restore()
          }
          ctx.textAlign = 'center'; ctx.font = '900 8px ui-monospace, Consolas, monospace'
          ctx.fillStyle = palette.secondary
          const labelX = Math.max(96, Math.min(WIDTH - 96, target.x + enemyWidth / 2))
          ctx.fillText(`${archetype.name} · ${target.hp}/${target.maxHp}`, labelX, target.y - 8, 190)
          if (target.state === 'windup' || target.state === 'recovery') {
            ctx.fillStyle = target.state === 'recovery' ? '#ffe08a' : archetype.color
            ctx.fillText(target.state === 'recovery' ? 'ABIERTO · DISPARA' : archetype.attackName, labelX, target.y - 19, 180)
          }
          ctx.fillStyle = 'rgba(10,8,13,.88)'; ctx.fillRect(target.x + 20, target.y - 4, Math.max(24, enemyWidth - 40), 4)
          ctx.fillStyle = target.state === 'recovery' ? '#ffe08a' : archetype.color
          ctx.fillRect(target.x + 20, target.y - 4, Math.max(24, enemyWidth - 40) * target.hp / target.maxHp, 4)
          ctx.restore()
          continue
        }
        if (target.type === 'fieldMedic' || target.type === 'weaponRunner') {
          const strip = art.enemyRunStrip.npcTeacher
          const frameCount = strip?.frameCount || 8
          const frameIndex = Math.floor(now / 145 + target.phase) % frameCount
          const source = strip?.frames[frameIndex] || art.campusNpcs.find((npc) => npc.role === 'teacherPatrol')?.image
          const isMedic = target.type === 'fieldMedic'
          const accent = isMedic ? palette.accent : palette.accent
          ctx.save(); ctx.imageSmoothingEnabled = false
          ctx.fillStyle = 'rgba(10,13,20,.48)'
          ctx.beginPath(); ctx.ellipse(target.x + target.w / 2, FLOOR - 2, target.w * .29, 4, 0, 0, Math.PI * 2); ctx.fill()
          if (source?.complete !== false && source?.width) {
            ctx.translate(target.x + target.w / 2, FLOOR)
            ctx.scale(-1, 1)
            ctx.drawImage(source, -target.w / 2, -target.h, target.w, target.h)
          }
          ctx.restore()
          ctx.save(); ctx.textAlign = 'center'; ctx.font = '900 9px ui-monospace, Consolas, monospace'
          ctx.fillStyle = 'rgba(6,14,24,.92)'; ctx.fillRect(target.x + target.w / 2 - 64, target.y - 29, 128, 18)
          ctx.strokeStyle = accent; ctx.lineWidth = 1.5; ctx.strokeRect(target.x + target.w / 2 - 64, target.y - 29, 128, 18)
          ctx.fillStyle = accent; ctx.shadowColor = accent; ctx.shadowBlur = 8
          ctx.fillText(isMedic ? 'BOTIQUÍN · +1 VIDA' : 'ARMA DISPERSORA', target.x + target.w / 2, target.y - 16)
          const packX = target.x + target.w * .12
          ctx.shadowBlur = 6; ctx.fillStyle = isMedic ? '#d7fff1' : '#d7c18a'; ctx.fillRect(packX, target.y + target.h * .42, 13, 12)
          if (isMedic) {
            ctx.fillStyle = accent; ctx.fillRect(packX + 5, target.y + target.h * .44, 3, 8); ctx.fillRect(packX + 2, target.y + target.h * .49, 9, 3)
          } else {
            ctx.fillStyle = '#283549'; ctx.fillRect(packX + 3, target.y + target.h * .45, 7, 2); ctx.fillRect(packX + 3, target.y + target.h * .51, 7, 2)
            ctx.fillStyle = accent; ctx.fillRect(packX + 10, target.y + target.h * .47, 7, 3)
          }
          ctx.restore()
          continue
        }
        if (target.type === 'colossus') {
          const colossusArt = now < target.nextHitAt && target.nextHitAt - now > 100 ? art.colossusFlash : art.colossus
          const strip = art.enemyRunStrip.colossus
          // This sheet has a few knee-crossing poses that make the giant look bow-legged.
          // Use the clean alternating strides and keep their body scale consistent.
          const walkCycle = [0, 1, 4, 5]
          const frame = strip?.frames[walkCycle[Math.floor(now / 180 + target.phase) % walkCycle.length]]
          const cw = target.h * (frame ? strip.frameWidth / Math.max(1, strip.frameHeight) : colossusArt.width / Math.max(1, colossusArt.height))
          target.w = cw
          const colossusPose = target.shootUntil > now ? 'shoot' : 'run'
          ctx.save(); ctx.imageSmoothingEnabled = false
          ctx.fillStyle = 'rgba(18,8,15,.34)'
          ctx.beginPath(); ctx.ellipse(target.x + cw * .5, FLOOR - 2, cw * .35, 6, 0, 0, Math.PI * 2); ctx.fill()
          ctx.shadowColor = palette.moros; ctx.shadowBlur = colossusPose === 'shoot' ? 20 : 9
          // The colossus enters from the right and walks toward the player on the left.
          // Its source art faces right, so mirror only the sprite (not its shadow or shots).
          ctx.save()
          ctx.translate(target.x + cw, 0)
          ctx.scale(-1, 1)
          if (frame && !(now < target.nextHitAt && target.nextHitAt - now > 100)) ctx.drawImage(frame, 0, target.y, cw, target.h)
          else ctx.drawImage(colossusArt, 0, target.y, cw, target.h)
          ctx.restore()
          if (target.shootUntil > now) {
            const pulse = .7 + Math.sin(now * .08) * .3
            ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#fff0ad'; ctx.shadowColor = palette.accent; ctx.shadowBlur = 24
            ctx.beginPath(); ctx.moveTo(target.x + 6, FLOOR - 17); ctx.lineTo(target.x - 15 * pulse, FLOOR - 22); ctx.lineTo(target.x - 8, FLOOR - 15); ctx.lineTo(target.x - 15 * pulse, FLOOR - 8); ctx.closePath(); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; ctx.shadowBlur = 0
          }
          ctx.restore()
          ctx.fillStyle = '#170911'; ctx.fillRect(target.x, target.y - 13, target.w, 6); ctx.fillStyle = palette.moros; ctx.fillRect(target.x, target.y - 13, target.w * target.hp / target.maxHp, 6)
        }
        else if (target.type === 'shadow') {
          const strip = art.enemyRunStrip.soldier
          const frame = strip?.frames[Math.floor(now / 105 + target.phase) % 8]
          const source = frame || art.shadowCore
          const soldierWidth = target.h * source.width / Math.max(1, source.height)
          target.w = soldierWidth
          ctx.save(); ctx.imageSmoothingEnabled = false
          ctx.fillStyle = 'rgba(16,8,15,.36)'
          ctx.beginPath(); ctx.ellipse(target.x + soldierWidth * .5, target.y + target.h - 1, soldierWidth * .34, 4, 0, 0, Math.PI * 2); ctx.fill()
          ctx.shadowColor = palette.moros; ctx.shadowBlur = 6 + Math.sin(now / 130) * 2
          ctx.drawImage(source, target.x, target.y + Math.abs(Math.sin(now / 75 + target.phase)) * 1.8, soldierWidth, target.h); ctx.restore()
          if (target.shootUntil > now) {
            ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#fff4d2'; ctx.shadowColor = palette.moros; ctx.shadowBlur = 15
            ctx.beginPath(); ctx.moveTo(target.x + 4, target.y + target.h * .48); ctx.lineTo(target.x - 13, target.y + target.h * .43); ctx.lineTo(target.x - 7, target.y + target.h * .48); ctx.lineTo(target.x - 13, target.y + target.h * .53); ctx.closePath(); ctx.fill(); ctx.restore()
          }
        }
        else if (target.type === 'drone') {
          const strip = art.enemyRunStrip.drone
          const frame = strip?.frames[Math.floor(now / 95 + target.phase) % 8]
          const source = frame || art.drone
          const dw = target.h * source.width / Math.max(1, source.height)
          target.w = dw
          ctx.save(); ctx.imageSmoothingEnabled = false
          ctx.fillStyle = 'rgba(16,8,15,.24)'
          ctx.beginPath(); ctx.ellipse(target.x + dw * .5, FLOOR - 3, dw * .25, 4, 0, 0, Math.PI * 2); ctx.fill()
          ctx.shadowColor = '#ff4b52'; ctx.shadowBlur = 8
          ctx.drawImage(source, target.x, target.y - 3 + Math.sin(now / 80 + target.phase) * 3, dw, target.h); ctx.restore()
          if (target.shootUntil > now) {
            const droneY = target.y + target.h + 4
            ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#fff4d2'; ctx.shadowColor = palette.moros; ctx.shadowBlur = 18
            ctx.beginPath(); ctx.moveTo(target.x + dw / 2, droneY + 8); ctx.lineTo(target.x + dw / 2 - 7, droneY - 5); ctx.lineTo(target.x + dw / 2, droneY - 1); ctx.lineTo(target.x + dw / 2 + 7, droneY - 5); ctx.closePath(); ctx.fill(); ctx.restore()
          }
        }
        else ctx.drawImage(art.orbs[target.category], target.x, target.y)
      }
      for (const marker of game.enemyMarkers) {
        const progress = Math.max(0, Math.min(1, (now - marker.startAt) / Math.max(1, marker.until - marker.startAt)))
        const pulse = .55 + Math.sin(now * .024) * .18
        ctx.save(); ctx.globalAlpha = pulse; ctx.strokeStyle = marker.color; ctx.fillStyle = marker.color; ctx.shadowColor = marker.color; ctx.shadowBlur = 16; ctx.lineWidth = 3
        if (marker.shape === 'gearSweep') {
          const radius = marker.width * (.38 + progress * .12)
          ctx.fillStyle = `${marker.color}20`; ctx.beginPath(); ctx.ellipse(marker.x, FLOOR - 8, radius, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
          ctx.setLineDash([7, 6]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(marker.x - radius, FLOOR - 25); ctx.lineTo(marker.x + radius, FLOOR - 25); ctx.stroke(); ctx.setLineDash([])
          for (let tooth = 0; tooth < 5; tooth += 1) {
            const x = marker.x - radius * .72 + tooth * radius * .36
            ctx.beginPath(); ctx.moveTo(x, FLOOR - 15); ctx.lineTo(x + 5, FLOOR - 24); ctx.lineTo(x + 10, FLOOR - 15); ctx.stroke()
          }
          ctx.fillStyle = palette.secondary; ctx.font = '900 8px ui-monospace, Consolas, monospace'; ctx.textAlign = 'center'; ctx.fillText('BARRIDO', marker.x, FLOOR - 31)
        } else if (marker.shape === 'faultZone') {
          const half = marker.width * (.42 + progress * .08)
          ctx.fillStyle = `${marker.color}20`; ctx.fillRect(marker.x - half, FLOOR - 16, half * 2, 14)
          ctx.setLineDash([5, 5]); ctx.lineWidth = 2; ctx.strokeRect(marker.x - half, FLOOR - 28, half * 2, 27); ctx.setLineDash([])
          ctx.beginPath(); ctx.moveTo(marker.x - 15, FLOOR - 25); ctx.lineTo(marker.x - 4, FLOOR - 18); ctx.lineTo(marker.x - 10, FLOOR - 10); ctx.lineTo(marker.x + 4, FLOOR - 3); ctx.moveTo(marker.x + 12, FLOOR - 23); ctx.lineTo(marker.x + 6, FLOOR - 15); ctx.lineTo(marker.x + 17, FLOOR - 8); ctx.stroke()
          ctx.fillStyle = palette.secondary; ctx.font = '900 8px ui-monospace, Consolas, monospace'; ctx.textAlign = 'center'; ctx.fillText('FALLA', marker.x, FLOOR - 34)
        } else if (marker.shape === 'cargoDrop') {
          const dropY = 80 + progress * (FLOOR - 118)
          ctx.setLineDash([4, 7]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(marker.x, 54); ctx.lineTo(marker.x, FLOOR - 5); ctx.stroke(); ctx.setLineDash([])
          ctx.strokeRect(marker.x - 13, dropY - 11, 26, 22); ctx.beginPath(); ctx.moveTo(marker.x - 8, dropY - 11); ctx.lineTo(marker.x - 8, dropY + 11); ctx.moveTo(marker.x + 8, dropY - 11); ctx.lineTo(marker.x + 8, dropY + 11); ctx.stroke()
          ctx.fillStyle = `${marker.color}24`; ctx.beginPath(); ctx.ellipse(marker.x, FLOOR - 6, marker.width * (.45 + progress * .16), 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
          ctx.fillStyle = palette.secondary; ctx.font = '900 8px ui-monospace, Consolas, monospace'; ctx.textAlign = 'center'; ctx.fillText('CARGA', marker.x, FLOOR - 31)
        } else if (marker.shape === 'sporeCloud') {
          const spread = marker.width * (.18 + progress * .28)
          ctx.fillStyle = `${marker.color}25`; ctx.beginPath(); ctx.ellipse(marker.x, FLOOR - 15, spread, 17 + progress * 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
          for (let spore = 0; spore < 7; spore += 1) {
            const angle = spore * 2.399 + now * .001
            const orbit = spread * (.3 + (spore % 3) * .2)
            const y = FLOOR - 15 + Math.sin(angle) * (9 + progress * 8)
            ctx.beginPath(); ctx.arc(marker.x + Math.cos(angle) * orbit, y, 2 + (spore % 2), 0, Math.PI * 2); ctx.fill()
          }
          ctx.fillStyle = palette.secondary; ctx.font = '900 8px ui-monospace, Consolas, monospace'; ctx.textAlign = 'center'; ctx.fillText('ESPORAS', marker.x, FLOOR - 39)
        } else if (marker.shape === 'column') {
          ctx.setLineDash([5, 8]); ctx.beginPath(); ctx.moveTo(marker.x, marker.y); ctx.lineTo(marker.x, FLOOR - 3); ctx.stroke(); ctx.setLineDash([])
          ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(marker.x, marker.y)
          for (let step = 1; step <= 7; step += 1) ctx.lineTo(marker.x + (step % 2 ? -1 : 1) * marker.width * .24, marker.y + step * ((FLOOR - marker.y) / 8))
          ctx.lineTo(marker.x, FLOOR - 3); ctx.stroke()
          ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(marker.x, FLOOR - 5, marker.width * (.5 + progress * .24), 5, 0, 0, Math.PI * 2); ctx.stroke()
        } else if (marker.shape === 'target') {
          const size = 13 + progress * 10
          ctx.beginPath(); ctx.arc(marker.x, marker.y, size, 0, Math.PI * 2); ctx.stroke()
          ctx.strokeRect(marker.x - size * .72, marker.y - size * .72, size * 1.44, size * 1.44)
          ctx.beginPath(); ctx.moveTo(marker.x - 23, marker.y); ctx.lineTo(marker.x + 23, marker.y); ctx.moveTo(marker.x, marker.y - 23); ctx.lineTo(marker.x, marker.y + 23); ctx.stroke()
          for (let scan = 0; scan < 3; scan += 1) { const y = marker.y - size + ((progress * 1.8 + scan / 3) % 1) * size * 2; ctx.beginPath(); ctx.moveTo(marker.x - size * .6, y); ctx.lineTo(marker.x + size * .6, y); ctx.stroke() }
        } else {
          ctx.beginPath(); ctx.ellipse(marker.x, marker.y, marker.width * (.38 + progress * .12), 11, 0, 0, Math.PI * 2)
          ctx.fillStyle = `${marker.color}26`; ctx.fill(); ctx.stroke()
        }
        ctx.restore()
      }
      for (const hazard of game.groundHazards) {
        const active = now >= hazard.activeAt
        const fade = Math.min(1, (hazard.endAt - now) / 260)
        ctx.save(); ctx.globalAlpha = (active ? .9 : .42) * fade; ctx.fillStyle = hazard.color; ctx.strokeStyle = hazard.color; ctx.shadowColor = hazard.color; ctx.shadowBlur = active ? 16 : 8
        if (hazard.type === 'rockRidge') {
          ctx.fillStyle = 'rgba(17,19,26,.82)'
          ctx.beginPath(); ctx.moveTo(hazard.x - 7, FLOOR - 2); ctx.lineTo(hazard.x + 7, FLOOR - 17); ctx.lineTo(hazard.x + 20, FLOOR - hazard.h); ctx.lineTo(hazard.x + 32, FLOOR - 16); ctx.lineTo(hazard.x + 47, FLOOR - 32); ctx.lineTo(hazard.x + 62, FLOOR - 11); ctx.lineTo(hazard.x + hazard.w + 7, FLOOR - 2); ctx.closePath(); ctx.fill()
          ctx.fillStyle = '#68605a'; ctx.strokeStyle = hazard.color
          ctx.beginPath(); ctx.moveTo(hazard.x, FLOOR); ctx.lineTo(hazard.x + 8, FLOOR - 18); ctx.lineTo(hazard.x + 20, FLOOR - hazard.h); ctx.lineTo(hazard.x + 33, FLOOR - 16); ctx.lineTo(hazard.x + 47, FLOOR - 32); ctx.lineTo(hazard.x + 62, FLOOR - 11); ctx.lineTo(hazard.x + hazard.w, FLOOR); ctx.closePath(); ctx.fill(); ctx.stroke()
          ctx.strokeStyle = '#e6bd7a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(hazard.x + 20, FLOOR - hazard.h + 6); ctx.lineTo(hazard.x + 25, FLOOR - 23); ctx.lineTo(hazard.x + 34, FLOOR - 16); ctx.lineTo(hazard.x + 39, FLOOR - 7); ctx.moveTo(hazard.x + 47, FLOOR - 29); ctx.lineTo(hazard.x + 54, FLOOR - 15); ctx.stroke()
        } else {
          const cloudY = FLOOR - 18 - Math.sin(now / 130) * 3
          ctx.beginPath(); ctx.ellipse(hazard.x + hazard.w / 2, cloudY, hazard.w * .5, 16, 0, Math.PI, 0); ctx.ellipse(hazard.x + hazard.w * .68, cloudY + 3, hazard.w * .27, 12, 0, Math.PI, 0); ctx.fill()
          if (!active) { ctx.globalAlpha = .65; ctx.lineWidth = 2; ctx.setLineDash([4, 5]); ctx.beginPath(); ctx.ellipse(hazard.x + hazard.w / 2, FLOOR - 6, hazard.w * .5, 7, 0, 0, Math.PI * 2); ctx.stroke() }
        }
        ctx.restore()
      }
      for (const bullet of game.bullets) drawHeroProjectile(ctx, bullet, now)
      for (const bullet of game.enemyBullets) drawEnemyProjectile(ctx, bullet, now)
      for (const grenade of game.grenades) {
        ctx.save(); ctx.fillStyle = palette.accent; ctx.strokeStyle = '#fff3ca'; ctx.lineWidth = 2; ctx.shadowColor = palette.accent; ctx.shadowBlur = 12
        ctx.beginPath(); ctx.arc(grenade.x, grenade.y, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
        ctx.strokeStyle = '#ffe8a8'; ctx.beginPath(); ctx.moveTo(grenade.x - 2, grenade.y - 7); ctx.lineTo(grenade.x + 2, grenade.y - 12); ctx.stroke(); ctx.restore()
      }
      for (const wave of game.shockwaves) {
        if (wave.style === 'forja-gear') {
          ctx.save(); ctx.translate(wave.x, wave.y - 7); ctx.rotate(-now * .014)
          ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = wave.color; ctx.fillStyle = '#27150d'; ctx.shadowColor = wave.color; ctx.shadowBlur = 14; ctx.lineWidth = 3
          ctx.beginPath()
          for (let tooth = 0; tooth < 8; tooth += 1) {
            const angle = tooth * Math.PI / 4
            const inner = 9; const outer = 15
            ctx.moveTo(Math.cos(angle - .14) * inner, Math.sin(angle - .14) * inner)
            ctx.lineTo(Math.cos(angle - .14) * outer, Math.sin(angle - .14) * outer)
            ctx.lineTo(Math.cos(angle + .14) * outer, Math.sin(angle + .14) * outer)
            ctx.lineTo(Math.cos(angle + .14) * inner, Math.sin(angle + .14) * inner)
          }
          ctx.closePath(); ctx.fill(); ctx.stroke()
          ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fillStyle = palette.accent; ctx.fill(); ctx.strokeStyle = '#fff0bd'; ctx.stroke()
          ctx.fillStyle = '#fff0bd'; ctx.fillRect(-2, -2, 4, 4)
          ctx.restore()
          ctx.save(); ctx.globalAlpha = .55; ctx.strokeStyle = wave.color; ctx.shadowColor = wave.color; ctx.shadowBlur = 10; ctx.lineWidth = 3
          ctx.beginPath(); ctx.moveTo(wave.x + 12, wave.y + 7); ctx.lineTo(wave.x + 40, wave.y + 7); ctx.stroke(); ctx.restore()
        } else {
          ctx.strokeStyle = wave.color; ctx.shadowColor = wave.color; ctx.shadowBlur = 12; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(wave.x, wave.y, wave.radius + 8, 5, 0, Math.PI, Math.PI * 2); ctx.stroke(); ctx.shadowBlur = 0
        }
      }
      for (const explosion of game.explosions) {
        const phase = Math.min(1, (now - explosion.start) / explosion.duration)
        const radius = 5 + phase * (explosion.maxRadius || 29)
        ctx.globalAlpha = 1 - phase
        ctx.strokeStyle = explosion.color; ctx.lineWidth = 5 - phase * 3; ctx.shadowColor = explosion.color; ctx.shadowBlur = 16
        ctx.beginPath(); ctx.arc(explosion.x, explosion.y, radius, 0, Math.PI * 2); ctx.stroke()
        ctx.strokeStyle = '#fff1b5'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(explosion.x, explosion.y, Math.max(2, radius * .56), 0, Math.PI * 2); ctx.stroke()
        ctx.fillStyle = palette.secondary; ctx.fillRect(explosion.x - 2 - phase * 5, explosion.y - 2, 4, 4)
        // Eight tapered pixel rays make impacts read as a burst instead of a hollow ring.
        ctx.lineWidth = 2; ctx.strokeStyle = explosion.color
        for (let ray = 0; ray < 8; ray += 1) {
          const angle = ray * Math.PI / 4 + phase * .18
          const inner = radius * .68; const outer = radius + 8 * (1 - phase)
          ctx.beginPath(); ctx.moveTo(explosion.x + Math.cos(angle) * inner, explosion.y + Math.sin(angle) * inner)
          ctx.lineTo(explosion.x + Math.cos(angle) * outer, explosion.y + Math.sin(angle) * outer); ctx.stroke()
        }
        ctx.shadowBlur = 0
      }
      ctx.globalAlpha = 1
      for (const shell of game.shells) { ctx.save(); ctx.translate(shell.x, shell.y); ctx.rotate(shell.rotation); ctx.fillStyle = '#f3c35f'; ctx.fillRect(-3, -2, 6, 4); ctx.restore() }
      for (const particle of game.dust) { ctx.globalAlpha = Math.max(0, (particle.end - now) / 320) * .6; ctx.fillStyle = particle.color || '#cab79a'; ctx.fillRect(particle.x, particle.y, particle.size, particle.size) }
      for (const particle of game.particles) {
        ctx.globalAlpha = Math.max(0, (particle.end - now) / 320)
        ctx.fillStyle = particle.color; const size = particle.size || 4; ctx.fillRect(Math.round(particle.x / 2) * 2, Math.round(particle.y / 2) * 2, size, size)
      }
      ctx.globalAlpha = 1
      ctx.imageSmoothingEnabled = false
      const sprite = heroSpriteRef.current
      const rigState = game.rig?.state || PLAYER_STATE.IDLE
      const pose = game.lives <= 0 ? 'die' : rigState === PLAYER_STATE.HURT ? 'hurt' : rigState
      const locomotion = !game.onGround ? (game.vy < 0 ? 'jump' : 'fall') : Math.abs(game.rig?.vx || 0) > 18 ? 'run' : 'idle'
      const hiddenByBlink = now < game.invulnerableUntil && now >= game.flashUntil && Math.floor(now / 90) % 2 === 0
      if (!hiddenByBlink) {
        if (sprite) {
          const spriteHeight = HERO_HEIGHT
          const spriteWidth = spriteHeight * (sprite.width / Math.max(1, sprite.height))
          const facing = game.facing || 1
          const centerX = game.x + game.playerWidth / 2 - facing * game.recoilOffset
          const groundY = game.y + HERO_HEIGHT
          const runStrip = heroRunStripRef.current
          const isFlashing = now < game.flashUntil
          ctx.save(); ctx.imageSmoothingEnabled = false
          const shadowScale = Math.max(.5, 1 - Math.max(0, FLOOR - groundY) / 210)
          ctx.fillStyle = 'rgba(14,20,25,.4)'
          ctx.beginPath(); ctx.ellipse(centerX, FLOOR - 2, game.playerWidth * .31 * shadowScale, 5 * shadowScale, 0, 0, Math.PI * 2); ctx.fill()
          // During a dash, leave short-lived copies of the hero sprite behind the body.
          // This follows the character silhouette and makes the burst feel authored, not like a UI streak.
          if (now < game.rig.dashUntil && runStrip?.frames?.length) {
            const dashFrame = runStrip.frames[Math.floor(now / 1000 * 18) % runStrip.frameCount]
            for (let echo = 3; echo >= 1; echo -= 1) {
              ctx.save(); ctx.globalAlpha = .075 + (4 - echo) * .035
              ctx.shadowColor = hero?.color || '#55e8ff'; ctx.shadowBlur = 14
              ctx.translate(centerX - facing * echo * 10, 0); ctx.scale(facing, 1)
              ctx.drawImage(dashFrame, -game.playerWidth / 2, groundY - spriteHeight + (echo % 2 ? 2 : 0), game.playerWidth, spriteHeight)
              ctx.restore()
            }
          }
          ctx.shadowColor = isFlashing ? '#fff4cf' : hero?.color || '#55e8ff'; ctx.shadowBlur = isFlashing ? 17 : 7
          const runFrameCount = runStrip?.frameCount || 1
          const runFrameIndex = Math.floor((game.rig?.legPhase || 0) / (Math.PI * 2) * runFrameCount) % runFrameCount
          const airPoseFrames = locomotion === 'jump' ? [2, 3, 4, 3] : [4, 5, 6, 5]
          const airFrameIndex = airPoseFrames[Math.floor(now / 110) % airPoseFrames.length]
          const runFrame = runStrip?.frames?.[locomotion === 'run' ? runFrameIndex : airFrameIndex]
          const attackFrames = heroAttackStripRef.current?.frames || []
          const isShooting = Boolean(game.input.fire || now < game.muzzleFlashUntil)
          const attackFrame = isShooting && attackFrames.length
            ? attackFrames[Math.floor(now / 70) % attackFrames.length]
            : null
          const bodyFrame = attackFrame || (locomotion === 'run' || locomotion === 'jump' || locomotion === 'fall' ? runFrame : null)
          const bodyWidth = bodyFrame ? game.playerWidth : spriteWidth
          const velocityLean = Math.max(-1, Math.min(1, (game.rig?.vx || 0) / 260))
          const tilt = pose === 'hurt' ? -facing * .09 : locomotion === 'jump' ? facing * -.055 : locomotion === 'run' ? -velocityLean * .05 : locomotion === 'idle' ? Math.sin(now / 310) * .012 : 0
          const breath = locomotion === 'idle' ? Math.sin(now / 235) * 2.1 : 0
          const strideBounce = locomotion === 'run' ? Math.abs(Math.sin(game.rig?.legPhase || 0)) * 2.2 : 0
          const landingScale = 1 - Math.max(0, Math.min(.12, game.rig?.landSquash || 0))
          const idleWidth = locomotion === 'idle' ? 1 + Math.sin(now / 490) * .008 : 1
          const idleHeight = locomotion === 'idle' ? 1 + Math.sin(now / 490 + .6) * .012 : 1
          const shotKick = Math.max(0, game.rig?.shotRecoil || 0)
          ctx.translate(centerX, groundY + breath - strideBounce - shotKick * .18)
          ctx.rotate(tilt - facing * shotKick * .006)
          const firingCompression = 1 - Math.min(.045, shotKick * .0032)
          ctx.scale(facing * idleWidth, landingScale * idleHeight * firingCompression)
          if (bodyFrame) {
            if (isFlashing) ctx.filter = 'brightness(1.65) saturate(1.2)'
            ctx.drawImage(bodyFrame, -bodyWidth / 2, -spriteHeight + breath, bodyWidth, spriteHeight)
            ctx.filter = 'none'
          } else if (locomotion === 'idle' && attackFrames.length) {
            if (isFlashing) ctx.filter = 'brightness(1.65) saturate(1.2)'
            ctx.drawImage(attackFrames[0], -game.playerWidth / 2, -spriteHeight, game.playerWidth, spriteHeight)
            ctx.filter = 'none'
          } else {
            const recoil = pose === 'shoot' || now < game.muzzleFlashUntil ? -game.rig.shotRecoil : 0
            ctx.drawImage(isFlashing ? sprite.hitFlashCanvas : sprite.canvas, -spriteWidth / 2 + recoil, -spriteHeight + breath, spriteWidth, spriteHeight)
          }
          if (now < game.dashFlashUntil) {
            ctx.globalAlpha = .75
            ctx.strokeStyle = hero?.color || '#55e8ff'; ctx.lineWidth = 3; ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 13
            for (let trail = 0; trail < 3; trail += 1) { ctx.beginPath(); ctx.moveTo(-facing * (game.playerWidth * .32 + trail * 10), -28 - trail * 12); ctx.lineTo(-facing * (game.playerWidth * .7 + trail * 15), -28 - trail * 12); ctx.stroke() }
          }
          ctx.restore()
          if (now < game.muzzleFlashUntil) {
            const muzzleX = centerX + (game.facing || 1) * game.playerWidth * .43; const muzzleY = groundY - spriteHeight * .55
            const direction = game.facing || 1
            ctx.save(); ctx.translate(muzzleX, muzzleY); ctx.scale(direction, 1)
            ctx.globalAlpha = Math.max(0, (game.muzzleFlashUntil - now) / 118)
            ctx.fillStyle = '#fff5a4'; ctx.strokeStyle = hero?.color || '#55e8ff'; ctx.lineWidth = 2
            ctx.shadowColor = hero?.color || '#55e8ff'; ctx.shadowBlur = 22
            ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(5, -7); ctx.lineTo(26, 0); ctx.lineTo(7, 7); ctx.closePath(); ctx.fill(); ctx.stroke()
            ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(4, 0, 4.5, 0, Math.PI * 2); ctx.fill()
            ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(4, -10); ctx.lineTo(13, -15); ctx.moveTo(8, 10); ctx.lineTo(16, 14); ctx.stroke()
            ctx.restore()
          }
        } else {
          const fallbackPose = pose === 'hurt' || pose === 'fall' ? 'die' : pose === 'shoot' ? 'attack' : pose === 'jump' ? 'jump' : pose
          const sheet = art.heroFrames[fallbackPose] || art.heroFrames.idle
          const frame = fallbackPose === 'die' && game.deathAt ? Math.min(sheet.frameCount - 1, Math.floor((now - game.deathAt) / 120)) : Math.floor(now / (fallbackPose === 'run' ? 85 : 135)) % sheet.frameCount
          ctx.drawImage(sheet.image, frame * sheet.frameWidth, 0, sheet.frameWidth, sheet.frameHeight, game.x, game.y, game.playerWidth, HERO_HEIGHT)
        }
      }
      // The world camera shift is only for the playable scene. Keep screen
      // overlays (damage flash and level banner) anchored to the viewport.
      ctx.translate(0, gameplayCameraShiftY)
      if (now < game.damageFlashUntil) {
        const alpha = .16 * ((game.damageFlashUntil - now) / 205)
        ctx.fillStyle = `rgba(255,35,62,${alpha})`; ctx.fillRect(0, 0, WIDTH, HEIGHT)
        ctx.strokeStyle = `rgba(255,75,90,${alpha * 2})`; ctx.lineWidth = 10; ctx.strokeRect(5, 5, WIDTH - 10, HEIGHT - 10)
      }
      if (game.banner && now < game.banner.until) {
        ctx.fillStyle = 'rgba(12,25,36,.84)'; ctx.fillRect(265, 68, 430, 82)
        ctx.strokeStyle = game.banner.color; ctx.lineWidth = 2; ctx.strokeRect(265, 68, 430, 82)
        ctx.textAlign = 'center'; ctx.fillStyle = game.banner.color; ctx.font = '900 27px system-ui'; ctx.fillText(game.banner.title, WIDTH / 2, 103)
        ctx.fillStyle = palette.secondary; ctx.font = '700 12px system-ui'; ctx.fillText(game.banner.subtitle, WIDTH / 2, 129)
      }
      ctx.restore()
      if (game.done) {
        ctx.fillStyle = 'rgba(12,23,34,.78)'; ctx.fillRect(0, 0, WIDTH, HEIGHT)
        ctx.fillStyle = palette.secondary; ctx.textAlign = 'center'; ctx.font = '900 38px system-ui'; ctx.fillText(game.lives === 0 ? 'MISIÓN TERMINADA' : '¡MISIÓN COMPLETA!', WIDTH / 2, 245)
        ctx.fillStyle = palette.accent; ctx.font = '700 18px system-ui'; ctx.fillText(`${game.score.toString().padStart(6, '0')} PUNTOS`, WIDTH / 2, 282)
      }
      if (!game.done) raf = window.requestAnimationFrame(draw)
    }
    raf = window.requestAnimationFrame(draw)
    hudTimer = window.setInterval(() => {
      const now = game.paused ? game.pauseStartedAt : performance.now() - game.timeOffset
      const secondsLeft = Math.max(0, Math.ceil((game.missionEndAt - now) / 1000))
      setHud({ time: secondsLeft, score: game.score, xp: game.xp, freedom: game.freedom, lives: game.lives, ammo: game.ammo, grenades: game.grenadesLeft, weaponMode: game.weaponMode, weaponSeconds: game.weaponMode === 'spread' ? Math.max(0, Math.ceil((game.weaponUntil - now) / 1000)) : 0, wave: game.wave, level: Math.min(LEVEL_COUNT, game.levelIndex + 1), progress: Math.min(1, (now - game.startTime) / (MISSION_SECONDS * 1000)), bossHP: game.boss?.hp ?? 12, bossMaxHP: game.boss?.maxHp ?? 12, bossDefeated: game.bossDefeatPending, bossName: game.boss?.name || BOSSES[hero?.id] || BOSSES.tech, noniLine: game.noniLine, morosLine: now < game.morosLineUntil ? game.morosLine : '', paused: game.paused, done: game.done })
    }, 250)

    return () => {
      stopped = true
      window.cancelAnimationFrame(raf)
      window.clearInterval(spawnInterval)
      window.clearInterval(hudTimer)
      window.clearTimeout(startNoniTimerRef.current)
      window.removeEventListener('keydown', keyDown)
      window.removeEventListener('keyup', keyUp)
      window.removeEventListener('resize', resize)
      window.visualViewport?.removeEventListener('resize', resize)
      window.removeEventListener('edunexa:arcade-control', control)
      window.removeEventListener('pagehide', stopHandle)
      game.gamepadInput.left = false; game.gamepadInput.right = false; game.gamepadInput.fire = false; game.gamepadInput.jump = false
      game.touchInput.left = false; game.touchInput.right = false; game.touchInput.fire = false; game.touchInput.jump = false
      game.keyInput.left = false; game.keyInput.right = false; game.keyInput.fire = false; game.keyInput.jump = false
      game.gamepadConnected = false
    }
  }, [started, hero, finishGame, say])

  useEffect(() => () => { window.clearTimeout(startNoniTimerRef.current); stopArcadeMusic() }, [])

  const answerScenario = (category) => {
    const game = gameRef.current
    const palette = readArcadePalette()
    const scenario = VOCATIONAL_SCENARIOS[activeScenarioIndex]
    if (!scenario || !CATEGORIES.includes(category) || !game.activeScenarioQueued) return
    game.scenarioAnswers[scenario.id] = category
    game.gemCounts[category] += 1
    game.scenarioQuestionIndex += 1
    game.xp += 120
    game.freedom += 45
    game.score += 160
    game.activeScenarioQueued = false
    setSelectedScenarioCategory(null)
    setActiveScenarioIndex(null)
    if (game.paused && !game.done) {
      const wallNow = performance.now()
      game.timeOffset += wallNow - game.pauseWallAt
      game.paused = false
      game.lastTime = wallNow - game.timeOffset
      game.levelIndex = Math.min(ENEMY_ARCHETYPES.length, game.levelIndex + 1)
      game.levelTransitionUntil = game.lastTime + 900
      game.nextPickupAt = game.levelTransitionUntil + 2400
      game.keyInput.left = false; game.keyInput.right = false; game.keyInput.fire = false; game.keyInput.jump = false
      game.touchInput.left = false; game.touchInput.right = false; game.touchInput.fire = false; game.touchInput.jump = false
      game.gamepadInput.left = false; game.gamepadInput.right = false; game.gamepadInput.fire = false; game.gamepadInput.jump = false
      startArcadeMusic(game.levelIndex >= ENEMY_ARCHETYPES.length ? 'boss' : 'battle')
      game.banner = game.levelIndex >= ENEMY_ARCHETYPES.length
        ? { title: `NIVEL ${LEVEL_COUNT} · MOROS`, subtitle: 'JEFE FINAL · ESQUIVA Y ATACA CUANDO SE EXPONGA', color: palette.moros, until: game.lastTime + 2600 }
        : { title: `NIVEL ${game.levelIndex + 1} · ${ENEMY_ARCHETYPES[game.levelIndex].name}`, subtitle: 'UN VILLANO · UN CASO · UN PASO MÁS', color: game.levelIndex < 2 ? palette.accent : '#ff8064', until: game.lastTime + 2300 }
    }
  }

  const activeScenario = activeScenarioIndex === null ? null : VOCATIONAL_SCENARIOS[activeScenarioIndex]
  const scenarioOverlay = activeScenario ? (
    <div className="arcade-vocational-overlay" role="dialog" aria-modal="true" aria-labelledby="arcade-vocational-title">
      <article className="arcade-vocational-card">
        <div className="arcade-vocational-kicker"><span>CASO {activeScenarioIndex + 1} DE {VOCATIONAL_SCENARIOS.length}</span><span>ENTRE NIVELES</span></div>
        <div className="arcade-vocational-progress" aria-hidden="true"><i style={{ width: `${((activeScenarioIndex + 1) / VOCATIONAL_SCENARIOS.length) * 100}%` }} /></div>
        <p className="eyebrow">CASO VOCACIONAL · {gameRef.current.lastDefeatedVillain || 'VILLANO DERROTADO'}</p>
        <h2 id="arcade-vocational-title">{activeScenario.title}</h2>
        <p className="arcade-vocational-context">{activeScenario.context}</p>
        <p className="arcade-vocational-hint">Elige primero una opción y luego confirma. No hay respuestas correctas; tu elección ayuda a armar tu brújula.</p>
        <div className="arcade-vocational-options" role="group" aria-label="Opciones del caso">
          {activeScenario.options.map((option) => <button key={option.category} type="button" aria-pressed={selectedScenarioCategory === option.category} className={selectedScenarioCategory === option.category ? 'is-selected' : ''} style={{ '--area-color': GEM_CATEGORIES[option.category].color }} onClick={() => setSelectedScenarioCategory(option.category)}>
            <strong>{GEM_CATEGORIES[option.category].label}</strong><span>{option.text}</span><i aria-hidden="true">{selectedScenarioCategory === option.category ? '✓' : '→'}</i>
          </button>)}
        </div>
        <button className="arcade-vocational-confirm" type="button" disabled={!selectedScenarioCategory} onClick={() => answerScenario(selectedScenarioCategory)}>CONFIRMAR Y CONTINUAR</button>
        <small className="arcade-vocational-footnote">Puedes cambiar tu elección antes de confirmar.</small>
      </article>
    </div>
  ) : null

  return <>
  <section className="arcade2d-game" aria-label="Juego arcade 2D">
    <div className="arcade2d-canvas-frame"><canvas ref={canvasRef} className="arcade2d-canvas" width={WIDTH} height={HEIGHT} aria-label="Ciudad Futuro, campo de juego" /></div>
    <header className="arcade-combat-hud" aria-live="polite">
      <div className="combat-noni"><img className="nino-guide-animation nino-guide-portrait" src="/assets/nino-hernandez.webp" alt="Nino Hernández, guía de EDUNEXA"/><div><small>NINO HERNÁNDEZ · APOYO TÁCTICO</small><strong>{hud.noniLine.replace(/^NONI:\s*/,'')}</strong></div></div>
      <div className="combat-stat-badges"><span><small>NIVEL</small><b>{hud.level}/{LEVEL_COUNT}</b></span><span><small>VIDAS</small><b className="combat-lives">{'♥'.repeat(hud.lives)}{'♡'.repeat(Math.max(0, 5 - hud.lives))}</b></span><span><small>{hud.weaponMode === 'spread' ? `DISPERSORA · ${hud.weaponSeconds}s` : 'BALAS'}</small><b>{String(hud.ammo).padStart(2, '0')} · 💣 {hud.grenades}</b></span><span><small>PUNTOS</small><b>{hud.score.toLocaleString('es-MX')}</b></span><span><small>TIEMPO</small><b>{formatArcadeTime(hud.time)}</b></span></div>
      <div className="combat-hud-actions">{gamepadConnected && <span className="arcade-gamepad-status">CONTROL CONECTADO</span>}<button type="button" title={musicMuted ? 'Activar música y sonidos' : 'Silenciar música y sonidos'} aria-label={musicMuted ? 'Activar música y sonidos' : 'Silenciar música y sonidos'} onClick={() => { const nextMuted = toggleArcadeMuted(); setMusicMuted(nextMuted); if (!nextMuted) playArcadeSfx('confirm') }}>{musicMuted ? '🔇' : '🔊'}</button><button type="button" aria-label="Salir del combate" onClick={onExit}>SALIR</button></div>
    </header>
    {hud.wave === 3 && <div className="arcade2d-boss-health" aria-label={`${hud.bossName}, ${hud.bossHP} de ${hud.bossMaxHP} puntos de vida`}><strong>{hud.bossName}</strong><div>{Array.from({ length: hud.bossMaxHP }, (_, segment) => <i className={segment < hud.bossHP ? 'is-active' : ''} key={segment} />)}</div><small>{hud.bossHP} / {hud.bossMaxHP} HP</small></div>}
    {hud.wave === 3 && hud.time <= 10 && <div className="arcade-final-countdown" aria-live="assertive"><span>{hud.time === 0 ? (hud.bossDefeated ? '¡MISIÓN COMPLETADA!' : '¡FIN DEL TIEMPO!') : hud.bossDefeated ? '¡EXTRACCIÓN INMINENTE!' : '¡COLAPSO INMINENTE!'}</span><strong key={hud.time}>{String(hud.time).padStart(2, '0')}</strong><small>{hud.time === 0 ? 'ELIGE TU CAMINO Y DESCUBRE TU FUTURO' : hud.bossDefeated ? 'EL CAMPUS SE ESTABILIZA' : 'ESQUIVA · SOBREVIVE · SIGUE ADELANTE'}</small></div>}
    {hud.morosLine && <div className="moros-taunt" aria-live="assertive"><strong><i aria-hidden="true">◈</i> MOROS TE PROVOCA</strong><span>“{hud.morosLine}”</span></div>}
    {hud.paused && activeScenarioIndex === null && <div className="arcade2d-pause-overlay" role="status"><strong>PAUSA</strong><span>Presiona START para continuar</span></div>}
    {!started && <div className="arcade2d-start-overlay"><p className="eyebrow">MISIÓN DE ENTRENAMIENTO</p><h3>El dominio te espera.</h3><p>Muévete con A/D o las flechas, salta con W/↑, dispara con espacio y lanza una granada con G. En celular, toca dos veces una flecha para esquivar. Cruza al maestro de apoyo para recuperar vida; el técnico de suministros te presta un arma dispersora por unos segundos. Lee los avisos de ataque y aprovecha la recuperación de cada villano.</p><button type="button" onClick={startGame}>▶ JUGAR</button></div>}
    {started && portraitMode && <RotatePhonePrompt />}
    {hud.done && showGameOver && <div className="arcade2d-end-card arcade-game-over"><img className="nino-guide-animation nino-guide-portrait" src="/assets/nino-hernandez.webp" alt="Nino Hernández, guía de EDUNEXA"/><p className="eyebrow">NINO HERNÁNDEZ · SIGO CONTIGO</p><strong>Sigue estudiando.</strong><span>Aunque no termines la partida, tu mini-test y las respuestas a los casos que alcanzaste bastan para mostrarte una brújula inicial. La derrota no resta puntos de orientación.</span><div><button type="button" onClick={() => { window.clearTimeout(startNoniTimerRef.current); const freshGame = initialGame(); if (heroSpriteRef.current) freshGame.playerWidth = Math.max(54, Math.min(150, Math.round((heroSpriteRef.current.width / heroSpriteRef.current.height) * HERO_HEIGHT))); gameRef.current = freshGame; pendingGameStatsRef.current = null; setShowGameOver(false); setHud({ time: MISSION_SECONDS, score: 0, xp: 0, freedom: 0, lives: 5, ammo: MAGAZINE_SIZE, grenades: 3, weaponMode: 'rifle', weaponSeconds: 0, wave: 1, level: 1, progress: 0, bossHP: 12, bossMaxHP: 12, bossDefeated: false, bossName: BOSSES[hero?.id] || BOSSES.tech, noniLine: 'NONI: Lista para acompañarte.', done: false }); setStarted(false); window.setTimeout(() => startGame(), 40) }}>REINTENTAR</button><button type="button" onClick={() => { const stats = pendingGameStatsRef.current; pendingGameStatsRef.current = null; setShowGameOver(false); if (stats) callbackRef.current.onGameComplete?.(stats) }}>VER MI BRÚJULA</button></div></div>}
    {hud.done && !showGameOver && <div className="arcade2d-end-card arcade-victory-card"><img src={hero?.sprite || HERO_SPRITES.tech} alt={`${hero?.name || 'Tu héroe'} celebra la misión`}/><strong>Tu puntuación: {hud.score}</strong><span>{hud.noniLine}</span><button type="button" onClick={() => callbackRef.current.onGameComplete?.(pendingGameStatsRef.current)}>VER RESULTADOS</button></div>}
  </section>
  {scenarioOverlay}
  </>
}

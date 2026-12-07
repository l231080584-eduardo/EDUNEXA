import { useEffect, useRef } from 'react'
import { Application, Container, Graphics, Sprite, Texture } from 'pixi.js'
import { GlowFilter, ShockwaveFilter } from 'pixi-filters'
import { HERO_SPRITES } from '../data/careers'
import { ENEMY_SPRITE_ORDER, ENEMY_SPRITE_SETS } from '../data/enemySprites'
import { prepareArcadeSprite, prepareArcadeSpriteStrip } from '../lib/spriteProcessor'

const HEROES = [
  { id: 'tech', src: '/assets/heroe-tecnologia-run-strip.webp', color: 0x50e9ff, isSheet: true, frameCount: 8, columns: 8, rows: 1 },
  { id: 'industry', src: '/assets/heroe-industria-run-strip.webp', color: 0xffad50, isSheet: true, frameCount: 8, columns: 8, rows: 1 },
  { id: 'construction', src: '/assets/heroe-construccion-run-strip.webp', color: 0xe6c27d, isSheet: true, frameCount: 8, columns: 8, rows: 1 },
  { id: 'energy', src: '/assets/heroe-energia-run-strip.webp', color: 0xffe15d, isSheet: true, frameCount: 8, columns: 8, rows: 1 },
  { id: 'business', src: '/assets/heroe-negocios-run-strip.webp', color: 0x61edaa, isSheet: true, frameCount: 8, columns: 8, rows: 1 },
  { id: 'life', src: '/assets/heroe-vida-run-strip.webp', color: 0xff7898, isSheet: true, frameCount: 8, columns: 8, rows: 1 },
]
const ENEMIES = ENEMY_SPRITE_ORDER.map((id) => {
  const enemy = ENEMY_SPRITE_SETS[id]
  return { id, src: enemy.walk.src, color: enemy.color, isSheet: true, ...enemy.walk }
})
const RUN_STRIPS = [
  { id: 'npc-boy', src: '/assets/npc-estudiante-hombre-run-strip.png' },
  { id: 'npc-girl', src: '/assets/npc-estudiante-mujer-run-strip.png' },
  { id: 'npc-teacher', src: '/assets/npc-maestro-run-strip.png' },
]
const ATTACK_STRIPS = HEROES.map((hero) => ({
  id: hero.id,
  src: `/assets/heroe-${hero.id === 'tech' ? 'tecnologia' : hero.id === 'industry' ? 'industria' : hero.id === 'construction' ? 'construccion' : hero.id === 'energy' ? 'energia' : hero.id === 'business' ? 'negocios' : 'vida'}-attack-strip.webp`,
}))
const ENEMY_ATTACK_STRIPS = ENEMY_SPRITE_ORDER.map((id) => ({ id, ...ENEMY_SPRITE_SETS[id].attack }))
const NPC_SPRITES = [
  { id: 'npc-boy', src: '/assets/npc-estudiante-hombre.webp', isNpc: true, role: 'studentJog', routeRate: .58, start: .27, routeRange: .08, y: .9, stepRate: 13.2 },
  { id: 'npc-girl', src: '/assets/npc-estudiante-mujer.webp', isNpc: true, role: 'studentBrisk', routeRate: .43, start: .53, routeRange: .085, y: .9, stepRate: 9.2 },
  { id: 'npc-teacher', src: '/assets/npc-maestro.webp', isNpc: true, role: 'teacherPatrol', routeRate: .31, start: .79, routeRange: .065, y: .9, stepRate: 5.1 },
]
const rgb = (hex) => hex

function guideGestureFrame(scene, time) {
  const actTime = scene === 0 ? time - 2.15 : scene === 2 ? time - 11.5 : time - 17.5
  if (scene === 0) {
    if (actTime < .45) return 0 // Entra y establece contacto.
    if (actTime < 1.05) return 1 // Habla directamente al alumno.
    if (actTime < 1.7) return 2 // Presenta EDUNEXA.
    if (actTime < 2.45) return 3 // Señala las opciones.
    if (actTime < 2.9) return 4
    return 5 // Cierra con una invitación abierta.
  }
  if (scene === 2) {
    if (actTime < .45) return 0
    if (actTime < 1.1) return 1
    if (actTime < 2.1) return 2 // Presenta a los héroes.
    if (actTime < 3.8) return 3 // Los señala mientras llegan.
    if (actTime < 4.7) return 4
    return 5 // Invita a elegir un camino.
  }
  if (scene === 3) {
    if (actTime < .55) return 0
    if (actTime < 1.45) return 3 // Señala el camino.
    if (actTime < 2.5) return 4
    return 5 // Despedida alentadora.
  }
  return 0
}

function makeGraphics() {
  const graphic = new Graphics()
  return graphic
}

function drawBackdrop(graphics, w, h, time, pointer, landing = false) {
  graphics.clear()
  graphics.rect(0, 0, w, h).fill({ color: 0x100d22 })
  graphics.rect(0, h * .39, w, h * .61).fill({ color: 0x281022, alpha: .48 })
  const eclipseX = w * (.53 + pointer.x * .012), eclipseY = h * .31 + pointer.y * 5
  const radius = Math.min(w, h) * (landing ? .19 : .16)
  graphics.circle(eclipseX, eclipseY, radius * 1.9).fill({ color: 0xe72850, alpha: .075 + Math.sin(time * 1.4) * .018 })
  graphics.circle(eclipseX, eclipseY, radius * 1.45).fill({ color: 0xf22f55, alpha: .12 })
  graphics.circle(eclipseX, eclipseY, radius * 1.06).stroke({ color: 0xff455d, width: 4, alpha: .72 })
  graphics.circle(eclipseX, eclipseY, radius).fill({ color: 0x100711 })
  // Cerro de la Estrella and layered Iztapalapa skyline.
  const ridge = (points, color, stroke, alpha, offset) => {
    graphics.moveTo(-20, h * .76)
    points.forEach(([x, y]) => graphics.lineTo(x * w + offset, y * h))
    graphics.lineTo(w + 20, h * .78).lineTo(w + 20, h).lineTo(-20, h).closePath()
      .fill({ color, alpha }).stroke({ color: stroke, width: 2, alpha: .72 })
  }
  ridge([[0,.59],[.1,.53],[.18,.57],[.27,.46],[.35,.51],[.43,.4],[.5,.48],[.6,.43],[.69,.54],[.77,.46],[.87,.51],[.96,.41],[1,.48]], 0x16182d, 0x8a5068, .92, -time * 1.4 + pointer.x * 5)
  ridge([[0,.66],[.12,.6],[.21,.64],[.31,.55],[.42,.61],[.53,.52],[.65,.64],[.73,.56],[.84,.62],[.94,.52],[1,.6]], 0x121c2c, 0x42b8ca, .94, -time * 2.8 + pointer.x * 11)
  const groundY = h * .78
  for (let i = 0; i < 12; i += 1) {
    const bw = w / 10
    const x = i * bw - 15 + pointer.x * 16
    const bh = h * (.075 + (i * 17 % 6) * .012)
    const top = groundY - bh
    graphics.rect(x, top, bw - 4, bh).fill({ color: i % 2 ? 0x121a2b : 0x21192d, alpha: .95 })
    graphics.rect(x, top, bw - 4, 2).fill({ color: i % 2 ? 0x4edce5 : 0xf45467, alpha: .75 })
    for (let yy = top + 10; yy < groundY - 5; yy += 12) for (let xx = x + 8; xx < x + bw - 10; xx += 14) {
      if (Math.sin(i * 4 + xx + yy) > -.2) graphics.rect(xx, yy, 3, 5).fill({ color: i % 2 ? 0x56d9e4 : 0xffc26e, alpha: .58 })
    }
  }
  graphics.rect(0, 0, w, h).fill({ color: 0x060914, alpha: .18 })
}

function drawDayBackdrop(graphics, w, h, time, pointer) {
  graphics.clear()
  // Keep a complete, recognizable scene visible while the WebP panoramas load
  // over a slower mobile connection or through the temporary demo tunnel.
  const sky = [0x25112e, 0x32152f, 0x4b1a34, 0x642137, 0x812b3b, 0x642039, 0x3b1935, 0x171529]
  sky.forEach((color, index) => graphics.rect(0, h * index / sky.length, w, h / sky.length + 1).fill({ color }))

  const sunX = w * (.52 + pointer.x * .01)
  const sunY = h * .29 + pointer.y * 3
  const sunRadius = Math.min(w, h) * .17
  graphics.circle(sunX, sunY, sunRadius * 1.7).fill({ color: 0xff3b56, alpha: .09 })
  graphics.circle(sunX, sunY, sunRadius * 1.26).stroke({ color: 0xff5567, width: 3, alpha: .52 })
  graphics.circle(sunX, sunY, sunRadius).fill({ color: 0x180d25 })

  const ridge = (points, color, alpha) => graphics.poly(points.flatMap(([x, y]) => [x * w, y * h]))
    .lineTo(w, h).lineTo(0, h).closePath().fill({ color, alpha })
  ridge([[0,.66],[.12,.57],[.2,.6],[.34,.47],[.45,.53],[.57,.44],[.68,.58],[.79,.49],[.9,.55],[1,.45]], 0x30203a, .95)
  ridge([[0,.74],[.15,.66],[.28,.68],[.4,.59],[.52,.65],[.66,.56],[.78,.67],[.9,.59],[1,.64]], 0x192239, .96)

  const groundY = h * .8
  const blocks = 14
  for (let index = 0; index < blocks; index += 1) {
    const blockWidth = w / blocks + 2
    const x = index * w / blocks - 1 + pointer.x * (index % 2 ? 5 : -5)
    const height = h * (.08 + ((index * 7) % 5) * .018)
    const y = groundY - height
    graphics.rect(x, y, blockWidth, height).fill({ color: index % 2 ? 0x161b2d : 0x21182d, alpha: .98 })
    graphics.rect(x, y, blockWidth, 2).fill({ color: index % 3 ? 0x4ac4d1 : 0xf25d65, alpha: .65 })
    for (let row = 0; row < 3; row += 1) {
      for (let column = 0; column < 3; column += 1) {
        const lit = (index * 5 + row * 3 + column) % 4 !== 0
        if (lit) graphics.rect(x + 5 + column * Math.max(8, blockWidth / 4), y + 6 + row * 9, 3, 4)
          .fill({ color: (index + row) % 2 ? 0xffbd68 : 0x6bd8df, alpha: .68 })
      }
    }
  }
  graphics.rect(0, groundY, w, h - groundY).fill({ color: 0x100f20, alpha: .9 })
}

function drawFloor(graphics, w, h, time, targetX, targetY) {
  graphics.clear()
  const top = h * .68
  graphics.poly([0, top, w, top, w, h, 0, h]).fill({ color: 0x68142c, alpha: .26 })
  const horizonX = w * .52
  for (let row = 0; row < 11; row += 1) {
    const p = row / 10
    const y = top + p * p * (h - top)
    graphics.moveTo(0, y).lineTo(w, y).stroke({ color: 0xf04b67, width: 1, alpha: .12 + p * .2 })
  }
  for (let col = -7; col <= 7; col += 1) {
    graphics.moveTo(horizonX, top).lineTo(horizonX + col * w * .12, h).stroke({ color: 0x66d7eb, width: 1, alpha: .13 })
  }
  graphics.ellipse(targetX, targetY, w * .19, h * .032).fill({ color: 0xff2147, alpha: .18 + Math.sin(time * 3) * .05 })
  graphics.ellipse(targetX, targetY, w * .09, h * .016).fill({ color: 0x080811, alpha: .8 })
}

function createParticles(container, count, seed = 0) {
  const particles = []
  for (let i = 0; i < count; i += 1) {
    const dot = new Graphics().circle(0, 0, 1.2 + (i % 4) * .45).fill({ color: i % 5 === 0 ? 0x8af6ff : (i % 2 ? 0xff944e : 0xff425a), alpha: .7 })
    dot.zIndex = i % 2 ? 1 : 0
    container.addChild(dot)
    particles.push({ node: dot, x: ((i * 73 + seed * 17) % 100) / 100, y: ((i * 43 + seed * 11) % 100) / 100, speed: .035 + (i % 7) * .012, phase: i * 1.71 })
  }
  return particles
}

function setSprite(sprite, texture, glow, scale, x, y, preserveHeight = false) {
  sprite.texture = texture
  sprite.texture.source.scaleMode = 'nearest'
  sprite.anchor.set(.5, 1)
  const ratio = preserveHeight ? scale / sprite.texture.height : Math.min(scale / sprite.texture.height, scale * .66 / sprite.texture.width)
  sprite.scale.set(ratio)
  sprite.position.set(x, y)
  sprite.renderable = true
  sprite.visible = true
}

export default function PixiCinematicStage({ mode = 'intro', scene = 0, elapsed = 0, onStart, onReady }) {
  const hostRef = useRef(null)
  const pointerRef = useRef({ x: 0, y: 0 })
  const liveRef = useRef({ scene, elapsed, onStart, onReady })
  liveRef.current = { scene, elapsed, onStart, onReady }

  useEffect(() => {
    let disposed = false
    let app
    let initialized = false
    let resizeObserver
    const host = hostRef.current
    if (!host) return undefined
    const pointerMove = (event) => {
      const rect = host.getBoundingClientRect()
      pointerRef.current.x = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width - .5) * 2))
      pointerRef.current.y = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height - .5) * 2))
    }
    const pointerLeave = () => { pointerRef.current.x = 0; pointerRef.current.y = 0 }
    const setup = async () => {
      app = new Application()
      const cinematicBackground = getComputedStyle(document.documentElement).getPropertyValue('--palette-background').trim().replace(/^#/, '')
      await app.init({ resizeTo: host, backgroundColor: Number.parseInt(cinematicBackground || '2b1c33', 16), antialias: false, autoDensity: true, resolution: Math.min(window.devicePixelRatio || 1, 1.5), preference: 'webgl', powerPreference: 'high-performance' })
      initialized = true
      if (disposed) { app.destroy(true, { children: true }); return }
      host.appendChild(app.canvas)
      app.stage.sortableChildren = true
      const backgroundLayer = new Container(); backgroundLayer.zIndex = 0; app.stage.addChild(backgroundLayer)
      backgroundLayer.sortableChildren = true
      const floorLayer = new Container(); floorLayer.zIndex = 1; app.stage.addChild(floorLayer)
      const characterLayer = new Container(); characterLayer.zIndex = 2; characterLayer.sortableChildren = true; app.stage.addChild(characterLayer)
      const particleLayer = new Container(); particleLayer.zIndex = 3; app.stage.addChild(particleLayer)
      const panoramaDay = new Sprite(); panoramaDay.zIndex = 0; panoramaDay.visible = false; panoramaDay.anchor.set(.5); backgroundLayer.addChild(panoramaDay)
      const panoramaDomain = new Sprite(); panoramaDomain.zIndex = 1; panoramaDomain.visible = false; panoramaDomain.anchor.set(.5); backgroundLayer.addChild(panoramaDomain)
      const background = makeGraphics(); background.zIndex = 2
      const floor = makeGraphics()
      const visor = makeGraphics(); visor.zIndex = 12; characterLayer.addChild(visor)
      const domainTint = makeGraphics(); domainTint.zIndex = 3; backgroundLayer.addChild(domainTint)
      backgroundLayer.addChild(background); floorLayer.addChild(floor)
      let panoramaReady = false
      let panoramaDomainReady = false
      let previousPanoramaReady = false
      let firstSceneSpritesReady = mode === 'landing'
      let daytimeBackdropSettled = false
      let notifiedReady = false
      const notifyReady = () => {
        if (disposed || notifiedReady || !firstSceneSpritesReady || !daytimeBackdropSettled) return
        notifiedReady = true
        liveRef.current.onReady?.()
      }
      const loadPanorama = (sprite, src, onReady) => {
        const image = new Image()
        image.decoding = 'async'
        image.fetchPriority = src.includes('moros-panorama') ? 'low' : 'high'
        image.onload = () => {
          if (disposed) return
          sprite.texture = Texture.from(image)
          sprite.texture.source.scaleMode = 'linear'
          sprite.visible = true
          onReady()
        }
        image.onerror = () => {
          if (src.includes('diurna-panorama')) { daytimeBackdropSettled = true; notifyReady() }
        }
        image.src = src
      }
      loadPanorama(panoramaDay, '/assets/edunexa-campus-diurna-panorama.webp', () => {
        panoramaReady = true
        daytimeBackdropSettled = true
        notifyReady()
      })
      if (mode === 'intro') loadPanorama(panoramaDomain, '/assets/edunexa-campus-moros-panorama.webp', () => { panoramaDomainReady = true })
      const ambient = createParticles(particleLayer, mode === 'landing' ? 42 : 54, mode === 'landing' ? 4 : 9)
      const moros = { id: 'moros', src: HERO_SPRITES.morosBoss, color: 0xff304d, isSheet: true, frameCount: 8, columns: 4, rows: 2 }
      const guide = { id: 'noni', src: '/assets/nino-guia-strip.png', color: 0x48eaff, isSheet: true, frameCount: 8, columns: 8, rows: 1 }
      const firstEnemies = ENEMIES.slice(0, 3)
      const secondaryEnemies = ENEMIES.slice(3)
      const firstSceneSources = [guide, ...firstEnemies, moros]
      const sprites = new Map()
      const loadCharacter = async (item) => {
          try {
            const sheet = item.isSheet
              ? await prepareArcadeSpriteStrip(item.src, item.frameCount, { columns: item.columns, rows: item.rows })
              : null
            const processed = sheet ? { canvas: sheet.frames[0] } : await prepareArcadeSprite(item.src)
            if (disposed) return
            const texture = Texture.from(processed.canvas)
            texture.source.scaleMode = 'nearest'
            const sprite = new Sprite(texture)
            const shadow = makeGraphics()
            shadow.visible = false
            characterLayer.addChild(shadow)
            const glow = item.isNpc || item.id === 'noni' ? null : new GlowFilter({ distance: 18, outerStrength: 2.2, color: rgb(item.color), quality: .16 })
            sprite.filters = glow ? [glow] : []
            sprite.visible = false
            characterLayer.addChild(sprite)
            const frames = sheet?.frames.map((frame) => {
              const frameTexture = Texture.from(frame)
              frameTexture.source.scaleMode = 'nearest'
              return frameTexture
            })
            sprites.set(item.id ?? item.src, { sprite, texture, frames, color: item.color, source: item.src, glow, shadow, isNpc: Boolean(item.isNpc) })
          } catch { /* Omit an unavailable asset without interrupting the cinematic. */ }
      }
      const loadBatch = async (items, concurrency = 2) => {
        let next = 0
        const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
          while (!disposed && next < items.length) {
            const item = items[next]
            next += 1
            await item.load()
          }
        })
        await Promise.all(workers)
      }
      const loadRunStrip = async ({ id, src, frameIndices, normalizeHeightFrames }) => {
          const entry = sprites.get(id)
          if (!entry) return
          try {
            const strip = await prepareArcadeSpriteStrip(src, 8, normalizeHeightFrames ? { normalizeHeightFrames } : {})
            if (disposed) return
            entry.frameIndices = frameIndices
            entry.frames = strip.frames.map((frame) => {
              const texture = Texture.from(frame)
              texture.source.scaleMode = 'nearest'
              return texture
            })
          } catch { /* Keep the solid character visible when a run strip is unavailable. */ }
      }
      const loadAttackStrip = async ({ id, src, sources, frameCount = 6, columns = 6, rows = 1 }) => {
          const entry = sprites.get(id)
          if (!entry) return
          try {
            const frames = sources
              ? await Promise.all(sources.map(async (imageSrc) => (await prepareArcadeSprite(imageSrc)).canvas))
              : (await prepareArcadeSpriteStrip(src, frameCount, { columns, rows })).frames
            if (disposed) return
            entry.attackFrames = frames.map((frame) => {
              const texture = Texture.from(frame)
              texture.source.scaleMode = 'nearest'
              return texture
            })
          } catch { /* La pose de carrera sigue disponible si falta una hoja de ataque. */ }
      }
      if (mode === 'landing') {
        loadCharacter(moros)
      } else {
        // Bring up only what the opening needs first. Hero sheets and the later
        // enemy group are decoded in small batches while the first act plays.
        void (async () => {
          await loadBatch(firstSceneSources.map((item) => ({ load: () => loadCharacter(item) })), 3)
          if (disposed) return
          firstSceneSpritesReady = true
          notifyReady()
          // Scene one alternates enemy groups every 2.4 seconds. Prepare the
          // next group before the NPC decoration so it never swaps to an empty lane.
          await loadBatch(secondaryEnemies.map((item) => ({ load: () => loadCharacter(item) })), 2)
          await loadBatch(NPC_SPRITES.map((item) => ({ load: () => loadCharacter(item) })), 2)
          await loadBatch([
            ...ENEMY_ATTACK_STRIPS.filter(({ id }) => firstEnemies.some((enemy) => enemy.id === id)).map((item) => ({ load: () => loadAttackStrip(item) })),
            ...RUN_STRIPS.map((item) => ({ load: () => loadRunStrip(item) })),
          ], 2)
          await loadBatch(HEROES.map((item) => ({ load: () => loadCharacter(item) })), 2)
          await loadBatch([
            ...ENEMY_ATTACK_STRIPS.filter(({ id }) => secondaryEnemies.some((enemy) => enemy.id === id)).map((item) => ({ load: () => loadAttackStrip(item) })),
            ...ATTACK_STRIPS.map((item) => ({ load: () => loadAttackStrip(item) })),
          ], 2)
        })().catch(() => { /* An unavailable asset never blocks the opening. */ })
      }

      const shock = new ShockwaveFilter({ center: { x: .5, y: .43 }, speed: 480, amplitude: 22, wavelength: 115, brightness: 1.4, radius: -1, time: 0 })
      let previousScene = -1
      let width = 0; let height = 0
      let lastElapsedValue = null
      let elapsedUpdatedAt = performance.now()
      const draw = () => {
        const w = host.clientWidth || 1; const h = host.clientHeight || 1
        const { scene: act, elapsed: reportedElapsed } = liveRef.current
        const now = performance.now()
        if (reportedElapsed !== lastElapsedValue) {
          lastElapsedValue = reportedElapsed
          elapsedUpdatedAt = now
        }
        // React updates the story clock at 10 Hz. Interpolate between those
        // updates so sprite cycles and movement stay smooth on phone browsers.
        const seconds = reportedElapsed + Math.min(.12, (now - elapsedUpdatedAt) / 1000)
        const pointer = pointerRef.current
        if (w !== width || h !== height || act !== previousScene || panoramaReady !== previousPanoramaReady) {
          width = w; height = h; previousScene = act
          previousPanoramaReady = panoramaReady
          if (panoramaReady) background.clear()
          else if (mode === 'intro') drawDayBackdrop(background, w, h, seconds, pointer)
          else drawBackdrop(background, w, h, seconds, pointer, true)
        }
        const domainProgress = mode === 'intro' ? Math.max(0, Math.min(1, (seconds - 5.5) / 1.55)) : 0
        const domainBlend = domainProgress * domainProgress * (3 - 2 * domainProgress)
        if (panoramaReady) {
          const dayScale = Math.max(w / panoramaDay.texture.width, h / panoramaDay.texture.height) * 1.08
          panoramaDay.scale.set(dayScale)
          panoramaDay.position.set(w * (.5 - pointer.x * .022), h * (.5 - pointer.y * .022))
          panoramaDay.tint = 0xffffff
          panoramaDay.alpha = 1
        }
        if (panoramaDomainReady) {
          const domainScale = Math.max(w / panoramaDomain.texture.width, h / panoramaDomain.texture.height) * 1.08
          panoramaDomain.scale.set(domainScale)
          panoramaDomain.position.set(w * (.5 - pointer.x * .022), h * (.5 - pointer.y * .022))
          panoramaDomain.tint = 0xffffff
          panoramaDomain.alpha = domainBlend
        }
        domainTint.clear()
        if (mode === 'intro' && domainBlend > 0) {
          const takeover = Math.max(0, Math.min(1, (seconds - 5.5) / .58))
          const pulse = (.07 + (Math.sin(seconds * 4.1) + 1) * .025) * domainBlend
          domainTint.rect(0, 0, w, h).fill({ color: 0x3a0815, alpha: pulse })
          if (domainProgress < .62) {
            const breachX = w * (.14 + takeover * .72)
            domainTint.moveTo(breachX - w * .035, h * .22).lineTo(breachX + w * .018, h * .43).lineTo(breachX - w * .025, h * .58).lineTo(breachX + w * .04, h * .76)
              .stroke({ color: 0xff6575, width: Math.max(2, w * .0016), alpha: (1 - takeover) * .48 })
          }
        }
        if (mode === 'landing') drawFloor(floor, w, h, seconds, w * (.5 + pointer.x * .02), h * .91)
        else floor.clear()
        visor.clear()
        if (mode === 'intro' && act === 0) {
          const left = w * .14; const right = w * .64; const top = h * .25; const bottom = h * .78
          const corner = Math.min(w, h) * .035
          ;[[left,top,1,1],[right,top,-1,1],[left,bottom,1,-1],[right,bottom,-1,-1]].forEach(([x,y,sx,sy]) => {
            visor.moveTo(x + corner * sx, y).lineTo(x, y).lineTo(x, y + corner * sy).stroke({ color: 0x58efff, width: 2, alpha: .74 })
          })
          for (let line = 0; line < 17; line += 1) {
            const y = top + 20 + line * ((bottom - top - 40) / 17)
            visor.moveTo(left + 15, y).lineTo(right - 15, y).stroke({ color: 0x4fd9f2, width: 1, alpha: .055 })
          }
          const scanY = top + ((seconds * 90) % (bottom - top))
          visor.moveTo(left, scanY).lineTo(right, scanY).stroke({ color: 0x88fbff, width: 2, alpha: .42 })
          visor.roundRect(left + 15, top + 18, 138, 24, 4).fill({ color: 0x062431, alpha: .78 }).stroke({ color: 0x4feeff, width: 1, alpha: .56 })
          visor.rect(left + 25, top + 29, 5, 5).fill({ color: 0x65fff3, alpha: .9 })
        }
        if (!panoramaReady) background.position.set(pointer.x * 2, pointer.y * 2)
        const time = seconds
        sprites.forEach(({ sprite, shadow }) => { sprite.visible = false; sprite.renderable = false; shadow.visible = false })
        const put = (id, x, base, maxHeight, aura, z = 1, frameIndex = 0, flip = false, animation = 'run') => {
          const entry = sprites.get(id)
          if (!entry) return
          const frames = animation === 'attack' && entry.attackFrames?.length ? entry.attackFrames : entry.frames
          const selectedFrame = entry.frameIndices?.[frameIndex % entry.frameIndices.length] ?? frameIndex
          const texture = frameIndex >= 0 && frames?.length ? frames[selectedFrame % frames.length] : entry.texture
          const float = Math.sin(time * 2.1 + z) * 3
          const breathing = 1 + Math.sin(time * 2.4 + z) * .012
          const targetHeight = maxHeight * breathing
          setSprite(entry.sprite, texture, entry.glow, targetHeight, x, base - float, mode !== 'landing')
          entry.sprite.scale.x *= flip ? -1 : 1
          entry.sprite.alpha = 1
          entry.shadow.clear().ellipse(x, base - 1, targetHeight * .145, Math.max(3, targetHeight * .022)).fill({ color: 0x090b12, alpha: .43 })
          entry.shadow.visible = true
          entry.shadow.zIndex = z
          if (entry.glow) {
            if (aura) entry.glow.color = aura
            entry.glow.outerStrength = 1.65 + (Math.sin(time * 3.1 + z) + 1) * .46
          }
          entry.sprite.zIndex = z + .01
        }
        const portraitPhone = w <= 700 && h > w
        const compactLandscapePhone = w <= 1000 && h <= 560 && w > h
        const scale = Math.min(w / 1440, h / 800, 1.35)
        const actorHeight = portraitPhone
          ? Math.min(h * .17, w * .16)
          : compactLandscapePhone ? Math.min(h * .31, w * .15) : Math.min(h * .27, w * .22)
        if (mode === 'landing') {
          put('moros', w * (.55 + pointer.x * .016), h * .95 + pointer.y * 3, Math.min(h * .86, w * .61), 0xff2547, 1, Math.floor(seconds * 2.2))
        } else if (act === 0) {
          // First let the premise land; Nino enters only after its opening card.
          if (time >= 2.15) {
            put('noni', w * .12, h * (portraitPhone ? .77 : compactLandscapePhone ? .74 : .9), actorHeight * (portraitPhone ? .9 : 1), null, 9, guideGestureFrame(act, time))
            const guideSprite = sprites.get('noni')?.sprite
            if (guideSprite) {
              guideSprite.alpha = Math.min(1, (time - 2.15) / .45)
              guideSprite.rotation = 0
            }
          }
          NPC_SPRITES.forEach((npc, index) => {
            const routePhase = time * npc.routeRate + index * 1.7
            const route = npc.start + Math.sin(routePhase) * npc.routeRange
            const x = w * Math.max(.02, Math.min(.98, route))
            const step = time * npc.stepRate + index * 1.7
            const atTurnaround = npc.role !== 'studentJog' && Math.abs(Math.cos(routePhase)) < .22
            const poseStep = atTurnaround ? 0 : step
            const bobScale = npc.role === 'studentJog' ? .011 : npc.role === 'studentBrisk' ? .0065 : .0025
            const bob = Math.abs(Math.sin(poseStep)) * h * bobScale
            const size = actorHeight
            const movingLeft = Math.cos(routePhase) < 0
            put(npc.id, x, h * (portraitPhone ? .77 : compactLandscapePhone ? .74 : npc.y) + bob, size, null, index, Math.floor(poseStep / (Math.PI * 2) * 8), movingLeft)
            const npcSprite = sprites.get(npc.id)?.sprite
            if (npcSprite) {
              const sway = npc.role === 'studentJog' ? .024 : npc.role === 'studentBrisk' ? .012 : .005
              const nod = npc.role === 'teacherPatrol' ? Math.sin(time * (atTurnaround ? 4 : 1.8)) * (atTurnaround ? .024 : .008) : 0
              const glance = npc.role === 'studentBrisk' && atTurnaround ? Math.sin(time * 5) * .018 : 0
              npcSprite.rotation = Math.sin(poseStep) * sway + nod + glance
            }
          })
          if (time > 3.8) { shock.center = { x: .67, y: .42 }; shock.time = (time - 3.8) * 1.2 }
        } else if (act === 1) {
          const batch = Math.floor((time - 5.5) / 2.4) % 2
          const visibleEnemies = ENEMIES.slice(batch * 3, batch * 3 + 3)
          const lanes = portraitPhone ? [.19, .46, .72] : [.19, .46, .71]
          visibleEnemies.forEach((enemy, index) => {
            const attackBeat = (time - 5.5) * 1.9 + index * 1.8 + batch * .8
            const attackWave = (Math.sin(attackBeat) + 1) / 2
            const winding = attackWave > .6 && attackWave <= .82
            const attack = attackWave > .82
            const windup = winding ? (attackWave - .6) / .22 : 0
            const strike = attack ? (attackWave - .82) / .18 : 0
            const animation = attack ? 'attack' : 'run'
            const frame = attack ? Math.floor(time * 12 + index * 1.5) : Math.floor(time * 11 + index * 1.5)
            const direction = lanes[index] < .5 ? 1 : -1
            const laneSway = Math.sin(time * 2.2 + index * 2.2 + batch) * (compactLandscapePhone ? .016 : .011)
            const lunge = attack ? (1 - Math.abs(strike - .48) / .52) * (compactLandscapePhone ? .07 : .045) : -windup * .014
            const step = time * (8.3 + index * .35) + index * 1.5
            const bob = Math.abs(Math.sin(step)) * h * (compactLandscapePhone ? .018 : .012)
            const base = portraitPhone ? .77 : compactLandscapePhone ? .91 + attackWave * .014 : .9 - (index === 1 ? .025 : 0)
            put(enemy.id, w * (lanes[index] + laneSway + direction * lunge), h * base - bob, actorHeight * (compactLandscapePhone ? .98 : .84), enemy.color, 2 + index, frame, false, animation)
            const enemySprite = sprites.get(enemy.id)?.sprite
            if (enemySprite) {
              enemySprite.rotation = attack
                ? direction * (.07 + strike * .08)
                : Math.sin(step) * .035 + (winding ? direction * windup * .035 : 0)
              enemySprite.scale.y *= attack ? .94 + strike * .04 : winding ? 1 - windup * .07 : 1 + Math.abs(Math.sin(step)) * .025
              enemySprite.scale.x *= attack ? 1.04 : 1
            }
          })
          const morosMovement = compactLandscapePhone ? Math.sin((time - 5.5) * 2.1) * .024 : 0
          const morosBase = portraitPhone ? .77 : compactLandscapePhone ? .93 + Math.abs(morosMovement) * .25 : .9
          put('moros', w * ((portraitPhone ? .84 : compactLandscapePhone ? .88 + morosMovement : .88) + pointer.x * .008), h * morosBase, actorHeight * (compactLandscapePhone ? 1.22 : .98), 0xff173f, 6, Math.floor((time - 5.5) * 2.4))
        } else if (act === 2) {
          // Six staggered arrivals split across the depth of the campus. The actors
          // keep moving and firing so this reads as a rescue, not a roster lineup.
          // MOROS belongs to the villain and finale beats only; hide him explicitly
          // here as a guard against a stale character frame during scene changes.
          const morosEntry = sprites.get('moros')
          if (morosEntry) { morosEntry.sprite.visible = false; morosEntry.sprite.renderable = false; morosEntry.shadow.visible = false }
          const actTime = time - 11.5
          const formation = portraitPhone ? [
            { x: .2, y: .58, fromRight: false }, { x: .5, y: .56, fromRight: true },
            { x: .8, y: .58, fromRight: false }, { x: .2, y: .73, fromRight: true },
            { x: .5, y: .71, fromRight: false }, { x: .8, y: .73, fromRight: true },
          ] : compactLandscapePhone ? [
            { x: .14, y: .8, fromRight: false }, { x: .29, y: .8, fromRight: true },
            { x: .44, y: .8, fromRight: false }, { x: .59, y: .8, fromRight: true },
            { x: .74, y: .8, fromRight: false }, { x: .89, y: .8, fromRight: true },
          ] : [
            { x: .12, y: .91, fromRight: false }, { x: .29, y: .77, fromRight: true },
            { x: .46, y: .91, fromRight: false }, { x: .63, y: .77, fromRight: true },
            { x: .80, y: .91, fromRight: false }, { x: .92, y: .77, fromRight: true },
          ]
          HEROES.forEach((hero, index) => {
            const pose = formation[index]
            const local = Math.max(0, Math.min(1, (actTime - index * .19) / .8))
            const arrival = 1 - (1 - local) ** 3
            const startX = pose.fromRight ? 1.14 + index * .018 : -.16 - index * .016
            const combatBeat = Math.max(0, actTime - .8 - index * .1)
            const stride = Math.sin(combatBeat * 5.4 + index * 1.35)
            const patrol = stride * w * (compactLandscapePhone ? .024 : .014)
            const lunge = Math.max(0, Math.sin(combatBeat * 3.1 + index * 1.4)) * w * (compactLandscapePhone ? .022 : .014)
            const jump = Math.abs(Math.sin(combatBeat * 4.3 + index * 1.2)) * h * (compactLandscapePhone ? .035 : .018)
            const x = w * (startX + (pose.x - startX) * arrival) + (pose.fromRight ? -1 : 1) * (patrol + lunge)
            const base = h * pose.y - jump
            // Each hero's shot has its own color, cadence and trajectory.
            const firing = Math.sin(combatBeat * (2.5 + index * .08) + index * 1.7) > -.28
            const attackPose = firing && local >= .7
            const frame = attackPose
              ? Math.floor(combatBeat * 10 + index * 1.25)
              : Math.floor(time * (local < 1 ? 15 : 12) + index * 2)
            put(hero.id, x, base, actorHeight, hero.color, 2 + index, frame, pose.fromRight && local < .82, attackPose ? 'attack' : 'run')
            if (!firing || local < .7) return
            const dir = pose.fromRight && local < .82 ? -1 : 1
            const muzzleX = x + dir * actorHeight * .2
            const muzzleY = base - actorHeight * (.54 + Math.sin(time * 9 + index) * .018)
            const travel = (time * (1.15 + (index % 3) * .13) + index * .19) % 1
            const shotX = muzzleX + dir * travel * w * .23
            const shotY = muzzleY + Math.sin(travel * 4 + index) * h * .015
            const tint = [0x53e9ff, 0xffa94c, 0x7cffa0, 0x57c8ff, 0x76ffc4, 0x85f7ff][index]
            visor.moveTo(muzzleX, muzzleY).lineTo(shotX, shotY).stroke({ color: tint, width: index === 1 ? 4 : 2.5, alpha: .22 + .62 * (1 - travel) })
            if (index === 1 || index === 3) {
              visor.moveTo(shotX, shotY - 7).lineTo(shotX + dir * 9, shotY).lineTo(shotX, shotY + 7).stroke({ color: 0xffdc91, width: 2, alpha: .78 })
            } else {
              visor.rect(shotX - 3, shotY - 2, 8, 4).fill({ color: tint, alpha: .8 })
            }
            visor.circle(muzzleX, muzzleY, 2 + (Math.sin(time * 17 + index) + 1) * 2).fill({ color: 0xfff1b1, alpha: .55 })
          })
          // Nino stands beside the formation and gestures in sync with his line:
          // he presents the heroes, points them out, then invites the student to choose.
          const guideBounce = Math.abs(Math.sin((time - 11.5) * 3.2)) * h * .003
          put('noni', w * (portraitPhone ? .105 : compactLandscapePhone ? .055 : .052), h * (portraitPhone ? .77 : compactLandscapePhone ? .8 : .93) + guideBounce, actorHeight * (portraitPhone ? .84 : compactLandscapePhone ? .8 : 1), null, 9, guideGestureFrame(act, time))
          const guideSprite = sprites.get('noni')?.sprite
          if (guideSprite) guideSprite.rotation = 0
        } else {
          // Final beat: three heroes form a moving spearhead, while MOROS is
          // forced back into the rift. The guide remains large enough to read.
          const finale = time - 17.5
          const leaders = portraitPhone ? [
            { id: 'tech', x: .24, y: .65, color: 0x53e9ff },
            { id: 'industry', x: .5, y: .61, color: 0xffa94c },
            { id: 'life', x: .76, y: .65, color: 0x85f7ff },
          ] : compactLandscapePhone ? [
            { id: 'tech', x: .24, y: .8, color: 0x53e9ff },
            { id: 'industry', x: .5, y: .8, color: 0xffa94c },
            { id: 'life', x: .76, y: .8, color: 0x85f7ff },
          ] : [
            { id: 'tech', x: .22, y: .9, color: 0x53e9ff },
            { id: 'industry', x: .45, y: .77, color: 0xffa94c },
            { id: 'life', x: .65, y: .91, color: 0x85f7ff },
          ]
          leaders.forEach((actor, index) => {
            const surge = Math.max(0, Math.sin(finale * 3.3 + index * 1.8))
            const x = w * actor.x + surge * w * .022
            const jump = Math.max(0, Math.sin(finale * 3.8 + index * 1.4)) * h * .028
            const base = h * actor.y - jump
            put(actor.id, x, base, actorHeight, actor.color, 3 + index, Math.floor(time * 12 + index * 2))
            const beamEnd = w * (.79 - index * .025)
            const beamY = base - actorHeight * (.54 + index * .035)
            const beamPulse = .45 + (Math.sin(time * 13 + index) + 1) * .25
            visor.moveTo(x + actorHeight * .18, beamY).lineTo(beamEnd, beamY - index * 4).stroke({ color: actor.color, width: 3 + beamPulse * 2, alpha: beamPulse })
            visor.moveTo(beamEnd - 8, beamY - 6).lineTo(beamEnd + 6, beamY).lineTo(beamEnd - 8, beamY + 6).stroke({ color: 0xffedb0, width: 2, alpha: beamPulse })
          })
          const bossRetreat = Math.min(1, Math.max(0, (finale - .2) / 2.7))
          const morosX = w * (.82 + bossRetreat * (portraitPhone ? .12 : .3))
          const morosHeight = portraitPhone ? Math.min(h * .28, w * .34) : Math.min(h * .52, w * .34)
          put('moros', morosX, h * (portraitPhone ? .75 : compactLandscapePhone ? .82 : .93), morosHeight, 0xff173f, 8, Math.floor(time * 8), true)
          const morosSprite = sprites.get('moros')?.sprite
          if (morosSprite) morosSprite.alpha = 1 - bossRetreat * .72
          put('noni', w * (portraitPhone ? .1 : compactLandscapePhone ? .08 : .075), h * (portraitPhone ? .76 : compactLandscapePhone ? .8 : .91), actorHeight * (portraitPhone ? .84 : compactLandscapePhone ? .8 : 1), null, 10, guideGestureFrame(act, time))
          const guideSprite = sprites.get('noni')?.sprite
          if (guideSprite) guideSprite.rotation = 0
          if (finale < 2.5) {
            const riftX = w * (.84 + bossRetreat * .16)
            const riftY = h * .48
            for (let ring = 0; ring < 4; ring += 1) {
              const radius = Math.min(w, h) * (.065 + ring * .025 + Math.sin(time * 4 + ring) * .004)
              visor.circle(riftX, riftY, radius).stroke({ color: ring % 2 ? 0xff4961 : 0xffb15b, width: 2.5, alpha: (1 - bossRetreat) * (.65 - ring * .08) })
            }
            visor.rect(riftX - 2, h * .38, 4, h * .24).fill({ color: 0xff4d64, alpha: (1 - bossRetreat) * .38 })
          }
          for (let shot = 0; shot < 3; shot += 1) {
            const impact = ((time * 2.8 + shot * .34) % 1)
            const sx = w * (.29 + shot * .14) + impact * w * .45
            const sy = h * (.68 - shot * .07)
            visor.moveTo(sx - 17, sy).lineTo(sx + 18, sy - 4).stroke({ color: shot % 2 ? 0x74ffdf : 0xffd16a, width: 3, alpha: .32 + (1 - impact) * .65 })
          }
          if (time > 17.7) {
            shock.center = { x: .51, y: .42 }
            shock.time = Math.max(0, (time - 17.7) % 3.8)
            characterLayer.filters = [shock]
          } else characterLayer.filters = []
        }
        ambient.forEach(({ node, x, y, speed, phase }, index) => {
          const px = ((x + Math.sin(time * .7 + phase) * .025 + pointer.x * (.012 + index % 3 * .004)) % 1 + 1) % 1
          const py = ((y - time * speed + 1) % 1)
          node.position.set(px * w, py * h)
          node.alpha = .28 + (Math.sin(time * 3 + phase) + 1) * .32
          const depth = .5 + (index % 4) * .2
          node.scale.set(depth)
        })
      }
      draw()
      app.ticker.add(draw)
      resizeObserver = new ResizeObserver(draw); resizeObserver.observe(host)
      host.addEventListener('pointermove', pointerMove)
      host.addEventListener('pointerleave', pointerLeave)
    }
    setup().catch((error) => {
      if (!disposed) {
        console.error('No se pudo iniciar la escena PixiJS:', error)
        liveRef.current.onReady?.()
      }
    })
    return () => {
      disposed = true
      resizeObserver?.disconnect()
      host.removeEventListener('pointermove', pointerMove)
      host.removeEventListener('pointerleave', pointerLeave)
      if (app) {
        if (initialized) {
          app.ticker.stop()
          // The sprite processor caches canvases/frames across the landing and
          // intro Pixi apps. Destroying those shared textures here leaves the
          // next stage with invalid textures after the landing stage unmounts.
          app.destroy(true, { children: true, texture: false, textureSource: false })
        }
      }
    }
  }, [mode])

  return <div ref={hostRef} className={`pixi-scene pixi-scene-${mode}`} aria-hidden="true" />
}

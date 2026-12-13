import * as THREE from 'three'
import { campusPhoto } from './campusPhotos'

import {
  colorTexture,
  createCanvas,
  dataTexture,
  fbm,
  grain,
  normalMapFromHeight,
  ormTexture,
  seededRandom,
  wrappedCircle,
} from './procedural'

/**
 * 校园场景的写实贴图与程序化 PBR 材质。
 *
 * 每一类表面都输出「颜色 + 法线 + ORM」三张贴图：
 * - 颜色贴图 sRGB，包含真实的砖缝 / 瓷砖缝 / 沥青骨料 / 草地斑驳；
 * - 法线贴图由高度图求导生成，让窗户凹进墙体、砖缝凹陷、铺装凸起；
 * - ORM 打包贴图（G=粗糙度，B=金属度），玻璃光滑、石材粗糙、铝框金属，
 *   配合 PMREM 环境反射，同一盏太阳下能看出完全不同的材质性格。
 */

export type SurfaceKind =
  | 'grass'
  | 'asphalt'
  | 'paver'
  | 'plaza'
  | 'roof'
  | 'stone'
  | 'bark'
  | 'leaf'
  | 'wood'
  | 'metal'
  | 'sand'
  | 'track'

export interface SurfaceSet {
  map: THREE.CanvasTexture
  normalMap: THREE.CanvasTexture
  orm: THREE.CanvasTexture
  normalScale: number
}

const SURFACE_CACHE = new Map<SurfaceKind, SurfaceSet>()

/** 取某类表面的 PBR 贴图组（结果缓存，整场景共享） */
export function surfaceMaps(kind: SurfaceKind): SurfaceSet {
  const cached = SURFACE_CACHE.get(kind)
  if (cached) return cached
  const set = buildSurface(kind)
  SURFACE_CACHE.set(kind, set)
  return set
}

/* ------------------------------ 表面构建 ------------------------------ */

function buildSurface(kind: SurfaceKind): SurfaceSet {
  switch (kind) {
    case 'grass':
    case 'asphalt':
    case 'paver': {
      const canvas = campusPhoto(kind).image as HTMLCanvasElement
      const strength = kind === 'paver' ? 1.65 : 1.25
      return finishSurface(canvas, canvas, canvas.width, strength, kind === 'paver' ? 0.76 : 0.93, 0, 0.06)
    }
    case 'plaza':
      return plazaSurface()
    case 'roof':
      return roofSurface()
    case 'stone':
      return stoneSurface()
    case 'bark':
      return barkSurface()
    case 'leaf':
      return leafSurface()
    case 'wood':
      return woodSurface()
    case 'metal':
      return metalSurface()
    case 'sand':
      return sandSurface()
    case 'track':
      return trackSurface()
  }
}

/** 灰度高度图 → Float32 高度场（用于生成法线） */
function heightField(ctx: CanvasRenderingContext2D, size: number) {
  const image = ctx.getImageData(0, 0, size, size)
  const field = new Float32Array(size * size)
  for (let i = 0; i < size * size; i++) {
    const p = i * 4
    field[i] =
      ((image.data[p] ?? 0) * 0.2126 +
        (image.data[p + 1] ?? 0) * 0.7152 +
        (image.data[p + 2] ?? 0) * 0.0722) /
      255
  }
  return field
}

function finishSurface(
  albedo: HTMLCanvasElement,
  heightCanvas: HTMLCanvasElement,
  size: number,
  normalStrength: number,
  rough: number,
  metal: number,
  variation: number,
  seed = 17,
): SurfaceSet {
  const hctx = heightCanvas.getContext('2d')!
  const field = heightField(hctx, size)
  return {
    map: colorTexture(albedo),
    normalMap: normalMapFromHeight(field, size, normalStrength),
    orm: ormTexture(size, { roughness: rough, metalness: metal, variation, seed }),
    normalScale: normalStrength * 0.5,
  }
}

/* ------------------------------ 广场石材 ------------------------------ */

function plazaSurface(): SurfaceSet {
  const size = 512
  const { canvas, ctx } = createCanvas(size, size)
  const { canvas: hCanvas, ctx: hctx } = createCanvas(size, size)
  const rng = seededRandom(7781)
  const grid = 256

  ctx.fillStyle = '#6f6c66'
  ctx.fillRect(0, 0, size, size)
  hctx.fillStyle = '#4c4c4c'
  hctx.fillRect(0, 0, size, size)

  for (let gy = -1; gy * grid < size + grid; gy++) {
    for (let gx = -1; gx * grid < size + grid; gx++) {
      const x = gx * grid + 3
      const y = gy * grid + 3
      const w = grid - 6
      const h = grid - 6
      const tone = 148 + rng() * 26
      ctx.fillStyle = `rgb(${tone},${tone - 3},${tone - 9})`
      ctx.fillRect(x, y, w, h)
      // 细密花岗岩斑点
      for (let i = 0; i < 900; i++) {
        const v = rng() > 0.55 ? 255 : 20
        ctx.fillStyle = `rgba(${v},${v},${v},${0.04 + rng() * 0.09})`
        ctx.fillRect(x + rng() * w, y + rng() * h, 1 + rng() * 1.6, 1)
      }
      // 表面水渍 / 磨痕
      for (let i = 0; i < 4; i++) {
        wrappedCircle(ctx, size, x + rng() * w, y + rng() * h, 8 + rng() * 30, 'rgba(80,80,78,0.07)')
      }
      ctx.fillStyle = 'rgba(255,255,255,0.1)'
      ctx.fillRect(x, y, w, 2)
      hctx.fillStyle = '#c8c8c8'
      hctx.fillRect(x, y, w, h)
      hctx.fillStyle = '#e4e4e4'
      hctx.fillRect(x, y, w, 3)
    }
  }

  return finishSurface(canvas, hCanvas, size, 1.1, 0.66, 0.02, 0.04, 31)
}

/* ------------------------------ 屋面 ------------------------------ */

function roofSurface(): SurfaceSet {
  const size = 512
  const { canvas, ctx } = createCanvas(size, size)
  const { canvas: hCanvas, ctx: hctx } = createCanvas(size, size)
  const rng = seededRandom(5209)

  const image = ctx.createImageData(size, size)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = fbm(x / size, y / size, 61, 3, 5)
      const g = 116 + n * 30 + (grain(x, y, 3) - 0.5) * 16
      const i = (y * size + x) * 4
      image.data[i] = g
      image.data[i + 1] = g
      image.data[i + 2] = g - 2
      image.data[i + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
  hctx.fillStyle = '#909090'
  hctx.fillRect(0, 0, size, size)

  // 碎石保护层
  for (let i = 0; i < 12000; i++) {
    const x = rng() * size
    const y = rng() * size
    const r = 0.7 + rng() * 1.6
    const v = 90 + rng() * 85
    ctx.fillStyle = `rgba(${v},${v},${v},0.55)`
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
    hctx.fillStyle = v > 110 ? '#d0d0d0' : '#707070'
    hctx.beginPath()
    hctx.arc(x, y, r, 0, Math.PI * 2)
    hctx.fill()
  }

  // 分格缝 + 防水卷材搭接
  ctx.strokeStyle = 'rgba(52,54,56,0.65)'
  hctx.strokeStyle = '#565656'
  ctx.lineWidth = 2
  hctx.lineWidth = 3
  for (let p = 0; p <= size; p += 256) {
    ctx.beginPath()
    ctx.moveTo(p, 0)
    ctx.lineTo(p, size)
    ctx.moveTo(0, p)
    ctx.lineTo(size, p)
    ctx.stroke()
    hctx.beginPath()
    hctx.moveTo(p, 0)
    hctx.lineTo(p, size)
    hctx.moveTo(0, p)
    hctx.lineTo(size, p)
    hctx.stroke()
  }
  ctx.fillStyle = 'rgba(255,255,255,0.04)'
  for (let p = 64; p < size; p += 128) ctx.fillRect(0, p, size, 2)

  // 积水 / 油污
  for (let i = 0; i < 16; i++) {
    wrappedCircle(ctx, size, rng() * size, rng() * size, 10 + rng() * 40, 'rgba(38,40,42,0.16)')
  }

  return finishSurface(canvas, hCanvas, size, 1.2, 0.92, 0, 0.07, 41)
}

/* ------------------------------ 石材（基座 / 台阶 / 柱） ------------------------------ */

function stoneSurface(): SurfaceSet {
  const size = 512
  const { canvas, ctx } = createCanvas(size, size)
  const { canvas: hCanvas, ctx: hctx } = createCanvas(size, size)
  const rng = seededRandom(8134)
  const bw = 256
  const bh = 128

  ctx.fillStyle = '#6a665e'
  ctx.fillRect(0, 0, size, size)
  hctx.fillStyle = '#4c4c4c'
  hctx.fillRect(0, 0, size, size)

  for (let row = 0; row * bh < size; row++) {
    const offset = row % 2 === 0 ? 0 : bw / 2
    for (let col = -1; col * bw < size + bw; col++) {
      const x = col * bw + offset + 2
      const y = row * bh + 2
      const w = bw - 4
      const h = bh - 4
      const tone = 156 + rng() * 34
      ctx.fillStyle = `rgb(${tone + 8},${tone + 4},${tone - 6})`
      ctx.fillRect(x, y, w, h)
      for (let i = 0; i < 480; i++) {
        const dark = rng() > 0.5
        ctx.fillStyle = dark ? `rgba(52,48,42,${0.06 + rng() * 0.12})` : `rgba(255,255,252,${0.05 + rng() * 0.1})`
        ctx.fillRect(x + rng() * w, y + rng() * h, 1 + rng() * 1.8, 1)
      }
      ctx.fillStyle = 'rgba(255,255,255,0.14)'
      ctx.fillRect(x, y, w, 2)
      ctx.fillStyle = 'rgba(0,0,0,0.22)'
      ctx.fillRect(x, y + h - 2, w, 2)
      hctx.fillStyle = '#c6c6c6'
      hctx.fillRect(x, y, w, h)
      hctx.fillStyle = '#e8e8e8'
      hctx.fillRect(x, y, w, 3)
      hctx.fillStyle = '#9a9a9a'
      hctx.fillRect(x, y + h - 3, w, 3)
    }
  }

  return finishSurface(canvas, hCanvas, size, 1.7, 0.62, 0.03, 0.05, 53)
}

/* ------------------------------ 树皮 ------------------------------ */

function barkSurface(): SurfaceSet {
  const size = 256
  const { canvas, ctx } = createCanvas(size, size)
  const { canvas: hCanvas, ctx: hctx } = createCanvas(size, size)
  const rng = seededRandom(6151)

  ctx.fillStyle = '#5a452f'
  ctx.fillRect(0, 0, size, size)
  hctx.fillStyle = '#808080'
  hctx.fillRect(0, 0, size, size)

  // 纵向树皮裂纹
  for (let i = 0; i < 90; i++) {
    let x = rng() * size
    const width = 1 + rng() * 4
    const dark = rng() > 0.35
    ctx.strokeStyle = dark ? 'rgba(48,34,22,0.65)' : 'rgba(132,102,70,0.5)'
    ctx.lineWidth = width
    hctx.strokeStyle = dark ? '#4a4a4a' : '#b4b4b4'
    hctx.lineWidth = width
    ctx.beginPath()
    hctx.beginPath()
    ctx.moveTo(x, -4)
    hctx.moveTo(x, -4)
    for (let y = 0; y <= size + 4; y += 8) {
      x += (rng() - 0.5) * 4
      ctx.lineTo(x, y)
      hctx.lineTo(x, y)
    }
    ctx.stroke()
    hctx.stroke()
  }
  // 横向皮孔 + 苔藓
  for (let i = 0; i < 120; i++) {
    const x = rng() * size
    const y = rng() * size
    ctx.fillStyle = 'rgba(34,26,18,0.5)'
    ctx.fillRect(x, y, 4 + rng() * 10, 1)
  }
  for (let i = 0; i < 24; i++) {
    wrappedCircle(ctx, size, rng() * size, rng() * size, 3 + rng() * 8, 'rgba(74,92,48,0.2)')
  }

  return finishSurface(canvas, hCanvas, size, 2.6, 0.95, 0, 0.08, 61)
}

/* ------------------------------ 树叶 ------------------------------ */

function leafSurface(): SurfaceSet {
  const size = 256
  const { canvas, ctx } = createCanvas(size, size)
  const { canvas: hCanvas, ctx: hctx } = createCanvas(size, size)
  const rng = seededRandom(7349)

  ctx.fillStyle = '#2c4a22'
  ctx.fillRect(0, 0, size, size)
  hctx.fillStyle = '#707070'
  hctx.fillRect(0, 0, size, size)

  const greens = ['#2f5524', '#41702e', '#538a38', '#2a4a20', '#629a41', '#78a94f', '#3a6229']
  for (let i = 0; i < 1500; i++) {
    const x = rng() * size
    const y = rng() * size
    const rx = 2.5 + rng() * 5
    const ry = 1.4 + rng() * 3
    const rot = rng() * Math.PI
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.fillStyle = greens[(rng() * greens.length) | 0]!
    ctx.beginPath()
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
    hctx.save()
    hctx.translate(x, y)
    hctx.rotate(rot)
    hctx.fillStyle = rng() > 0.4 ? '#c8c8c8' : '#909090'
    hctx.beginPath()
    hctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2)
    hctx.fill()
    hctx.restore()
  }
  // 缝隙阴影
  for (let i = 0; i < 220; i++) {
    const x = rng() * size
    const y = rng() * size
    ctx.fillStyle = 'rgba(14,26,10,0.28)'
    ctx.beginPath()
    ctx.arc(x, y, 1 + rng() * 3, 0, Math.PI * 2)
    ctx.fill()
  }

  return finishSurface(canvas, hCanvas, size, 2.2, 0.72, 0, 0.1, 71)
}

/* ------------------------------ 木材 ------------------------------ */

function woodSurface(): SurfaceSet {
  const size = 256
  const { canvas, ctx } = createCanvas(size, size)
  const { canvas: hCanvas, ctx: hctx } = createCanvas(size, size)
  const rng = seededRandom(3927)
  const plank = 64

  ctx.fillStyle = '#7d4f2d'
  ctx.fillRect(0, 0, size, size)
  hctx.fillStyle = '#909090'
  hctx.fillRect(0, 0, size, size)

  for (let p = 0; p < size; p += plank) {
    const tone = 96 + rng() * 34
    ctx.fillStyle = `rgb(${tone + 40},${tone - 6},${tone - 34})`
    ctx.fillRect(0, p + 2, size, plank - 4)
    ctx.strokeStyle = 'rgba(48,28,14,0.5)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(0, p + 1)
    ctx.lineTo(size, p + 1)
    ctx.stroke()
    hctx.strokeStyle = '#505050'
    hctx.lineWidth = 2
    hctx.beginPath()
    hctx.moveTo(0, p + 1)
    hctx.lineTo(size, p + 1)
    hctx.stroke()
    // 木纹
    for (let i = 0; i < 12; i++) {
      const y = p + 6 + rng() * (plank - 12)
      const amp = 1 + rng() * 2.2
      ctx.strokeStyle = `rgba(64,36,18,${0.1 + rng() * 0.16})`
      ctx.lineWidth = 0.8
      ctx.beginPath()
      for (let x = 0; x <= size; x += 16) {
        const yy = y + Math.sin((x / size) * Math.PI * 2 + i) * amp
        if (x === 0) ctx.moveTo(x, yy)
        else ctx.lineTo(x, yy)
      }
      ctx.stroke()
    }
    // 木节
    if (rng() > 0.55) {
      const kx = rng() * size
      const ky = p + plank / 2
      for (let r = 2; r < 12; r += 3) {
        ctx.strokeStyle = `rgba(52,28,12,${0.3 - r * 0.015})`
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.ellipse(kx, ky, r, r * 0.6, 0.4, 0, Math.PI * 2)
        ctx.stroke()
      }
    }
  }

  return finishSurface(canvas, hCanvas, size, 0.9, 0.82, 0, 0.05, 83)
}

/* ------------------------------ 拉丝金属 ------------------------------ */

function metalSurface(): SurfaceSet {
  const size = 256
  const { canvas, ctx } = createCanvas(size, size)
  const { canvas: hCanvas, ctx: hctx } = createCanvas(size, size)
  const rng = seededRandom(1567)

  const image = ctx.createImageData(size, size)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const brush = Math.sin(y * 0.9 + Math.sin(x * 0.02) * 2) * 6
      const g = 126 + brush + (grain(x, y, 5) - 0.5) * 14
      const i = (y * size + x) * 4
      image.data[i] = g
      image.data[i + 1] = g + 2
      image.data[i + 2] = g + 5
      image.data[i + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
  hctx.fillStyle = '#808080'
  hctx.fillRect(0, 0, size, size)

  for (let i = 0; i < 60; i++) {
    const y = rng() * size
    ctx.strokeStyle = rng() > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(40,44,50,0.14)'
    ctx.lineWidth = 0.7
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(size, y + (rng() - 0.5) * 2)
    ctx.stroke()
  }
  // 划痕
  for (let i = 0; i < 20; i++) {
    const x = rng() * size
    const y = rng() * size
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'
    ctx.lineWidth = 0.6
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + 10 + rng() * 40, y + (rng() - 0.5) * 4)
    ctx.stroke()
  }

  return finishSurface(canvas, hCanvas, size, 0.5, 0.34, 0.88, 0.05, 97)
}

/* ------------------------------ 沙滩 ------------------------------ */

function sandSurface(): SurfaceSet {
  const size = 512
  const { canvas, ctx } = createCanvas(size, size)
  const { canvas: hCanvas, ctx: hctx } = createCanvas(size, size)
  const rng = seededRandom(2468)

  const image = ctx.createImageData(size, size)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const ripple = Math.sin((y / size) * Math.PI * 2 * 9 + fbm(x / size, y / size, 4, 2, 3) * 6)
      const n = (grain(x, y, 13) - 0.5) * 14
      const i = (y * size + x) * 4
      image.data[i] = 214 + ripple * 8 + n
      image.data[i + 1] = 196 + ripple * 7 + n
      image.data[i + 2] = 152 + ripple * 6 + n * 0.7
      image.data[i + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
  hctx.fillStyle = '#808080'
  hctx.fillRect(0, 0, size, size)

  // 砂砾 + 贝壳碎屑
  for (let i = 0; i < 2200; i++) {
    const x = rng() * size
    const y = rng() * size
    const r = 0.5 + rng() * 1.5
    const light = rng() > 0.5
    ctx.fillStyle = light ? 'rgba(255,250,232,0.75)' : 'rgba(160,136,98,0.55)'
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
    hctx.fillStyle = light ? '#c8c8c8' : '#606060'
    hctx.beginPath()
    hctx.arc(x, y, r, 0, Math.PI * 2)
    hctx.fill()
  }
  for (let i = 0; i < 40; i++) {
    wrappedCircle(ctx, size, rng() * size, rng() * size, 2 + rng() * 6, 'rgba(255,255,255,0.35)')
  }

  return finishSurface(canvas, hCanvas, size, 1.1, 0.98, 0, 0.04, 101)
}

/* ------------------------------ 塑胶跑道 ------------------------------ */

function trackSurface(): SurfaceSet {
  const size = 512
  const { canvas, ctx } = createCanvas(size, size)
  const { canvas: hCanvas, ctx: hctx } = createCanvas(size, size)
  const rng = seededRandom(9753)

  const image = ctx.createImageData(size, size)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = fbm(x / size, y / size, 33, 2, 6)
      const i = (y * size + x) * 4
      image.data[i] = 150 + n * 24
      image.data[i + 1] = 62 + n * 16
      image.data[i + 2] = 58 + n * 14
      image.data[i + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
  hctx.fillStyle = '#808080'
  hctx.fillRect(0, 0, size, size)

  // 橡胶颗粒
  const grains = ['#b8534a', '#8e352f', '#d07064', '#6e2a26', '#e3ddd0', '#4d4d4d']
  for (let i = 0; i < 12000; i++) {
    const x = rng() * size
    const y = rng() * size
    const r = 0.6 + rng() * 1.7
    ctx.fillStyle = grains[(rng() * grains.length) | 0]!
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
    hctx.fillStyle = rng() > 0.5 ? '#c8c8c8' : '#909090'
    hctx.beginPath()
    hctx.arc(x, y, r, 0, Math.PI * 2)
    hctx.fill()
  }

  return finishSurface(canvas, hCanvas, size, 1.5, 0.96, 0, 0.06, 107)
}

/* ======================================================================== */
/*                              建筑立面贴图                                 */
/* ======================================================================== */

export type FacadeVariant = 'brick' | 'tile' | 'concrete' | 'glass'

export interface FacadeSet {
  map: THREE.CanvasTexture
  emissive: THREE.CanvasTexture
  normalMap: THREE.CanvasTexture
  orm: THREE.CanvasTexture
  normalScale: number
}

const FACADE_CACHE = new Map<FacadeVariant, FacadeSet>()

/** 建筑立面贴图组：2×2 个窗单元为一个可平铺 tile（墙面 + 窗户 + 夜晚自发光） */
export function facadeMaps(variant: FacadeVariant): FacadeSet {
  const cached = FACADE_CACHE.get(variant)
  if (cached) return cached
  const set = buildFacade(variant)
  FACADE_CACHE.set(variant, set)
  return set
}

// 从外墙色图分离冷色玻璃。凹凸、环境反射和夜景窗灯共用同一遮罩，窗框保持暗色。
function buildFacade(variant: FacadeVariant): FacadeSet {
  const map = campusPhoto(variant)
  const canvas = map.image as HTMLCanvasElement
  const size = canvas.width
  const pixels = canvas.getContext('2d')!.getImageData(0, 0, size, size).data
  const orm = createCanvas(size, size)
  const light = createCanvas(size, size)
  const surface = orm.ctx.createImageData(size, size)
  const emission = light.ctx.createImageData(size, size)
  const heights = new Float32Array(size * size)
  for (let i = 0; i < heights.length; i++) {
    const p = i * 4
    const r = pixels[p]!, g = pixels[p + 1]!, b = pixels[p + 2]!
    const pane = THREE.MathUtils.smoothstep(b - r, 5, 22) * THREE.MathUtils.smoothstep(g, 42, 87)
    heights[i] = 0.64 + g / 255 * 0.14 - pane * 0.42
    surface.data[p] = 255
    surface.data[p + 1] = 218 - pane * 162
    surface.data[p + 2] = 4 + pane * 74
    surface.data[p + 3] = 255
    const intensity = variant === 'glass' ? pane * THREE.MathUtils.smoothstep(g, 75, 112) * 0.69 : pane
    emission.data[p] = 252 * intensity
    emission.data[p + 1] = 202 * intensity
    emission.data[p + 2] = 143 * intensity
    emission.data[p + 3] = 255
  }
  orm.ctx.putImageData(surface, 0, 0)
  light.ctx.putImageData(emission, 0, 0)

  // 单独给夜间灯光排布 8×8 个窗格，避免整座校园出现棋盘状亮灯。
  const lit = createCanvas(768, 768)
  const random = seededRandom(931 + variant.charCodeAt(0))
  lit.ctx.fillStyle = '#000'
  lit.ctx.fillRect(0, 0, 768, 768)
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      lit.ctx.globalAlpha = random() < 0.48 ? 0.36 + random() * 0.62 : 0.06
      lit.ctx.drawImage(light.canvas, (col % 2) * size / 2, (row % 2) * size / 2,
        size / 2, size / 2, col * 96, row * 96, 96, 96)
    }
  }
  const emissive = colorTexture(lit.canvas)
  emissive.repeat.setScalar(0.25)
  return {
    map, normalMap: normalMapFromHeight(heights, size, 1.6), normalScale: 0.72,
    orm: dataTexture(orm.canvas), emissive,
  }
}

/** ORM 画布 → 纹理（先在图里画出 G/B 值，再叠一点噪声） */
function ormTextureFromCanvas(canvas: HTMLCanvasElement, size: number) {
  const ctx = canvas.getContext('2d')!
  const image = ctx.getImageData(0, 0, size, size)
  for (let i = 0; i < size * size; i++) {
    const p = i * 4
    const n = (grain(i % size, (i / size) | 0, 5) - 0.5) * 10
    image.data[p + 1] = Math.max(2, Math.min(255, (image.data[p + 1] ?? 0) + n))
  }
  ctx.putImageData(image, 0, 0)
  return dataTexture(canvas)
}

/* ======================================================================== */
/*                          底层商铺 / 门厅贴图                              */
/* ======================================================================== */

export interface StorefrontSet {
  map: THREE.CanvasTexture
  emissive: THREE.CanvasTexture
  normalMap: THREE.CanvasTexture
  orm: THREE.CanvasTexture
}

let storefrontCache: StorefrontSet | null = null

/** 底层门厅：石材壁柱 + 落地玻璃 + 深色铝板雨棚 + 室内暖光 */
export function storefrontMaps(): StorefrontSet {
  if (storefrontCache) return storefrontCache
  const size = 512
  const { canvas, ctx } = createCanvas(size, size)
  const { canvas: eCanvas, ctx: ectx } = createCanvas(size, size)
  const { canvas: hCanvas, ctx: hctx } = createCanvas(size, size)
  const { canvas: oCanvas, ctx: octx } = createCanvas(size, size)
  const rng = seededRandom(6543)

  // 石材底
  ctx.fillStyle = '#b7afa1'
  ctx.fillRect(0, 0, size, size)
  for (let i = 0; i < 2600; i++) {
    const v = rng() > 0.5 ? 255 : 0
    ctx.fillStyle = `rgba(${v},${v},${v},${0.03 + rng() * 0.06})`
    ctx.fillRect(rng() * size, rng() * size, 1 + rng() * 2, 1)
  }
  // 石材分缝
  ctx.strokeStyle = 'rgba(96,90,80,0.5)'
  ctx.lineWidth = 2
  for (let x = 0; x <= size; x += 128) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, size)
    ctx.stroke()
  }
  for (let y = 0; y <= size; y += 128) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(size, y)
    ctx.stroke()
  }

  hctx.fillStyle = '#909090'
  hctx.fillRect(0, 0, size, size)
  octx.fillStyle = 'rgb(255,190,8)'
  octx.fillRect(0, 0, size, size)

  // 深色铝板门头（顶部）
  ctx.fillStyle = '#2c3034'
  ctx.fillRect(0, 0, size, 84)
  ctx.fillStyle = 'rgba(255,255,255,0.06)'
  ctx.fillRect(0, 6, size, 1)
  ctx.fillStyle = '#c9a45c'
  ctx.fillRect(24, 70, size - 48, 2)
  hctx.fillStyle = '#c0c0c0'
  hctx.fillRect(0, 0, size, 84)
  octx.fillStyle = 'rgb(255,90,190)'
  octx.fillRect(0, 0, size, 84)
  // 门头筒灯
  for (let i = 0; i < 5; i++) {
    const lx = 52 + i * 102
    const g = ctx.createRadialGradient(lx, 74, 0, lx, 74, 16)
    g.addColorStop(0, 'rgba(255,226,160,0.85)')
    g.addColorStop(1, 'rgba(255,226,160,0)')
    ctx.fillStyle = g
    ctx.fillRect(lx - 16, 58, 32, 32)
    ectx.fillStyle = 'rgba(255,214,150,0.9)'
    ectx.beginPath()
    ectx.arc(lx, 74, 2.4, 0, Math.PI * 2)
    ectx.fill()
  }

  // 玻璃幕墙区域
  const gx = 52
  const gy = 96
  const gw = 408
  const gh = 340
  const glassGrad = ctx.createLinearGradient(0, gy, 0, gy + gh)
  glassGrad.addColorStop(0, '#a7c7df')
  glassGrad.addColorStop(0.35, '#4d748f')
  glassGrad.addColorStop(1, '#1c2f3e')
  ctx.fillStyle = glassGrad
  ctx.fillRect(gx, gy, gw, gh)

  // 室内：地面、货架、吧台、灯光
  ctx.save()
  ctx.beginPath()
  ctx.rect(gx, gy, gw, gh)
  ctx.clip()
  ctx.fillStyle = 'rgba(240,212,168,0.4)'
  ctx.fillRect(gx, gy + gh * 0.55, gw, gh * 0.45)
  for (let i = 0; i < 3; i++) {
    const sx = gx + 24 + i * 132
    ctx.fillStyle = 'rgba(36,42,46,0.55)'
    ctx.fillRect(sx, gy + gh * 0.3, 90, 8)
    ctx.fillRect(sx, gy + gh * 0.48, 90, 8)
    ctx.fillStyle = 'rgba(255,232,180,0.5)'
    ctx.fillRect(sx + 6, gy + gh * 0.33, 78, 3)
    ctx.fillRect(sx + 6, gy + gh * 0.51, 78, 3)
  }
  // 暖光光晕
  for (let i = 0; i < 6; i++) {
    const lx = gx + 40 + i * 70
    const ly = gy + gh * (0.2 + rng() * 0.3)
    const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, 46)
    g.addColorStop(0, 'rgba(255,232,186,0.5)')
    g.addColorStop(1, 'rgba(255,232,186,0)')
    ctx.fillStyle = g
    ctx.fillRect(lx - 46, ly - 46, 92, 92)
    ectx.fillStyle = 'rgba(255,206,140,0.45)'
    ectx.beginPath()
    ectx.arc(lx, ly, 20, 0, Math.PI * 2)
    ectx.fill()
  }
  // 反光斜带
  ctx.fillStyle = 'rgba(255,255,255,0.13)'
  ctx.beginPath()
  ctx.moveTo(gx - 20, gy + 120)
  ctx.lineTo(gx + 190, gy - 20)
  ctx.lineTo(gx + 280, gy - 20)
  ctx.lineTo(gx - 20, gy + 220)
  ctx.closePath()
  ctx.fill()
  ctx.restore()

  // 铝框
  ctx.fillStyle = '#3c4248'
  ctx.fillRect(gx - 6, gy - 6, gw + 12, 7)
  ctx.fillRect(gx - 6, gy + gh - 1, gw + 12, 7)
  ctx.fillRect(gx - 6, gy - 6, 7, gh + 12)
  ctx.fillRect(gx + gw - 1, gy - 6, 7, gh + 12)
  for (const mx of [gx + 136, gx + 272]) {
    ctx.fillRect(mx - 3, gy, 6, gh)
  }
  ctx.fillRect(gx, gy + 112, gw, 5)

  // 中间一扇玻璃门
  const doorX = gx + 150
  const doorW = 108
  ctx.fillStyle = 'rgba(24,34,42,0.45)'
  ctx.fillRect(doorX, gy + 30, doorW, gh - 40)
  ctx.fillStyle = '#3c4248'
  ctx.fillRect(doorX + doorW / 2 - 2, gy + 30, 4, gh - 40)
  ctx.fillStyle = '#cfd3d6'
  ctx.fillRect(doorX + doorW / 2 + 10, gy + gh * 0.55, 4, 34)
  ctx.fillStyle = 'rgba(200,205,210,0.35)'
  ctx.fillRect(doorX + 6, gy + gh - 60, doorW - 12, 26)

  // 高度：玻璃凹进、框凸起
  hctx.fillStyle = '#4a4a4a'
  hctx.fillRect(gx, gy, gw, gh)
  hctx.fillStyle = '#d8d8d8'
  hctx.fillRect(gx - 6, gy - 6, gw + 12, 9)
  hctx.fillRect(gx - 6, gy - 6, 9, gh + 12)
  hctx.fillRect(gx + gw - 3, gy - 6, 9, gh + 12)

  // ORM：玻璃光滑、铝框金属、石材粗糙
  octx.fillStyle = 'rgb(240,22,0)'
  octx.fillRect(gx, gy, gw, gh)
  octx.fillStyle = 'rgb(255,86,196)'
  octx.fillRect(gx - 6, gy - 6, gw + 12, 7)
  octx.fillRect(gx - 6, gy + gh - 1, gw + 12, 7)
  octx.fillRect(gx - 6, gy - 6, 7, gh + 12)
  octx.fillRect(gx + gw - 1, gy - 6, 7, gh + 12)
  for (const mx of [gx + 136, gx + 272]) octx.fillRect(mx - 3, gy, 6, gh)

  storefrontCache = {
    map: colorTexture(canvas),
    emissive: colorTexture(eCanvas),
    normalMap: normalMapFromHeight(heightField(hctx, size), size, 1.6),
    orm: ormTextureFromCanvas(oCanvas, size),
  }
  return storefrontCache
}

/* ======================================================================== */
/*                              其他小工具                                   */
/* ======================================================================== */

/** 斑马线贴图：透明底 + 白色长条，带一点磨损 */
export function crosswalkTexture(): THREE.CanvasTexture {
  const size = 256
  const { canvas, ctx } = createCanvas(size, size)
  ctx.clearRect(0, 0, size, size)
  const bars = 5
  for (let i = 0; i < bars; i++) {
    const y = (size / bars) * i + size / bars * 0.2
    const h = size / bars * 0.6
    ctx.fillStyle = 'rgba(238,238,232,0.92)'
    ctx.fillRect(0, y, size, h)
  }
  // 磨损
  ctx.globalCompositeOperation = 'destination-out'
  const rng = seededRandom(4321)
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = `rgba(0,0,0,${0.15 + rng() * 0.5})`
    ctx.fillRect(rng() * size, rng() * size, 1 + rng() * 4, 1 + rng() * 2)
  }
  ctx.globalCompositeOperation = 'source-over'
  const tex = colorTexture(canvas)
  tex.wrapS = THREE.ClampToEdgeWrapping
  tex.wrapT = THREE.ClampToEdgeWrapping
  return tex
}

/** 足球场：草坪条纹 + 白线，配合草地法线使用 */
export function soccerFieldTexture(): THREE.CanvasTexture {
  const w = 512
  const h = 352
  const { canvas, ctx } = createCanvas(w, h)
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3f7c33' : '#47893a'
    ctx.fillRect((i * w) / 10, 0, w / 10, h)
  }
  const rng = seededRandom(1122)
  for (let i = 0; i < 5000; i++) {
    const v = rng() > 0.5 ? '255,255,255' : '0,0,0'
    ctx.fillStyle = `rgba(${v},${0.04 + rng() * 0.06})`
    ctx.fillRect(rng() * w, rng() * h, 1 + rng() * 2, 1)
  }
  ctx.strokeStyle = 'rgba(248,248,244,0.9)'
  ctx.lineWidth = 4
  ctx.strokeRect(28, 24, 456, 304)
  ctx.beginPath()
  ctx.moveTo(256, 24)
  ctx.lineTo(256, 328)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(256, 176, 52, 0, Math.PI * 2)
  ctx.stroke()
  ctx.strokeRect(28, 106, 72, 140)
  ctx.strokeRect(412, 106, 72, 140)
  return colorTexture(canvas)
}

/** 篮球场：塑胶面层 + 白线 + 磨损 */
export function basketballCourtTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = createCanvas(320, 256)
  const rng = seededRandom(3311)
  ctx.fillStyle = '#4a7d55'
  ctx.fillRect(0, 0, 320, 256)
  for (let i = 0; i < 5000; i++) {
    const v = rng() > 0.5 ? '255,255,255' : '0,0,0'
    ctx.fillStyle = `rgba(${v},${0.03 + rng() * 0.05})`
    ctx.fillRect(rng() * 320, rng() * 256, 1, 1)
  }
  ctx.fillStyle = '#7d5646'
  ctx.fillRect(60, 60, 200, 136)
  ctx.strokeStyle = 'rgba(255,255,255,0.95)'
  ctx.lineWidth = 4
  ctx.strokeRect(60, 60, 200, 136)
  ctx.beginPath()
  ctx.moveTo(160, 60)
  ctx.lineTo(160, 196)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(160, 128, 30, 0, Math.PI * 2)
  ctx.stroke()
  ctx.strokeRect(60, 98, 44, 60)
  ctx.strokeRect(216, 98, 44, 60)
  return colorTexture(canvas)
}

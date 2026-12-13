import * as THREE from 'three'
import { colorTexture, createCanvas } from './procedural'

const assets = ['tile', 'brick', 'glass', 'concrete', 'asphalt', 'paver', 'grass', 'fabric', 'round', 'pine'] as const
type Photo = typeof assets[number]
const images = new Map<Photo, HTMLImageElement>()
const maps = new Map<Photo, THREE.CanvasTexture>()

export function preloadCampusPhotos() {
  return Promise.all(assets.map(async key => {
    if (images.has(key)) return
    const image = new Image()
    image.src = import.meta.env.BASE_URL + 'textures/huanghai/' + key + '.webp'
    await image.decode()
    images.set(key, image)
  }))
}

export function campusPhoto(key: Photo) {
  const cached = maps.get(key)
  if (cached) return cached
  const image = images.get(key)!
  const { canvas, ctx } = createCanvas(image.width, image.height)
  if (key === 'grass') ctx.filter = 'saturate(58%) brightness(92%)'
  if (key === 'fabric') ctx.filter = 'brightness(168%)'
  ctx.drawImage(image, 0, 0)
  const map = colorTexture(canvas)
  if (key === 'pine' || key === 'round') {
    map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping
    map.anisotropy = 2
  }
  maps.set(key, map)
  return map
}

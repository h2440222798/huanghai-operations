import * as THREE from 'three'

import { createCanvas } from './procedural'

let shade: THREE.MeshBasicMaterial | undefined

/** 柔和的接地阴影，流畅模式下不依赖实时阴影贴图。 */
export function contactMaterial() {
  if (shade) return shade
  const { ctx, canvas } = createCanvas(96, 96)
  const gradient = ctx.createRadialGradient(48, 48, 0, 48, 48, 48)
  gradient.addColorStop(0, '#ffffffac')
  gradient.addColorStop(0.32, '#ffffff65')
  gradient.addColorStop(1, '#ffffff00')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 96, 96)
  shade = new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(canvas), color: '#181f27', transparent: true, depthWrite: false,
  })
  return shade
}

const surfaces = new WeakMap<THREE.Scene, THREE.Box3[]>()

// 路面、人行道与草地不在同一高度。只偏移可见角色，不影响移动、碰撞或原有判定。
export function surfaceY(scene: THREE.Scene, x: number, z: number) {
  let areas = surfaces.get(scene)
  if (!areas) {
    const bounds: THREE.Box3[] = []
    scene.traverse(obj => {
      if (obj.userData.pavement) bounds.push(new THREE.Box3().setFromObject(obj))
      if (obj.userData.aprons) bounds.push(...obj.userData.aprons)
    })
    areas = bounds.sort((a, b) => b.max.y - a.max.y)
    surfaces.set(scene, areas)
  }
  for (const { min, max } of areas) {
    if (x >= min.x && x <= max.x && z >= min.z && z <= max.z) return max.y
  }
  return 0
}

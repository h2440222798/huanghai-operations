import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

import { OPERATORS, type OperatorId } from '../../operators'

/** 巡护小队共用基础防护服，专用部件与配色随角色变化。模型正面沿 +Z。 */
export function createOperatorModel(id: OperatorId = 'tide') {
  const operator = OPERATORS[id]
  const colors = operator.colors
  const group = new THREE.Group()
  group.name = operator.name
  const batches = new Map<THREE.Material, THREE.BufferGeometry[]>()

  const shell = new THREE.MeshStandardMaterial({ color: colors.shell, metalness: 0.23, roughness: 0.42 })
  const edge = new THREE.MeshStandardMaterial({ color: colors.shellDark, metalness: 0.37, roughness: 0.47 })
  const cloth = new THREE.MeshStandardMaterial({ color: colors.fabric, roughness: 0.87 })
  const rubber = new THREE.MeshStandardMaterial({ color: colors.rubber, roughness: 0.85 })
  const glove = new THREE.MeshStandardMaterial({ color: colors.glove, roughness: 0.72 })
  const orange = new THREE.MeshStandardMaterial({ color: colors.accent, roughness: 0.48, metalness: 0.14 })
  const indicator = new THREE.MeshStandardMaterial({
    color: colors.light, emissive: colors.light, emissiveIntensity: 0.38, roughness: 0.35,
  })
  const visor = new THREE.MeshPhysicalMaterial({
    vertexColors: true, metalness: 0.29, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.17,
  })

  function add(
    geometry: THREE.BufferGeometry, material: THREE.Material,
    x: number, y: number, z: number, rx = 0, ry = 0, rz = 0,
  ) {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry
    if (flat !== geometry) geometry.dispose()
    flat.deleteAttribute('uv')
    flat.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z)
    const parts = batches.get(material) ?? []
    parts.push(flat)
    batches.set(material, parts)
  }

  function box(
    w: number, h: number, d: number, r: number, mat: THREE.Material,
    x: number, y: number, z: number, rx = 0, ry = 0, rz = 0,
  ) {
    add(new RoundedBoxGeometry(w, h, d, 1, r), mat, x, y, z, rx, ry, rz)
  }

  function oval(
    w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number,
    rx = 0, ry = 0, rz = 0,
  ) {
    const sphere = new THREE.SphereGeometry(1, 24, 14).scale(w, h, d)
    add(sphere, mat, x, y, z, rx, ry, rz)
  }

  function limb(
    mat: THREE.Material, from: [number, number, number], to: [number, number, number],
    startRadius: number, endRadius: number, depthScale: number,
  ) {
    const start = new THREE.Vector3(...from)
    const end = new THREE.Vector3(...to)
    const axis = start.clone().sub(end)
    const geo = new THREE.CylinderGeometry(startRadius, endRadius, axis.length(), 12, 1)
    const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.normalize())
    geo.scale(1, 1, depthScale).applyQuaternion(rotation)
    const center = start.add(end).multiplyScalar(0.5)
    add(geo, mat, center.x, center.y, center.z)
  }

  function badge(x: number, y: number, z: number, scale = 1, rotation = 0) {
    for (let i = 0; i < 3; i++) {
      box(0.013 * scale, (0.041 - i * 0.009) * scale, 0.006, 0.002, orange,
        x + (i - 1) * 0.015 * scale, y, z, 0, rotation, -0.47)
    }
  }

  // 头盔、下颌护甲、耳罩和头顶识别标。
  oval(0.097, 0.068, 0.088, rubber, 0, 1.584, 0)
  oval(0.15, 0.164, 0.153, shell, 0, 1.758, -0.006, -0.08)
  oval(0.126, 0.073, 0.125, edge, 0, 1.676, 0.037, -0.10)
  box(0.128, 0.078, 0.091, 0.023, rubber, 0, 1.665, 0.098, 0.19)
  box(0.089, 0.037, 0.056, 0.012, shell, 0, 1.649, 0.141, 0.22)
  box(0.027, 0.017, 0.102, 0.008, orange, 0, 1.917, -0.029, -0.08)
  for (const side of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.064, 0.071, 0.035, 20), rubber,
      side * 0.143, 1.748, -0.014, 0, 0, -Math.PI / 2)
    add(new THREE.CylinderGeometry(0.047, 0.052, 0.016, 16), edge,
      side * 0.166, 1.748, -0.014, 0, 0, -Math.PI / 2)
    box(0.01, 0.028, 0.055, 0.004, orange, side * 0.178, 1.752, -0.014, 0.27)
    box(0.011, 0.009, 0.026, 0.003, indicator, side * 0.178, 1.747, 0.027)
    for (let i = 0; i < 3; i++) {
      box(0.008, 0.019, 0.005, 0.001, edge, side * (0.033 + i * 0.014), 1.67, 0.146, 0, 0, side * 0.2)
    }
  }

  const rim = visorSurface(0.158, 0.167, 0.43, 0, colors.light)
  rim.deleteAttribute('color')
  const lens = visorSurface(0.160, 0.171, 0.35, 0.003, colors.light)
  add(rim, rubber, 0, 1.776, 0.013)
  add(lens, visor, 0, 1.776, 0.013)
  box(0.087, 0.009, 0.013, 0.004, indicator, 0, 1.839, 0.17)
  box(0.096, 0.018, 0.033, 0.007, orange, 0, 1.822, -0.144, -0.18)

  // 防护服、胸甲、胸前铭牌和腰挂。
  oval(0.229, 0.289, 0.137, cloth, 0, 1.284, 0)
  box(0.34, 0.236, 0.219, 0.061, rubber, 0, 1.137, 0.007)
  box(0.36, 0.238, 0.085, 0.031, edge, 0, 1.377, 0.137, -0.085)
  box(0.332, 0.185, 0.075, 0.026, shell, 0, 1.404, 0.172, -0.085)
  box(0.305, 0.042, 0.054, 0.014, shell, 0, 1.265, 0.172, -0.02)
  box(0.281, 0.037, 0.049, 0.013, edge, 0, 1.215, 0.159)
  box(0.025, 0.11, 0.008, 0.003, orange, -0.116, 1.414, 0.21, -0.09, 0, -0.34)
  box(0.023, 0.11, 0.008, 0.003, orange, -0.144, 1.414, 0.21, -0.09, 0, -0.34)
  box(0.096, 0.042, 0.014, 0.006, rubber, 0.080, 1.412, 0.216, -0.09)
  badge(0.071, 1.412, 0.225, 0.66)
  box(0.016, 0.013, 0.006, 0.002, indicator, 0.114, 1.413, 0.226)
  box(0.398, 0.071, 0.248, 0.028, rubber, 0, 1.031, 0)
  box(0.089, 0.058, 0.026, 0.012, edge, 0, 1.035, 0.134)
  box(0.045, 0.016, 0.011, 0.005, orange, 0, 1.035, 0.15)
  oval(0.204, 0.13, 0.12, cloth, 0, 0.981, -0.005)
  for (const side of [-1, 1]) {
    box(0.068, 0.115, 0.083, 0.012, glove, side * 0.151, 1.006, 0.101, 0, side * 0.22)
    box(0.062, 0.028, 0.025, 0.007, edge, side * 0.156, 1.044, 0.144, 0, side * 0.22)
    box(0.056, 0.149, 0.067, 0.012, cloth, side * 0.223, 0.973, 0.018, 0, 0, side * 0.1)
  }

  // 背包有深色承力框、分体壳和横向状态灯。
  box(0.306, 0.376, 0.166, 0.033, rubber, 0, 1.344, -0.164, 0.085)
  box(0.255, 0.293, 0.118, 0.024, edge, 0, 1.36, -0.238, 0.085)
  box(0.217, 0.168, 0.061, 0.015, shell, 0, 1.425, -0.278, 0.085)
  box(0.14, 0.038, 0.039, 0.012, orange, 0, 1.54, -0.238, 0.078)
  box(0.156, 0.015, 0.017, 0.006, indicator, 0, 1.277, -0.299, 0.085)
  for (const side of [-1, 1]) {
    box(0.063, 0.25, 0.078, 0.024, glove, side * 0.167, 1.319, -0.208, 0.08)
    box(0.029, 0.038, 0.027, 0.008, orange, side * 0.172, 1.381, -0.25, 0.08)
    box(0.048, 0.115, 0.082, 0.018, edge, side * 0.154, 1.533, -0.005, 0, 0, side * 0.25)
  }

  for (const side of [-1, 1]) {
    const shoulder = side * 0.248
    const elbow = side * 0.324
    const wrist = side * 0.369
    limb(cloth, [shoulder, 1.472, -0.006], [elbow, 1.216, 0.024], 0.105, 0.069, 0.91)
    oval(0.108, 0.12, 0.096, edge, side * 0.257, 1.445, 0.003, 0.09, 0, side * 0.26)
    oval(0.101, 0.074, 0.111, shell, side * 0.265, 1.469, 0.025, 0.15, 0, side * 0.28)
    box(0.059, 0.024, 0.011, 0.007, orange, side * 0.266, 1.469, 0.13, 0.14, side * 0.19, side * 0.19)
    oval(0.074, 0.066, 0.067, rubber, elbow, 1.214, 0.022)
    limb(cloth, [elbow, 1.228, 0.024], [wrist, 1.003, 0.07], 0.075, 0.064, 0.9)
    box(0.111, 0.148, 0.046, 0.016, edge, side * 0.353, 1.116, 0.104, -0.179, side * 0.13, side * 0.2)
    box(0.091, 0.079, 0.018, 0.011, shell, side * 0.351, 1.141, 0.132, -0.179, side * 0.13, side * 0.2)
    box(0.115, 0.024, 0.104, 0.009, orange, wrist, 1.028, 0.066, -0.179, 0, side * 0.18)
    box(0.099, 0.098, 0.074, 0.017, glove, wrist, 0.982, 0.073, -0.12, 0, side * 0.15)
    box(0.076, 0.026, 0.025, 0.006, edge, wrist, 0.973, 0.113, -0.12, 0, side * 0.15)
    for (let i = 0; i < 4; i++) {
      box(0.022, 0.041 - i * 0.002, 0.043, 0.006, glove,
        wrist + side * (i - 1.5) * 0.022, 0.922 + i * 0.004, 0.072, 0.36, 0, side * 0.11)
    }

    const hip = side * 0.113
    const knee = side * 0.137
    const foot = side * 0.149
    limb(cloth, [hip, 0.963, 0], [knee, 0.525, 0.021], 0.102, 0.083, 1.12)
    box(0.125, 0.223, 0.051, 0.022, edge, side * 0.151, 0.735, 0.093, -0.08, side * 0.24, side * 0.045)
    box(0.072, 0.085, 0.018, 0.007, orange, side * 0.16, 0.773, 0.129, -0.08, side * 0.24, side * 0.045)
    oval(0.078, 0.08, 0.073, rubber, knee, 0.526, 0.004)
    box(0.141, 0.142, 0.07, 0.024, shell, knee, 0.528, 0.103, -0.17, side * 0.08)
    box(0.095, 0.023, 0.014, 0.005, edge, knee, 0.509, 0.147, -0.17)
    limb(cloth, [knee, 0.528, 0.021], [foot, 0.145, -0.017], 0.086, 0.063, 1.04)
    box(0.134, 0.266, 0.07, 0.022, edge, side * 0.146, 0.339, 0.062, 0.09, side * 0.08)
    box(0.099, 0.189, 0.043, 0.013, shell, side * 0.146, 0.356, 0.098, 0.09, side * 0.08)
    box(0.039, 0.016, 0.012, 0.005, orange, side * 0.145, 0.361, 0.123, 0.09)
    box(0.148, 0.205, 0.163, 0.03, rubber, foot, 0.149, -0.022, 0.05, side * 0.1)
    box(0.158, 0.101, 0.249, 0.026, glove, foot, 0.072, 0.05, 0, side * 0.1)
    box(0.155, 0.051, 0.097, 0.018, shell, side * 0.151, 0.092, 0.132, 0.08, side * 0.1)
    box(0.171, 0.038, 0.269, 0.013, rubber, foot, 0.019, 0.05, 0, side * 0.1)
    box(0.151, 0.01, 0.226, 0.004, orange, foot, 0.043, 0.05, 0, side * 0.1)
  }

  if (id === 'echo') {
    box(0.21, 0.040, 0.055, 0.014, edge, 0, 1.87, 0.082, -0.13)
    box(0.115, 0.013, 0.012, 0.005, indicator, 0, 1.872, 0.112)
    for (const side of [-1, 1]) {
      box(0.029, 0.24, 0.042, 0.008, rubber, side * 0.143, 1.625, -0.241, 0.1, 0, -side * 0.19)
      box(0.031, 0.033, 0.041, 0.008, orange, side * 0.162, 1.74, -0.233, 0.1)
    }
  } else if (id === 'gale') {
    for (const side of [-1, 1]) {
      box(0.073, 0.171, 0.043, 0.012, shell, side * 0.19, 1.366, -0.252, 0.32, 0, side * 0.25)
      box(0.068, 0.156, 0.06, 0.014, edge, side * 0.221, 0.336, -0.022, 0.1, 0, side * 0.13)
      box(0.028, 0.067, 0.016, 0.006, indicator, side * 0.234, 0.37, -0.056)
    }
  } else if (id === 'ember') {
    for (const side of [-1, 1]) {
      limb(shell, [side * 0.179, 1.46, -0.252], [side * 0.179, 1.2, -0.252], 0.048, 0.056, 1)
      box(0.088, 0.039, 0.091, 0.012, orange, side * 0.179, 1.28, -0.25)
    }
    box(0.036, 0.087, 0.011, 0.006, orange, 0, 1.396, 0.216)
    box(0.087, 0.036, 0.012, 0.006, orange, 0, 1.396, 0.217)
  }

  for (const [material, parts] of batches) {
    const geometry = mergeGeometries(parts)!
    parts.forEach((part) => part.dispose())
    group.add(new THREE.Mesh(geometry, material))
  }

  return {
    group,
    dispose() {
      for (const mesh of group.children as THREE.Mesh[]) mesh.geometry.dispose()
      for (const material of batches.keys()) material.dispose()
      group.clear()
    },
  }
}

/** 眼罩沿头盔弧面包裹，顶亮底暗，侧缘收窄。 */
function visorSurface(radius: number, depth: number, height: number, lift: number, tint: string) {
  const columns = 28
  const rows = 8
  const positions: number[] = []
  const colors: number[] = []
  const indices: number[] = []
  const deep = new THREE.Color('#0b2638')
  const bright = new THREE.Color('#7ed8e5').lerp(new THREE.Color(tint), 0.64)
  const reflection = new THREE.Color('#ffffff')
  const color = new THREE.Color()

  for (let y = 0; y <= rows; y++) {
    const v = y / rows
    for (let x = 0; x <= columns; x++) {
      const u = x / columns * 2 - 1
      const angle = u * 1.06
      const fold = 1 - 0.39 * u * u
      const latitude = (v * 2 - 1) * height * fold + 0.065 * u * u
      positions.push(
        radius * Math.sin(angle) * Math.cos(latitude),
        radius * Math.sin(latitude) + lift,
        depth * Math.cos(angle) * Math.cos(latitude),
      )
      color.copy(deep).lerp(bright, 0.1 + 0.8 * v * v * (1 - 0.41 * u * u))
      if (v > 0.53 && v < 0.72) color.lerp(reflection, 0.06)
      colors.push(color.r, color.g, color.b)
      if (y < rows && x < columns) {
        const n = y * (columns + 1) + x
        indices.push(n, n + 1, n + columns + 1, n + 1, n + columns + 2, n + columns + 1)
      }
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setIndex(indices)
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return geometry
}

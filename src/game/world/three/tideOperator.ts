import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'

import { contactMaterial, surfaceY } from './groundContact'
import type { OperatorId } from '../../operators'

const uniforms = {
  tide: 'arctic', echo: 'night', gale: 'scout', astral: 'pilot', ember: 'dune',
} as const satisfies Record<OperatorId, string>
export const squadUniforms = ['field', 'scout', 'pilot', 'arctic'] as const
type Uniform = typeof uniforms[OperatorId] | typeof squadUniforms[number]

const loader = new GLTFLoader()
const templates = new Map<Uniform, THREE.Group>()
const pending = new Map<Uniform, Promise<void>>()

function loadPerson(id: Uniform) {
  if (templates.has(id)) return
  let job = pending.get(id)
  if (!job) {
    job = loader.loadAsync(import.meta.env.BASE_URL + 'models/people/' + id + '.glb')
      .then(({ scene }) => { templates.set(id, scene) })
      .finally(() => pending.delete(id))
    pending.set(id, job)
  }
  return job
}

export function preloadPeople(role: OperatorId, withSquad: boolean) {
  const ids = new Set<Uniform>([uniforms[role], 'night', 'dune'])
  if (withSquad) squadUniforms.forEach(id => ids.add(id))
  return Promise.all(Array.from(ids, loadPerson))
}

// 每人一套独立骨架。所有同款角色共用网格和 PBR 贴图，预览也使用实战模型。
export function createPerson(id: Uniform, team: 'ally' | 'opponent' | 'preview') {
  const group = clone(templates.get(id)!) as THREE.Group
  const mesh = group.getObjectByProperty('isSkinnedMesh', true) as THREE.SkinnedMesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>
  mesh.material = mesh.material.clone()
  mesh.material.color.set(team === 'ally' ? '#c0dcff' : team === 'opponent' ? '#ffdfce' : '#ffffff')
  mesh.castShadow = mesh.receiveShadow = true
  const preview = team === 'preview'
  const shade = preview ? null : new THREE.Mesh(
    new THREE.PlaneGeometry(1.28, 0.79).rotateX(-Math.PI / 2), contactMaterial(),
  )
  if (shade) {
    shade.position.y = 0.025
    group.add(shade)
    mesh.material.color.multiplyScalar(1.38)
    group.scale.setScalar(0.95)
  }
  // 固定包围球覆盖整个步态，避免每帧重新对所有蒙皮顶点求边界。
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.96, 0), 1.28)

  const joint = (name: string) => mesh.skeleton.getBoneByName(name)!
  const spine = joint('Spine')
  const head = joint('Head')
  const hips = joint('Hips')
  const limbs = ['R', 'L'].map((side, i) => ({
    sign: i ? 1 : -1, thigh: joint('Thigh' + side), knee: joint('Knee' + side),
    arm: joint('Arm' + side), elbow: joint('Elbow' + side),
  }))
  const relaxed = team !== 'opponent'
  let phase = preview ? 0 : Math.random() * Math.PI * 2
  let breath = phase
  let pace = 0
  function update(dt: number, moving: boolean, scene?: THREE.Scene) {
    if (scene && group.parent) {
      const pos = group.parent.position
      group.position.y = surfaceY(scene, pos.x, pos.z)
    }
    pace = THREE.MathUtils.damp(pace, moving ? 1 : 0, 14, dt)
    phase += dt * 11.6 * pace
    breath += dt * 2.4
    const stride = Math.sin(phase) * pace
    hips.position.y = 0.91 - 0.045 * pace - 0.028 * stride * stride
    hips.rotation.y = stride * 0.075
    spine.rotation.set(0.023 + pace * 0.14 + Math.sin(breath) * 0.012, -stride * 0.15, 0)
    head.rotation.set(-pace * 0.1, stride * 0.065 + Math.sin(breath * 0.5) * 0.035, 0)
    for (const { sign, thigh, knee, arm, elbow } of limbs) {
      const lift = Math.max(0, sign * Math.cos(phase)) * pace
      thigh.rotation.x = -0.045 - sign * stride * 0.41 - lift * 0.44
      knee.rotation.x = 0.09 + lift * 0.84
      arm.rotation.set((relaxed ? 0.073 : -0.09) + sign * stride * (relaxed ? 0.39 : 0.14), 0, -sign * 0.055)
      elbow.rotation.set(relaxed ? -0.25 - pace * 0.51 : -1.18, -sign * (relaxed ? 0.22 : 0.65), 0, 'YXZ')
    }
  }
  update(0, false)
  return {
    group, update,
    dispose() {
      group.removeFromParent()
      shade?.geometry.dispose()
      mesh.skeleton.dispose()
      mesh.material.dispose()
    },
  }
}

export function createOperatorModel(role: OperatorId) {
  return createPerson(uniforms[role], 'preview')
}

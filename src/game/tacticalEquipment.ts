import * as THREE from 'three'
import { GADGETS, type GadgetId } from './operators'
import type { ArenaField } from './arena'
import { makeSoftDisc } from './world/arena/battleTextures'

const SMOKE_RADIUS = 6
const SMOKE_LIFETIME = 9

export class TacticalEquipment {
  readonly id: GadgetId
  count: number
  private readonly ball: THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial>
  private readonly smoke: THREE.Group
  private readonly smokeMaterial: THREE.SpriteMaterial | null
  private readonly velocity = new THREE.Vector3()
  private readonly previous = new THREE.Vector3()
  private smokeTime = 0
  private flightTime = 0

  constructor(scene: THREE.Scene, id: GadgetId, private readonly unlimited: boolean) {
    this.id = id
    const { color, uses } = GADGETS[id]
    this.count = uses
    this.ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 12, 8),
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.75, roughness: 0.38 }),
    )
    this.ball.visible = false
    scene.add(this.ball)

    this.smoke = new THREE.Group()
    this.smoke.visible = false
    this.smokeMaterial = id === 'smoke' ? new THREE.SpriteMaterial({
      map: makeSoftDisc('#b7c8d9', 0.9),
      color: '#9faec4', transparent: true, opacity: 0, depthWrite: false,
    }) : null
    if (this.smokeMaterial) {
      for (let i = 0; i < 6; i++) {
        const cloud = new THREE.Sprite(this.smokeMaterial)
        const a = i * Math.PI / 3
        cloud.position.set(Math.cos(a) * 2.45, 1.55 + (i % 2) * 0.72, Math.sin(a) * 2.45)
        cloud.scale.set(8.4, 5.2, 1)
        this.smoke.add(cloud)
      }
    }
    scene.add(this.smoke)
  }

  get inFlight() {
    return this.ball.visible
  }

  launch(camera: THREE.PerspectiveCamera) {
    if (this.inFlight || this.count <= 0) return false
    camera.getWorldDirection(this.velocity)
    this.ball.position.copy(camera.position).addScaledVector(this.velocity, 0.45)
    this.velocity.multiplyScalar(18)
    this.velocity.y = Math.max(3.8, this.velocity.y + 4.6)
    this.flightTime = 1.8
    this.ball.visible = true
    if (!this.unlimited) this.count--
    return true
  }

  update(dt: number, field: ArenaField) {
    if (this.smokeMaterial && this.smokeTime > 0) {
      this.smokeTime = Math.max(0, this.smokeTime - dt)
      this.smoke.visible = this.smokeTime > 0
      this.smoke.scale.setScalar(THREE.MathUtils.lerp(0.35, 1, Math.min(1, SMOKE_LIFETIME - this.smokeTime)))
      this.smoke.rotation.y += dt * 0.17
      this.smokeMaterial.opacity = 0.55 * Math.min(1, this.smokeTime, (SMOKE_LIFETIME - this.smokeTime) * 2)
    }
    if (!this.inFlight) return null

    this.flightTime -= dt
    this.previous.copy(this.ball.position)
    this.velocity.y -= 15 * dt
    this.ball.position.addScaledVector(this.velocity, dt)
    if (!field.isOpen(this.ball.position.x, this.ball.position.z, 0.2)) {
      this.ball.position.copy(this.previous)
      this.velocity.x = this.velocity.z = 0
      this.velocity.y = Math.min(0, this.velocity.y)
    }
    if (this.ball.position.y > 0.25 && this.flightTime > 0) return null

    this.ball.visible = false
    const impact = this.ball.position.clone().setY(0.2)
    if (this.smokeMaterial) {
      this.smokeTime = SMOKE_LIFETIME
      this.smoke.position.copy(impact)
      this.smoke.scale.setScalar(0.35)
      this.smoke.rotation.y = 0
      this.smokeMaterial.opacity = 0
      this.smoke.visible = true
    }
    return impact
  }

  obscures(from: THREE.Vector3, to: THREE.Vector3) {
    if (!this.smoke.visible) return false
    const dx = to.x - from.x
    const dz = to.z - from.z
    const x = this.smoke.position.x - from.x
    const z = this.smoke.position.z - from.z
    const t = THREE.MathUtils.clamp((x * dx + z * dz) / Math.max(0.001, dx * dx + dz * dz), 0, 1)
    const y = THREE.MathUtils.lerp(from.y, to.y, t)
    return y <= 4 && (x - t * dx) ** 2 + (z - t * dz) ** 2 <= (SMOKE_RADIUS * this.smoke.scale.x) ** 2
  }

  reset() {
    this.ball.visible = false
    this.smoke.visible = false
    this.smokeTime = 0
    this.count = GADGETS[this.id].uses
  }

  dispose() {
    this.smoke.removeFromParent()
    this.ball.removeFromParent()
    this.smokeMaterial?.map?.dispose()
    this.smokeMaterial?.dispose()
    this.ball.material.dispose()
    this.ball.geometry.dispose()
  }
}

import * as THREE from 'three'
import { OPERATORS } from '../../operators'
import { GLSL_NOISE } from '../three/cinematic/glsl'

export const METEOR_RADIUS = 8
const METEOR_FALL_TIME = OPERATORS.astral.duration
const AFTERGLOW = 0.45

const vertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vLocal;
  void main() {
    vUv = uv;
    vLocal = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

function material(fragment: string, additive = false) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uFade: { value: 1 } },
    vertexShader: vertex,
    fragmentShader: `
      uniform float uTime, uFade;
      varying vec2 vUv;
      varying vec3 vLocal;
      ${GLSL_NOISE}
      void main() {
        ${fragment}
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  })
}

// 火山岩外壳上的熔缝扭动，发光强度同时适配直接渲染和 HDR 泛光。
const lava = /* glsl */ `
  vec3 p = normalize(vLocal);
  vec2 field = vec2(p.x + p.y * 0.58, p.z - p.y * 0.71) * 3.4;
  float grain = fbm3(field * 2.7);
  float seam = abs(sin(6.0 * fbm3(field + grain * 0.7) + uTime * 0.9));
  float heat = 1.0 - smoothstep(0.02, 0.43, seam);
  vec3 rock = mix(vec3(0.035,0.009,0.008), vec3(0.23,0.054,0.022), grain) * (0.80 + p.y * 0.35);
  vec3 melt = mix(vec3(2.9,0.35,0.018), vec3(4.8,2.3,0.45), heat * heat);
  gl_FragColor = vec4(mix(rock, melt, heat), uFade);
`

const plume = /* glsl */ `
  float h = vUv.y;
  float x = vUv.x * 2.0 - 1.0;
  float flow = fbm3(vec2(x * 2.7 + sin(h * 9.0) * 0.6, h * 7.5 - uTime * 4.8));
  float bend = (flow - 0.5) * (0.38 + h * 0.6);
  float width = mix(0.69, 0.05, h) * (0.73 + 0.5 * flow);
  float d = abs(x - bend) / width;
  float flame = 1.0 - smoothstep(0.25, 1.25, d);
  float fingers = smoothstep(0.18 + 0.42 * h, 0.57 + 0.20 * h, flow);
  float core = flame * fingers * (1.0 - h);
  vec3 fire = mix(vec3(1.15,0.045,0.003), vec3(3.5,0.96,0.055), core);
  fire += vec3(2.3,1.8,0.6) * pow(core, 4.0);
  float alpha = flame * (0.38 + 0.62 * fingers) * (1.0 - smoothstep(0.55,1.0,h));
  gl_FragColor = vec4(fire, alpha * uFade);
`

const beacon = /* glsl */ `
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  float edge = max(fwidth(r), 0.012);
  float t = clamp(uTime / ${METEOR_FALL_TIME.toFixed(2)}, 0.0, 1.0);
  float boundary = 1.0 - smoothstep(0.015, 0.015 + edge, abs(r - 0.95));
  float ticks = smoothstep(0.35, 0.55, cos(atan(p.y, p.x + 0.00001) * 16.0 + uTime * 1.8));
  float closing = 1.0 - smoothstep(0.012, 0.012 + edge, abs(r - mix(0.88, 0.08, t)));
  float glow = boundary * (0.33 + 0.67 * ticks) + closing * 0.8;
  gl_FragColor = vec4(2.6, 0.46 + 0.53 * t, 0.08, min(glow, 1.0));
`

/** 一次施放复用三件网格，落地的那一帧才交给对局结算命中。 */
export class MeteorStrike {
  private readonly group = new THREE.Group()
  private readonly rock = new THREE.Mesh(new THREE.IcosahedronGeometry(1.35, 1), material(lava))
  private readonly tail = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 13), material(plume))
  private readonly marker = new THREE.Mesh(new THREE.PlaneGeometry(2 * METEOR_RADIUS, 2 * METEOR_RADIUS), material(beacon, true))
  private readonly arrival = new THREE.Vector3()
  private age = 0

  constructor(scene: THREE.Scene, renderer: THREE.WebGLRenderer, camera: THREE.Camera) {
    // 让尾焰始终面向观察者，长轴仍沿陨石的世界轨迹。
    this.tail.geometry.translate(0, 6.5, 0)
    this.tail.material.vertexShader = `
      varying vec2 vUv;
      varying vec3 vLocal;
      void main() {
        vUv = uv;
        vLocal = position;
        vec3 center = modelViewMatrix[3].xyz;
        vec3 axis = normalize(modelViewMatrix[1].xyz);
        vec3 right = cross(axis, -center);
        right = dot(right,right) < 0.0001 ? vec3(1,0,0) : normalize(right);
        gl_Position = projectionMatrix * vec4(center + axis * position.y + right * position.x, 1.0);
      }`
    this.tail.material.side = THREE.DoubleSide
    this.tail.material.forceSinglePass = true
    this.marker.rotation.x = -Math.PI / 2
    this.group.add(this.rock, this.tail, this.marker)
    this.group.visible = false
    scene.add(this.group)
    renderer.compile(this.group, camera, scene)
  }

  start(target: THREE.Vector3, yaw: number) {
    this.group.position.copy(target)
    this.arrival.set(14, 30, -12).applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw)
    this.tail.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, this.arrival.clone().normalize())
    this.marker.position.y = 0.23
    this.rock.scale.setScalar(1)
    this.age = 0
    this.group.visible = this.tail.visible = this.marker.visible = true
    this.update(0)
  }

  update(dt: number): THREE.Vector3 | null {
    if (!this.group.visible) return null
    const before = this.age
    this.age += dt
    const t = Math.min(1, this.age / METEOR_FALL_TIME)
    const fade = Math.max(0, 1 - (this.age - METEOR_FALL_TIME) / AFTERGLOW)
    this.rock.position.copy(this.arrival).multiplyScalar(1 - t * (0.5 + 0.5 * t))
    this.rock.position.y += 0.65
    this.rock.rotation.set(this.age * 2.5, this.age * 1.6, 0.45)
    this.tail.position.copy(this.rock.position)
    this.rock.material.uniforms.uTime!.value = this.age
    this.tail.material.uniforms.uTime!.value = this.age
    this.marker.material.uniforms.uTime!.value = this.age
    this.rock.material.uniforms.uFade!.value = Math.min(1, fade)
    if (t < 1) return null
    this.tail.visible = this.marker.visible = false
    this.rock.scale.set(1, 0.7, 1).multiplyScalar(1 + (1 - fade) * 2.8)
    if (fade === 0) this.reset()
    return before < METEOR_FALL_TIME ? this.group.position : null
  }

  reset() {
    this.group.visible = false
  }

  dispose() {
    this.group.removeFromParent()
    for (const mesh of [this.rock, this.tail, this.marker]) {
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  }
}

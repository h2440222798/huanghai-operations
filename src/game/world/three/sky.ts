import * as THREE from 'three'

import { GLSL_NOISE, GLSL_SKY_COMMON } from './cinematic/glsl'

/**
 * 程序化天空穹顶。
 *
 * 参考项目里最有辨识度的一层就是它：天光渐变 + 米氏散射光晕 + 一层会
 * 被太阳"烧穿"的程序化云海 + 日轮/月轮/星点。全部在着色器里算，没有贴图，
 * 所以可以随昼夜连续变化，也能直接烘成 PMREM 环境贴图给 PBR 材质用。
 */

export interface SkyUniforms {
  [key: string]: { value: unknown }
  uSunDir: { value: THREE.Vector3 }
  uMoonDir: { value: THREE.Vector3 }
  uZen: { value: THREE.Color }
  uHor: { value: THREE.Color }
  uHorAway: { value: THREE.Color }
  uGround: { value: THREE.Color }
  uSunCol: { value: THREE.Color }
  uCloudDark: { value: THREE.Color }
  uCloudLit: { value: THREE.Color }
  uTime: { value: number }
  uCloud: { value: number }
  uNight: { value: number }
  uEnv: { value: number }
  uSunDisk: { value: number }
  uHaze: { value: number }
}

const SKY_VERT = /* glsl */ `
  varying vec3 vDir;
  void main(){
    vDir = position;
    vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_Position = clip.xyww;
  }
`

const SKY_FRAG = /* glsl */ `
  precision highp float;
  varying vec3 vDir;

  uniform vec3 uSunDir, uMoonDir, uZen, uHor, uHorAway, uGround, uSunCol, uCloudDark, uCloudLit;
  uniform float uTime, uCloud, uNight, uEnv, uSunDisk, uHaze;

  ${GLSL_NOISE}
  ${GLSL_SKY_COMMON}

  void main(){
    vec3 d = normalize(vDir);
    float h = max(d.y, 0.0);
    float mu = dot(d, uSunDir);
    float s = max(mu, 0.0);
    float ts = skyToSun(d);

    /* ---------------- 晴空底色 + 米氏光晕 ---------------- */
    vec3 horizon = horizonColor(d);
    vec3 sky = mix(horizon, uZen, 1.0 - exp(-h * (5.5 - 2.5 * uHaze)));
    float envAtten = 1.0 - uEnv * 0.9;
    float sunlight = (1.0 - uNight) * smoothstep(-0.12, 0.04, uSunDir.y);
    sky += uSunCol * (pow(s, 9.0) * 0.17 + pow(s, 175.0) * 0.32 + pow(s, 3200.0) * 2.8)
         * envAtten * sunlight;

    /* ---------------- 程序化云层 ---------------- */
    vec2 wind = vec2(-0.004, 0.0014) * uTime;
    vec2 q = d.xz / (h + 0.14) * vec2(0.83, 0.65) + wind;
    // 高处的薄云与低处的积云沿不同方向延展。
    vec2 cirrusUv = d.xz / (h + 0.26) * vec2(0.72, 2.6) - wind * 0.65;
    float cirrus = smoothstep(0.46, 0.77, fbm3(cirrusUv + 12.6)) * smoothstep(0.015, 0.16, h);
    sky = mix(sky, mix(uCloudDark, uCloudLit, 0.30 + 0.46 * pow(s, 4.0)), cirrus * 0.28);

    float warp = fbm3(q * 0.64 + 7.1) - 0.5;
    vec2 cloudUv = q + vec2(warp, -warp) * 1.1;
    float dens = fbm5(cloudUv);
    float ridg = 1.0 - abs(2.0 * fbm3(cloudUv * 3.8 + 5.0) - 1.0);
    float big = vnoise(q * 0.2 + 3.7);
    float body = dens * 0.82 + big * 0.18 + (ridg - 0.62) * 0.23 * smoothstep(0.035, 0.16, h);
    float cov = smoothstep(0.57 - uCloud * 0.24, 0.67 - uCloud * 0.22, body);
    float edge = mix(0.03, 0.07, uCloud);
    float rag = (vnoise(q * 0.9 + 11.0) - 0.5) * 0.10;
    cov *= smoothstep(0.0, edge + 0.09, h + rag);

    // 向光一侧的密度梯度给云缘染色，较厚的云体保留冷色阴影。
    vec2 sd = normalize(uSunDir.xz + vec2(1e-5));
    float relief = clamp(0.5 + (dens - fbm5(cloudUv + sd * 0.24)) * 4.2, 0.0, 1.0);
    float thick = smoothstep(0.45, 0.75, body);
    vec3 cloudC = uCloudDark * mix(1.16, 0.64, thick) * mix(0.78, 1.15, relief);
    float nearSun = 0.35 * pow(ts, 4.0) + 0.65 * pow(s, 6.0);
    float rim = (1.0 - thick) * (0.22 + 0.78 * relief * relief);
    cloudC += uCloudLit * (0.21 * relief + sunlight * nearSun * (0.26 + 1.65 * rim));
    cloudC = mix(cloudC, horizon, exp(-h * 10.0) * 0.62);
    vec3 col = mix(sky, cloudC, cov);

    /* ---------------- 太阳 / 月亮 ---------------- */
    float veil = (1.0 - cov) * (1.0 - uEnv);
    float diskEdge = max(fwidth(mu), 0.000006);
    float disk = smoothstep(0.99989 - diskEdge, 0.99989 + diskEdge, mu);
    col += mix(uSunCol, vec3(1.0), 0.38) * disk * 46.0 * veil * uSunDisk;

    float mm = dot(d, uMoonDir);
    float moonEdge = max(fwidth(mm), 0.000006);
    float moon = smoothstep(0.99978 - moonEdge, 0.99978 + moonEdge, mm);
    if (moon > 0.0 && uNight > 0.01) {
      vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), uMoonDir));
      vec2 surface = vec2(dot(d, right), dot(d, cross(uMoonDir, right))) * 47.7;
      float maria = smoothstep(0.34, 0.75, fbm3(surface * 3.4 + 16.0));
      float limb = sqrt(max(1.0 - dot(surface, surface), 0.0));
      col += vec3(0.83, 0.91, 1.0) * moon * mix(1.48, 0.74, maria) * (0.78 + 0.22 * limb) * veil * uNight;
    }
    col += vec3(0.42, 0.58, 1.0) * pow(max(mm, 0.0), 320.0) * 0.15 * uNight * veil;

    /* ---------------- 星空 ---------------- */
    vec2 starsUv = d.xz / (h + 0.8) * 148.0;
    float starEdge = clamp(length(fwidth(starsUv)), 0.05, 0.19);
    if (uNight > 0.01 && h > 0.0 && uEnv < 0.5) {
      vec2 cell = floor(starsUv);
      float rnd = hash12(cell);
      vec2 center = vec2(hash12(cell + 17.0), hash12(cell + 51.0)) * 0.52 + 0.24;
      float star = smoothstep(0.958, 0.997, rnd) * (1.0 - smoothstep(0.035, 0.035 + starEdge, length(fract(starsUv) - center)));
      float twinkle = 0.92 + 0.08 * sin(uTime * 1.7 + rnd * 40.0);
      vec3 tint = mix(vec3(0.66, 0.80, 1.0), vec3(1.0, 0.84, 0.67), hash12(cell + 7.0));
      col += tint * star * twinkle * uNight * smoothstep(0.025, 0.24, h) * veil * (1.0 - moon) * 0.50;
    }

    /* ---------------- 地平线以下：地面反照 ---------------- */
    if (d.y < 0.0) {
      float t = clamp(-d.y * 4.0, 0.0, 1.0);
      vec3 low = mix(horizon * 0.55, uGround, smoothstep(0.0, 0.45, t));
      col = mix(col, low, smoothstep(0.0, 0.10, -d.y));
    }

    // 烘 PMREM 时要防止太阳这种极亮像素变成 firefly
    col = mix(col, min(col, vec3(9.0)), uEnv);
    gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export interface Sky {
  group: THREE.Group
  dome: THREE.Mesh
  uniforms: SkyUniforms
  sunLight: THREE.DirectionalLight
  moonLight: THREE.DirectionalLight
  hemiLight: THREE.HemisphereLight
  update: (dt: number, camera?: THREE.Camera) => void
  setEnvMode: (on: boolean) => void
}

const SIZE = 1600

export function createSky(scene: THREE.Scene): Sky {
  const uniforms: SkyUniforms = {
    uSunDir: { value: new THREE.Vector3(0.3, 0.4, -0.8).normalize() },
    uMoonDir: { value: new THREE.Vector3(-0.3, -0.4, 0.8).normalize() },
    uZen: { value: new THREE.Color('#2f6bb0') },
    uHor: { value: new THREE.Color('#ffb071') },
    uHorAway: { value: new THREE.Color('#9db9cf') },
    uGround: { value: new THREE.Color('#2a2620') },
    uSunCol: { value: new THREE.Color('#ffd9a8') },
    uCloudDark: { value: new THREE.Color('#3a4453') },
    uCloudLit: { value: new THREE.Color('#ffb877') },
    uTime: { value: 0 },
    uCloud: { value: 0.55 },
    uNight: { value: 0 },
    uEnv: { value: 0 },
    uSunDisk: { value: 1 },
    uHaze: { value: 0.55 },
  }

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  })

  const dome = new THREE.Mesh(new THREE.SphereGeometry(SIZE, 48, 24), material)
  dome.name = 'skyDome'
  dome.frustumCulled = false
  // 天空贴在最远深度，绘制时跳过已被不透明物体遮挡的像素。
  dome.renderOrder = 1000

  const group = new THREE.Group()
  group.add(dome)
  scene.add(group)

  const sunLight = new THREE.DirectionalLight('#fff2dd', 2.6)
  sunLight.castShadow = true
  sunLight.shadow.mapSize.set(2048, 2048)
  sunLight.shadow.camera.near = 20
  sunLight.shadow.camera.far = 1400
  sunLight.shadow.camera.left = -185
  sunLight.shadow.camera.right = 185
  sunLight.shadow.camera.top = 185
  sunLight.shadow.camera.bottom = -185
  sunLight.shadow.bias = -0.00018
  sunLight.shadow.normalBias = 0.22
  sunLight.shadow.radius = 1.8
  group.add(sunLight, sunLight.target)

  const moonLight = new THREE.DirectionalLight('#a8bde0', 0.0)
  group.add(moonLight, moonLight.target)

  const hemiLight = new THREE.HemisphereLight('#9dc0ea', '#4a4030', 0.5)
  group.add(hemiLight)

  const update = (dt: number, camera?: THREE.Camera) => {
    uniforms.uTime.value += dt
    if (camera) dome.position.copy(camera.position)
  }

  const setEnvMode = (on: boolean) => {
    uniforms.uEnv.value = on ? 1 : 0
  }

  return { group, dome, uniforms, sunLight, moonLight, hemiLight, update, setEnvMode }
}

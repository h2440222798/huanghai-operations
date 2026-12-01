<script setup lang="ts">
import * as THREE from 'three'
import { onBeforeUnmount, onMounted, ref } from 'vue'

import { OPERATORS, type OperatorId } from '@/game/operators'
import { createOperatorModel } from '@/game/world/three/tideOperator'

const props = defineProps<{ operatorId: OperatorId }>()
const identity = OPERATORS[props.operatorId]

const viewport = ref<HTMLElement | null>(null)
const unavailable = ref(false)
let renderer: THREE.WebGLRenderer | undefined
let operator: ReturnType<typeof createOperatorModel> | undefined
let resizeObserver: ResizeObserver | undefined
let animationFrame = 0
let pointer: number | undefined
let previousX = 0
let yaw = -0.38

const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 20)
const scene = new THREE.Scene()
const shadow = new THREE.Mesh(
  new THREE.CircleGeometry(0.41, 48),
  new THREE.MeshBasicMaterial({ color: '#050e18', transparent: true, opacity: 0.68, depthWrite: false }),
)
const ring = new THREE.Mesh(
  new THREE.RingGeometry(0.46, 0.463, 72),
  new THREE.MeshBasicMaterial({ color: '#5fc3c9', transparent: true, opacity: 0.48 }),
)

function draw() {
  if (animationFrame) return
  animationFrame = requestAnimationFrame(() => {
    animationFrame = 0
    if (!renderer || !operator || !viewport.value) return
    const { clientWidth: width, clientHeight: height } = viewport.value
    if (width === 0 || height === 0) return
    const canvas = renderer.domElement
    const ratio = renderer.getPixelRatio()
    if (canvas.width !== Math.floor(width * ratio) || canvas.height !== Math.floor(height * ratio)) {
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    }
    operator.group.rotation.y = yaw
    renderer.render(scene, camera)
  })
}

function rotate(by: number) {
  yaw += by
  draw()
}

function reset() {
  yaw = -0.38
  draw()
}

function beginDrag(event: PointerEvent) {
  if (pointer !== undefined || event.button !== 0) return
  pointer = event.pointerId
  previousX = event.clientX
  viewport.value?.setPointerCapture(event.pointerId)
}

function drag(event: PointerEvent) {
  if (event.pointerId !== pointer) return
  rotate((event.clientX - previousX) * 0.015)
  previousX = event.clientX
}

function endDrag(event: PointerEvent) {
  if (event.pointerId === pointer) pointer = undefined
}

onMounted(() => {
  if (!viewport.value) return
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' })
  } catch {
    unavailable.value = true
    return
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
  renderer.setClearColor(0x000000, 0)
  renderer.toneMapping = THREE.AgXToneMapping
  renderer.toneMappingExposure = 1.24
  renderer.domElement.setAttribute('aria-label', `${identity.name}全身模型`)
  viewport.value.appendChild(renderer.domElement)

  camera.position.set(0, 1.41, 4.12)
  camera.lookAt(0, 0.96, 0)

  const fill = new THREE.HemisphereLight('#d6efff', '#414655', 1.48)
  const key = new THREE.DirectionalLight('#fff0dd', 2.8)
  key.position.set(-2.5, 4.5, 3.5)
  const rim = new THREE.DirectionalLight('#55d8ef', 2.45)
  rim.position.set(2.2, 2.5, -2.8)
  const front = new THREE.DirectionalLight('#9ac8df', 0.8)
  front.position.set(2.7, 1.6, 2.5)
  shadow.rotation.x = ring.rotation.x = -Math.PI / 2
  shadow.position.y = -0.004
  shadow.scale.set(1, 0.78, 1)
  ring.position.y = -0.006
  operator = createOperatorModel(props.operatorId)
  scene.add(fill, key, rim, front, shadow, ring, operator.group)

  resizeObserver = new ResizeObserver(draw)
  resizeObserver.observe(viewport.value)
  draw()
})

onBeforeUnmount(() => {
  cancelAnimationFrame(animationFrame)
  resizeObserver?.disconnect()
  operator?.dispose()
  shadow.geometry.dispose()
  shadow.material.dispose()
  ring.geometry.dispose()
  ring.material.dispose()
  renderer?.dispose()
  renderer?.forceContextLoss()
})
</script>

<template>
  <section class="operator-preview" aria-label="玩家角色预览" :style="{ '--operator-light': identity.colors.light }">
    <div class="operator-preview__heading">
      <span>玩家角色</span>
      <h2>{{ identity.name }}</h2>
      <p>海岸巡护员 · {{ identity.role }}</p>
    </div>
    <div
      v-if="!unavailable"
      ref="viewport"
      class="operator-preview__viewport"
      tabindex="0"
      role="group"
      aria-label="拖动或按左右方向键旋转角色，按 Home 还原视角"
      @pointerdown="beginDrag"
      @pointermove="drag"
      @pointerup="endDrag"
      @pointercancel="endDrag"
      @lostpointercapture="endDrag"
      @keydown.left.prevent="rotate(-0.2)"
      @keydown.right.prevent="rotate(0.2)"
      @keydown.home.prevent="reset"
    ></div>
    <p v-else class="operator-preview__unavailable">当前设备无法显示 3D 预览</p>
    <button v-if="!unavailable" type="button" @click="rotate(Math.PI / 2)">旋转查看 ↻</button>
  </section>
</template>

<style scoped>
.operator-preview {
  position: relative;
  display: grid;
  isolation: isolate;
  min-height: 380px;
  align-self: stretch;
  background: radial-gradient(ellipse at 52% 39%, color-mix(in srgb, var(--operator-light) 22%, #14202b), #14222d 46%, #0a1119 83%);
  border: 1px solid #2a4a58;
  overflow: hidden;
}

.operator-preview::before {
  position: absolute;
  z-index: -1;
  inset: 0;
  background: linear-gradient(90deg, #a4d2de10 1px, transparent 1px),
    linear-gradient(#a4d2de10 1px, transparent 1px);
  background-size: 34px 34px;
  mask-image: radial-gradient(ellipse at center, #000 12%, transparent 76%);
  content: '';
}

.operator-preview__heading {
  position: absolute;
  z-index: 1;
  left: 18px;
  top: 17px;
  pointer-events: none;
}

.operator-preview__heading span {
  color: #8cb2bd;
  font-size: 10px;
  letter-spacing: 2px;
}

.operator-preview__heading h2 {
  margin: 4px 0 0;
  color: #ecf9ff;
  font-size: 27px;
  letter-spacing: 3px;
}

.operator-preview__heading p {
  margin: 2px 0 0;
  color: #98c2cd;
  font-size: 11px;
}

.operator-preview__viewport {
  position: absolute;
  inset: 35px 0 19px;
  cursor: grab;
  touch-action: pan-y;
}

.operator-preview__viewport:active { cursor: grabbing; }

.operator-preview__viewport:focus-visible {
  outline: 1px solid #82dfeb;
  outline-offset: -2px;
}

.operator-preview__viewport :deep(canvas) {
  display: block;
  width: 100%;
  height: 100%;
}

.operator-preview__unavailable {
  align-self: center;
  justify-self: center;
  color: #aac1ce;
  font-size: 13px;
}

.operator-preview button {
  position: absolute;
  right: 11px;
  bottom: 11px;
  background: #091722;
  border: 1px solid #385768;
  border-radius: 3px;
  color: #cae9f0;
  font: inherit;
  font-size: 11px;
  padding: 6px 10px;
  cursor: pointer;
}

.operator-preview button:hover { border-color: #82dfeb; }

@media (max-width: 720px) {
  .operator-preview { min-height: 320px; }
}
</style>

<template>
  <!-- Nube de puntos principal -->
  <T-Points ref="pointsRef" :rotation="rotation">
    <T-BufferGeometry :position="positionArray" :color="colorArray" />
    <T-PointsMaterial :size="pointSize" />
  </T-Points>

  <!-- Halo/neón (misma geometría, material aditivo) -->
  <T-Points ref="glowRef" :rotation="rotation">
    <T-BufferGeometry :position="positionArray" :color="colorArray" />
    <T-PointsMaterial :size="glowSize" :opacity="0.25" :transparent="true" :blending="THREE.AdditiveBlending" />
  </T-Points>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue';
import * as THREE from 'three'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
gsap.registerPlugin(ScrollTrigger)

const rotationState = ref({ x: 0, y: 0 });

// Parámetros
const COUNT = 6000
const RADIUS = 1.6
const pointSize = 0.02
const glowSize = 0.05

const pointsRef = ref(null)
const glowRef = ref(null)
// Buffers
const positionArray = ref(new Float32Array(COUNT * 3))
const colorArray = ref(new Float32Array(COUNT * 3))
let cubePositions = new Float32Array(COUNT * 3)
let spherePositions = new Float32Array(COUNT * 3)

// Rotación lenta + controlada por scroll
const rotation = ref({ x: 0, y: 0, z: 0 })

// Morph factor 0..1 (scroll)
const morph = ref(0)
// Ruido/jitter sutil
const noiseAmp = ref(0.015)
const phasesX = new Float32Array(COUNT)
const phasesY = new Float32Array(COUNT)
const phasesZ = new Float32Array(COUNT)

function rand(min, max) { return Math.random() * (max - min) + min }

function generateBaseVectors(n) {
  const base = new Array(n)
  for (let i = 0; i < n; i++) {
    const x = rand(-1, 1)
    const y = rand(-1, 1)
    const z = rand(-1, 1)
    base[i] = { x, y, z }
  }
  return base
}

function fillCubeFromBase(base, out, scale = RADIUS) {
  let k = 0
  for (let i = 0; i < base.length; i++) {
    out[k++] = base[i].x * scale
    out[k++] = base[i].y * scale
    out[k++] = base[i].z * scale
  }
}

function fillSphereFromBase(base, out, radius = RADIUS) {
  let k = 0
  for (let i = 0; i < base.length; i++) {
    let x = base[i].x, y = base[i].y, z = base[i].z
    const len = Math.hypot(x, y, z) || 1
    x /= len; y /= len; z /= len
    out[k++] = x * radius
    out[k++] = y * radius
    out[k++] = z * radius
  }
}

function fillColors(out) {
  // Gradiente cian (#00f3ff) -> magenta (#bd00ff)
  const c1 = [0/255, 243/255, 255/255]
  const c2 = [189/255, 0/255, 255/255]
  for (let i = 0; i < COUNT; i++) {
    const t = i / (COUNT - 1)
    const r = c1[0] * (1 - t) + c2[0] * t
    const g = c1[1] * (1 - t) + c2[1] * t
    const b = c1[2] * (1 - t) + c2[2] * t
    const k = i * 3
    out[k] = r; out[k + 1] = g; out[k + 2] = b
  }
}

function mixPositions(out, a, b, t) {
  const it = 1 - t
  for (let i = 0; i < out.length; i++) out[i] = a[i] * it + b[i] * t
}

let servicesTrigger
let tickerFn
onMounted(() => {
  // Inicializa buffers de forma determinista
  const base = generateBaseVectors(COUNT)
  fillCubeFromBase(base, cubePositions)
  fillSphereFromBase(base, spherePositions)
  // Colores
  fillColors(colorArray.value)
  // Inicial: cubo
  positionArray.value.set(cubePositions)

  // Fases aleatorias para ruido por partícula
  for (let i = 0; i < COUNT; i++) {
    phasesX[i] = Math.random() * Math.PI * 2
    phasesY[i] = Math.random() * Math.PI * 2
    phasesZ[i] = Math.random() * Math.PI * 2
  }

  // ScrollTrigger de morph: sección #services
  servicesTrigger = ScrollTrigger.create({
    trigger: '#services',
    start: 'top bottom',
    end: 'top top',
    scrub: true,
    onUpdate(self) {
      morph.value = self.progress
    }
  })

  // Rotación suave con el scroll global (emitido desde main.js)
  function handleScrollProgress(e) {
    const p = e.detail || 0
    const spin = p * Math.PI * 0.5 // media vuelta a lo largo del pin
    rotation.value = { x: 0, y: spin, z: 0 }
  }
  window.addEventListener('scroll-progress', handleScrollProgress)

  // Ticker: mezcla + ruido + needsUpdate
  let t = 0
  tickerFn = () => {
    t += 0.016
    // Mezcla base
    mixPositions(positionArray.value, cubePositions, spherePositions, morph.value)
    // Añade ruido ligero por partícula
    const amp = noiseAmp.value
    for (let i = 0; i < COUNT; i++) {
      const k = i * 3
      positionArray.value[k]     += Math.sin(t + phasesX[i]) * amp
      positionArray.value[k + 1] += Math.cos(t * 0.9 + phasesY[i]) * amp
      positionArray.value[k + 2] += Math.sin(t * 1.1 + phasesZ[i]) * amp
    }
    // Flag de actualización
    const pts = pointsRef.value
    if (pts?.geometry?.attributes?.position) {
      pts.geometry.attributes.position.needsUpdate = true
      if (glowRef.value?.geometry?.attributes?.position) {
        glowRef.value.geometry.attributes.position.needsUpdate = true
      }
    }
    // Resetea ruido acumulativo muy lento para evitar drift
    if (t > 1000) t = 0
  }
  gsap.ticker.add(tickerFn)
})

onBeforeUnmount(() => {
  if (servicesTrigger) servicesTrigger.kill()
  if (tickerFn) gsap.ticker.remove(tickerFn)
})
</script>
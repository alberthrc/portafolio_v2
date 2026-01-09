import { renderer } from './renderer'; // Importamos nuestro renderer personalizado
import App from './App.vue';
import * as THREE from 'three';
import './style.css';
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
gsap.registerPlugin(ScrollTrigger)

// 1. Configuración TRADICIONAL de Three.js (El escenario)
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.z = 5;

const webGLRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
webGLRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
webGLRenderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(webGLRenderer.domElement);
// Fija el canvas desde el inicio detrás del contenido
Object.assign(webGLRenderer.domElement.style, {
  position: 'fixed',
  inset: '0',
  width: '100vw',
  height: '100vh',
  zIndex: '0',
  pointerEvents: 'none',
  display: 'block'
})

// Ajuste de tamaño/aspect en resize
window.addEventListener('resize', () => {
  const w = window.innerWidth
  const h = window.innerHeight
  webGLRenderer.setSize(w, h)
  camera.aspect = w / h
  camera.updateProjectionMatrix()
})

// 2. El Loop de Renderizado (Sin esto, la pantalla se ve blanca)
function animate() {
  requestAnimationFrame(animate);
  webGLRenderer.render(scene, camera);
}
animate();

// 3. Montar la App de Vue DENTRO de la escena de Three.js
// En lugar de montar en '#app', montamos en el objeto 'scene'
renderer.createApp(App).mount(scene);

// 4. ScrollTrigger: Zoom in de la cámara con scrub
// Rango configurable
const startZ = 5
const endZ = 2 // menor que startZ para acercar (zoom in)

const pinTrigger = ScrollTrigger.create({
  trigger: document.body,
  start: 'top top',
  end: 'bottom bottom',
  scrub: true,
  onUpdate(self) {
    const z = startZ + (endZ - startZ) * self.progress
    camera.position.z = z
    // Zoom óptico combinando FOV sutilmente
    const fovStart = 75
    const fovEnd = 55
    camera.fov = fovStart + (fovEnd - fovStart) * self.progress
    camera.updateProjectionMatrix()
    // Notificar progreso para otros elementos (rotación, etc.)
    window.dispatchEvent(new CustomEvent('scroll-progress', { detail: self.progress }))
  }
})

// Parallax y entrada sutil de textos
gsap.utils.toArray('#hero h1, #hero .subtitle').forEach((el, i) => {
  gsap.fromTo(el, { yPercent: 20, opacity: 0 }, {
    yPercent: 0, opacity: 1, ease: 'power2.out', duration: 1,
    scrollTrigger: { trigger: '#hero', start: 'top center', end: 'bottom top', scrub: true }
  })
})

gsap.utils.toArray('#services h2, #services .subtitle').forEach((el, i) => {
  gsap.fromTo(el, { yPercent: 30, opacity: 0 }, {
    yPercent: 0, opacity: 1, ease: 'power2.out', duration: 1,
    scrollTrigger: { trigger: '#services', start: 'top bottom', end: 'top center', scrub: true }
  })
})

// 5. Loader con split texto (manual, robusto con HMR/refresh)
function splitText(el, mode = 'words') {
  if (!el) return []
  const text = el.textContent.trim()
  el.textContent = ''
  if (mode === 'words') {
    const words = text.split(/\s+/)
    const parts = []
    words.forEach((w, i) => {
      const span = document.createElement('span')
      span.className = 'split'
      span.textContent = w
      el.appendChild(span)
      if (i < words.length - 1) el.appendChild(document.createTextNode(' '))
      parts.push(span)
    })
    return parts
  }
  // chars
  return Array.from(text).map((ch) => {
    const span = document.createElement('span')
    span.className = 'split'
    span.textContent = ch
    el.appendChild(span)
    return span
  })
}

function runLoaderAnimation() {
  const loader = document.getElementById('loader')
  const title = loader?.querySelector('.loader-title')
  if (!loader || !title || loader.__played) return
  loader.__played = true
  const parts = splitText(title, 'words')
  gsap.set(parts, { yPercent: 100, opacity: 0 })
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
  tl.fromTo(parts, { yPercent: 120, opacity: 0, scale: 0.98 }, { yPercent: 0, opacity: 1, scale: 1, duration: 0.8, stagger: 0.06 })
    .to(loader, { autoAlpha: 0, duration: 0.6, ease: 'power2.inOut' }, '>-0.1')
    .add(() => {
      loader.style.display = 'none'
      ScrollTrigger.refresh()
    })
}

if (document.readyState === 'complete') runLoaderAnimation()
else window.addEventListener('load', runLoaderAnimation)

// 6. Horizontal Scroll en sección Work
function setupHorizontalWork() {
  const scroller = document.getElementById('workScroller')
  if (!scroller) return
  const panels = scroller.querySelectorAll('.panel')
  if (panels.length <= 1) return
  const wrapper = document.querySelector('#work .hwrap')
  const totalWidth = () => scroller.scrollWidth - (wrapper?.clientWidth || window.innerWidth)
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const st = {
    trigger: wrapper,
    start: 'top top',
    end: () => `+=${totalWidth()}`,
    pin: true,
    scrub: 0.8,
    anticipatePin: 1,
    snap: panels.length > 1 ? 1 / (panels.length - 1) : false
  }
  const tween = gsap.to(scroller, { x: () => -totalWidth(), ease: 'none', scrollTrigger: st })

  // Reveal por panel (sin romper el timeline horizontal)
  panels.forEach((panel) => {
    const card = panel.querySelector('.card') || panel
    if (prefersReduced) {
      gsap.set(card, { autoAlpha: 1, scale: 1, filter: 'blur(0px)' })
      return
    }
    gsap.fromTo(card, { autoAlpha: 0, scale: 0.94, filter: 'blur(8px)' }, {
      autoAlpha: 1, scale: 1, filter: 'blur(0px)', ease: 'power2.out',
      scrollTrigger: {
        trigger: panel,
        containerAnimation: tween,
        start: 'left 70%',
        end: 'center center',
        scrub: true
      }
    })
  })

  // Salvaguarda: última tarjeta visible al final del pin
  const lastPanel = panels[panels.length - 1]
  const lastCard = lastPanel?.querySelector('.card') || lastPanel
  if (lastCard) {
    ScrollTrigger.create({
      trigger: lastPanel,
      containerAnimation: tween,
      start: 'center center',
      onEnter: () => gsap.set(lastCard, { autoAlpha: 1, scale: 1, filter: 'blur(0px)' }),
      onEnterBack: () => gsap.set(lastCard, { autoAlpha: 1, scale: 1, filter: 'blur(0px)' })
    })
  }

  // Tilt/parallax por tarjeta
  setupCardTilt()
}

function setupCardTilt() {
  const cards = document.querySelectorAll('#work .card')
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const isCoarse = window.matchMedia('(pointer: coarse)').matches
  if (prefersReduced || isCoarse) {
    // Hover simple en dispositivos táctiles/reduced-motion
    cards.forEach((card) => {
      function enter() { gsap.to(card, { y: -6, duration: 0.3, ease: 'power2.out' }) }
      function leave() { gsap.to(card, { y: 0, duration: 0.4, ease: 'power3.out' }) }
      card.addEventListener('mouseenter', enter)
      card.addEventListener('mouseleave', leave)
    })
    return
  }
  const maxRot = 6
  cards.forEach((card) => {
    const img = card.querySelector('img')
    const cap = card.querySelector('.caption')
    function move(e) {
      const r = card.getBoundingClientRect()
      const cx = r.left + r.width / 2
      const cy = r.top + r.height / 2
      const dx = (e.clientX - cx) / (r.width / 2)
      const dy = (e.clientY - cy) / (r.height / 2)
      const ry = dx * maxRot
      const rx = -dy * maxRot
      gsap.to(card, { rotateY: ry, rotateX: rx, duration: 0.4, ease: 'power3.out' })
      if (img) gsap.to(img, { x: dx * 12, y: dy * 12, duration: 0.4, ease: 'power3.out' })
      if (cap) gsap.to(cap, { x: dx * 16, y: dy * 16, duration: 0.4, ease: 'power3.out' })
    }
    function leave() {
      gsap.to([card, img, cap].filter(Boolean), { rotateY: 0, rotateX: 0, x: 0, y: 0, duration: 0.6, ease: 'power3.out' })
    }
    card.addEventListener('mousemove', move)
    card.addEventListener('mouseleave', leave)
  })
}

setupHorizontalWork()
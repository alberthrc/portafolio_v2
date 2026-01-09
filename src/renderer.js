import { createRenderer } from '@vue/runtime-core';
import * as THREE from 'three';

const nodeOps = {
  createElement(tag) {
    // Mapeamos etiquetas <T-Algo> a clases de Three.js
    switch (tag) {
      case 'T-Mesh': return new THREE.Mesh();
      case 'T-BoxGeometry': return new THREE.BoxGeometry(1, 1, 1);
      case 'T-MeshBasicMaterial': return new THREE.MeshBasicMaterial({ color: 0x00ff00 });
      case 'T-Points': return new THREE.Points();
      case 'T-PointsMaterial': return new THREE.PointsMaterial({ size: 0.02, vertexColors: true, depthWrite: false });
      case 'T-BufferGeometry': return new THREE.BufferGeometry();
      // Si quieres añadir más geometrías o luces, agrégalas aquí
      default: throw new Error(`Etiqueta desconocida: ${tag}`);
    }
  },
  
  // Vue usa esto para insertar un hijo dentro de un padre
  insert(child, parent) {
    // Caso especial: Materiales y Geometrías se asignan a propiedades, no son "hijos" normales
    if (child instanceof THREE.Material) {
      parent.material = child;
    } else if (child instanceof THREE.BufferGeometry) {
      parent.geometry = child;
    } else {
      // Si es un Mesh u otro objeto 3D, lo agregamos a la escena/grupo
      if (parent.add) parent.add(child);
    }
  },

  // Vue usa esto para eliminar elementos (v-if)
  remove(child) {
    if (child.parent) child.parent.remove(child);
  },

  // Vue usa esto para actualizar propiedades (reactividad)
  patchProp(el, key, prevValue, nextValue) {
    // Ejemplo: :rotation="{ x: 0.5 }"
    if (key === 'rotation' && nextValue) {
      el.rotation.set(nextValue.x || 0, nextValue.y || 0, nextValue.z || 0);
    }
    // Ejemplo: color="#ff0000" (solo para materiales)
    else if (key === 'color' && el.color) {
      el.color.set(nextValue);
    }
    // Atributos de geometría: position / color
    else if (el && el.isBufferGeometry && (key === 'position' || key === 'color')) {
      // nextValue puede ser Array o Float32Array
      const array = (nextValue instanceof Float32Array) ? nextValue : new Float32Array(nextValue || []);
      const itemSize = 3; // para posiciones y colores RGB
      const attribute = new THREE.BufferAttribute(array, itemSize);
      el.setAttribute(key, attribute);
      el.attributes[key].needsUpdate = true;
      // Si es color, el material debe tener vertexColors
      if (key === 'color' && el.__ownerMaterial && el.__ownerMaterial.vertexColors !== true) {
        el.__ownerMaterial.vertexColors = true;
        el.__ownerMaterial.needsUpdate = true;
      }
    }
    // Propagation: cuando una geometría se asigna a un Points/Mesh, recordamos el material para vertexColors
    else if (key === 'geometry' && el && (el.isPoints || el.isMesh)) {
      el.geometry = nextValue;
      if (el.material && el.geometry) el.geometry.__ownerMaterial = el.material;
    }
    else if (key === 'material' && el && (el.isPoints || el.isMesh)) {
      el.material = nextValue;
      if (el.geometry && el.material) el.geometry.__ownerMaterial = el.material;
    }
    else {
      el[key] = nextValue;
    }
  },

  // Métodos obligatorios pero que pueden estar vacíos para este ejemplo
  parentNode: (node) => node.parent,
  nextSibling: () => null, 
  createText: () => {}, 
  createComment: () => {},
  setText: () => {},
  setElementText: () => {},
};

// Creamos la instancia del renderizador
export const renderer = createRenderer(nodeOps);
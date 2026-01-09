# Vue 3 + Three.js Custom Renderer (POC)

Prueba de concepto de un renderizador personalizado de Vue 3 para Three.js usando `@vue/runtime-core`.

## Ejecutar

```bash
npm install
npm run dev
```

Abre la URL que imprime Vite (normalmente http://localhost:5173).

## Estructura clave

- `src/renderer.js`: Implementa `nodeOps` y `patchProp` mínimos para mapear etiquetas personalizadas a objetos de Three.js.
- `src/main.js`: Crea `WebGLRenderer`, monta la app con el renderer personalizado y gestiona resize + loop.
- `src/App.vue`: Declara la escena con componentes personalizados y rota un cubo de manera reactiva.

## Notas

- Solo se soportan props comunes: `position`, `rotation`, `scale`, `color` y fallback por asignación directa.
- Para la cámara, el `aspect` se ajusta en el manejador de `resize`.
- El `template` no produce DOM; describe un grafo de escena de Three.js.

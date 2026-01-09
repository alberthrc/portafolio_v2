import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [
    vue({
      template: {
        compilerOptions: {
          // Trata etiquetas T-* y t-* como elementos personalizados (no componentes)
          isCustomElement: (tag) => /^t-/.test(tag) || /^T-/.test(tag)
        }
      }
    })
  ]
})

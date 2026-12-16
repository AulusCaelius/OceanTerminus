import { defineConfig } from 'vite'
import { statSync } from 'node:fs'

// Capture final resource weights for streaming hosts without Content-Length.
const assets = ['ocean.glb','hall.glb','harbour.glb','shiokaze.glb','occlusion.bin']
const sizes = Object.fromEntries(assets.map(name =>
  [name,statSync(new URL('./public/assets/'+name,import.meta.url)).size]))

export default defineConfig({
  base: './',
  define: { __ASSET_BYTES__: JSON.stringify(sizes) },
  // Resolve all runtime dependencies before serving the first dev page.
  optimizeDeps: { include: ['three','three/addons/loaders/GLTFLoader.js','three/addons/libs/meshopt_decoder.module.js','three/addons/utils/BufferGeometryUtils.js'] },
  build: {
    target:'es2022',chunkSizeWarningLimit:750,
    rolldownOptions:{output:{codeSplitting:{groups:[{name:'three',test:/node_modules\/three\//}]}}},
  },
})

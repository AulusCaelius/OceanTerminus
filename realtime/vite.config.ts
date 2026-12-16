import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  // Resolve all runtime dependencies before serving the first dev page.
  optimizeDeps: { include: ['three','three/addons/loaders/GLTFLoader.js','three/addons/libs/meshopt_decoder.module.js','three/addons/utils/BufferGeometryUtils.js'] },
  build: {
    target:'es2022',chunkSizeWarningLimit:750,
    rolldownOptions:{output:{codeSplitting:{groups:[{name:'three',test:/node_modules\/three\//}]}}},
  },
})

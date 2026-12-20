import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    target: 'es2020',
    cssCodeSplit: true,
    chunkSizeWarningLimit: 600,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'vendor-react',
              test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/,
              priority: 30,
            },
            {
              name: 'vendor-firebase-firestore',
              test: /node_modules[\\/](@firebase[\\/]firestore|firebase[\\/]firestore)[\\/]/,
              priority: 25,
            },
            {
              name: 'vendor-firebase-core',
              test: /node_modules[\\/](firebase|@firebase)[\\/]/,
              priority: 20,
            },
            {
              name: 'vendor-motion',
              test: /node_modules[\\/](framer-motion|motion-dom|motion-utils)[\\/]/,
              priority: 20,
            },
            {
              name: 'vendor-charts',
              test: /node_modules[\\/](recharts|d3-|victory-vendor)[\\/]/,
              priority: 20,
            },
            {
              name: 'vendor-pdf',
              test: /node_modules[\\/](jspdf|jspdf-autotable|html2canvas|canvg|dompurify)[\\/]/,
              priority: 20,
            },
            {
              name: 'vendor-swal',
              test: /node_modules[\\/]sweetalert2[\\/]/,
              priority: 20,
            },
          ],
        },
      },
    },
  },
})

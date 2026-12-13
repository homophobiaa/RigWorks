import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import basicSsl from '@vitejs/plugin-basic-ssl'

// The ASP.NET development certificate, exported to the git-ignored .cert folder
// (see docs/development.md). Windows already trusts it, so the browser shows no
// warning. Without it, Vite falls back to a self-signed certificate.
const certPath = fileURLToPath(new URL('./.cert/localhost.pem', import.meta.url))
const keyPath = fileURLToPath(new URL('./.cert/localhost.key', import.meta.url))
const hasTrustedCert = existsSync(certPath) && existsSync(keyPath)

export default defineConfig({
  plugins: [react(), ...(hasTrustedCert ? [] : [basicSsl()])],
  server: {
    host: 'localhost',
    port: 5173,
    strictPort: true,
    https: hasTrustedCert ? { cert: readFileSync(certPath), key: readFileSync(keyPath) } : {},
    proxy: {
      '/api': {
        target: 'https://localhost:7443',
        changeOrigin: true,
        // Local ASP.NET development certificate only; production uses trusted TLS.
        secure: false,
      },
    },
  },
})

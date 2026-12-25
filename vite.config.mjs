import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
    plugins: [react(), tailwindcss()],
    // Create React App names: REACT_APP_ variables, "build" directory, port 3000
    envPrefix: 'REACT_APP_',
    build: { outDir: 'build' },
    server: { port: 3000 },
    resolve: {
        // same as baseUrl "src" in jsconfig.json
        alias: [
            {
                find: /^(assets|components|context|hooks|services)\//,
                replacement: `${fileURLToPath(new URL('./src', import.meta.url))}/$1/`
            }
        ]
    },
    test: {
        environment: 'jsdom',
        globals: true,
        exclude: [...configDefaults.exclude, 'e2e/**']
    }
});

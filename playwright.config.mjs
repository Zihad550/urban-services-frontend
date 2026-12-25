import { defineConfig, devices } from '@playwright/test';

const PORT = 4315;
const outDir = 'node_modules/.cache/e2e-build';

export default defineConfig({
    testDir: './e2e',
    workers: 1,
    retries: 0,
    reporter: 'list',
    use: { ...devices['Desktop Chrome'], baseURL: `http://localhost:${PORT}` },
    webServer: {
        // Build with fake values in a separate folder, so that build/ never contains them.
        command: `pnpm exec vite build --outDir ${outDir} && pnpm exec vite preview --outDir ${outDir} --port ${PORT} --strictPort`,
        env: {
            REACT_APP_API_BASE_URL: 'http://api.test',
            REACT_APP_APIKEY: 'fake-api-key',
            REACT_APP_AUTHDOMAIN: 'fake.test',
            REACT_APP_PROJECTID: 'fake-project',
            REACT_APP_STORAGEBUCKET: 'fake.test',
            REACT_APP_MESSAGINGSENDERID: '1',
            REACT_APP_APPID: '1:1:web:1'
        },
        url: `http://localhost:${PORT}`,
        reuseExistingServer: false,
        timeout: 300_000
    }
});

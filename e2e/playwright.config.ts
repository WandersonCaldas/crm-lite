import { defineConfig, devices } from '@playwright/test'

/** Precisa de uma instalação nova: o primeiro teste cria a empresa e carrega a demonstração. */
export default defineConfig({
  testDir: '.',
  timeout: 45_000,
  retries: 0,
  workers: 2,
  reporter: [['list']],
  use: {
    baseURL: process.env.BASE_URL ?? 'http://localhost:8080',
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'primeiro-acesso', testMatch: 'primeiro-acesso.spec.ts' },
    {
      name: 'desktop',
      testMatch: ['fluxos.spec.ts', 'pwa.spec.ts'],
      dependencies: ['primeiro-acesso'],
      use: { ...devices['Desktop Chrome'], storageState: 'test-results/sessao.json' },
    },
    {
      name: 'acessibilidade',
      testMatch: 'acessibilidade.spec.ts',
      dependencies: ['primeiro-acesso'],
      use: { ...devices['Pixel 7'], storageState: 'test-results/sessao.json' },
    },
  ],
})

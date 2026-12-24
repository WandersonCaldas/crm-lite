import { expect, test } from '@playwright/test'

test('instala como aplicativo e abre a interface sem conexão, sem guardar dados da API', async ({ page, context }) => {
  await page.goto('/app')
  await expect(page.getByRole('heading', { name: /Olá/ })).toBeVisible()

  const manifest = await (await page.request.get('/manifest.webmanifest')).json()
  expect(manifest).toMatchObject({ lang: 'pt-BR', start_url: '/app', display: 'standalone' })
  for (const icon of manifest.icons) expect((await page.request.get(icon.src)).ok()).toBe(true)

  await page.evaluate(() => navigator.serviceWorker.ready)
  const cached = await page.evaluate(async () => {
    const names = await caches.keys()
    const requests = await Promise.all(names.map(async (name) => (await caches.open(name)).keys()))
    return requests.flat().map((request) => new URL(request.url).pathname)
  })
  expect(cached).toContain('/index.html')
  expect(cached.filter((path) => path.startsWith('/api'))).toEqual([])

  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('Sem conexão com o servidor')
})

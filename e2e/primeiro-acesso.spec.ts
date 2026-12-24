import { randomBytes } from 'node:crypto'
import { expect, test } from '@playwright/test'

test('cria a empresa, sai e entra de novo', async ({ page }) => {
  const password = randomBytes(12).toString('hex')

  await page.goto('/app')
  await expect(page).toHaveURL(/primeiro-acesso/)
  await page.getByLabel('Nome da empresa').fill('Empório Serra Azul')
  await page.getByLabel('Seu nome').fill('Marina Duarte')
  await page.getByLabel('E-mail').fill('marina@exemplo.com.br')
  await page.getByLabel('Senha').fill('curta')
  await page.getByText('Carregar dados de demonstração').click()
  await page.getByRole('button', { name: 'Criar conta e começar' }).click()
  await expect(page.getByText('Use pelo menos 10 caracteres.')).toBeVisible()

  await page.getByLabel('Senha').fill(password)
  await page.getByRole('button', { name: 'Criar conta e começar' }).click()
  await expect(page.getByRole('heading', { name: 'Olá, Marina' })).toBeVisible()

  await page.getByRole('button', { name: 'Sua conta' }).click()
  await page.getByRole('menuitem', { name: 'Sair' }).click()
  await expect(page).toHaveURL(/login/)

  await page.getByLabel('E-mail').fill('marina@exemplo.com.br')
  await page.getByLabel('Senha').fill('senha-errada-1')
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByRole('alert')).toContainText('E-mail ou senha inválidos')

  await page.getByLabel('Senha').fill(password)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByRole('heading', { name: 'Olá, Marina' })).toBeVisible()
  await page.context().storageState({ path: 'test-results/sessao.json' })
})

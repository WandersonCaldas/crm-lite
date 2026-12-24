import { expect, test, type Page } from '@playwright/test'

const unique = Date.now().toString().slice(-6)

async function pick(page: Page, label: string, option: string | RegExp) {
  await page.getByRole('dialog').getByLabel(label).click()
  await page.getByRole('option', { name: option }).click()
}

test('lead vira cliente com oportunidade e a venda é ganha', async ({ page }) => {
  const lead = `Joana Teste ${unique}`
  await page.goto('/app/leads?novo=1')
  const form = page.getByRole('dialog', { name: 'Novo lead' })
  await form.getByLabel('Nome').fill(lead)
  await form.getByLabel('Telefone').fill('11900001234')
  await pick(page, 'Origem', 'Indicação')
  await form.getByRole('button', { name: 'Salvar lead' }).click()
  await expect(page.getByText('Lead salvo.')).toBeVisible()

  await page.goto(`/app/leads?busca=${unique}`)
  await page.getByRole('link', { name: lead }).first().click()
  await page.getByRole('button', { name: 'Converter em cliente' }).first().click()
  const dialog = page.getByRole('dialog')
  const title = `Pedido ${unique}`
  const withDeal = dialog.getByLabel('Criar oportunidade no funil')
  if (!(await withDeal.isChecked())) await withDeal.click()
  await dialog.getByLabel('Título').fill(title)
  await dialog.getByLabel('Valor').fill('125000')
  await expect(dialog.getByLabel('Valor')).toHaveValue('1.250,00')
  await dialog.getByRole('button', { name: /^Converter/ }).click()
  await expect(page).toHaveURL(/oportunidades/)
  await expect(page.getByRole('heading', { name: title })).toBeVisible()

  const won = page.waitForResponse((r) => r.url().includes('/move') && r.ok())
  await page.getByRole('button', { name: 'Marcar ganha' }).click()
  await won
  await page.goto(`/app/funil?busca=${unique}`)
  await expect(page.getByRole('region', { name: 'Ganho' }).getByText(title)).toBeVisible()
})

test('arrasta um negócio para outra etapa e a mudança continua após recarregar', async ({ page }) => {
  await page.goto('/app/funil')
  const target = page.getByRole('region', { name: 'Qualificação' })
  const card = page.getByRole('region', { name: 'Prospecção' }).getByRole('link').first()
  const href = await card.getAttribute('href')
  const from = (await card.boundingBox())!
  const to = (await target.boundingBox())!
  const saved = page.waitForResponse((r) => r.url().includes('/move') && r.ok())
  await page.mouse.move(from.x + 40, from.y + 20)
  await page.mouse.down()
  await page.mouse.move(from.x + 80, from.y + 40, { steps: 5 })
  await page.mouse.move(to.x + to.width / 2, to.y + 200, { steps: 15 })
  await page.mouse.up()
  await saved
  await page.reload()
  await expect(target.locator(`a[href="${href}"]`)).toBeVisible()
})

test('valida CNPJ e cadastra cliente', async ({ page }) => {
  await page.goto('/app/clientes?novo=1')
  const form = page.getByRole('dialog', { name: 'Novo cliente' })
  await form.getByLabel('Razão social').fill(`Oficina Teste ${unique}`)
  await form.getByLabel('CNPJ').fill('11222333000182')
  await form.getByRole('button', { name: 'Salvar cliente' }).click()
  await expect(form.getByText('Informe um CPF ou CNPJ válido.')).toBeVisible()
  await form.getByLabel('CNPJ').fill('11222333000181')
  await form.getByRole('button', { name: 'Salvar cliente' }).click()
  await expect(page.getByText('Cliente salvo.')).toBeVisible()
})

test('cria e conclui uma tarefa', async ({ page }) => {
  const title = `Ligar para o fornecedor ${unique}`
  await page.goto('/app/tarefas?novo=1')
  const form = page.getByRole('dialog', { name: 'Nova tarefa' })
  await form.getByLabel('Título').fill(title)
  await form.getByRole('button', { name: 'Salvar tarefa' }).click()
  await expect(page.getByText('Tarefa salva.')).toBeVisible()
  await page.goto(`/app/tarefas?visao=abertas&busca=${unique}`)
  const saved = page.waitForResponse((r) => r.url().includes('/toggle') && r.ok())
  await page.getByRole('checkbox', { name: new RegExp(title) }).click()
  await saved
})

test('agenda um compromisso', async ({ page }) => {
  await page.goto('/app/agenda?novo=1')
  const form = page.getByRole('dialog', { name: 'Novo compromisso' })
  await form.getByLabel('Título').fill(`Visita ${unique}`)
  await pick(page, 'Tipo', 'Visita')
  await form.getByRole('button', { name: 'Salvar compromisso' }).click()
  await expect(page.getByText('Compromisso salvo.')).toBeVisible()
  await expect(page.getByText(`Visita ${unique}`).first()).toBeVisible()
})

test('logo da empresa aparece no topo e na entrada e pode ser removida', async ({ page, browser, baseURL }) => {
  await page.goto('/app/configuracoes?aba=empresa')
  const image = await page.evaluate(() => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 900, height: 300 })
    canvas.getContext('2d')!.fillRect(100, 100, 700, 100)
    return canvas.toDataURL().split(',')[1]
  })
  await page.getByLabel('Arquivo da logo').setInputFiles({
    name: 'logo.png',
    mimeType: 'image/png',
    buffer: Buffer.from(image, 'base64'),
  })
  await expect(page.getByText('Logo salva.')).toBeVisible()
  const logo = page.getByRole('banner').getByRole('img', { name: 'Logo da empresa' })
  await expect(logo).toBeVisible()
  expect(await logo.evaluate((img: HTMLImageElement) => [img.naturalWidth, img.naturalHeight])).toEqual([640, 91])

  const visitor = await browser.newContext({ baseURL, storageState: { cookies: [], origins: [] } })
  const login = await visitor.newPage()
  await login.goto('/login')
  await expect(login.getByRole('img', { name: 'Logo da empresa' })).toBeVisible()
  await visitor.close()

  await page.getByRole('button', { name: 'Remover' }).click()
  await expect(page.getByText('Logo removida.')).toBeVisible()
  await expect(logo).toHaveCount(0)
})

test('busca geral, relatório e exportação', async ({ page }) => {
  await page.goto('/app')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.keyboard.press('Control+k')
  await page.getByPlaceholder('Cliente, contato, oportunidade ou lead').fill('padaria')
  await page.getByRole('option', { name: /Padaria/ }).first().click()
  await expect(page).toHaveURL(/\/app\/(clientes|oportunidades|leads)\//)

  await page.goto('/app/relatorios?periodo=ano')
  await expect(page.getByRole('heading', { name: 'Vendas por mês' })).toBeVisible()
  const download = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Exportar CSV' }).click()
  expect((await download).suggestedFilename()).toMatch(/\.csv$/)
})

test('vendedor não vê a administração e perde o acesso ao ser desativado', async ({ page, browser, baseURL }) => {
  const email = `vendedor${unique}@exemplo.com.br`
  const password = `Senha-${unique}-teste`
  await page.goto('/app/configuracoes?aba=equipe')
  await page.getByRole('button', { name: 'Adicionar usuário' }).click()
  const form = page.getByRole('dialog', { name: 'Adicionar usuário' })
  await form.getByLabel('Nome').fill(`Vendedor ${unique}`)
  await form.getByLabel('E-mail').fill(email)
  await form.getByLabel('Senha inicial').fill(password)
  await form.getByRole('button', { name: 'Salvar usuário' }).click()
  await expect(page.getByText(email)).toBeVisible()

  const context = await browser.newContext({ baseURL, storageState: undefined })
  const seller = await context.newPage()
  await seller.goto('/login')
  await seller.getByLabel('E-mail').fill(email)
  await seller.getByLabel('Senha').fill(password)
  await seller.getByRole('button', { name: 'Entrar' }).click()
  await expect(seller.getByRole('heading', { level: 1 })).toContainText('Olá')
  await seller.goto('/app/configuracoes')
  await expect(seller.getByRole('tab', { name: 'Seu perfil' })).toBeVisible()
  await expect(seller.getByRole('tab', { name: 'Equipe' })).toHaveCount(0)

  await page.getByRole('button', { name: `Editar Vendedor ${unique}` }).click()
  await page.getByRole('switch').click()
  await page.getByRole('button', { name: 'Salvar usuário' }).click()
  await expect(page.getByText('Usuário salvo.')).toBeVisible()
  await seller.goto('/app')
  await expect(seller).toHaveURL(/login/)
  await context.close()
})

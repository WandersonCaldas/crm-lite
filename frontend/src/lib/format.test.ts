import { describe, expect, it } from 'vitest'
import { document, due, initials, phone, whatsappUrl } from './format'

describe('document', () => {
  it('formata CPF, CNPJ e CNPJ alfanumérico', () => {
    expect(document('52998224725')).toBe('529.982.247-25')
    expect(document('11222333000181')).toBe('11.222.333/0001-81')
    expect(document('12abc34501de35')).toBe('12.ABC.345/01DE-35')
  })
  it('formata enquanto a pessoa digita e limita o tamanho', () => {
    expect(document('112', 'Company')).toBe('11.2')
    expect(document('529982247259999', 'Person')).toBe('529.982.247-25')
  })
})

describe('phone', () => {
  it('aceita fixo, celular e número com código do país', () => {
    expect(phone('1133334444')).toBe('(11) 3333-4444')
    expect(phone('11999998888')).toBe('(11) 99999-8888')
    expect(phone('5511999998888')).toBe('(11) 99999-8888')
  })
  it('monta o link do WhatsApp com o código do Brasil', () => {
    expect(whatsappUrl('(11) 99999-8888')).toBe('https://wa.me/5511999998888')
  })
})

describe('due', () => {
  const today = new Date(2026, 11, 24, 15)
  it('descreve o prazo em relação a hoje', () => {
    expect(due('2026-12-24', today)).toBe('hoje')
    expect(due('2026-12-25', today)).toBe('amanhã')
    expect(due('2026-12-21', today)).toBe('há 3 dias')
  })
})

it('usa a primeira e a última inicial', () => {
  expect(initials('Maria de Souza Lima')).toBe('ML')
  expect(initials('Ana')).toBe('A')
})

import { expect, it } from 'vitest'
import { findContent, fitLogo, resizeLogo } from './resize-logo'

it('reduz sem distorcer e não amplia', () => {
  expect(fitLogo(1280, 240)).toEqual({ width: 640, height: 120 })
  expect(fitLogo(1000, 1000)).toEqual({ width: 240, height: 240 })
  expect(fitLogo(100, 40)).toEqual({ width: 100, height: 40 })
  expect(fitLogo(10_000, 1)).toEqual({ width: 640, height: 1 })
})

it('ignora margens brancas e transparentes', () => {
  const pixels = new Uint8ClampedArray(5 * 4 * 4)
  const paint = (x: number, y: number, ...color: number[]) => pixels.set(color, (y * 5 + x) * 4)
  paint(0, 0, 255, 255, 255, 255)
  expect(findContent(pixels, 5, 4)).toEqual({ left: 0, top: 0, width: 5, height: 4 })
  paint(1, 1, 200, 0, 0, 255)
  paint(3, 2, 0, 0, 200, 255)
  expect(findContent(pixels, 5, 4)).toEqual({ left: 1, top: 1, width: 3, height: 2 })
})

it('recusa formatos não aceitos', async () => {
  await expect(resizeLogo(new File(['<svg/>'], 'logo.svg', { type: 'image/svg+xml' }))).rejects.toThrow('PNG, JPG ou WebP')
})

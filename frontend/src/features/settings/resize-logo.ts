const maxFileSize = 15 * 1024 * 1024
const maxWidth = 640
const maxHeight = 240

/** Medida que cabe no limite sem distorcer nem ampliar. */
export function fitLogo(width: number, height: number) {
  const scale = Math.min(1, maxWidth / width, maxHeight / height)
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) }
}

type Box = { left: number; top: number; width: number; height: number }

/** Área com desenho, sem as margens transparentes ou brancas que deixariam a logo miúda no topo. */
export function findContent(pixels: Uint8ClampedArray, width: number, height: number): Box {
  let [left, top, right, bottom] = [width, height, -1, -1]
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      const blank = pixels[i + 3] < 10 || Math.min(pixels[i], pixels[i + 1], pixels[i + 2]) > 245
      if (blank) continue
      left = Math.min(left, x)
      right = Math.max(right, x)
      top = Math.min(top, y)
      bottom = y
    }
  }
  if (right < 0) return { left: 0, top: 0, width, height }
  return { left, top, width: right - left + 1, height: bottom - top + 1 }
}

function draw(source: CanvasImageSource, from: Box, size: { width: number; height: number }) {
  const canvas = Object.assign(document.createElement('canvas'), size)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Este navegador não consegue preparar a imagem.')
  context.imageSmoothingQuality = 'high'
  context.drawImage(source, from.left, from.top, from.width, from.height, 0, 0, size.width, size.height)
  return { canvas, context }
}

/** Recorta e reduz a imagem no navegador, para que fotos e artes grandes também sirvam. */
export async function resizeLogo(file: File): Promise<Blob> {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) throw new Error('Envie uma imagem PNG, JPG ou WebP.')
  if (file.size > maxFileSize) throw new Error('A imagem deve ter no máximo 15 MB.')

  const image = await createImageBitmap(file).catch(() => {
    throw new Error('Não foi possível abrir esta imagem. Tente outro arquivo.')
  })
  // Passa por um tamanho intermediário: ler os pixels de uma foto inteira travaria celulares simples.
  const scale = Math.min(1, 1600 / Math.max(image.width, image.height))
  const size = { width: Math.max(1, Math.round(image.width * scale)), height: Math.max(1, Math.round(image.height * scale)) }
  const working = draw(image, { left: 0, top: 0, width: image.width, height: image.height }, size)
  image.close()

  const content = findContent(working.context.getImageData(0, 0, size.width, size.height).data, size.width, size.height)
  const { canvas } = draw(working.canvas, content, fitLogo(content.width, content.height))
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('Não foi possível preparar esta imagem. Tente outro arquivo.')
  return blob
}

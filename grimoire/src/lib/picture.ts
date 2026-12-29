const LONGEST_SIDE = 800

/** Reads an image file and shrinks it, so a phone photo does not weigh megabytes in every save. */
export async function readPicture(file: File): Promise<string> {
  const image = await createImageBitmap(file).catch(() => {
    throw new Error('This file could not be read as a picture. Use a JPG, PNG or WebP.')
  })
  const scale = Math.min(1, LONGEST_SIDE / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(image.width * scale))
  canvas.height = Math.max(1, Math.round(image.height * scale))
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()
  return canvas.toDataURL('image/webp', 0.85)
}

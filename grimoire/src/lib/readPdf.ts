import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

GlobalWorkerOptions.workerSrc = workerUrl

export type PdfFields = Record<string, string>

/** Reads the filled-in form fields. The file never leaves the browser. */
export async function readPdfFields(file: File): Promise<PdfFields> {
  const task = getDocument({ data: await file.arrayBuffer() })
  try {
    const doc = await task.promise
    const objects = (await doc.getFieldObjects()) as Map<string, { value?: unknown }[]> | null
    const fields: PdfFields = {}
    for (const [name, widgets] of objects ?? []) {
      const value = widgets.map((w) => w.value).find((v) => v && v !== 'Off')
      if (value) fields[name] = String(value).trim()
    }
    return fields
  } finally {
    await task.destroy()
  }
}
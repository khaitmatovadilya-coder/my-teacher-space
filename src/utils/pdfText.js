// Чтение текста из PDF в браузере (pdf.js подгружается только при импорте).
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

export async function extractPages(file) {
  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise
  const pages = []
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i)
    const vp = page.getViewport({ scale: 1 })
    const tc = await page.getTextContent()
    pages.push({ width: vp.width, height: vp.height, items: tc.items.filter((x) => x.str !== undefined).map((x) => ({ str: x.str, x: x.transform[4], y: vp.height - x.transform[5], w: x.width })) })
  }
  if (pages.reduce((n, p) => n + p.items.length, 0) < 20) throw new Error('This PDF has no selectable text (it looks like a scan or photo). Use a PDF where text can be highlighted with the mouse.')
  return pages
}

export const CATEGORIES = ['Family & Friends', 'Think', 'Solutions', 'Grammar', 'Vocabulary', 'Reading', 'Listening', 'Speaking', 'Worksheets', 'Tests', 'Flashcards', 'Presentations']
export const MAX_SIZE = 25 * 1024 * 1024
const OOXML = 'application/vnd.openxmlformats-officedocument.'
// ключ = расширение файла
export const FILE_TYPES = {
  pdf: { key: 'pdf', label: 'PDF', icon: '📄', mime: 'application/pdf' },
  docx: { key: 'docx', label: 'Word', icon: '📝', mime: `${OOXML}wordprocessingml.document` },
  pptx: { key: 'pptx', label: 'PowerPoint', icon: '📊', mime: `${OOXML}presentationml.presentation` },
  xlsx: { key: 'xlsx', label: 'Excel', icon: '📈', mime: `${OOXML}spreadsheetml.sheet` },
  jpg: { key: 'jpg', label: 'Image', icon: '🖼️', mime: 'image/jpeg' },
  jpeg: { key: 'jpg', label: 'Image', icon: '🖼️', mime: 'image/jpeg' },
  png: { key: 'png', label: 'Image', icon: '🖼️', mime: 'image/png' },
  html: { key: 'html', label: 'HTML', icon: '🌐', mime: 'text/html' },
  htm: { key: 'html', label: 'HTML', icon: '🌐', mime: 'text/html' },
}
export const LINK_META = { key: 'link', label: 'Link', icon: '🔗' }
export const metaOf = (r) => (r.kind === 'link' ? LINK_META : FILE_TYPES[r.fileType] || { key: r.fileType, label: r.fileType, icon: '📁' })
export const extOf = (name) => (String(name).split('.').pop() || '').toLowerCase()
export function validateFile(file) {
  if (!FILE_TYPES[extOf(file.name)]) return `“${file.name}”: this file type is not supported. Allowed: PDF, DOCX, PPTX, XLSX, JPG, PNG, HTML.`
  if (file.size > MAX_SIZE) return `“${file.name}”: the file is larger than 25 MB.`
  if (file.size === 0) return `“${file.name}” is empty.`
  return ''
}
export const fmtSize = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`)
export const parseTags = (s) => [...new Set(String(s).split(',').map((t) => t.trim().toLowerCase()).filter(Boolean))].slice(0, 12)

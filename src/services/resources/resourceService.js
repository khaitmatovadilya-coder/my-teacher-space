import { collection, doc, setDoc, updateDoc, deleteDoc, getDocs, query, where, writeBatch, serverTimestamp } from 'firebase/firestore'
import { ref as sref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage'
import { db, storage } from '../firebase/config.js'
import { FILE_TYPES, extOf } from '../../utils/resources.js'

// Файл идёт в Firebase Storage, описание (метаданные) в Firestore.
export async function uploadResource({ schoolId, uid, file, name, category, folderId, tags, description, links, onProgress }) {
  if (!storage) throw new Error('Firebase Storage is not connected. Enable Storage in Firebase Console and check VITE_FIREBASE_STORAGE_BUCKET in .env.local.')
  const type = FILE_TYPES[extOf(file.name)]
  const docRef = doc(collection(db, 'resources'))
  const path = `schools/${schoolId}/resources/${docRef.id}/${file.name.replace(/[^\w.-]+/g, '_')}`
  const task = uploadBytesResumable(sref(storage, path), file, { contentType: type.mime })
  await new Promise((resolve, reject) => task.on('state_changed', (s) => onProgress?.(s.bytesTransferred / s.totalBytes), reject, resolve))
  try {
    await setDoc(docRef, {
      schoolId, kind: 'file', name, fileType: type.key, mime: type.mime, size: file.size, storagePath: path, category, folderId, tags, description, links,
      favorite: false, uploadedBy: uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    })
  } catch (e) { await deleteObject(sref(storage, path)).catch(() => {}); throw e }
  return docRef.id
}
export async function createLinkResource({ schoolId, uid, name, url, category, folderId, tags, description, links }) {
  const docRef = doc(collection(db, 'resources'))
  await setDoc(docRef, { schoolId, kind: 'link', name, url, category, folderId, tags, description, links, favorite: false, uploadedBy: uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
  return docRef.id
}
export function updateResource(id, data) {
  const { id: _i, schoolId: _s, createdAt: _c, storagePath: _p, ...rest } = data
  return updateDoc(doc(db, 'resources', id), { ...rest, updatedAt: serverTimestamp() })
}
export const setResourceFavorite = (id, favorite) => updateDoc(doc(db, 'resources', id), { favorite, updatedAt: serverTimestamp() })
export async function deleteResource(r) {
  if (r.kind === 'file' && storage) {
    try { await deleteObject(sref(storage, r.storagePath)) } catch (e) { if (e.code !== 'storage/object-not-found') throw e }
  }
  await deleteDoc(doc(db, 'resources', r.id))
}
export const getFileUrl = (r) => getDownloadURL(sref(storage, r.storagePath))
// Открывает материал в новой вкладке (окно открывается сразу, чтобы браузер не заблокировал его)
export async function openResource(r) {
  if (r.kind === 'link') { window.open(r.url, '_blank', 'noopener'); return }
  const w = window.open('', '_blank')
  try { const url = await getFileUrl(r); if (w) w.location.href = url; else window.location.href = url } catch (e) { w?.close(); throw e }
}

export const createFolder = (schoolId, name) => setDoc(doc(collection(db, 'folders')), { schoolId, name, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
export const renameFolder = (id, name) => updateDoc(doc(db, 'folders', id), { name, updatedAt: serverTimestamp() })
export async function deleteFolder(schoolId, id) {
  const snap = await getDocs(query(collection(db, 'resources'), where('schoolId', '==', schoolId), where('folderId', '==', id)))
  const batch = writeBatch(db)
  snap.docs.forEach((d) => batch.update(d.ref, { folderId: '', updatedAt: serverTimestamp() }))
  batch.delete(doc(db, 'folders', id))
  await batch.commit()
}

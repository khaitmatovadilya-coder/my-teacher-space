import { useState } from 'react'
import { Card, Badge, Empty, Button } from '../../components/ui.jsx'
import { Modal } from '../../components/Modal.jsx'
import { fullName } from '../../utils/format.js'
import { saveReview } from '../../services/tests/testService.js'
import { explainError } from '../../services/auth/authService.js'

// Очередь ручной проверки: ответы без ключа ждут решения преподавателя.
export default function ReviewTab({ results, tests, students, notify }) {
  const [open, setOpen] = useState(null)
  const [marks, setMarks] = useState({})
  const [busy, setBusy] = useState(false)
  const queue = results.filter((r) => r.pendingReview)
  const name = (id) => fullName(students.find((s) => s.id === id) || {}) || 'Removed student'

  const finish = async () => {
    setBusy(true)
    try {
      const per = open.perQuestion.map((x) => (x.needsReview ? { ...x, needsReview: false, earned: marks[x.qid] ? x.max : 0, correct: Boolean(marks[x.qid]) } : x))
      await saveReview(open, per, tests.find((t) => t.id === open.testId)?.passingScore)
      notify('Review saved.'); setOpen(null); setMarks({})
    } catch (e) { notify(explainError(e), 'error') }
    setBusy(false)
  }
  const pending = open?.perQuestion.filter((x) => x.needsReview) || []
  return (
    <Card>
      {queue.length === 0 ? <Empty>Nothing to review. Short answers without an answer key will appear here.</Empty> : (
        <div className="list">{queue.map((r) => (
          <div key={r.id} className="row"><div className="grow"><div className="row-title">{name(r.studentId)} · {r.testTitle}</div><div className="row-sub">{r.perQuestion.filter((x) => x.needsReview).length} answer(s) to check</div></div>
            <Badge tone="cream">Needs review</Badge><Button className="sm" onClick={() => { setOpen(r); setMarks({}) }}>Review</Button></div>))}</div>)}
      {open && (
        <Modal title={`Review: ${name(open.studentId)}`} onClose={() => setOpen(null)} wide>
          <div className="list">{pending.map((x) => (
            <div key={x.qid} className="lesson bg-cream"><div className="row-title">{x.text}</div><div className="row-sub" style={{ margin: '4px 0 8px' }}>Student’s answer: {x.answerText}</div>
              <div className="actions"><Button className="sm" variant={marks[x.qid] === true ? 'primary' : 'ghost'} onClick={() => setMarks((m) => ({ ...m, [x.qid]: true }))}>Correct</Button>
                <Button className="sm" variant={marks[x.qid] === false ? 'primary' : 'ghost'} onClick={() => setMarks((m) => ({ ...m, [x.qid]: false }))}>Wrong</Button></div></div>))}</div>
          <div className="row" style={{ justifyContent: 'flex-end', marginTop: 16 }}>
            <Button variant="primary" disabled={busy || pending.some((x) => marks[x.qid] === undefined)} onClick={finish}>{busy ? 'Saving…' : 'Save review'}</Button></div>
        </Modal>)}
    </Card>
  )
}

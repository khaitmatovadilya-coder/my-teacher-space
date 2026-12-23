import { useState } from 'react'
import { Card, Badge, Empty, Button, Field } from '../../components/ui.jsx'
import { Modal, ConfirmDialog } from '../../components/Modal.jsx'
import { GroupForm } from './Forms.jsx'
import { fullName, fmtDate, GROUP_STATUS } from '../../utils/format.js'
import { createGroup, updateGroup, deleteGroup } from '../../services/groups/groupService.js'
import { setStudentGroup } from '../../services/students/studentService.js'
import { explainError } from '../../services/auth/authService.js'
import { useAuth } from '../../contexts/AuthContext.jsx'
import { useCollection } from '../../hooks/useCollection.js'
import LinkedResources from '../Library/LinkedResources.jsx'

function GroupDetails({ group, students, onClose, notify }) {
  const [pick, setPick] = useState('')
  const resources = useCollection('resources')
  const members = students.filter((s) => s.groupId === group.id && s.status === 'active')
  const others = students.filter((s) => s.groupId !== group.id && s.status === 'active')
  const run = async (fn, msg) => { try { await fn(); notify(msg) } catch (e) { notify(explainError(e), 'error') } }
  return (
    <Modal title={group.name} onClose={onClose} wide>
      <dl className="kv" style={{ marginBottom: 18 }}>
        <dt>Course</dt><dd>{group.course || '—'}</dd>
        <dt>Level</dt><dd>{group.level}</dd>
        <dt>Age range</dt><dd>{group.ageRange || '—'}</dd>
        <dt>Lessons</dt><dd>{group.lessonDays?.length ? `${group.lessonDays.join(', ')} ${group.lessonTime || ''}` : '—'}</dd>
        <dt>Start date</dt><dd>{fmtDate(group.startDate)}</dd>
        <dt>Teacher</dt><dd>{group.teacher || '—'}</dd>
      </dl>
      <LinkedResources resources={resources.data.filter((r) => r.links?.groupIds?.includes(group.id))} />
      <h3 className="card-title" style={{ marginBottom: 10 }}>Students ({members.length})</h3>
      {members.length === 0 ? <Empty>No students in this group yet.</Empty> : (
        <div className="list" style={{ marginBottom: 14 }}>
          {members.map((s) => (
            <div key={s.id} className="row">
              <div className="grow row-title">{fullName(s)}</div>
              <Button className="sm" variant="ghost" onClick={() => run(() => setStudentGroup(s.id, ''), `${fullName(s)} removed from group.`)}>Remove</Button>
            </div>
          ))}
        </div>
      )}
      <Field label="Add student to this group">
        <div className="row">
          <select className="input" value={pick} onChange={(e) => setPick(e.target.value)}>
            <option value="">Choose a student…</option>
            {others.map((s) => <option key={s.id} value={s.id}>{fullName(s)}</option>)}
          </select>
          <Button disabled={!pick} onClick={() => run(async () => { await setStudentGroup(pick, group.id); setPick('') }, 'Student added to group.')}>Add</Button>
        </div>
      </Field>
    </Modal>
  )
}

export default function GroupsTab({ groups, students, openAdd, onCloseAdd, notify }) {
  const { profile } = useAuth()
  const [editing, setEditing] = useState(null)
  const [details, setDetails] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [busy, setBusy] = useState(false)
  const count = (id) => students.filter((s) => s.groupId === id && s.status === 'active').length

  const save = async (data) => {
    if (editing?.id) { await updateGroup(editing.id, data); notify('Group updated.') }
    else { await createGroup(profile.schoolId, data); notify('Group created.') }
  }
  const remove = async () => {
    setBusy(true)
    try { await deleteGroup(profile.schoolId, deleting.id); notify('Group deleted.') } catch (e) { notify(explainError(e), 'error') }
    setBusy(false); setDeleting(null)
  }
  const liveDetails = details && groups.find((g) => g.id === details.id)

  return (
    <>
      <div className="toolbar"><Button variant="primary" icon="plus" onClick={() => setEditing({})}>Create group</Button></div>
      {groups.length === 0 ? <Card><Empty>No groups yet. Create your first group.</Empty></Card> : (
        <div className="group-grid">
          {[...groups].sort((a, b) => a.name.localeCompare(b.name)).map((g) => (
            <Card key={g.id} className="group-card">
              <div className="row"><div className="grow"><div className="row-title" style={{ fontSize: 17 }}>{g.name}</div><div className="row-sub">{g.course || 'No course set'}</div></div>
                <Badge tone={g.status === 'active' ? 'sage' : 'cream'}>{GROUP_STATUS[g.status] || g.status}</Badge></div>
              <div className="row" style={{ flexWrap: 'wrap' }}><Badge tone="lav">{g.level}</Badge><Badge tone="blush">{count(g.id)} students</Badge></div>
              <div className="row-sub">{g.lessonDays?.length ? `${g.lessonDays.join(', ')} ${g.lessonTime || ''}` : 'No schedule set'}</div>
              <div className="actions">
                <Button className="sm" onClick={() => setDetails(g)}>Details</Button>
                <Button className="sm" variant="ghost" onClick={() => setEditing(g)}>Edit</Button>
                <Button className="sm" variant="ghost" onClick={() => setDeleting(g)}>Delete</Button>
              </div>
            </Card>
          ))}
        </div>
      )}
      {(editing || openAdd) && <GroupForm group={editing?.id ? editing : null} teacherName={profile.displayName || ''} onSave={save} onClose={() => { setEditing(null); onCloseAdd() }} />}
      {liveDetails && <GroupDetails group={liveDetails} students={students} onClose={() => setDetails(null)} notify={notify} />}
      {deleting && <ConfirmDialog title="Delete group" busy={busy} text={`Delete “${deleting.name}”? Its ${count(deleting.id)} students stay in your school but will have no group. This cannot be undone.`} onConfirm={remove} onClose={() => setDeleting(null)} />}
    </>
  )
}

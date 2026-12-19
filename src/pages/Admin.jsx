import { useState, useEffect } from 'react'
import { useData } from '../context/DataContext'
import styles from './Admin.module.css'

// ── Helpers ───────────────────────────────────────────────────────────────────

function arrToStr(arr) { return (arr || []).join('\n') }
function strToArr(str) { return str.split('\n').map(s => s.trim()).filter(Boolean) }
function parasToStr(arr) { return (arr || []).join('\n\n') }
function strToParas(str) { return str.split(/\n\n+/).map(s => s.trim()).filter(Boolean) }

// ── Save Bar ──────────────────────────────────────────────────────────────────

function SaveBar({ label, onSave, saving, dirty }) {
  return (
    <div className={`${styles.saveBar} ${dirty ? styles.saveBarDirty : ''}`}>
      <span className={styles.saveBarLabel}>
        {dirty ? '● Unsaved changes' : 'No unsaved changes'}
      </span>
      <button className={styles.saveBarBtn} onClick={onSave} disabled={saving || !dirty}>
        {saving ? 'Saving…' : `Save ${label}`}
      </button>
    </div>
  )
}

// ── Login ─────────────────────────────────────────────────────────────────────

function LoginForm({ onLogin }) {
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setErr('')
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: pw }),
      })
      if (res.ok) {
        onLogin(pw)
      } else {
        setErr('Wrong password')
      }
    } catch {
      setErr('Could not connect to API server')
    }
    setLoading(false)
  }

  return (
    <div className={styles.loginWrap}>
      <form className={styles.loginForm} onSubmit={handleSubmit}>
        <h1 className={styles.loginTitle}>Admin</h1>
        <p className={styles.loginSub}>Tami Titheridge — Site Editor</p>
        <input
          className={styles.loginInput}
          type="password"
          placeholder="Password"
          value={pw}
          onChange={e => setPw(e.target.value)}
          autoFocus
        />
        {err && <p className={styles.err}>{err}</p>}
        <button className={styles.loginBtn} type="submit" disabled={loading}>
          {loading ? 'Checking…' : 'Sign In'}
        </button>
      </form>
    </div>
  )
}

// ── Field ─────────────────────────────────────────────────────────────────────

function Field({ label, hint, children }) {
  return (
    <div className={styles.field}>
      <label className={styles.label}>{label}</label>
      {hint && <p className={styles.hint}>{hint}</p>}
      {children}
    </div>
  )
}

// ── Hero Editor ───────────────────────────────────────────────────────────────

function HeroEditor({ onSave, onUploadPhoto, saving }) {
  const { hero } = useData()
  const [data, setData] = useState(hero)
  const [preview, setPreview] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [dirty, setDirty] = useState(false)
  useEffect(() => { setData(hero); setDirty(false) }, [hero])

  const u = key => e => { setData(prev => ({ ...prev, [key]: e.target.value })); setDirty(true) }

  function handleFileChange(e) {
    const file = e.target.files[0]
    if (!file) return
    setPreview({ file, localUrl: URL.createObjectURL(file) })
  }

  async function handlePhotoUpload() {
    if (!preview) return
    setUploading(true)
    const url = await onUploadPhoto(preview.file, data)
    if (url) {
      const updated = { ...data, photoUrl: url }
      setData(updated)
      setPreview(null)
    }
    setUploading(false)
  }

  const currentPhoto = preview?.localUrl || data.photoUrl || null

  return (
    <div className={styles.editor}>
      <SaveBar label="Hero" onSave={() => onSave('hero', data)} saving={saving} dirty={dirty} />
      <h2 className={styles.editorTitle}>Hero Section</h2>

      <div className={styles.photoUpload}>
        <div className={styles.photoPreviewWrap}>
          {currentPhoto
            ? <img src={currentPhoto} alt="Preview" className={styles.photoPreview} />
            : <div className={styles.photoPlaceholder}>Current photo<br />(default asset)</div>
          }
        </div>
        <div className={styles.photoControls}>
          <Field label="Profile photo">
            <input type="file" accept="image/*" className={styles.fileInput} onChange={handleFileChange} />
          </Field>
          {preview && (
            <button className={styles.uploadBtn} onClick={handlePhotoUpload} disabled={uploading}>
              {uploading ? 'Uploading…' : 'Upload Photo'}
            </button>
          )}
          {data.photoUrl && !preview && (
            <button className={styles.removeBtn} onClick={() => {
              const updated = { ...data, photoUrl: null }
              setData(updated)
              onSave('hero', updated)
            }}>
              Remove uploaded photo
            </button>
          )}
        </div>
      </div>

      <Field label="Greeting" hint="Use newline for a line break">
        <textarea className={styles.textarea} rows={2} value={data.greeting} onChange={u('greeting')} />
      </Field>
      <Field label="Title — text before underlined phrase">
        <input className={styles.input} value={data.titlePre} onChange={u('titlePre')} />
      </Field>
      <Field label="Title — first underlined phrase" hint="Newline becomes a visual line break">
        <textarea className={styles.textarea} rows={2} value={data.underline1} onChange={u('underline1')} />
      </Field>
      <Field label="Title — second underlined phrase">
        <input className={styles.input} value={data.underline2} onChange={u('underline2')} />
      </Field>
      <Field label="Subtitle paragraph">
        <textarea className={styles.textarea} rows={3} value={data.sub} onChange={u('sub')} />
      </Field>
      <button className={styles.saveBtn} onClick={() => onSave('hero', data)} disabled={saving}>
        {saving ? 'Saving…' : 'Save Hero'}
      </button>
    </div>
  )
}

// ── Work Editor ───────────────────────────────────────────────────────────────

const emptySection = () => ({ heading: '', body: [], bullets: [], platformNote: null, platforms: null })
const emptyJob = () => ({ company: '', url: '', roles: [], sections: [emptySection()] })

function SectionEditor({ sec, onChange, onRemove }) {
  return (
    <div className={styles.section}>
      <div className={styles.sectionHead}>
        <span className={styles.sectionLabel}>Section</span>
        <button className={styles.removeBtn} onClick={onRemove}>Remove</button>
      </div>
      <Field label="Heading">
        <input className={styles.input} value={sec.heading} onChange={e => onChange('heading', e.target.value)} />
      </Field>
      <Field label="Body paragraphs" hint="One paragraph per line">
        <textarea className={styles.textarea} rows={4} value={arrToStr(sec.body)} onChange={e => onChange('body', strToArr(e.target.value))} />
      </Field>
      <Field label="Bullet points" hint="One bullet per line">
        <textarea className={styles.textarea} rows={4} value={arrToStr(sec.bullets)} onChange={e => onChange('bullets', strToArr(e.target.value))} />
      </Field>
      <Field label="Platform note (optional)">
        <input className={styles.input} value={sec.platformNote || ''} onChange={e => onChange('platformNote', e.target.value || null)} />
      </Field>
      <Field label="Platforms (optional)">
        <input className={styles.input} value={sec.platforms || ''} onChange={e => onChange('platforms', e.target.value || null)} />
      </Field>
    </div>
  )
}

function JobEditor({ job, onChange, onRemove }) {
  function updateSection(sIdx, key, val) {
    const sections = job.sections.map((s, i) => i === sIdx ? { ...s, [key]: val } : s)
    onChange('sections', sections)
  }

  function addSection() {
    onChange('sections', [...job.sections, emptySection()])
  }

  function removeSection(sIdx) {
    if (!confirm('Remove this section?')) return
    onChange('sections', job.sections.filter((_, i) => i !== sIdx))
  }

  return (
    <div className={styles.cardBody}>
      <Field label="Company name">
        <input className={styles.input} value={job.company} onChange={e => onChange('company', e.target.value)} />
      </Field>
      <Field label="Website URL (optional)">
        <input className={styles.input} value={job.url || ''} onChange={e => onChange('url', e.target.value || null)} />
      </Field>
      <Field label="Roles" hint="One role per line">
        <textarea className={styles.textarea} rows={2} value={arrToStr(job.roles)} onChange={e => onChange('roles', strToArr(e.target.value))} />
      </Field>
      <p className={styles.subLabel}>Sections</p>
      {job.sections.map((sec, sIdx) => (
        <SectionEditor
          key={sIdx}
          sec={sec}
          onChange={(key, val) => updateSection(sIdx, key, val)}
          onRemove={() => removeSection(sIdx)}
        />
      ))}
      <button className={styles.addBtn} onClick={addSection}>+ Add Section</button>
      <button className={styles.dangerBtn} onClick={onRemove}>Remove this Job</button>
    </div>
  )
}

function WorkEditor({ onSave, saving }) {
  const { work } = useData()
  const [data, setData] = useState(work)
  const [expanded, setExpanded] = useState(0)
  const [dirty, setDirty] = useState(false)
  useEffect(() => { setData(work); setDirty(false) }, [work])

  function updateJob(idx, key, val) {
    setData(prev => prev.map((j, i) => i === idx ? { ...j, [key]: val } : j))
    setDirty(true)
  }

  function addJob() {
    setData(prev => [...prev, emptyJob()])
    setExpanded(data.length)
    setDirty(true)
  }

  function removeJob(idx) {
    if (!confirm(`Remove "${data[idx].company || 'this job'}"?`)) return
    setData(prev => prev.filter((_, i) => i !== idx))
    setExpanded(0)
    setDirty(true)
  }

  return (
    <div className={styles.editor}>
      <SaveBar label="Work" onSave={() => onSave('work', data)} saving={saving} dirty={dirty} />
      <h2 className={styles.editorTitle}>Work Experience</h2>
      {data.map((job, idx) => (
        <div key={idx} className={styles.card}>
          <div className={styles.cardHeader} onClick={() => setExpanded(expanded === idx ? -1 : idx)}>
            <span>{job.company || '(untitled job)'}</span>
            <span className={styles.chevron}>{expanded === idx ? '▲' : '▼'}</span>
          </div>
          {expanded === idx && (
            <JobEditor
              job={job}
              onChange={(key, val) => updateJob(idx, key, val)}
              onRemove={() => removeJob(idx)}
            />
          )}
        </div>
      ))}
      <button className={styles.addBtn} onClick={addJob}>+ Add Job</button>
      <button className={styles.saveBtn} onClick={() => onSave('work', data)} disabled={saving}>
        {saving ? 'Saving…' : 'Save Work'}
      </button>
    </div>
  )
}

// ── Testimonials Editor ───────────────────────────────────────────────────────

const emptyTestimonial = () => ({ name: '', title: '', company: '', text: [] })

function TestimonialsEditor({ onSave, saving }) {
  const { testimonials } = useData()
  const [data, setData] = useState(testimonials)
  const [dirty, setDirty] = useState(false)
  useEffect(() => { setData(testimonials); setDirty(false) }, [testimonials])

  function update(idx, key, val) {
    setData(prev => prev.map((t, i) => i === idx ? { ...t, [key]: val } : t))
    setDirty(true)
  }

  function remove(idx) {
    if (!confirm(`Remove testimonial from "${data[idx].name || 'this person'}"?`)) return
    setData(prev => prev.filter((_, i) => i !== idx))
    setDirty(true)
  }

  return (
    <div className={styles.editor}>
      <SaveBar label="Testimonials" onSave={() => onSave('testimonials', data)} saving={saving} dirty={dirty} />
      <h2 className={styles.editorTitle}>Testimonials</h2>
      {data.map((t, idx) => (
        <div key={idx} className={styles.card}>
          <div className={styles.cardBody}>
            <div className={styles.inlineRow}>
              <Field label="Name">
                <input className={styles.input} value={t.name} onChange={e => update(idx, 'name', e.target.value)} />
              </Field>
              <Field label="Job Title">
                <input className={styles.input} value={t.title} onChange={e => update(idx, 'title', e.target.value)} />
              </Field>
              <Field label="Company">
                <input className={styles.input} value={t.company} onChange={e => update(idx, 'company', e.target.value)} />
              </Field>
            </div>
            <Field label="Testimonial text" hint="Separate paragraphs with a blank line">
              <textarea className={styles.textarea} rows={5} value={parasToStr(t.text)} onChange={e => update(idx, 'text', strToParas(e.target.value))} />
            </Field>
            <button className={styles.dangerBtn} onClick={() => remove(idx)}>Remove</button>
          </div>
        </div>
      ))}
      <button className={styles.addBtn} onClick={() => setData(prev => [...prev, emptyTestimonial()])}>
        + Add Testimonial
      </button>
      <button className={styles.saveBtn} onClick={() => onSave('testimonials', data)} disabled={saving}>
        {saving ? 'Saving…' : 'Save Testimonials'}
      </button>
    </div>
  )
}

// ── Platforms Editor ──────────────────────────────────────────────────────────

function PlatformsEditor({ onSave, saving }) {
  const { platforms } = useData()
  const [data, setData] = useState(platforms)
  const [dirty, setDirty] = useState(false)
  useEffect(() => { setData(platforms); setDirty(false) }, [platforms])

  function update(idx, key, val) {
    setData(prev => prev.map((p, i) => i === idx ? { ...p, [key]: val } : p))
    setDirty(true)
  }

  function remove(idx) {
    if (!confirm('Remove this row?')) return
    setData(prev => prev.filter((_, i) => i !== idx))
    setDirty(true)
  }

  return (
    <div className={styles.editor}>
      <SaveBar label="Platforms" onSave={() => onSave('platforms', data)} saving={saving} dirty={dirty} />
      <h2 className={styles.editorTitle}>Platforms</h2>
      {data.map((p, idx) => (
        <div key={idx} className={styles.card}>
          <div className={`${styles.cardBody} ${styles.platformRow}`}>
            <Field label="Category">
              <input className={styles.input} value={p.category} onChange={e => update(idx, 'category', e.target.value)} />
            </Field>
            <Field label="Tools (comma-separated)">
              <input className={styles.input} value={p.tools} onChange={e => update(idx, 'tools', e.target.value)} />
            </Field>
            <button className={styles.removeBtn} style={{ alignSelf: 'flex-end', marginBottom: '2px' }} onClick={() => remove(idx)}>
              Remove
            </button>
          </div>
        </div>
      ))}
      <button className={styles.addBtn} onClick={() => setData(prev => [...prev, { category: '', tools: '' }])}>
        + Add Row
      </button>
      <button className={styles.saveBtn} onClick={() => onSave('platforms', data)} disabled={saving}>
        {saving ? 'Saving…' : 'Save Platforms'}
      </button>
    </div>
  )
}

// ── Posts Editor ──────────────────────────────────────────────────────────────

const emptyPost = () => ({
  slug: '',
  title: '',
  date: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
  categories: [],
  excerpt: '',
  content: '',
})

function PostsEditor({ onSave, saving }) {
  const { posts } = useData()
  const [data, setData] = useState(posts)
  const [expanded, setExpanded] = useState(null)
  const [dirty, setDirty] = useState(false)
  useEffect(() => { setData(posts); setDirty(false) }, [posts])

  function update(idx, key, val) {
    setData(prev => prev.map((p, i) => i === idx ? { ...p, [key]: val } : p))
    setDirty(true)
  }

  function addPost() {
    setData(prev => [...prev, emptyPost()])
    setExpanded(data.length)
    setDirty(true)
  }

  function removePost(idx) {
    if (!confirm(`Remove "${data[idx].title || 'this post'}"?`)) return
    setData(prev => prev.filter((_, i) => i !== idx))
    setExpanded(null)
    setDirty(true)
  }

  return (
    <div className={styles.editor}>
      <SaveBar label="Posts" onSave={() => onSave('posts', data)} saving={saving} dirty={dirty} />
      <h2 className={styles.editorTitle}>Blog Posts</h2>
      {data.map((post, idx) => (
        <div key={idx} className={styles.card}>
          <div className={styles.cardHeader} onClick={() => setExpanded(expanded === idx ? null : idx)}>
            <span>{post.title || '(untitled post)'}</span>
            <span className={styles.chevron}>{expanded === idx ? '▲' : '▼'}</span>
          </div>
          {expanded === idx && (
            <div className={styles.cardBody}>
              <Field label="Slug" hint="Used in the URL — changing it will break existing links">
                <input className={styles.input} value={post.slug} onChange={e => update(idx, 'slug', e.target.value)} />
              </Field>
              <Field label="Title">
                <input className={styles.input} value={post.title} onChange={e => update(idx, 'title', e.target.value)} />
              </Field>
              <Field label="Date">
                <input className={styles.input} value={post.date} onChange={e => update(idx, 'date', e.target.value)} />
              </Field>
              <Field label="Categories" hint="Comma-separated, e.g. Customer Experience, Experience Design">
                <input
                  className={styles.input}
                  value={(post.categories || []).join(', ')}
                  onChange={e => update(idx, 'categories', e.target.value.split(',').map(s => s.trim()).filter(Boolean))}
                />
              </Field>
              <Field label="Excerpt">
                <textarea className={styles.textarea} rows={3} value={post.excerpt} onChange={e => update(idx, 'excerpt', e.target.value)} />
              </Field>
              <Field label="Content" hint="Use **text** for bold/headings, blank lines between paragraphs, - item for bullet lists">
                <textarea className={styles.textarea} rows={14} value={post.content} onChange={e => update(idx, 'content', e.target.value)} />
              </Field>
              <button className={styles.dangerBtn} onClick={() => removePost(idx)}>Remove Post</button>
            </div>
          )}
        </div>
      ))}
      <button className={styles.addBtn} onClick={addPost}>+ Add Post</button>
      <button className={styles.saveBtn} onClick={() => onSave('posts', data)} disabled={saving}>
        {saving ? 'Saving…' : 'Save Posts'}
      </button>
    </div>
  )
}

// ── Security Editor ───────────────────────────────────────────────────────────

function SecurityEditor({ password, onPasswordChanged, showToast }) {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    if (next.length < 8) { showToast('New password must be at least 8 characters', false); return }
    if (next !== confirm) { showToast('Passwords do not match', false); return }
    if (current !== password) { showToast('Current password is incorrect', false); return }
    setSaving(true)
    try {
      const res = await fetch('/api/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Admin-Password': password },
        body: JSON.stringify({ newPassword: next }),
      })
      if (res.ok) {
        onPasswordChanged(next)
        setCurrent(''); setNext(''); setConfirm('')
        showToast('Password changed successfully')
      } else {
        const body = await res.json()
        showToast(body.error || 'Failed to change password', false)
      }
    } catch {
      showToast('Could not connect to API server', false)
    }
    setSaving(false)
  }

  return (
    <div className={styles.editor}>
      <h2 className={styles.editorTitle}>Security</h2>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem', maxWidth: '420px' }}>
        <Field label="Current password">
          <input className={styles.input} type="password" value={current} onChange={e => setCurrent(e.target.value)} autoComplete="current-password" />
        </Field>
        <Field label="New password" hint="At least 8 characters">
          <input className={styles.input} type="password" value={next} onChange={e => setNext(e.target.value)} autoComplete="new-password" />
        </Field>
        <Field label="Confirm new password">
          <input className={styles.input} type="password" value={confirm} onChange={e => setConfirm(e.target.value)} autoComplete="new-password" />
        </Field>
        <button className={styles.saveBtn} type="submit" disabled={saving || !current || !next || !confirm}>
          {saving ? 'Saving…' : 'Change Password'}
        </button>
      </form>
    </div>
  )
}

// ── Main Admin ────────────────────────────────────────────────────────────────

const TABS = [
  { key: 'hero', label: 'Hero' },
  { key: 'work', label: 'Work' },
  { key: 'testimonials', label: 'Testimonials' },
  { key: 'platforms', label: 'Platforms' },
  { key: 'posts', label: 'Blog Posts' },
  { key: 'security', label: 'Security' },
]

export default function Admin() {
  const [password, setPassword] = useState(() => sessionStorage.getItem('admin_pw') || '')
  const [authed, setAuthed] = useState(false)
  const [activeTab, setActiveTab] = useState('hero')
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState(null)

  const { setHero, setWork, setTestimonials, setPlatforms, setPosts } = useData()
  const setters = { hero: setHero, work: setWork, testimonials: setTestimonials, platforms: setPlatforms, posts: setPosts }

  useEffect(() => {
    const pw = sessionStorage.getItem('admin_pw')
    if (!pw) return
    fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: pw }),
    }).then(r => {
      if (r.ok) { setPassword(pw); setAuthed(true) }
      else sessionStorage.removeItem('admin_pw')
    }).catch(() => {})
  }, [])

  function showToast(msg, ok = true) {
    setToast({ msg, ok })
    setTimeout(() => setToast(null), 3000)
  }

  function handleLogin(pw) {
    sessionStorage.setItem('admin_pw', pw)
    setPassword(pw)
    setAuthed(true)
  }

  function handlePasswordChanged(newPw) {
    sessionStorage.setItem('admin_pw', newPw)
    setPassword(newPw)
  }

  function handleLogout() {
    sessionStorage.removeItem('admin_pw')
    setAuthed(false)
    setPassword('')
  }

  async function handlePhotoUpload(file, currentHeroData) {
    return new Promise(resolve => {
      const reader = new FileReader()
      reader.onload = async e => {
        const base64 = e.target.result.split(',')[1]
        try {
          const res = await fetch('/api/photo', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-Admin-Password': password },
            body: JSON.stringify({ data: base64, mimeType: file.type }),
          })
          if (res.ok) {
            const { url } = await res.json()
            // auto-save hero with new photoUrl
            await handleSave('hero', { ...currentHeroData, photoUrl: url })
            resolve(url)
          } else {
            showToast('Photo upload failed', false)
            resolve(null)
          }
        } catch {
          showToast('Photo upload failed', false)
          resolve(null)
        }
      }
      reader.readAsDataURL(file)
    })
  }

  async function handleSave(section, data) {
    setSaving(true)
    try {
      const res = await fetch(`/api/save/${section}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'X-Admin-Password': password },
        body: JSON.stringify(data),
      })
      if (res.ok) {
        setters[section](data)
        showToast('Saved successfully')
      } else {
        showToast('Save failed', false)
      }
    } catch {
      showToast('Save failed. Open this page in a new tab to sign in again, then save here.', false)
    }
    setSaving(false)
  }

  if (!authed) return <LoginForm onLogin={handleLogin} />

  return (
    <div className={styles.admin}>
      {toast && (
        <div className={`${styles.toast} ${toast.ok ? styles.toastOk : styles.toastErr}`}>
          {toast.msg}
        </div>
      )}

      <div className={styles.adminHeader}>
        <span className={styles.adminBrand}>Admin Panel</span>
        <button className={styles.logoutBtn} onClick={handleLogout}>Logout</button>
      </div>

      <div className={styles.adminLayout}>
        <nav className={styles.sidebar}>
          {TABS.map(t => (
            <button
              key={t.key}
              className={`${styles.sidebarItem} ${activeTab === t.key ? styles.sidebarActive : ''}`}
              onClick={() => setActiveTab(t.key)}
            >
              {t.label}
            </button>
          ))}
        </nav>

        <div className={styles.content}>
          {activeTab === 'hero' && <HeroEditor onSave={handleSave} onUploadPhoto={handlePhotoUpload} saving={saving} />}
          {activeTab === 'work' && <WorkEditor onSave={handleSave} saving={saving} />}
          {activeTab === 'testimonials' && <TestimonialsEditor onSave={handleSave} saving={saving} />}
          {activeTab === 'platforms' && <PlatformsEditor onSave={handleSave} saving={saving} />}
          {activeTab === 'posts' && <PostsEditor onSave={handleSave} saving={saving} />}
          {activeTab === 'security' && <SecurityEditor password={password} onPasswordChanged={handlePasswordChanged} showToast={showToast} />}
        </div>
      </div>
    </div>
  )
}

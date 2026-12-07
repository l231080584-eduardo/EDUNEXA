import { useEffect, useState } from 'react'
import { Lock, Shield, X } from 'lucide-react'
import { ADMIN_TOKEN_KEY, getAdminEstudiantes, getApiError, loginVinculacion } from '../lib/api'

export default function AdminPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [adminToken, setAdminToken] = useState(() => {
    try { return sessionStorage.getItem(ADMIN_TOKEN_KEY) || '' } catch { return '' }
  })
  const [students, setStudents] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function loadStudents(token) {
    setLoading(true)
    setError('')
    try {
      const rows = await getAdminEstudiantes(token)
      setStudents(Array.isArray(rows) ? rows : [])
    } catch (err) {
      if (err?.response?.status === 401) {
        setAdminToken('')
        setStudents(null)
        try { sessionStorage.removeItem(ADMIN_TOKEN_KEY) } catch { /* Best-effort cleanup. */ }
        setError('La sesión terminó o no tiene permiso. Inicia sesión de nuevo.')
      } else if (err?.response?.status === 429) {
        setError('Se limitaron los intentos. Espera un momento antes de volver a entrar.')
      } else {
        setError(getApiError(err) || 'No se pudo cargar la lista.')
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (adminToken) loadStudents(adminToken)
  }, [])

  async function signIn(event) {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      const session = await loginVinculacion({ email: email.trim(), password })
      if (!session?.token) throw new Error('La API no devolvió una sesión válida.')
      sessionStorage.setItem(ADMIN_TOKEN_KEY, session.token)
      setAdminToken(session.token)
      setPassword('')
      await loadStudents(session.token)
    } catch (err) {
      if (err?.response?.status === 401) setError('Correo o contraseña incorrectos.')
      else if (err?.response?.status === 429) setError('Demasiados intentos. Espera antes de volver a probar.')
      else if (err?.response?.status === 503) setError('El acceso todavía no está configurado en el servidor.')
      else setError(getApiError(err) || err.message || 'No se pudo iniciar sesión.')
    } finally {
      setLoading(false)
    }
  }

  function logout() {
    setAdminToken('')
    setStudents(null)
    setEmail('')
    setPassword('')
    setError('')
    try { sessionStorage.removeItem(ADMIN_TOKEN_KEY) } catch { /* Best-effort cleanup. */ }
  }

  if (students === null) {
    return <div className="auth-page-wrapper">
      <section className="auth-card cyber-dialog" role="main" aria-labelledby="contact-viewer-title">
        <div className="dialog-top"><span className="dialog-icon"><Shield aria-hidden="true" /></span></div>
        <p className="eyebrow">VINCULACIÓN · ACCESO RESTRINGIDO</p>
        <h2 id="contact-viewer-title"><Lock size={21} /> Consulta de aspirantes</h2>
        <p className="muted-copy">Acceso para personal autorizado. Solo aparecen estudiantes interesados en TecNM Iztapalapa 1 que aceptaron recibir contacto.</p>
        {adminToken && loading ? <p role="status">Comprobando la sesión…</p> : <form onSubmit={signIn}>
          <label htmlFor="contact-viewer-email">Correo autorizado</label>
          <input id="contact-viewer-email" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required />
          <label htmlFor="contact-viewer-password">Contraseña</label>
          <input id="contact-viewer-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
          {error && <p className="memory-card-error" role="alert">{error}</p>}
          <button className="primary-button full-button" type="submit" disabled={loading}>{loading ? 'Verificando…' : 'Entrar'}</button>
        </form>}
      </section>
    </div>
  }

  return <div className="admin-page-wrapper">
    <section className="admin-card cyber-dialog" role="main" aria-labelledby="contact-list-title">
      <div className="dialog-top">
        <span className="dialog-icon"><Shield aria-hidden="true" /></span>
        <button type="button" className="close-button" aria-label="Cerrar sesión" onClick={logout}><X aria-hidden="true" /></button>
      </div>
      <p className="eyebrow">MÓDULO DE VINCULACIÓN · TECNM IZTAPALAPA 1</p>
      <h2 id="contact-list-title">Aspirantes que aceptaron contacto</h2>
      <p className="muted-copy">Sesión: {email || 'personal autorizado'}. {students.length} registro(s). La lista incluye solo correo, celular e interés declarado; no muestra nombres ni respuestas vocacionales.</p>
      <div className="admin-table-scroll">
        <table className="admin-table">
          <thead><tr><th>Correo electrónico</th><th>Celular</th><th>Interés en TecNM Iztapalapa 1</th></tr></thead>
          <tbody>
            {students.map((student, index) => <tr key={`${student.email}-${index}`}>
              <td><a href={`mailto:${encodeURIComponent(student.email || '')}`}>{student.email || '—'}</a></td>
              <td>{student.whatsapp ? <a href={`tel:${encodeURIComponent(student.whatsapp)}`}>{student.whatsapp}</a> : '—'}</td>
              <td>{student.interesTecnm ? 'Sí' : '—'}</td>
            </tr>)}
            {students.length === 0 && <tr><td colSpan={3} style={{ textAlign: 'center', padding: 24 }}>Aún no hay aspirantes con interés y autorización de contacto.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  </div>
}

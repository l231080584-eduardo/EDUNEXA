import axios from 'axios'

export const AUTH_TOKEN_KEY = 'edunexa-access-token'
export const ADMIN_TOKEN_KEY = 'edunexa-vinculacion-token'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  timeout: 12000,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  try {
    const token = sessionStorage.getItem(AUTH_TOKEN_KEY)
    if (token && !config.headers.Authorization) config.headers.Authorization = `Bearer ${token}`
  } catch { /* Session storage may be unavailable in restricted browsers. */ }
  return config
})

api.interceptors.response.use((response) => response, (error) => {
  const requestAuthorization = error.config?.headers?.get?.('Authorization') || error.config?.headers?.Authorization
  let isCurrentSession = false
  try {
    const activeToken = sessionStorage.getItem(AUTH_TOKEN_KEY)
    isCurrentSession = Boolean(activeToken && requestAuthorization === `Bearer ${activeToken}`)
  } catch { /* Session storage may be unavailable in restricted browsers. */ }
  if (error.response?.status === 401 && isCurrentSession && !error.config?.url?.startsWith('/admin/')) {
    try { sessionStorage.removeItem(AUTH_TOKEN_KEY) } catch { /* Best-effort cleanup. */ }
    window.dispatchEvent(new Event('edunexa:session-expired'))
  }
  return Promise.reject(error)
})

function unwrap(response) {
  return response.data?.ok === true ? response.data.data : response.data
}

export async function evaluateTest(payload) {
  return unwrap(await api.post('/test/evaluate', payload))
}

export async function evaluateArcadeNoni(payload, nickname = 'Aspirante') {
  return unwrap(await api.post(`/test/arcade/evaluate?nickname=${encodeURIComponent(nickname)}`, payload))
}

export async function registerUser(payload) {
  return unwrap(await api.post('/usuarios/registro', payload))
}

export async function loginUser(payload) {
  return unwrap(await api.post('/usuarios/login', payload))
}

export async function getCompatibleUniversities() {
  return unwrap(await api.get('/evaluaciones/compatibilidad'))
}

export async function getRegionalSchoolsStatus() {
  return unwrap(await api.get('/universidades/catalogo/estado'))
}

export async function getCareerCatalog() {
  return unwrap(await api.get('/evaluaciones/carreras'))
}

export async function loginVinculacion(credentials) {
  return unwrap(await api.post('/admin/login', credentials))
}

export async function getAdminEstudiantes(adminToken) {
  return unwrap(await api.get('/admin/estudiantes', {
    headers: { Authorization: `Bearer ${adminToken}` },
  }))
}

export function getApiError(error) {
  if (error.code === 'ECONNABORTED') {
    return 'La conexión tardó demasiado. Inténtalo de nuevo.'
  }
  if (!error.response) {
    // Do not label client-side errors (for example a missing session token)
    // as network failures. Axios uses "Network Error" for actual no-response
    // failures, while ordinary Error instances carry a useful message.
    if (error.message && error.message !== 'Network Error' && error.code !== 'ERR_NETWORK') {
      return error.message
    }
    return 'No fue posible conectar con la API de EDUNEXA. Comprueba que el backend esté activo y que la dirección de la API sea accesible.'
  }

  const responseData = error.response.data || {}
  const apiMessage = responseData.error?.mensaje
    || responseData.error?.message
    || responseData.detail
    || responseData.message
    || responseData.mensaje
  const details = Array.isArray(responseData.error?.detalles) ? responseData.error.detalles.filter(Boolean) : []
  const status = error.response.status

  if ((status === 400 || status === 409) && /ya est[aá] registrado|cuenta ya existe|email ya existe/i.test(apiMessage || '')) {
    return 'Ese correo ya tiene una cuenta. Cambia a “Iniciar sesión” para continuar.'
  }
  if (status === 400 && details.length) return `${apiMessage || 'Revisa estos campos'}: ${details.join(' · ')}`
  if (status === 404 || status >= 500) {
    return apiMessage && apiMessage !== 'Ocurrió un error interno'
      ? `La API no pudo completar la solicitud: ${apiMessage}`
      : 'El servidor no pudo completar la solicitud. Comprueba que la API y la base de datos estén disponibles.'
  }
  return apiMessage || 'Ocurrió un error al comunicarse con EDUNEXA.'
}

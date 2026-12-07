import { useEffect, useMemo, useRef, useState } from 'react'
import { Award, CheckCircle, ExternalLink, GraduationCap, MapPin, Navigation, RotateCcw, Sparkles, LocateFixed } from 'lucide-react'
import { getCompatibleUniversities, getRegionalSchoolsStatus } from '../lib/api'
import { GEM_CATEGORIES, rankUniversitiesByProximity } from '../data/careers'
import offlineUniversities from '../data/universitiesFallback.json'
import tecmnCatalog from '../data/tecnmCatalog.json'
import { playClick } from '../lib/audio'
import { HERO_CLASSES } from './CharacterSelect'

const IZTAPALAPA_REFERENCE = offlineUniversities.find((university) => university.esTecnmIztapalapa1)
const REGIONAL_TECH_CAMPUSES = tecmnCatalog.campus
  .filter((campus) => Boolean(campus.nombre && campus.ubicacion && campus.fuente && Array.isArray(campus.carreras)))
  .map((campus) => {
    const normalizedName = normalizeText(campus.nombre)
    const esTecnm = normalizedName.startsWith('instituto tecnologico')
    const iztapalapa = normalizedName === 'instituto tecnologico de iztapalapa'
    return {
      ...(iztapalapa ? IZTAPALAPA_REFERENCE : {}),
      id: iztapalapa ? IZTAPALAPA_REFERENCE?.id || 'tecnm-iztapalapa-1' : `${esTecnm ? 'tecnm' : 'tes'}-${normalizedName.replace(/ /g, '-')}`,
      nombre: iztapalapa ? IZTAPALAPA_REFERENCE?.nombre || campus.nombre : campus.nombre,
      tipo: esTecnm ? 'Instituto Tecnológico · TecNM' : 'Tecnológico de Estudios Superiores · Estado de México',
      sistema: esTecnm ? 'TecNM' : 'TES Edomex',
      direccion: iztapalapa ? IZTAPALAPA_REFERENCE?.direccion || campus.ubicacion : campus.ubicacion,
      latitud: iztapalapa ? IZTAPALAPA_REFERENCE?.latitud : undefined,
      longitud: iztapalapa ? IZTAPALAPA_REFERENCE?.longitud : undefined,
      esTecnmIztapalapa1: iztapalapa,
      sitioWeb: campus.fuente,
      carreras: campus.carreras,
      localFallback: true,
    }
  })
const REGIONAL_CAMPUS_NAMES = new Set(REGIONAL_TECH_CAMPUSES.map((campus) => normalizeText(campus.nombre)))
REGIONAL_CAMPUS_NAMES.add('tecnm plantel iztapalapa 1')
const TECNM_LOCATION = REGIONAL_TECH_CAMPUSES.find((university) => university.esTecnmIztapalapa1)
const IZTAPALAPA_ORIGIN = { latitud: 19.3562, longitud: -99.0141 }
const PRECISE_LOCATION_OPTIONS = { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
const FALLBACK_LOCATION_OPTIONS = { enableHighAccuracy: false, timeout: 20000, maximumAge: 0 }
const AREA_LABELS = Object.fromEntries(Object.entries(GEM_CATEGORIES).map(([key, value]) => [key, value.label]))
const FAMILY_API_ALIASES = { tech: ['tech'], industry: ['engineering'], construction: ['design'], energy: ['engineering'], business: ['business', 'law', 'humanities'], life: ['social'] }
const NATIONAL_MULTI_AREA = [
  { pattern: /universidad nacional autonoma de mexico|\bunam\b/, categories: ['tech', 'industry', 'construction', 'energy', 'business', 'life'] },
  { pattern: /instituto politecnico nacional|\bipn\b/, categories: ['tech', 'industry', 'energy', 'business', 'life'] },
  { pattern: /universidad autonoma metropolitana|\buam\b/, categories: ['tech', 'industry', 'construction', 'energy', 'business', 'life'] },
  { pattern: /universidad autonoma del estado de mexico|\buaemex\b|universidad de guadalajara|\bbuap\b|universidad autonoma de nuevo leon/, categories: ['tech', 'industry', 'construction', 'energy', 'business', 'life'] },
]
function hasCoordinates(place) {
  return place?.latitud !== null && place?.latitud !== undefined && place?.longitud !== null && place?.longitud !== undefined && Number.isFinite(Number(place.latitud)) && Number.isFinite(Number(place.longitud)) && Math.abs(Number(place.latitud)) <= 90 && Math.abs(Number(place.longitud)) <= 180
}

function distanceKm(origin, destination) {
  if (!hasCoordinates(origin) || !hasCoordinates(destination)) return Infinity
  const radians = (degrees) => degrees * Math.PI / 180
  const dLat = radians(Number(destination.latitud) - Number(origin.latitud))
  const dLng = radians(Number(destination.longitud) - Number(origin.longitud))
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(radians(Number(origin.latitud))) * Math.cos(radians(Number(destination.latitud))) * Math.sin(dLng / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function normalizeText(value) { return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es-MX').replace(/[^a-z0-9]+/g, ' ').trim() }

function isLocalTechCampus(university) {
  if (!university || typeof university !== 'object') return false
  const name = normalizeText(university.nombre || university.name || university.id)
  const address = normalizeText(university.direccion || university.address || '')
  const localAddress = /(?:^|[,—-])\s*(?:ciudad de mexico|distrito federal|cdmx|estado de mexico|edomex|mexico)$/.test(address)
  return REGIONAL_CAMPUS_NAMES.has(name) || localAddress
}

function universityOffersSuggestedCareer(university, careers) {
  if (university.localFallback && careers.length === 0) return true
  const programs = Array.isArray(university.carreras) ? university.carreras : []
  const programMatch = programs.some((program) => careers.some((career) => {
    const normalizedProgram = normalizeText(program); const normalizedCareer = normalizeText(career.name)
    if (normalizedCareer && (normalizedProgram.includes(normalizedCareer) || normalizedCareer.includes(normalizedProgram))) return true
    const tokens = normalizedCareer.split(' ').filter((token) => token.length > 4 && !['ingenieria', 'licenciatura', 'carrera', 'tecnologias'].includes(token))
    return tokens.length > 0 && tokens.filter((token) => normalizedProgram.includes(token)).length >= Math.min(2, tokens.length)
  }))
  if (programMatch) return true
  const identity = normalizeText(`${university.nombre || university.name} ${university.tipo || ''}`)
  const broadCategories = university.categoriasCompatibles || NATIONAL_MULTI_AREA.find((entry) => entry.pattern.test(identity))?.categories || []
  return careers.some((career) => broadCategories.includes(career.category) || FAMILY_API_ALIASES[career.category]?.some((category) => broadCategories.includes(category)))
}

function programArea(program) {
  const name = normalizeText(program)
  if (/bioquim|biomed|biolog|biotecn|salud|medic/.test(name)) return 'life'
  if (/renovable|electr|energia|ambiental|semiconductor/.test(name)) return 'energy'
  if (/civil|arquitect|diseno industrial|construccion/.test(name)) return 'construction'
  if (/quimic|mecanic|industrial|electromec|automotr|ferrovi|robot|mecatron|manufactur|materiales/.test(name)) return 'industry'
  if (/gestion|negocio|finanz|contadur|administr|mercado|comercio|logistic|turismo/.test(name)) return 'business'
  if (/sistemas|software|informat|tecnolog|datos|inteligencia artificial|ciberseguridad|comput|aplicaciones|animacion/.test(name)) return 'tech'
  return null
}

function matchingPrograms(university, careers) {
  const programs = Array.isArray(university.carreras) ? university.carreras : []
  const areas = new Set(careers.map((career) => career.category).filter(Boolean))
  const related = programs.filter((program) => areas.has(programArea(program)))
  if (related.length) return { labels: related.slice(0, 4), kind: 'related' }
  return { labels: programs.slice(0, 4), kind: 'offer' }
}

function careerMatchPriority(university, careers) {
  const programs = (university.carreras || []).map(normalizeText).filter(Boolean)
  const exactMatches = programs.reduce((score, program) => score + careers.filter((career) => {
    const name = normalizeText(career.name)
    return name && (program.includes(name) || name.includes(program))
  }).length, 0)
  const compatibleCategories = new Set(careers.map((career) => career.category))
  const categoryMatches = [...compatibleCategories].filter((category) => {
    const aliases = FAMILY_API_ALIASES[category] || [category]
    return programs.some((program) => aliases.some((alias) => program.includes(normalizeText(alias))))
  }).length
  return exactMatches * 100 + categoryMatches * 10 + matchingPrograms(university, careers).labels.length
}

function mergeUniversityCatalog(primary, fallback = REGIONAL_TECH_CAMPUSES) {
  const merged = new Map()
  for (const item of [...(Array.isArray(primary) ? primary : []), ...fallback.map((university) => ({ ...university, localFallback: true }))]) {
    if (!isLocalTechCampus(item)) continue
    const name = normalizeText(item.nombre || item.name || item.id)
    if (!name) continue
    const current = merged.get(name)
    if (!current) { merged.set(name, item); continue }
    const combined = hasCoordinates(current) ? { ...item, ...current } : { ...current, ...item }
    combined.categoriasCompatibles = current.categoriasCompatibles || item.categoriasCompatibles
    if (!Array.isArray(current.carreras) || current.carreras.length === 0) combined.carreras = item.carreras || []
    combined.localFallback = !hasCoordinates(current)
    merged.set(name, combined)
  }
  return [...merged.values()]
}

function routeEmbed(place, origin) {
  if (!hasCoordinates(place)) {
    const destination = encodeURIComponent(`${place?.nombre || place?.name || ''}, ${place?.direccion || ''}`)
    return `https://maps.google.com/maps?q=${destination}&z=13&output=embed`
  }
  if (!hasCoordinates(origin)) return `https://maps.google.com/maps?q=${place.latitud},${place.longitud}&z=15&output=embed`
  const originQuery = `${origin.latitud},${origin.longitud}`
  return `https://maps.google.com/maps?saddr=${originQuery}&daddr=${place.latitud},${place.longitud}&z=13&output=embed`
}

function routeEstimate(place, origin) {
  if (!hasCoordinates(origin) || !hasCoordinates(place)) return null
  const km = distanceKm(origin, place) * 1.25
  return { distance: `~${km.toFixed(1)} km`, time: `~${Math.max(1, Math.round(km / 32 * 60))} min` }
}

const OLA_BENCHMARKS = { tech: ['$21,697', 'área de TIC'], industry: ['$21,165', 'Ingeniería, manufactura y construcción'], construction: ['$26,941', 'carrera de Diseño'], energy: ['$21,165', 'Ingeniería y energía'], business: ['$19,494', 'promedio profesional nacional'], life: ['$19,494', 'promedio profesional nacional'] }

function salaryReference(career) {
  const normalizedName = normalizeText(career.name)
  if (/finanzas|banca|seguros/.test(normalizedName)) return ['$29,216', 'Finanzas, banca y seguros']
  if (/medicina/.test(normalizedName)) return ['$25,776', 'carrera de Medicina']
  return OLA_BENCHMARKS[career.category] || ['$19,494', 'promedio profesional nacional']
}

const SCALE_LABELS = ['Nada', 'Un poco', 'Más o menos', 'Bastante', 'Muchísimo']
const QUESTION_IDS_LABEL = { 'intereses-1': 'Intereses personales', 'intereses-2': 'Intereses profesionales', materias: 'Materias favoritas', 'estilo-vida': 'Estilo de vida', geolocalizacion: 'Ubicación' }
const CATEGORY_LABEL_ES = { law: 'Derecho', social: 'Salud', tech: 'Tecnología', engineering: 'Ingenierías', design: 'Artes', business: 'Negocios', humanities: 'Humanidades' }

function CareerCard({ career, index, miniTest, metrics }) {
  const benchmark = salaryReference(career)
  const skills = Array.isArray(career.skills) ? career.skills : []
  const tools = Array.isArray(career.tools) ? career.tools : []
  const roles = Array.isArray(career.roles) ? career.roles : []
  const sectors = Array.isArray(career.sectors) ? career.sectors : []
  const egresoBullets = Array.isArray(career.egresoBullets) ? career.egresoBullets : []
  const workplaces = Array.isArray(career.workplaces) ? career.workplaces : []
  const offeredAt = Array.isArray(career.offeredAt) ? career.offeredAt : []

  // Build "Por qué te queda" from real data
  let whyFitParts = []
  if (miniTest?.answers) {
    // Find highest mini-test answer
    let maxAnswer = 0, maxAnswerId = ''
    Object.entries(miniTest.answers).forEach(([id, val]) => {
      if (val > maxAnswer) { maxAnswer = val; maxAnswerId = id }
    })
    if (maxAnswerId) {
      const label = QUESTION_IDS_LABEL[maxAnswerId] || maxAnswerId
      const scaleLabel = SCALE_LABELS[maxAnswer - 1] || 'Más o menos'
      whyFitParts.push(`En el mini-test marcaste "${scaleLabel}" en ${label}`)
    }
  }
  if (metrics) {
    // Find strongest game category
    const catScores = Object.entries(GEM_CATEGORIES).map(([id, info]) => ({ id, label: info.label, score: metrics[id] || 0 }))
    catScores.sort((a, b) => b.score - a.score)
    if (catScores[0]?.score > 0) {
      whyFitParts.push(`tu categoría más fuerte en el juego fue ${catScores[0].label}`)
    }
  }
  if (career.matchScore != null) {
    whyFitParts.push(`con ${career.matchScore}% de afinidad`)
  }

  const whyFitText = whyFitParts.length > 0
    ? `Tu perfil muestra: ${whyFitParts.join(', ')}. Esta carrera encaja con tus resultados.`
    : `Esta carrera encaja con tus resultados de afinidad (${career.matchScore}%).`

  return (
    <article className="career-detail-card">
      <div className="career-detail-heading"><span className="career-rank">0{index + 1}</span><div><p className="eyebrow">{GEM_CATEGORIES[career.category]?.label} · Afinidad {career.matchScore}%</p><h4>{career.name}</h4></div></div>
      {offeredAt.length > 0 && <p className="career-offer-note"><strong>Oferta local verificada en el catálogo:</strong> {offeredAt.slice(0, 4).map((campus) => `${campus.name} (${campus.system})`).join(' · ')}{offeredAt.length > 4 ? ` · y ${offeredAt.length - 4} planteles más` : ''}</p>}
      <div className="career-detail-grid">
        <section>
          {whyFitText && <><h5>✨ Por qué te queda</h5><p>{whyFitText}</p></>}
          <h5>🎓 Perfil de egreso</h5><p>{career.profile || 'Explorarás herramientas y conocimientos propios del área para resolver retos reales.'}</p>
          {egresoBullets.length > 0 && <><strong>Lo que sabrás hacer</strong><ul>{egresoBullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul></>}
          <strong>Habilidades y herramientas</strong><ul>{skills.map((skill) => <li key={skill}>{skill}</li>)}{tools.map((tool) => <li key={tool}>{tool}</li>)}</ul>
        </section>
        <section>
          <h5>💼 Campo laboral</h5><strong>Puestos que podrías explorar</strong><ul>{roles.map((role) => <li key={role}>{role}</li>)}</ul>
          {workplaces.length > 0 && <><strong>Dónde puedes trabajar</strong><ul>{workplaces.map((wp) => <li key={wp}>{wp}</li>)}</ul></>}
          <strong>Sectores</strong><p>{sectors.join(' · ') || 'Empresas, organizaciones e instituciones del área'}</p>
          <strong>Referencia de ingreso mensual</strong><p>{formatSalary(career.salaryMonthly) || `${benchmark[0]} · ${benchmark[1]}`}</p>
          <small className="salary-source">Ingreso profesional promedio publicado por OLA/ENOE (T2 2026); referencia por carrera o área, no salario específico de cada puesto ni garantía individual. <a href="https://www.observatoriolaboral.gob.mx/static/estudios-publicaciones/Tendencias_empleo.html" target="_blank" rel="noreferrer">Consultar fuente</a>.</small>
        </section>
      </div>
    </article>
  )
}

function formatSalary(value) {
  const firstAmount = String(value ?? '').match(/\d[\d,.]*/)?.[0]?.replace(/,/g, '')
  const amount = Number(firstAmount)
  return Number.isFinite(amount) && amount > 0 ? `$${amount.toLocaleString('es-MX')} MXN/mes · estimación del catálogo` : ''
}

export default function ResultsDashboard({ result, report, careers, bonus, profile, metrics, savedRecord, onRecordUpdate, onRestart, onNoniUpdate, noniBackend, miniTest }) {
  const safeCareers = useMemo(() => Array.isArray(careers) ? careers.filter((career) => career && typeof career === 'object') : [], [careers])
  const primaryCareer = safeCareers[0] || null
  const safeMetrics = metrics && typeof metrics === 'object' ? metrics : {}
  const [universities, setUniversities] = useState(() => mergeUniversityCatalog([]))
  // Never pin Iztapalapa by default. The student chooses a campus from the
  // compatible list, so an unrelated result cannot imply a TecNM match.
  const [selectedPlace, setSelectedPlace] = useState(null)
  const [universityQuery, setUniversityQuery] = useState('')
  const [studentLocation, setStudentLocation] = useState(() => savedRecord?.studentLocation || null)
  const [locationMessage, setLocationMessage] = useState('')
  const [locating, setLocating] = useState(false)
  const [backendLoaded, setBackendLoaded] = useState(false)
  const [backendFailed, setBackendFailed] = useState(false)
  const [regionalCatalogEnabled, setRegionalCatalogEnabled] = useState(true)
  const mapRef = useRef(null)
  useEffect(() => {
    let active = true
    async function loadRegionalCatalog() {
      try {
        const status = await getRegionalSchoolsStatus()
        if (!active) return
        const enabled = status?.enabled !== false
        setRegionalCatalogEnabled(enabled)
        if (!enabled) {
          setUniversities([])
          setBackendLoaded(true)
          setBackendFailed(false)
          return
        }
        const data = await getCompatibleUniversities()
        if (!active || !Array.isArray(data)) return
        setBackendLoaded(true)
        setBackendFailed(false)
        let cached = []
        try { cached = JSON.parse(localStorage.getItem('edunexa-universities-cache') || '[]') } catch { /* Ignore malformed optional cache. */ }
        const catalog = data.length ? data : Array.isArray(cached) ? cached : []
        setUniversities(mergeUniversityCatalog(catalog))
        if (data.length) try { localStorage.setItem('edunexa-universities-cache', JSON.stringify(data)) } catch { /* Offline directory cache is optional. */ }
      } catch {
        if (!active) return
        setRegionalCatalogEnabled(true)
        setBackendFailed(true)
        try {
          const cached = JSON.parse(localStorage.getItem('edunexa-universities-cache') || '[]')
          if (Array.isArray(cached)) setUniversities(mergeUniversityCatalog(cached))
        } catch { /* The dashboard remains usable without the directory service. */ }
      }
    }
    loadRegionalCatalog()
    return () => { active = false }
  }, [])
  const interestedTecnm = Boolean(bonus || profile?.interesTecnm)
  const catalog = useMemo(() => {
    const eligible = regionalCatalogEnabled ? universities.filter(isLocalTechCampus) : []
    const tecCandidate = eligible.find((university) => university.esTecnmIztapalapa1 || normalizeText(university.nombre || university.name).includes('tecnm plantel iztapalapa 1')) || TECNM_LOCATION
    const others = eligible.filter((university) => university !== tecCandidate && !university.esTecnmIztapalapa1 && !normalizeText(university.nombre || university.name).includes('tecnm plantel iztapalapa 1'))
    const closestOtherKm = studentLocation && others.length ? Math.min(...others.map((university) => distanceKm(studentLocation, university))) : Infinity
    if (interestedTecnm && tecCandidate) return [...others, tecCandidate]
    if (studentLocation && tecCandidate && distanceKm(studentLocation, tecCandidate) <= closestOtherKm) return [...others, tecCandidate]
    return others
  }, [universities, regionalCatalogEnabled, interestedTecnm, studentLocation])
  const referenceLocation = studentLocation
  const nearestUniversities = useMemo(() => {
    const candidates = catalog.map((university) => ({ ...university, distanciaKm: studentLocation ? distanceKm(studentLocation, university) : distanceKm(IZTAPALAPA_ORIGIN, university), distanciaReferenciaKm: distanceKm(IZTAPALAPA_ORIGIN, university) }))
      .sort((a, b) => careerMatchPriority(b, safeCareers) - careerMatchPriority(a, safeCareers)
        || (b.matchScorePercentage || 0) - (a.matchScorePercentage || 0))
    // Once the student grants GPS, real distance must lead the list. The test
    // answer expresses a preference for nearby campuses, but should not override
    // an actual location and put a farther campus (for example, Apizaco) first.
    const rankingMetrics = studentLocation ? { ...safeMetrics, geolocalizacion: 1 } : safeMetrics
    return rankUniversitiesByProximity(candidates, rankingMetrics)
  }, [catalog, studentLocation, safeCareers, safeMetrics.geolocalizacion])
  const query = universityQuery.trim().toLocaleLowerCase('es-MX')
  const filteredUniversities = useMemo(() => nearestUniversities.filter((university) => !query || [university.nombre, university.name, university.tipo, university.direccion, ...(university.carreras || [])].some((field) => normalizeText(field).includes(normalizeText(query)))), [nearestUniversities, query])
  const savedLatitude = savedRecord?.studentLocation?.latitud
  const savedLongitude = savedRecord?.studentLocation?.longitud
  useEffect(() => {
    if (Number.isFinite(Number(savedLatitude)) && Number.isFinite(Number(savedLongitude))) setStudentLocation((current) => current || { latitud: Number(savedLatitude), longitud: Number(savedLongitude) })
  }, [savedLatitude, savedLongitude])

  const recommendedUniversities = useMemo(() => nearestUniversities.slice(0, 3).map((university) => ({
    id: university.id || normalizeText(university.nombre || university.name),
    nombre: university.nombre || university.name,
    tipo: university.tipo || 'Institución educativa',
    sistema: university.sistema || '',
    direccion: university.direccion || '',
    latitud: Number(university.latitud),
    longitud: Number(university.longitud),
    sitioWeb: university.sitioWeb || '',
    esTecnmIztapalapa1: Boolean(university.esTecnmIztapalapa1),
  })), [nearestUniversities])

  useEffect(() => {
    if (!onRecordUpdate || (!studentLocation && !selectedPlace && !recommendedUniversities.length)) return
    onRecordUpdate({
      recommendedUniversities,
      selectedUniversity: selectedPlace ? { id: selectedPlace.id || normalizeText(selectedPlace.nombre || selectedPlace.name), nombre: selectedPlace.nombre || selectedPlace.name, tipo: selectedPlace.tipo || 'Institución educativa', sistema: selectedPlace.sistema || '', direccion: selectedPlace.direccion || '', latitud: Number(selectedPlace.latitud), longitud: Number(selectedPlace.longitud), sitioWeb: selectedPlace.sitioWeb || '', esTecnmIztapalapa1: Boolean(selectedPlace.esTecnmIztapalapa1) } : null,
      studentLocation,
    })
  }, [onRecordUpdate, recommendedUniversities, selectedPlace, studentLocation])

  const percent = Math.round((Number(result?.matchScore) || 0) * 100)
  const profileWeights = result?.weights || savedRecord?.result?.weights || { miniTest: 0.7, hero: 0.3, gameplay: 0 }
  const weightSummary = [
    profileWeights.miniTest ? `${Math.round(profileWeights.miniTest * 100)}% mini-test` : null,
    profileWeights.scenarios ? `${Math.round(profileWeights.scenarios * 100)}% casos de la partida` : null,
    profileWeights.hero ? `${Math.round(profileWeights.hero * 100)}% héroe elegido` : null,
    profileWeights.gameplay ? `${Math.round(profileWeights.gameplay * 100)}% objetivos atendidos` : null,
  ].filter(Boolean).join(' · ')
  const heroLabel = HERO_CLASSES.find((hero) => hero.id === result?.hero)?.name || result?.hero || 'Piloto EDUNEXA'
  const highestFamilyScore = Math.max(...Object.values(result?.familyScores || { tech: 0 }))
  const badges = ['🏅 Pionero Vocacional', ...(Number(result?.familyScores?.tech) === highestFamilyScore && highestFamilyScore > 0 ? ['⚡ Mente Tecnológica'] : []), ...(bonus || profile?.interesTecnm ? ['🎯 Candidato Prioritario TecNM Iztapalapa 1'] : [])]
  const navigationOrigin = studentLocation ? `&origin=${studentLocation.latitud},${studentLocation.longitud}` : ''
  const directionsUrl = selectedPlace
    ? hasCoordinates(selectedPlace)
      ? `https://www.google.com/maps/dir/?api=1&destination=${selectedPlace.latitud},${selectedPlace.longitud}${navigationOrigin}&travelmode=driving`
      : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${selectedPlace.nombre || selectedPlace.name}, ${selectedPlace.direccion || ''}`)}${navigationOrigin}&travelmode=driving`
    : 'https://www.google.com/maps/search/universidades+cerca+de+mi'
  const route = selectedPlace ? routeEstimate(selectedPlace, referenceLocation) : null
  const nearestKm = nearestUniversities[0]?.distanciaKm
  const proximityMetric = studentLocation && Number.isFinite(nearestKm) ? Math.max(0, 1 - nearestKm / 50) : safeMetrics.geolocalizacion
  const metricRows = [['Intereses', safeMetrics.intereses], ['Materias', safeMetrics.materias], ['Estilo de vida', safeMetrics.estiloVida], ['Cercanía', proximityMetric]]
  const familyRows = Object.entries(GEM_CATEGORIES).map(([id, family]) => [family.label, result?.familyScores?.[id] || 0, family.color])

  async function locateStudent() {
    if (!navigator.geolocation) { setLocationMessage('Este navegador no ofrece geolocalización.'); return }
    if (!window.isSecureContext && !['localhost', '127.0.0.1'].includes(window.location.hostname)) {
      setLocationMessage('El GPS necesita una conexión segura (HTTPS). Abre el sitio con HTTPS e inténtalo de nuevo.')
      return
    }
    setLocating(true); setLocationMessage('Obteniendo tu ubicación…')
    const requestPosition = (options) => new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, options)
    })
    try {
      let position
      try {
        position = await requestPosition(PRECISE_LOCATION_OPTIONS)
      } catch (error) {
        // Desktop browsers may not have a GPS sensor. Retry with the browser's
        // lower-accuracy network/location provider before reporting failure.
        if (error?.code === 1) throw error
        position = await requestPosition(FALLBACK_LOCATION_OPTIONS)
      }
      const { coords } = position
      if (!Number.isFinite(coords.latitude) || !Number.isFinite(coords.longitude)) {
        setLocationMessage('El navegador no devolvió coordenadas válidas. Vuelve a intentarlo.')
        return
      }
      setStudentLocation({ latitud: coords.latitude, longitud: coords.longitude })
      setLocationMessage('Ubicación actualizada; recalculamos las distancias desde tu posición.')
    } catch (error) {
      const message = error?.code === 1
        ? 'El permiso de ubicación está bloqueado. En Edge, abre el candado junto a la dirección, permite Ubicación y vuelve a pulsar el botón.'
        : error?.code === 2
          ? 'Windows o el dispositivo no pudo determinar la ubicación. Activa los servicios de ubicación e inténtalo de nuevo.'
          : error?.code === 3
            ? 'La ubicación tardó demasiado. Comprueba la conexión y vuelve a intentarlo.'
            : 'No pudimos leer la ubicación. Comprueba los permisos del navegador y vuelve a intentarlo.'
      setLocationMessage(message)
    } finally {
      setLocating(false)
    }
  }

  return (
    <section className="results-section" aria-labelledby="results-title">
      <div className="section-heading"><div><p className="eyebrow">{result?.won === false ? 'Partida terminada · tu perfil está guardado' : '¡Misión completada!'}</p><h2 id="results-title">Tu Brújula Vocacional</h2></div><button type="button" className="quiet-button" onClick={() => { playClick(); onRestart() }}><RotateCcw size={16} /> Repetir</button></div>

      {primaryCareer && <article className="career-featured-card" aria-labelledby="primary-career-title"><div className="career-featured-heading"><span className="career-featured-rank">#1</span><div><p className="eyebrow">Tu recomendación principal · {GEM_CATEGORIES[primaryCareer.category]?.label || 'Área por explorar'} · {primaryCareer.matchScore ?? 0}% de afinidad</p><h3 id="primary-career-title">{primaryCareer.name || 'Carrera por explorar'}</h3></div><Sparkles className="career-featured-sparkle" size={22} aria-hidden="true"/></div><p className="career-featured-profile">{primaryCareer.profile || 'En esta carrera aprenderás a usar conocimientos de su área para resolver necesidades reales.'}</p>{Array.isArray(primaryCareer.offeredAt) && primaryCareer.offeredAt.length > 0 && <p className="career-featured-note"><strong>Planteles de CDMX y Edomex que la ofrecen:</strong> {primaryCareer.offeredAt.slice(0, 5).map((campus) => `${campus.name} (${campus.system})`).join(' · ')}{primaryCareer.offeredAt.length > 5 ? ` · y ${primaryCareer.offeredAt.length - 5} más` : ''}</p>}<div className="career-featured-columns"><section><h4>Al egresar podrás</h4>{Array.isArray(primaryCareer.egresoBullets) && primaryCareer.egresoBullets.length ? <ul>{primaryCareer.egresoBullets.slice(0, 4).map((item) => <li key={item}>{item}</li>)}</ul> : <p>Aplicar herramientas y conocimientos de {primaryCareer.name} en proyectos y problemas concretos.</p>}</section><section><h4>Dónde podrías trabajar</h4>{Array.isArray(primaryCareer.workplaces) && primaryCareer.workplaces.length ? <ul>{primaryCareer.workplaces.slice(0, 4).map((item) => <li key={item}>{item}</li>)}</ul> : <p>{Array.isArray(primaryCareer.sectors) && primaryCareer.sectors.length ? primaryCareer.sectors.slice(0, 4).join(' · ') : 'Empresas, instituciones y organizaciones relacionadas con esta área.'}</p>}</section></div><p className="career-featured-note">Es una ruta para investigar, no una decisión definitiva. Puedes comparar opciones y cambiar de idea.</p></article>}

      {profile && <article className="applicant-banner"><div className="applicant-banner-heading"><span className="applicant-sparkle"><GraduationCap size={18} /></span><div><p className="eyebrow">Ficha de aspirante</p><h3>{profile.nombre}{profile.nickname ? ` · ${profile.nickname}` : ''}</h3></div></div><dl className="applicant-details"><div><dt>Correo</dt><dd>{profile.email || '—'}</dd></div><div><dt>WhatsApp</dt><dd>{profile.telefono || '—'}</dd></div><div><dt>Escuela de procedencia</dt><dd>{profile.escuela || '—'}</dd></div><div><dt>Folio</dt><dd>{profile.folio || '—'}</dd></div><div><dt>Interés TecNM Iztapalapa 1</dt><dd>{profile.interesTecnm ? 'Sí, me interesa' : studentLocation && selectedPlace?.esTecnmIztapalapa1 ? 'Incluido por cercanía' : 'Aún por explorar'}</dd></div></dl></article>}

      <div className="arcade-badges"><p className="eyebrow">Insignias Arcade desbloqueadas</p><div className="badge-list">{badges.map((badge) => <span className="arcade-badge" key={badge}>{badge}</span>)}</div></div>

      <div className="results-grid"><article className="panel score-card"><div className="score-ring" style={{ '--score': `${percent}%` }}><div><strong>{percent}<span>%</span></strong><small>exploración</small></div></div><div className="score-copy"><span className="pill"><Award size={13} /> TU PUNTO DE PARTIDA</span><h3>Tu récord de partida</h3><p>Clase: {heroLabel} · <strong>{Number(result?.score || savedRecord?.finalScore || 0).toLocaleString('es-MX')} puntos</strong></p><p>Este mapa es una orientación inicial, no una calificación escolar ni una prueba diagnóstica. Se calcula con {weightSummary || 'tus respuestas y elecciones'}; los casos aportan señales sobre tus intereses, sin respuestas buenas o malas. La puntería y los reflejos no determinan tu futuro.</p>{bonus && <span className="bonus-badge"><Sparkles size={12} /> Interés TecNM registrado</span>}<p className="latest-answer">{result?.xp || 0} XP · {Object.values(result?.gemCounts || {}).reduce((sum, count) => sum + count, 0)} objetivos atendidos · Folio {profile?.folio || result?.resultadoId || 'local'}</p></div></article>
        <article className="panel report-card"><div className="report-top"><span className="panel-icon"><Sparkles size={18} /></span><div><p className="eyebrow">Tu copiloto vocacional</p><h3>NINO HERNÁNDEZ</h3></div></div><p className="report-text">{report || 'Tus decisiones forman un mapa inicial de intereses. Puedes explorarlo y cambiar de rumbo cuando quieras.'}</p><div className="career-chips">{safeCareers.map((career, index) => <span key={career.name || index}>{career.name || 'Carrera por explorar'}</span>)}</div></article></div>
      {noniBackend?.narrative && <article className="panel report-card"><div className="report-top"><span className="panel-icon"><Sparkles size={18} /></span><div><p className="eyebrow">Análisis del servidor</p><h3>Análisis de Nino Hernández</h3></div></div><p className="report-text">{noniBackend.narrative}</p>{noniBackend.carrera && <p className="report-text"><strong>Carrera sugerida:</strong> {noniBackend.carrera}</p>}{noniBackend.universidad && <p className="report-text"><strong>Universidad sugerida:</strong> {noniBackend.universidad}</p>}{Array.isArray(noniBackend.badges) && noniBackend.badges.length > 0 && <div className="career-chips">{noniBackend.badges.map((badge, index) => <span key={index}>{badge}</span>)}</div>}</article>}

      <article className="panel metrics-panel"><div><p className="eyebrow">Mapa inicial de intereses</p><h3>Señales por área para explorar</h3></div><div className="metrics-list">{metricRows.map(([label, value]) => <div className="metric-item" key={label}><span>{label}</span><div className="metric-track"><span style={{ width: `${Math.round(Math.max(0, Math.min(1, value || 0)) * 100)}%` }} /></div><strong>{Math.round(Math.max(0, Math.min(1, value || 0)) * 100)}%</strong></div>)}</div><div className="family-score-list"><p className="eyebrow">Señales consideradas · {weightSummary || 'respuestas y elecciones'}</p>{familyRows.map(([label, value, color]) => <div className="metric-item" key={label}><span>{label}</span><div className="metric-track"><span style={{ width: `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%`, background: color }} /></div><strong>{Math.round(Math.max(0, Math.min(1, value)) * 100)}%</strong></div>)}</div></article>

      <section className="career-recommendations"><div className="universities-heading"><div><p className="eyebrow">Planteles locales de CDMX y Edomex</p><h3>{primaryCareer ? 'Otros programas para comparar' : 'Carreras sugeridas según tus respuestas'}</h3></div><span className="api-label">{safeCareers.length} opciones del catálogo local</span></div>{safeCareers.length > (primaryCareer ? 1 : 0) ? <div className="career-detail-list">{safeCareers.slice(primaryCareer ? 1 : 0).map((career, index) => { const rank = index + (primaryCareer ? 1 : 0); return <CareerCard key={career.name || rank} career={career} index={rank} miniTest={miniTest} metrics={safeMetrics} /> })}</div> : !primaryCareer && <p className="state-message">No hubo suficientes señales para formar una recomendación. Puedes repetir el mini-test o explorar los programas de los planteles locales.</p>}</section>

      {regionalCatalogEnabled && <>
      {backendFailed && <p className="location-status">Sin conexión al servidor. Mostramos los 22 planteles tecnológicos del catálogo local de CDMX y Estado de México.</p>}
      <div className="universities-heading"><div><p className="eyebrow">Instituciones de CDMX y Estado de México</p><h3>Conoce las opciones cercanas</h3></div><span className="api-label"><span className="status-dot" /> {backendLoaded ? `Catálogo regional: ${universities.length} instituciones` : filteredUniversities.length ? `${Math.min(5, filteredUniversities.length)} de ${filteredUniversities.length} instituciones` : 'Sin instituciones en el catálogo'}</span></div>
      <p className="location-status">Directorio de instituciones con ubicación en CDMX o Estado de México. Confirma carreras y admisiones directamente con cada plantel.</p>
      <div className="university-tools"><label className="university-search"><MapPin size={16} /><span className="sr-only">Buscar institución por nombre, carrera o dirección</span><input type="search" value={universityQuery} onChange={(event) => setUniversityQuery(event.target.value)} placeholder="Buscar por institución, carrera o dirección…" /></label><button type="button" className="locate-button" onClick={locateStudent} disabled={locating}><LocateFixed size={15} />{locating ? 'Localizando…' : studentLocation ? 'Actualizar mi ubicación' : 'Ordenar desde mi GPS'}</button></div>
      {locationMessage && <p className="location-status" aria-live="polite">{locationMessage}</p>}
      <div className="universities-grid">{filteredUniversities.slice(0, 5).map((university) => { const offered = matchingPrograms(university, safeCareers); const hasDistance = Number.isFinite(university.distanciaKm); return <article className="panel university-card" key={university.id || university.nombre}><span className="university-icon"><GraduationCap size={17} /></span>{university.sistema && <span className="mini-bonus">{university.sistema}</span>}<div className="university-title"><h4>{university.nombre || university.name}</h4><p>{hasDistance ? `~${university.distanciaKm.toFixed(1)} km ${studentLocation ? 'desde tu GPS' : 'de Iztapalapa'}` : 'Ubicación exacta pendiente de confirmar'}</p></div><p className="university-career-match">{offered.labels.length ? `${offered.kind === 'related' ? 'Programas de este plantel afines a tus áreas: ' : 'Oferta académica del plantel: '}${offered.labels.join(' · ')}` : 'Este registro todavía no incluye una lista de carreras verificada.'}</p>{university.localFallback && <small className="catalog-note">Catálogo local; confirma la oferta vigente en el sitio oficial del plantel.</small>}<div className="university-actions"><button className="map-select-button" type="button" onClick={() => { playClick(); setSelectedPlace(university); window.setTimeout(() => mapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80); onNoniUpdate?.({ text: hasCoordinates(university) ? `Encontré ${university.nombre || university.name}. En el mapa puedes revisar la ruta desde tu ubicación.` : `Encontré ${university.nombre || university.name}. Puedes buscar el plantel en el mapa; el catálogo local no incluye coordenadas verificadas.`, id: Date.now() }) }}><MapPin size={13} /> Ver en mapa</button>{university.sitioWeb && <a className="university-link" href={university.sitioWeb} target="_blank" rel="noreferrer">Conocer institución <ExternalLink size={12} /></a>}</div></article> })}</div>
      {filteredUniversities.length === 0 && <p className="state-message">No hay instituciones que coincidan con esta búsqueda. Borra el filtro para volver a ver el catálogo regional.</p>}

      <article ref={mapRef} className="panel location-panel" aria-labelledby="map-heading"><div className="location-heading"><div><p className="eyebrow">Ruta GPS recomendada</p><h3 id="map-heading">{selectedPlace?.nombre || selectedPlace?.name || 'Selecciona una institución compatible'}</h3><p className="location-address">{selectedPlace?.direccion || (studentLocation ? 'Origen: tu ubicación actual' : 'Permite la ubicación para ordenar y calcular desde tu punto de partida.')}</p></div>{selectedPlace && <a className="maps-directions-button" href={directionsUrl} target="_blank" rel="noreferrer"><Navigation size={15} /> Iniciar Navegación GPS / Cómo llegar</a>}</div>
        {selectedPlace && <>{route && <div className="route-estimate"><span><strong>Tiempo estimado</strong>{route.time}</span><span><strong>Distancia aproximada</strong>{route.distance}</span><span><strong>Origen</strong>Tu ubicación GPS</span><small>Estimación geográfica aproximada; Google Maps calcula la ruta vial y el tráfico al iniciar navegación.</small></div>}{!route && <p className="location-status">Este campus no tiene coordenadas verificadas en el catálogo local. El mapa busca su nombre y dirección; Google Maps puede calcular la ruta al confirmar el destino.</p>}<iframe className="location-map" title={`Ubicación de ${selectedPlace.nombre || selectedPlace.name}`} src={routeEmbed(selectedPlace, studentLocation)} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen /></>}
        <p className="result-reference"><CheckCircle size={13} /> Folio de evaluación: {result?.resultadoId || 'EDUNEXA'}</p></article>
      </>}
    </section>
  )
}

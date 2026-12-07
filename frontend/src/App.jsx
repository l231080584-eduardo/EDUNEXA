import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useLocation, Routes, Route, Navigate } from 'react-router-dom'
import CharacterSelect, { HERO_CLASSES } from './components/CharacterSelect'
import MiniTest from './components/MiniTest'
import ArcadeCabinet from './components/ArcadeCabinet'
import Arcade2DGame from './components/Arcade2DGame'
import AuthPage from './components/AuthPage'
import AdminPage from './components/AdminPage'
import LandingSection from './components/LandingSection'
import Navbar from './components/Navbar'
import NoniWidget from './components/NoniWidget'
import ResultsDashboard from './components/ResultsDashboard'
import { CAREER_CATALOG, GEM_CATEGORIES, recommendCareers } from './data/careers'
import { createReport } from './data/questions'
import { AUTH_TOKEN_KEY, evaluateArcadeNoni, evaluateTest, getCareerCatalog } from './lib/api'
import { playArcadeCallout, playClick, stopMusic } from './lib/audio'
import { stopArcadeMusic } from './lib/arcadeAudio'

const STORAGE_KEY = 'edunexa-profile'
const ACCESSIBILITY_KEY = 'edunexa-accessibility'
const RECORD_STORAGE_KEY = 'edunexa-game-record'
const MINITEST_STORAGE_KEY = 'edunexa-mini-test'
const HERO_STORAGE_KEY = 'edunexa-hero'
const SERVER_USER_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function isAuthenticatedProfile(profile) {
  try {
    return Boolean(typeof profile?.id === 'string' && SERVER_USER_ID.test(profile.id) && sessionStorage.getItem(AUTH_TOKEN_KEY))
  } catch { return false }
}

function loadStoredValue(key, fallback) {
  try { const value = localStorage.getItem(key); return value ? { ...(fallback || {}), ...JSON.parse(value) } : fallback } catch { return fallback }
}

function loadSessionValue(key, fallback) {
  try { const value = sessionStorage.getItem(key); return value ? { ...(fallback || {}), ...JSON.parse(value) } : fallback } catch { return fallback }
}

function ProtectedSession({ children, profile }) {
  const location = useLocation()
  const hasProfile = isAuthenticatedProfile(profile)
  if (!hasProfile) return <Navigate to="/login" replace state={{ from: location }} />
  return children
}

function ProtectedMiniTest({ children, profile, miniTest }) {
  const location = useLocation()
  const hasProfile = isAuthenticatedProfile(profile)
  if (!hasProfile) return <Navigate to="/login" replace state={{ from: location }} />
  const hasMiniTest = Boolean(miniTest)
  if (!hasMiniTest) return <Navigate to="/mini-test" replace />
  return children
}

function ProtectedResults({ children, profile, result }) {
  const location = useLocation()
  const hasProfile = isAuthenticatedProfile(profile)
  if (!hasProfile) return <Navigate to="/login" replace state={{ from: location }} />
  const hasRecord = Boolean(result) || Boolean(loadSessionValue(RECORD_STORAGE_KEY, null)?.result)
  if (!hasRecord) return <Navigate to="/" replace />
  return children
}

function MissionLaunch({ hero, profile, onGameComplete, onExit, onSelectHero, suggestedHeroId }) {
  return <section className="mission-launch-section" id="evaluacion" aria-label="Inicia la misión arcade">
    {hero ? <ArcadeCabinet hero={hero}><Arcade2DGame key={`quest-${hero.id}`} hero={hero} profile={profile} onGameComplete={onGameComplete} onExit={onExit} /></ArcadeCabinet> : <CharacterSelect open={true} onClose={onExit} onSelect={onSelectHero} suggestedHeroId={suggestedHeroId} />}
  </section>
}

export default function App() {
  const navigate = useNavigate()
  const location = useLocation()
  const sessionReturnPathRef = useRef(null)
  const [profile, setProfile] = useState(() => {
    const saved = loadSessionValue(STORAGE_KEY, null)
    return isAuthenticatedProfile(saved) ? saved : null
  })
  const [record, setRecord] = useState(() => loadSessionValue(RECORD_STORAGE_KEY, null))
  const [settings, setSettings] = useState(() => loadStoredValue(ACCESSIBILITY_KEY, { fontScale: 0, highContrast: false, subtitles: true }))
  const [hero, setHero] = useState(() => {
    try {
      const storedHeroId = localStorage.getItem(HERO_STORAGE_KEY)
      if (storedHeroId) {
        const found = HERO_CLASSES.find((h) => h.id === storedHeroId)
        return found || null
      }
    } catch { /* Hero persistence is best effort. */ }
    return null
  })
  const [miniTest, setMiniTest] = useState(() => loadSessionValue(MINITEST_STORAGE_KEY, null))
  const [suggestedHeroId, setSuggestedHeroId] = useState(null)
  const [result, setResult] = useState(() => loadSessionValue(RECORD_STORAGE_KEY, null)?.result || null)
  const [report, setReport] = useState(() => loadSessionValue(RECORD_STORAGE_KEY, null)?.report || '')
  const [careers, setCareers] = useState(() => loadSessionValue(RECORD_STORAGE_KEY, null)?.careers || [])
  const [careerCatalog, setCareerCatalog] = useState(CAREER_CATALOG)
  const [metrics, setMetrics] = useState(() => loadSessionValue(RECORD_STORAGE_KEY, null)?.metrics || { intereses: 0, materias: 0, estiloVida: 0, geolocalizacion: 0 })
  const [noniMessage, setNoniMessage] = useState(null)
  const [noniBackend, setNoniBackend] = useState(null)

  useEffect(() => {
    if (sessionReturnPathRef.current === location.pathname) sessionReturnPathRef.current = null
  }, [location.pathname])

  useEffect(() => {
    document.documentElement.dataset.contrast = settings.highContrast ? 'high' : 'normal'; document.documentElement.dataset.fontScale = String(settings.fontScale)
    try { localStorage.setItem(ACCESSIBILITY_KEY, JSON.stringify(settings)) } catch { /* Preferences are optional. */ }
  }, [settings])
  useEffect(() => { try { if (profile?.id) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(profile)); else sessionStorage.removeItem(STORAGE_KEY) } catch { /* Session storage is optional. */ } }, [profile])
  useEffect(() => { try { if (record) sessionStorage.setItem(RECORD_STORAGE_KEY, JSON.stringify(record)) } catch { /* Session record storage is best effort. */ } }, [record])
  useEffect(() => { try { if (miniTest) sessionStorage.setItem(MINITEST_STORAGE_KEY, JSON.stringify(miniTest)); else sessionStorage.removeItem(MINITEST_STORAGE_KEY) } catch { /* Mini-test storage is best effort. */ } }, [miniTest])
  useEffect(() => {
    // In local demos the Spring API may not be running; the bundled catalog is complete.
    if (import.meta.env.DEV) {
      try {
        const cached = JSON.parse(localStorage.getItem('edunexa-career-cache') || '[]')
        if (Array.isArray(cached) && cached.length) setCareerCatalog(cached)
      } catch { /* The bundled catalog remains available. */ }
      return
    }
    getCareerCatalog().then((data) => { if (Array.isArray(data) && data.length) { setCareerCatalog(data); try { localStorage.setItem('edunexa-career-cache', JSON.stringify(data)) } catch { /* Optional catalog cache. */ } } }).catch(() => {
      try { const cached = JSON.parse(localStorage.getItem('edunexa-career-cache') || '[]'); if (Array.isArray(cached) && cached.length) setCareerCatalog(cached) } catch { /* The bundled catalog remains available. */ }
    })
  }, [])
  useEffect(() => {
    const expireSession = () => {
      const from = location.pathname === '/login'
        ? location.state?.from
        : sessionReturnPathRef.current
          ? { pathname: sessionReturnPathRef.current }
          : { pathname: location.pathname, search: location.search, hash: location.hash }
      setProfile(null)
      navigate('/login', { replace: true, state: from ? { from } : undefined })
    }
    window.addEventListener('edunexa:session-expired', expireSession)
    return () => window.removeEventListener('edunexa:session-expired', expireSession)
  }, [navigate, location])
  useEffect(() => {
    // Remove PII written by older builds before it was moved to tab-scoped storage.
    try {
      localStorage.removeItem(STORAGE_KEY)
      localStorage.removeItem(RECORD_STORAGE_KEY)
      localStorage.removeItem(MINITEST_STORAGE_KEY)
    } catch { /* Legacy cleanup is best effort. */ }
  }, [])

  function handleMiniTestComplete(miniTestResults, heroId) {
    setMiniTest(miniTestResults)
    setHero(null)
    try { localStorage.removeItem(HERO_STORAGE_KEY) } catch { /* Hero persistence is best effort. */ }
    setSuggestedHeroId(heroId || null)
    navigate('/juego', { replace: true })
  }

  function handleGameComplete(gameStats = {}) {
    // Late optional API responses can expire the session before React commits
    // the results route. Preserve the post-game destination across that race.
    sessionReturnPathRef.current = '/resultados'
    const categoryCounts = gameStats?.gemCounts && typeof gameStats.gemCounts === 'object' ? gameStats.gemCounts : {}
    const totalXp = Math.max(0, Number(gameStats?.totalXp) || 0)
    const chosenHero = gameStats?.hero || hero?.id || 'tech'
    const gameScenarioAnswers = gameStats?.scenarioAnswers && typeof gameStats.scenarioAnswers === 'object' ? gameStats.scenarioAnswers : {}
    const gameScenarioScores = gameStats?.scenarioScores && typeof gameStats.scenarioScores === 'object' ? gameStats.scenarioScores : {}
    const hasGameScenarios = Object.keys(gameScenarioAnswers).length > 0
    const answerValue = (id) => Math.max(0, Math.min(1, ((Number(miniTest?.answers?.[id]) || 3) - 1) / 4))
    const miniScores = miniTest?.scores || {}
    // Case answers are explicit choices; combat accuracy and reflexes never
    // influence the profile. Include the in-game cases only when answered.
    const weights = hasGameScenarios ? { miniTest: 0.65, scenarios: 0.2, hero: 0.15, gameplay: 0 } : { miniTest: 0.75, hero: 0.25, gameplay: 0 }
    const familyScores = Object.fromEntries(Object.keys(GEM_CATEGORIES).map((family) => {
      const miniScore = Math.max(0, Math.min(1, Number(miniScores[family]) || 0))
      const scenarioScore = Math.max(0, Math.min(1, Number(gameScenarioScores[family]) || 0))
      const selectedScore = chosenHero === family ? 1 : 0
      return [family, weights.miniTest * miniScore + (weights.scenarios || 0) * scenarioScore + weights.hero * selectedScore]
    }))
    const finalMetrics = {
      intereses: (familyScores.tech + familyScores.life) / 2,
      materias: (familyScores.industry + familyScores.energy) / 2,
      estiloVida: (familyScores.construction + familyScores.business) / 2,
      geolocalizacion: answerValue('geolocalizacion'),
      familyScores,
      hero: chosenHero,
      weights,
    }

    const interestedTecnm = Boolean(profile?.interesTecnm)
    const recommendedCareers = recommendCareers(categoryCounts, gameStats?.gemEffectiveness, careerCatalog, finalMetrics)
    const careerNames = recommendedCareers.map((career) => career.name)
    const generatedReport = createReport(finalMetrics, careerNames, interestedTecnm)
    const matchScore = Math.max(...Object.values(familyScores))
    const finalResult = { matchScore, familyScores, weights: finalMetrics.weights, won: gameStats?.won !== false, resultadoId: `ARCADE-${globalThis.crypto?.randomUUID?.() || Date.now().toString(36)}`, xp: totalXp, score: Math.max(0, Number(gameStats?.score) || 0), gemCounts: categoryCounts, gemEffectiveness: gameStats?.gemEffectiveness || {}, gameScenarioAnswers, gameScenarioScores, hero: chosenHero, miniTest: miniTest || null }
    const playerId = profile?.id || `guest-${globalThis.crypto?.randomUUID?.() || Date.now().toString(36)}`
    const completedRecord = { playerId, heroClass: finalResult.hero, finalScore: finalResult.score, recommendedUniversities: [], selectedUniversity: null, studentLocation: null, result: finalResult, report: generatedReport, careers: recommendedCareers, metrics: finalMetrics, miniTest: miniTest || null, savedAt: new Date().toISOString() }
    setMetrics(finalMetrics); setReport(generatedReport); setCareers(recommendedCareers); setResult(finalResult); setRecord(completedRecord)
    setNoniBackend(null)
    if (profile?.id) {
      const payload = { usuarioId: profile.id, intereses: finalMetrics.intereses, materias: finalMetrics.materias, estiloVida: finalMetrics.estiloVida, geolocalizacion: finalMetrics.geolocalizacion, esTecnmIztapalapa1: interestedTecnm, vectorRespuestas: JSON.stringify({ familyScores, surveyAnswers: miniTest?.answers || {}, scenarioScores: miniTest?.scenarioScores || {}, scenarioAnswers: miniTest?.scenarioAnswers || {}, gameScenarioScores, gameScenarioAnswers, confirmedTopTwo: miniTest?.confirmedTopTwo || [], hero: chosenHero }), topCarrerasJson: JSON.stringify(careerNames), reporteIa: generatedReport }
      // Call evaluateArcadeNoni first, then evaluateTest with the university from NONI
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
      if (uuidRegex.test(profile.id)) {
        evaluateArcadeNoni(payload, profile?.nickname || 'Aspirante').then((data) => {
          if (data?.narrative) {
            setNoniBackend({ narrative: data.narrative, carrera: data.carrera, universidad: data.universidad, badges: data.badges })
          }
          // Call evaluateTest with universidadRecomendada from NONI response
          evaluateTest({ ...payload, universidadRecomendada: data?.universidad?.nombre || null }).catch(() => {})
        }).catch(() => {
          /* Backend NONI is optional; results remain available. */
          // NONI failed, call evaluateTest without university
          evaluateTest(payload).catch(() => {})
        })
      } else {
        evaluateTest(payload).catch(() => {})
      }
    }
    navigate('/resultados', { replace: true })
  }

  function handleProfileSave(usuario, isNewRegistration = false, returnTo = null) {
    setProfile(usuario)
    const returnPath = typeof returnTo === 'string' ? returnTo : returnTo?.pathname
    const savedRecord = record || loadSessionValue(RECORD_STORAGE_KEY, null)
    if (isNewRegistration) {
      // A previous account may have left its mini-test in this browser.
      // A fresh account must always complete its own profile first.
      setMiniTest(null)
      setHero(null)
      setRecord(null)
      setResult(null)
      setReport('')
      setCareers([])
      try {
        sessionStorage.removeItem(MINITEST_STORAGE_KEY)
        localStorage.removeItem(HERO_STORAGE_KEY)
        sessionStorage.removeItem(RECORD_STORAGE_KEY)
      } catch { /* New-account cleanup is best effort. */ }
      navigate('/mini-test', { replace: true })
    } else if (returnPath === '/resultados' && (result || savedRecord?.result)) {
      if (savedRecord) {
        setRecord({ ...savedRecord, playerId: usuario.id })
        if (!result && savedRecord.result) setResult(savedRecord.result)
        if (!report && savedRecord.report) setReport(savedRecord.report)
        if (!careers.length && savedRecord.careers) setCareers(savedRecord.careers)
        if (savedRecord.metrics) setMetrics(savedRecord.metrics)
      }
      navigate('/resultados', { replace: true })
    } else if (returnPath === '/mini-test') {
      navigate('/mini-test', { replace: true })
    } else if (miniTest) {
      navigate('/juego', { replace: true })
    } else {
      navigate('/mini-test', { replace: true })
    }
    if (record) setRecord((current) => current ? { ...current, playerId: usuario.id } : current)
  }

  function handleLogout() {
    sessionReturnPathRef.current = null
    setProfile(null)
    setMiniTest(null); setRecord(null); setResult(null); setReport(''); setCareers([])
    try { sessionStorage.removeItem(AUTH_TOKEN_KEY); sessionStorage.removeItem(STORAGE_KEY); sessionStorage.removeItem(RECORD_STORAGE_KEY); sessionStorage.removeItem(MINITEST_STORAGE_KEY) } catch { /* Cleanup is best effort. */ }
    navigate('/', { replace: true })
  }

  const handleRecordUpdate = useCallback((mapData) => {
    setRecord((current) => current ? { ...current, ...mapData } : current)
  }, [])

  function chooseHero(selection) {
    playClick(); playArcadeCallout('¡HÉROE EQUIPADO!'); setHero(selection)
    try { localStorage.setItem(HERO_STORAGE_KEY, selection.id) } catch { /* Hero persistence is best effort. */ }
  }

  function restartMission() {
    sessionReturnPathRef.current = null
    stopMusic(); stopArcadeMusic(); setResult(null); setReport(''); setCareers([]); setHero(null); setMetrics({ intereses: 0, materias: 0, estiloVida: 0, geolocalizacion: 0 }); setNoniBackend(null)
    try { sessionStorage.removeItem(RECORD_STORAGE_KEY) } catch { /* Cleanup is best effort. */ }
    try { localStorage.removeItem(HERO_STORAGE_KEY) } catch { /* Hero cleanup is best effort. */ }
    navigate('/', { replace: true })
  }

  const beginJourney = useCallback(() => {
    playClick()
    navigate(isAuthenticatedProfile(profile) ? '/mini-test' : '/login', isAuthenticatedProfile(profile) ? undefined : { state: { from: '/mini-test' } })
  }, [navigate, profile])

  return <div className={`app-shell ${location.pathname === '/juego' ? 'app-shell-immersive' : ''} ${location.pathname === '/' ? 'app-shell-landing' : ''}`}>
    <a href="#contenido" className="skip-link">Saltar al contenido</a>
    {location.pathname !== '/juego' && <Navbar profile={profile} onLogin={() => navigate('/login')} onLogout={handleLogout} settings={settings} onSettingsChange={(change) => setSettings((current) => ({ ...current, ...change }))} hasResults={Boolean(result)} />}
    <main id="contenido">
      <Routes>
        <Route path="/" element={<LandingSection onStart={beginJourney} />} />
        <Route path="/login" element={<AuthPage profile={profile} onSave={(usuario, isNewRegistration) => handleProfileSave(usuario, isNewRegistration, location.state?.from)} onClose={() => navigate('/')} />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/vinculacion-tecnm" element={<AdminPage />} />
        <Route path="/mini-test" element={<ProtectedSession profile={profile}><MiniTest open={true} profile={profile} onComplete={handleMiniTestComplete} /></ProtectedSession>} />
        <Route path="/juego" element={
          <ProtectedMiniTest profile={profile} miniTest={miniTest}>
            <MissionLaunch hero={hero} profile={profile} onGameComplete={handleGameComplete} onExit={() => navigate('/')} onSelectHero={chooseHero} suggestedHeroId={suggestedHeroId} />
          </ProtectedMiniTest>
        } />
        <Route path="/resultados" element={
          <ProtectedResults profile={profile} result={result}>
            <section id="resultados" tabIndex="-1">
              <ResultsDashboard result={result} report={report} careers={careers} bonus={profile?.interesTecnm} profile={profile} metrics={metrics} savedRecord={record} onRecordUpdate={handleRecordUpdate} onRestart={restartMission} onNoniUpdate={setNoniMessage} noniBackend={noniBackend} miniTest={miniTest} />
            </section>
          </ProtectedResults>
        } />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </main>
    {location.pathname !== '/juego' && <NoniWidget message={noniMessage} subtitles={settings.subtitles} />}
  </div>
}

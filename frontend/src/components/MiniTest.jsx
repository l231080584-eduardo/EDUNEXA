import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Check, Sparkles } from 'lucide-react'
import { questions, scaleLabels } from '../data/questions'
import { GEM_CATEGORIES } from '../data/careers'
import { playClick, playCoin, playHover } from '../lib/audio'

const CATEGORIES = ['tech', 'industry', 'construction', 'energy', 'business', 'life']

const NONI_MESSAGES = [
  '¡Vamos a conocernos un poco! Responde con confianza, no hay respuestas malas.',
  'Interesante... Noni está tomando nota de lo que te apasiona.',
  'Cada respuesta ayuda a Noni a entender mejor tu perfil.',
  '¡Última pregunta! Noni ya tiene casi todo para sugerirte tu héroe ideal.',
]

function calculateScores(answers) {
  const get = (id) => (answers[id] || 3) - 1
  const materias = get('materias') / 4
  const estiloVida = get('estilo-vida') / 4
  const pickedArea = answers['intereses-1']
  const followUp = {
    tech: materias * 0.55 + estiloVida * 0.45,
    industry: materias * 0.58 + estiloVida * 0.42,
    construction: materias * 0.48 + estiloVida * 0.52,
    energy: materias * 0.62 + estiloVida * 0.38,
    business: materias * 0.42 + estiloVida * 0.58,
    life: materias * 0.5 + estiloVida * 0.5,
  }

  return Object.fromEntries(CATEGORIES.map((category) => [
    category,
    (pickedArea === category ? 0.5 : 0) + followUp[category] * 0.5,
  ]))
}

function getTopTwo(scores) {
  return CATEGORIES.slice()
    .sort((a, b) => scores[b] - scores[a])
    .slice(0, 2)
}

function getSuggestedHero(scores) {
  const topTwo = getTopTwo(scores)
  const top = topTwo[0]
  return top || 'tech'
}

export default function MiniTest({ open, onComplete, profile }) {
  const [current, setCurrent] = useState(0)
  const [answers, setAnswers] = useState({})
  const [selectedAreas, setSelectedAreas] = useState([])
  const [results, setResults] = useState(null)
  const advanceTimer = useRef(null)

  useEffect(() => () => window.clearTimeout(advanceTimer.current), [])

  if (!open) return null

  const question = questions[current]
  const total = questions.length

  function handleSelect(value) {
    playClick()
    const nextAnswers = { ...answers, [question.id]: value }
    setAnswers(nextAnswers)
    if (question.type === 'choice') return
    window.clearTimeout(advanceTimer.current)
    advanceTimer.current = window.setTimeout(() => handleNext(nextAnswers), 320)
  }

  function toggleArea(category) {
    playClick()
    setSelectedAreas((previous) => {
      if (previous.includes(category)) return previous.filter((area) => area !== category)
      return previous.length < 2 ? [...previous, category] : previous
    })
  }

  function handleNext(answerSnapshot = answers) {
    window.clearTimeout(advanceTimer.current)
    if (current < total - 1) {
      playCoin()
      setCurrent((prev) => prev + 1)
    } else {
      const completedAnswers = { ...answerSnapshot }
      if (question) completedAnswers[question.id] = answerSnapshot[question.id] || 3
      const surveyScores = calculateScores(completedAnswers)
      // This is only a preliminary orientation. Scenario choices are collected
      // in the arcade and contribute to the final profile after the game.
      const scenarioScores = Object.fromEntries(CATEGORIES.map((category) => [category, 0]))
      const scores = surveyScores
      const suggestedHero = getSuggestedHero(scores)
      const topTwo = getTopTwo(scores)
      setSelectedAreas(topTwo)
      setResults({ scores, surveyScores, scenarioScores, scenarioAnswers: {}, suggestedHero, topTwo, answers: completedAnswers })
      playCoin()
    }
  }

  function handleBack() {
    window.clearTimeout(advanceTimer.current)
    if (current > 0) {
      playClick()
      setCurrent((prev) => prev - 1)
    }
  }

  function handleStartGame(heroId) {
    if (selectedAreas.length !== 2) return
    playCoin()
    const confirmedScores = Object.fromEntries(CATEGORIES.map((category) => [
      category,
      results.scores[category] * .75 + (selectedAreas.includes(category) ? .25 : 0),
    ]))
    const suggestedHero = selectedAreas[0] || results.suggestedHero
    onComplete({ ...results, scores: confirmedScores, suggestedHero, topTwo: selectedAreas, confirmedTopTwo: selectedAreas }, heroId)
  }

  if (results) {
    return <AnimatePresence><motion.div className="minitest-results" role="dialog" aria-modal="true" aria-labelledby="minitest-result-title" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
      <div className="minitest-crt" />
      <div className="minitest-card minitest-result-card">
        <div className="minitest-header">
          <img className="minitest-guide-portrait" src="/assets/nino-hernandez.webp" alt="Nino Hernández, guía de EDUNEXA" />
          <h2 id="minitest-result-title">Tu preorientación vocacional</h2>
          <p>Este primer resultado es una guía breve basada en tus respuestas. Los casos que resolverás durante el juego ayudarán a afinar tu perfil.</p>
          <p className="minitest-interest-note">Interés en TecNM Iztapalapa 1: <strong>{profile?.interesTecnm ? 'registrado en tu cuenta' : 'se consulta por separado'}</strong>. Este dato no cambia tus áreas sugeridas.</p>
        </div>

        <section className="minitest-area-confirm" aria-labelledby="minitest-area-confirm-title">
          <div className="minitest-confirm-heading"><h3 id="minitest-area-confirm-title">Confirma tus dos áreas principales</h3><span>{selectedAreas.length} de 2 elegidas</span></div>
          <p>Deja las sugeridas o cámbialas. Esto cuenta más que cualquier objetivo que hayas disparado en el juego.</p>
          <div className="minitest-area-options">
            {CATEGORIES.map((category) => {
              const selected = selectedAreas.includes(category)
              const disabled = !selected && selectedAreas.length >= 2
              return <button key={category} type="button" className={`minitest-area-option ${selected ? 'is-selected' : ''}`} style={{ '--area-color': GEM_CATEGORIES[category].color }} aria-pressed={selected} disabled={disabled} onClick={() => toggleArea(category)}>
                <span className="minitest-area-check">{selected ? <Check size={13} /> : <span />}</span>
                <strong>{GEM_CATEGORIES[category].label}</strong>
                <small>{GEM_CATEGORIES[category].field}</small>
              </button>
            })}
          </div>
        </section>

        <div className="minitest-top-categories">
          <h3>Señales de tus respuestas</h3>
          {results.topTwo.map((cat, index) => (
            <div key={cat} className="category-bar">
              <span className="category-label">{index + 1}. {GEM_CATEGORIES[cat]?.label || cat}</span>
              <div className="bar-track">
                <div className="bar-fill" style={{ width: `${Math.round(results.scores[cat] * 100)}%`, backgroundColor: index === 0 ? '#68f5a5' : '#ffd66e' }} />
              </div>
              <span className="category-score">{Math.round(results.scores[cat] * 100)}%</span>
            </div>
          ))}
        </div>

        <div className="minitest-hero-suggestion">
          <p className="eyebrow">SUGERENCIA DE NINO HERNÁNDEZ</p>
          <h3>¿Listo para elegir tu camino?</h3>
          <p>Por las áreas que confirmaste, podrías explorar <strong>{GEM_CATEGORIES[selectedAreas[0]]?.label || GEM_CATEGORIES[results.suggestedHero]?.label}</strong>. Después puedes elegir libremente cualquier héroe.</p>
        </div>

        <div className="minitest-actions">
          <button type="button" className="minitest-play-button" disabled={selectedAreas.length !== 2} onClick={() => handleStartGame(selectedAreas[0] || results.suggestedHero)}>
            <Check size={18} /> {selectedAreas.length === 2 ? 'Continuar y elegir héroe' : 'Selecciona dos áreas'} <ArrowRight size={16} />
          </button>
          <p className="minitest-change-button">En la siguiente pantalla puedes elegir cualquiera de los seis héroes; no estás obligado a seguir la sugerencia.</p>
        </div>

        <p className="minitest-note">
          <Sparkles size={14} /> NONI: «Estas son solo sugerencias. Tu aventura depende de ti, ¡y no hay camino equivocado!»
        </p>
      </div>
    </motion.div></AnimatePresence>
  }

  const selectedValue = answers[question.id]
  const canNext = selectedValue !== undefined
  const stepLabel = `Pregunta ${current + 1} de ${questions.length}`

  return <AnimatePresence><motion.div className="minitest-overlay" role="dialog" aria-modal="true" aria-labelledby="minitest-title" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
    <div className="minitest-crt" />
    <div className="minitest-card">
      <div className="minitest-progress">
        <span className="eyebrow">{stepLabel}</span>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${((current + 1) / total) * 100}%` }} />
        </div>
      </div>

      <div className="minitest-question">
        <span className="eyebrow">{question.eyebrow}</span>
        <h2 id="minitest-title">{question.title}</h2>
        <p>{question.description}</p>
      </div>

      {question.type === 'choice' ? <div className="minitest-activity-options" role="radiogroup" aria-label={question.title}>
        {question.options.map((option, index) => {
          const isSelected = selectedValue === option.id
          return <motion.button key={option.id} type="button" role="radio" aria-checked={isSelected} className={`minitest-activity-option ${isSelected ? 'is-selected' : ''}`} style={{ '--area-color': GEM_CATEGORIES[option.id].color, animationDelay: `${index * 0.06}s` }} onMouseEnter={() => playHover()} onClick={() => handleSelect(option.id)} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.04 }}>
            <span className="minitest-activity-check">{isSelected ? <Check size={15} /> : index + 1}</span>
            <span>{option.label}</span>
          </motion.button>
        })}
      </div> : <>
        <p className="minitest-scale-hint">Marca cuánto se parece a ti: <strong>1 = Nada</strong> y <strong>5 = Muchísimo</strong>.</p>
        <div className="minitest-scale" role="radiogroup" aria-label={question.title}>
          {scaleLabels.map((label, index) => {
            const value = index + 1
            const isSelected = selectedValue === value
            return <motion.button key={value} type="button" role="radio" aria-checked={isSelected} className={`scale-option ${isSelected ? 'is-selected' : ''}`} style={{ animationDelay: `${index * 0.06}s` }} onMouseEnter={() => playHover()} onClick={() => handleSelect(value)} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.04 }}>
              <span className="scale-value">{value}</span>
              <span className="scale-label">{label}</span>
            </motion.button>
          })}
        </div>
      </>}

      <div className="minitest-non-message">
        <img className="minitest-inline-guide" src="/assets/nino-hernandez.webp" alt="" aria-hidden="true" />
        <span>{NONI_MESSAGES[current] || '¡Sigue así!'}</span>
      </div>

      <div className="minitest-nav">
        <button type="button" className="nav-back" onClick={handleBack} disabled={current === 0}>
          <ArrowLeft size={15} /> Atrás
        </button>
        <button type="button" className="nav-next" onClick={handleNext} disabled={!canNext}>
          {current < total - 1 ? 'Siguiente' : 'Ver mi preorientación'} <ArrowRight size={15} />
        </button>
      </div>
    </div>
  </motion.div></AnimatePresence>
}

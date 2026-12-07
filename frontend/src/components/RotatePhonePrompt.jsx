import { useEffect, useState } from 'react'
import { Smartphone, RotateCw } from 'lucide-react'

const PORTRAIT_PHONE_QUERY = '(max-width: 760px) and (orientation: portrait)'

export function usePortraitPhone() {
  const [portraitPhone, setPortraitPhone] = useState(() => typeof window !== 'undefined' && window.matchMedia(PORTRAIT_PHONE_QUERY).matches)

  useEffect(() => {
    const query = window.matchMedia(PORTRAIT_PHONE_QUERY)
    const update = () => setPortraitPhone(query.matches)
    update()
    query.addEventListener?.('change', update)
    window.addEventListener('orientationchange', update)
    window.addEventListener('resize', update)
    return () => {
      query.removeEventListener?.('change', update)
      window.removeEventListener('orientationchange', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  return portraitPhone
}

export default function RotatePhonePrompt() {
  return (
    <div className="arcade-rotate-notice" role="dialog" aria-modal="true" aria-labelledby="rotate-title">
      <div className="rotate-phone-card">
        <span className="rotate-phone-icon" aria-hidden="true"><Smartphone size={34} /><RotateCw size={19} /></span>
        <p className="eyebrow">EDUNEXA · EXPERIENCIA ARCADE</p>
        <h2 id="rotate-title">Gira tu celular</h2>
        <p>La cinemática y el juego están hechos para disfrutarse con la pantalla horizontal.</p>
        <span className="rotate-phone-wait"><i /> Esperando la pantalla horizontal</span>
      </div>
    </div>
  )
}

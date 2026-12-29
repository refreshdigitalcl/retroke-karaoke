import { useEffect, useRef } from 'react'

// SelectionHero: logo y frase de la portada, justo encima del buscador. El
// ancho visible del logo es el mismo del buscador (ver .finder en RoomFinder).
// La frase es blanca, sin colores, y se mueve un poco mas lento al bajar.

function useKickerParallax(ref) {
  useEffect(function () {
    if (typeof window === 'undefined') return
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    var el = ref.current
    if (!el) return

    var ticking = false

    function apply() {
      ticking = false
      // Factor bajo (0.18) y tope de 26px -- se nota el "despegue" del
      // texto respecto del logo (que no se mueve) al hacer scroll, sin
      // que se vaya lejos ni rompa la lectura.
      var offset = Math.min(26, window.scrollY * 0.18)
      el.style.transform = 'translateY(' + (-offset) + 'px)'
      el.style.opacity = String(Math.max(0, 1 - window.scrollY / 220))
    }

    function onScroll() {
      if (ticking) return
      ticking = true
      requestAnimationFrame(apply)
    }

    apply()
    window.addEventListener('scroll', onScroll, { passive: true })
    return function () {
      window.removeEventListener('scroll', onScroll)
    }
  }, [ref])
}

export default function SelectionHero() {
  var kickerRef = useRef(null)
  useKickerParallax(kickerRef)

  return (
    <header className="rk-shero">
      <img
        src="/landing/retroke-logo-oficial-neon.png"
        alt="RETROKE"
        className="rk-shero-wordmark"
      />

      <p className="rk-shero-kicker" ref={kickerRef}>El karaoke cambió para siempre</p>

      <style>{`
        .rk-shero {
          position: relative;
          z-index: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          gap: 0;
        }
        .rk-shero-wordmark {
          margin: 0;
          height: clamp(118px, 42vw, 216px);
          width: auto;
          display: block;
          filter: drop-shadow(0 0 26px rgba(139,92,246,0.45)) drop-shadow(0 0 50px rgba(233,30,140,0.28));
          animation: rkSheroGlow 4.5s ease-in-out infinite, rkSheroFadeIn 0.6s ease 0.13s both;
        }
        @keyframes rkSheroGlow {
          0%, 100% { filter: drop-shadow(0 0 26px rgba(139,92,246,0.45)) drop-shadow(0 0 50px rgba(233,30,140,0.28)); }
          50% { filter: drop-shadow(0 0 38px rgba(139,92,246,0.65)) drop-shadow(0 0 64px rgba(233,30,140,0.42)); }
        }
        .rk-shero-kicker {
          /* transform/opacity los controla useKickerParallax por JS (scroll)
             -- a proposito SIN animation acá, para que la animacion de
             entrada no le pise el valor calculado en cada frame (una
             animation con fill-mode:both gana por sobre un inline style
             mientras esta "sostenida", asi que el parallax nunca se veria
             si esto tuviera su propio keyframe de fade-in). */
          margin: 0;
          font-family: 'Poppins', system-ui, sans-serif;
          font-size: clamp(16px, 5vw, 26px);
          font-weight: 700;
          line-height: 1.25;
          color: #fff;
          text-shadow: 0 1px 12px rgba(0,0,0,0.55);
          will-change: transform, opacity;
        }
        @keyframes rkSheroFadeIn {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .rk-shero-wordmark {
            animation: none;
          }
        }
      `}</style>
    </header>
  )
}

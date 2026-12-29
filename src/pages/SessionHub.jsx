import { WORLD_ENABLED } from '../lib/features'
import { useEffect } from 'react'
import { useRetrokeFont } from '../lib/fonts'
import RetroNeonBg from '../components/RetroNeonBg'
import { RETROKE_STYLES } from '../components/retroke/retrokeStyles'
import RetrokeNavbar from '../components/RetrokeNavbar'
import SelectionHero from '../components/SelectionHero'
import RoomFinder from '../components/RoomFinder'
import RetroEqualizer from '../components/RetroEqualizer'
import HeroBackdropPhoto from '../components/HeroBackdropPhoto'

// Portada de retroke.cl (sin ?bar/?ws). No lista las salas activas: se busca con
// nombre y PIN (RoomFinder) y recien ahi aparece la sala.

// Mismos 3 links de siempre (RetrokeNavbar.DEFAULT_LINKS) + un acceso
// directo a "Ingresar a Retroke" (/dj, la misma pantalla de login que ya usan
// LandingPage/WelcomePage) -- pedido explicito: alguien que llega a la
// pantalla de seleccion de salas y quiere ABRIR una sala como DJ no tenia
// forma de hacerlo sin salir a /inicio primero. Se arma esta lista aca (no
// se toca el default de RetrokeNavbar) porque ese componente es
// compartido y el resto de las pantallas que lo usen a futuro no
// necesariamente quieren este link.
var SESSION_HUB_NAV_LINKS = [
  { key: 'inicio', label: 'Inicio', href: '/inicio' },
  ...(WORLD_ENABLED ? [{ key: 'world', label: 'Retroke World', href: '/world', pulse: true }] : []),
  { key: 'precios', label: 'Precio', href: '/precios' },
  { key: 'dj', label: 'Karaoke DJ', href: '/dj' }
]

export default function SessionHub() {
  useRetrokeFont()

  useEffect(function () {
    var played = false
    var audio = new Audio('/sounds/welcome.mp3')
    var timeoutId = null

    function playOnce() {
      if (played) return
      played = true
      audio.play().catch(function () {})
      document.removeEventListener('pointerdown', playOnce)
      document.removeEventListener('keydown', playOnce)
    }

    timeoutId = setTimeout(playOnce, 3000)
    document.addEventListener('pointerdown', playOnce)
    document.addEventListener('keydown', playOnce)

    return function () {
      clearTimeout(timeoutId)
      document.removeEventListener('pointerdown', playOnce)
      document.removeEventListener('keydown', playOnce)
    }
  }, [])

  return (
    <div className="min-h-screen relative overflow-x-hidden flex flex-col items-center px-5 sm:px-8 lg:px-14 pt-20 sm:pt-24 pb-12" style={{ background: 'var(--rk-bg-gradient, #05030a)' }}>
      <style>{RETROKE_STYLES}</style>
      <RetroNeonBg />
      {/* HeroBackdropPhoto vive ahora como hijo directo de la raiz (no
          dentro de rk-hub-page) a proposito -- ver comentario largo en
          HeroBackdropPhoto.jsx: es la unica forma de que el ecualizador
          quede delante de la foto pero detras del texto del hero. */}
      <HeroBackdropPhoto />
      <RetroEqualizer />

      <RetrokeNavbar active={null} links={SESSION_HUB_NAV_LINKS} />

      <div className="rk-hub-page">
        <div className="rk-hub-hero-wrap">
          <SelectionHero />
        </div>

        <main className="rk-hub-rooms">
          <RoomFinder />
        </main>
      </div>

      <a
        href="/downloads/retroke.apk"
        download
        className="apk-download-btn"
        title="Descargar la app de Retroke para Android"
      >
        <span className="apk-download-inner">
          <img src="/landing/retroke-mic-icon.png" alt="" className="apk-download-icon" />
          <span className="apk-download-text">
            <span className="apk-download-line1">Descarga</span>
            <span className="apk-download-line2">APK</span>
          </span>
        </span>
        <span className="apk-download-ring" />
      </a>

      <style>{`
        .rk-hub-page {
          position: relative;
          /* z-index 25: por encima del ecualizador (z:20) -- todo lo de
             aca adentro (texto del hero, busqueda, grilla de salas) debe
             pintarse por delante de las barras del ecualizador. La foto
             de fondo (HeroBackdropPhoto) ya no vive aca adentro, quedo
             como hermano a nivel raiz con z-index 15 (ver SessionHub
             arriba y el comentario en HeroBackdropPhoto.jsx). */
          z-index: 25;
          width: 100%;
          max-width: 1280px;
          display: flex;
          flex-direction: column;
          align-items: center;
        }

        .rk-hub-hero-wrap {
          position: relative;
          z-index: 1;
          width: 100%;
          max-width: 860px;
          min-height: 420px;
          display: flex;
          align-items: center;
          justify-content: center;
          padding-bottom: 36px;
        }
        @media (min-width: 1024px) {
          .rk-hub-hero-wrap { max-width: 980px; min-height: 520px; padding-bottom: 44px; }
        }

        /* Zona de salas: mismo estilo del panel Karaoke DJ y las tarjetas. */
        .rk-hub-rooms { width: 100%; padding-top: 14px; max-width: 1040px; font-family: 'Poppins', system-ui, sans-serif; color: #fff; padding-bottom: 72px; }

        .apk-download-btn {
          position: fixed;
          right: clamp(14px, 3vw, 32px);
          bottom: clamp(14px, 3vh, 32px);
          z-index: 40;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px 20px 10px 12px;
          border-radius: 999px;
          text-decoration: none;
          background: linear-gradient(160deg, rgba(20,10,30,0.95), rgba(10,6,16,0.95));
          border: 2px solid rgba(233,30,140,0.7);
          box-shadow:
            0 0 18px 2px rgba(233,30,140,0.55),
            0 0 36px 6px rgba(139,92,246,0.35),
            0 10px 24px -10px rgba(0,0,0,0.8);
          animation: apkFloat3d 3.6s ease-in-out infinite;
          transform-style: preserve-3d;
          perspective: 600px;
        }
        .apk-download-btn:hover {
          animation-play-state: paused;
          transform: rotateY(0deg) rotateX(0deg) translateY(-4px) scale(1.05);
          box-shadow:
            0 0 26px 4px rgba(233,30,140,0.8),
            0 0 48px 10px rgba(139,92,246,0.5),
            0 14px 28px -10px rgba(0,0,0,0.85);
        }
        @keyframes apkFloat3d {
          0%, 100% { transform: rotateY(-8deg) rotateX(3deg) translateY(0px); }
          25% { transform: rotateY(4deg) rotateX(-2deg) translateY(-6px); }
          50% { transform: rotateY(8deg) rotateX(3deg) translateY(0px); }
          75% { transform: rotateY(-4deg) rotateX(-2deg) translateY(-6px); }
        }
        .apk-download-inner {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .apk-download-icon {
          width: 34px;
          height: 34px;
          object-fit: contain;
          filter: drop-shadow(0 0 6px rgba(233,30,140,0.9));
          animation: apkIconPulse 2.2s ease-in-out infinite;
        }
        @keyframes apkIconPulse {
          0%, 100% { filter: drop-shadow(0 0 6px rgba(233,30,140,0.9)); }
          50% { filter: drop-shadow(0 0 12px rgba(244,208,63,1)); }
        }
        .apk-download-text {
          display: flex;
          flex-direction: column;
          line-height: 1.05;
        }
        .apk-download-line1 {
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 2px;
          text-transform: uppercase;
          color: #c3bcd4;
        }
        .apk-download-line2 {
          font-size: 16px;
          font-weight: 900;
          letter-spacing: 1px;
          background: linear-gradient(90deg, #F4D03F, #E91E8C, #8B5CF6, #F4D03F);
          background-size: 300% auto;
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          animation: apkTextShimmer 3s linear infinite;
        }
        @keyframes apkTextShimmer {
          0% { background-position: 0% center; }
          100% { background-position: 300% center; }
        }
        .apk-download-ring {
          position: absolute;
          inset: -3px;
          border-radius: 999px;
          border: 1.5px solid rgba(244,208,63,0.5);
          pointer-events: none;
          animation: apkRingPulse 2.2s ease-out infinite;
        }
        @keyframes apkRingPulse {
          0% { opacity: 0.8; transform: scale(1); }
          100% { opacity: 0; transform: scale(1.18); }
        }
        @media (max-width: 480px) {
          .apk-download-line1 { font-size: 9px; }
          .apk-download-line2 { font-size: 14px; }
          .apk-download-icon { width: 28px; height: 28px; }
        }
      `}</style>
    </div>
  )
}

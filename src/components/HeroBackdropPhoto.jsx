// HeroBackdropPhoto: la foto grupal (4 personas, luz neon) como fondo de toda la
// primera pantalla de la portada, para que el logo y el buscador queden sobre
// una sola imagen. Abajo se funde con el fondo de la pagina, sin corte.
//
// Es hijo directo de la raiz de SessionHub (no del bloque de texto) para poder
// quedar detras del ecualizador (z-index 20) y del texto (z-index 25).
export default function HeroBackdropPhoto() {
  return (
    <div className="hero-backdrop" aria-hidden="true">
      <div className="hero-backdrop-glow glow-a" />
      <div className="hero-backdrop-glow glow-b" />

      <picture>
        <source srcSet="/landing/hero-group.webp" type="image/webp" />
        <img src="/landing/hero-group.png" alt="" className="hero-backdrop-img" />
      </picture>

      <div className="hero-backdrop-fade" />
      <div className="hero-backdrop-tint" />

      <style>{`
        .hero-backdrop {
          position: absolute;
          top: 0;
          left: 50%;
          width: 100vw;
          height: max(100dvh, 720px);
          max-height: 100%;
          transform: translateX(-50%);
          z-index: 15;
          overflow: hidden;
          pointer-events: none;
        }

        .hero-backdrop-glow {
          position: absolute;
          border-radius: 50%;
          filter: blur(70px);
          opacity: 0.4;
          animation: heroBackdropPulse 6s ease-in-out infinite;
        }
        .glow-a {
          top: 4%;
          left: 12%;
          width: 30%;
          height: 44%;
          background: #E91E8C;
        }
        .glow-b {
          bottom: 2%;
          right: 10%;
          width: 28%;
          height: 42%;
          background: #22D3EE;
          animation-delay: -3s;
        }
        @keyframes heroBackdropPulse {
          0%, 100% { opacity: 0.3; }
          50% { opacity: 0.48; }
        }

        /* Full-bleed: la imagen estira al 100% del ancho de pantalla
           (heredado de .hero-backdrop en 100vw) y cubre el alto disponible
           sin dejar bandas vacias a los costados en ningun breakpoint. */
        .hero-backdrop-img {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
          object-position: 50% 22%;
          transform: translateY(-5%);
          display: block;
          filter: saturate(1.18) contrast(1.06) brightness(0.9);
          opacity: 0.9;
        }

        /* Oscurece el centro, donde van el logo y el buscador, y deja ver las
           caras a los lados. Abajo se funde con el fondo. */
        .hero-backdrop-fade {
          position: absolute;
          inset: 0;
          background:
            linear-gradient(to bottom, transparent 45%, rgba(5,3,10,0.7) 80%, var(--rk-bg-0, #05030a) 100%),
            radial-gradient(ellipse 46% 62% at 50% 58%, rgba(5,3,10,0.82) 0%, rgba(5,3,10,0.6) 55%, transparent 100%);
        }

        /* Tinte de marca para que los tonos de la foto queden coherentes
           con el resto del sistema visual (magenta/violeta), en vez de
           competir como una foto "pegada" con su propia iluminacion. */
        .hero-backdrop-tint {
          position: absolute;
          inset: 0;
          background: radial-gradient(ellipse 70% 60% at 50% 30%, rgba(139,92,246,0.22) 0%, transparent 70%),
            linear-gradient(180deg, rgba(233,30,140,0.1), transparent 40%, rgba(34,211,238,0.08));
          mix-blend-mode: screen;
        }

        @media (max-width: 767px) {
          /* En vertical la foto usa solo la parte de arriba: mas alta, se
             acercaba tanto que cortaba las caras. */
          .hero-backdrop-img { height: 500px; object-position: 50% 10%; opacity: 0.8; }
          .hero-backdrop-fade { background: linear-gradient(to bottom, transparent 60px, rgba(5,3,10,0.7) 260px, var(--rk-bg-0, #05030a) 500px); }
        }

        @media (prefers-reduced-motion: reduce) {
          .hero-backdrop-glow { animation: none; }
        }
      `}</style>
    </div>
  )
}

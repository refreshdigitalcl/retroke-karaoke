import { useMemo, useState } from 'react'
import { useKaraokeSession } from '../contexts/KaraokeSessionContext'
import { getBalancedPhrases } from '../lib/ratingPhrases'
import RetroNeonBg from '../components/RetroNeonBg'

var SCORES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

export default function RateForm() {
  var session = useKaraokeSession()
  var currentSinger = session.currentSinger
  var submitRating = session.submitRating
  var screenMode = session.screenMode
  var hasFeature = session.hasFeature
  var workspaceType = session.workspaceType
  var workspacePlan = session.workspacePlan
  var phrasesEnabled = hasFeature('rating_phrases')
  var isHomeFree = workspaceType === 'HOME' && workspacePlan === 'FREE'

  var selectedState = useState(null)
  var selected = selectedState[0]
  var setSelected = selectedState[1]

  var stepState = useState('score')
  var step = stepState[0]
  var setStep = stepState[1]

  var chosenPhraseState = useState(null)
  var chosenPhrase = chosenPhraseState[0]
  var setChosenPhrase = chosenPhraseState[1]

  var phrases = useMemo(function () { return getBalancedPhrases() }, [currentSinger ? currentSinger.id : null])

  if (screenMode !== 'rating' || !currentSinger) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6 text-center relative" style={{ background: 'var(--rk-bg-gradient, #05030a)' }}>
        <RetroNeonBg />
        <div className="relative z-10">
          <p className="text-4xl mb-4">🎤</p>
          <p className="text-neutral-400">
            Aun no hay votacion abierta. Vuelve cuando termine la cancion.
          </p>
        </div>
      </div>
    )
  }

  function handleSelectPhrase(phraseText) {
    setChosenPhrase(phraseText)
    submitRating(selected, phraseText)
    setStep('sent')
  }

  function handleSkipPhrase() {
    submitRating(selected, null)
    setStep('sent')
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-6 relative" style={{ background: 'var(--rk-bg-gradient, #05030a)' }}>
      <RetroNeonBg />
      <div className="max-w-sm w-full rounded-3xl border-2 border-purple-500 bg-neutral-950/90 p-7 text-center rate-card-in relative z-10">
        <div
          className="w-20 h-20 rounded-full overflow-hidden flex items-center justify-center text-4xl bg-pink-600 mx-auto mb-4"
          style={{ boxShadow: '0 0 22px 5px rgba(233, 30, 140, 0.5)' }}
        >
          {currentSinger.photo ? (
            <img src={currentSinger.photo} alt={currentSinger.name} className="w-full h-full object-cover" />
          ) : (
            currentSinger.avatar
          )}
        </div>

        <p className="text-xl font-extrabold text-white mb-1">
          Como estuvo {currentSinger.name}?
        </p>
        <p className="text-sm text-yellow-400 mb-7">{currentSinger.song}</p>

        {step === 'score' && (
          <>
            <div className="grid grid-cols-5 gap-2 mb-6">
              {SCORES.map(function (score) {
                var isSelected = selected === score
                return (
                  <button
                    key={score}
                    onClick={function () { setSelected(score) }}
                    className={'aspect-square rounded-xl text-2xl font-extrabold border-2 transition-transform ' + (isSelected ? 'score-pop' : '')}
                    style={{
                      background: isSelected ? '#E91E8C' : 'rgba(139, 92, 246, 0.08)',
                      borderColor: isSelected ? '#F4D03F' : 'rgba(139, 92, 246, 0.35)',
                      color: isSelected ? '#fff' : '#e5e5e5',
                      boxShadow: isSelected ? '0 0 18px 3px rgba(233, 30, 140, 0.6)' : 'none'
                    }}
                  >
                    {score}
                  </button>
                )
              })}
            </div>
            <button
              onClick={function () {
                if (phrasesEnabled || isHomeFree) {
                  setStep('phrase')
                } else {
                  handleSkipPhrase()
                }
              }}
              disabled={!selected}
              className="w-full h-12 rounded-xl font-bold text-white text-base disabled:opacity-30 transition-opacity"
              style={{ background: 'linear-gradient(90deg, #E91E8C, #8B5CF6)' }}
            >
              {phrasesEnabled || isHomeFree ? 'Siguiente' : 'Enviar nota'}
            </button>
          </>
        )}

        {step === 'phrase' && phrasesEnabled && (
          <div className="phrase-step-in">
            <p className="text-sm text-purple-300 mb-4">
              Elige una frase para acompañar tu nota (opcional)
            </p>
            <div className="flex flex-col gap-2 max-h-[320px] overflow-y-auto pr-1 mb-4">
              {phrases.map(function (p, i) {
                return (
                  <button
                    key={i}
                    onClick={function () { handleSelectPhrase(p.text) }}
                    className="text-left text-sm px-3 py-2.5 rounded-xl border-2 transition-transform active:scale-95"
                    style={{
                      borderColor: p.kind === 'roast' ? 'rgba(233, 30, 140, 0.4)' : 'rgba(244, 208, 63, 0.4)',
                      background: p.kind === 'roast' ? 'rgba(233, 30, 140, 0.06)' : 'rgba(244, 208, 63, 0.06)',
                      color: '#f0f0f0'
                    }}
                  >
                    {p.text}
                  </button>
                )
              })}
            </div>
            <button
              onClick={handleSkipPhrase}
              className="text-xs underline"
              style={{ color: 'var(--text-muted, #888)' }}
            >
              Enviar solo la nota, sin frase
            </button>
          </div>
        )}

        {step === 'phrase' && !phrasesEnabled && (
          <div className="phrase-step-in">
            <p className="text-sm text-purple-300 mb-4">
              Elige una frase para acompañar tu nota
            </p>
            <div className="relative mb-4">
              <div className="flex flex-col gap-2" style={{ filter: 'blur(3px) brightness(0.5)', pointerEvents: 'none' }}>
                {phrases.slice(0, 4).map(function (p, i) {
                  return (
                    <div
                      key={i}
                      className="text-left text-sm px-3 py-2.5 rounded-xl border-2"
                      style={{
                        borderColor: p.kind === 'roast' ? 'rgba(233, 30, 140, 0.4)' : 'rgba(244, 208, 63, 0.4)',
                        background: p.kind === 'roast' ? 'rgba(233, 30, 140, 0.06)' : 'rgba(244, 208, 63, 0.06)',
                        color: '#f0f0f0'
                      }}
                    >
                      {p.text}
                    </div>
                  )
                })}
              </div>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center gap-2 px-4">
                <span className="text-3xl">🔒</span>
                <p className="text-sm font-bold text-white">Funcion PRO</p>
                <p className="text-xs leading-tight" style={{ color: 'var(--text-muted, #aaa)' }}>
                  Pídele al anfitrión que active Retroke Pro para poder acompañar tu nota con una frase
                </p>
              </div>
            </div>
            <button
              onClick={handleSkipPhrase}
              className="w-full h-11 rounded-xl font-bold text-white text-sm"
              style={{ background: 'linear-gradient(90deg, #E91E8C, #8B5CF6)' }}
            >
              Enviar nota
            </button>
          </div>
        )}

        {step === 'sent' && (
          <div className="sent-in py-4">
            <p className="text-5xl mb-3">🎉</p>
            <p className="text-lg font-bold text-white">Nota enviada</p>
            {chosenPhrase && (
              <p className="text-sm text-purple-300 mt-2 italic">"{chosenPhrase}"</p>
            )}
            <p className="text-sm text-purple-300 mt-1">Gracias por votar</p>
          </div>
        )}
      </div>

      <style>{`
        .rate-card-in {
          animation: rateCardIn 0.5s ease-out;
        }
        @keyframes rateCardIn {
          from { opacity: 0; transform: translateY(16px) scale(0.97); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .score-pop {
          animation: scorePop 0.35s ease-out;
        }
        @keyframes scorePop {
          0% { transform: scale(1); }
          40% { transform: scale(1.15); }
          100% { transform: scale(1); }
        }
        .phrase-step-in {
          animation: phraseStepIn 0.35s ease-out;
        }
        @keyframes phraseStepIn {
          from { opacity: 0; transform: translateX(12px); }
          to { opacity: 1; transform: translateX(0); }
        }
        .sent-in {
          animation: sentIn 0.5s ease-out;
        }
        @keyframes sentIn {
          from { opacity: 0; transform: scale(0.85); }
          to { opacity: 1; transform: scale(1); }
        }
      `}</style>
    </div>
  )
}

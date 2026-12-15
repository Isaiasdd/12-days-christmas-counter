import { useRef, useState, type FormEvent } from 'react';
import { ChevronDown, Play, User } from 'lucide-react';
import {
  TOTAL_REPS,
  TOTAL_ROUNDS,
  TREE_MOVEMENTS,
} from '../data/christmasWorkout';
import { loadLastAthleteName } from '../lib/storage';
import { EchoLogo } from './EchoLogo';

interface SetupScreenProps {
  onStart: (athleteName: string) => Promise<void>;
}

export function SetupScreen({ onStart }: SetupScreenProps) {
  const [name, setName] = useState<string>(() => loadLastAthleteName());
  const [showMovements, setShowMovements] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [shakeCount, setShakeCount] = useState(0);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setValidationError('Informe seu nome para iniciar o cronômetro.');
      setShakeCount((c) => c + 1);
      nameInputRef.current?.focus();
      return;
    }
    setValidationError(null);
    setSubmitting(true);
    try {
      await onStart(trimmed);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[#09090B] text-[#FAFAFA]">
      <a
        href="#main-setup"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#F5C518] focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-[#09090B]"
      >
        Pular para o conteúdo
      </a>

      {/* Clean Minimal Brand Header */}
      <header className="pt-safe px-5 pb-2">
        <div className="animate-plate-enter mx-auto flex w-full max-w-md items-center gap-3.5 pt-3">
          <EchoLogo size="md" />
          <div className="min-w-0">
            <p
              translate="no"
              className="text-[11px] font-extrabold tracking-[0.2em] text-[#F5C518]"
            >
              ECHO BOX · NATAL 2026
            </p>
            <h1
              translate="no"
              className="font-display mt-0.5 text-4xl leading-[0.95] font-extrabold tracking-tight text-white"
            >
              12 DAYS OF CHRISTMAS
            </h1>
          </div>
        </div>
      </header>

      {/* Main Setup Content */}
      <main
        id="main-setup"
        className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pt-6 pb-32"
      >
        <form
          id="christmas-setup-form"
          onSubmit={handleSubmit}
          noValidate
          className="space-y-8"
        >
          {/* Athlete Name Field */}
          <section aria-labelledby="athlete-name-label">
            <label
              id="athlete-name-label"
              htmlFor="athlete-name-input"
              className="mb-2 block text-xs font-bold tracking-wider text-[#A1A1AA] uppercase"
            >
              Nome do atleta
            </label>
            <div
              key={shakeCount}
              className={`relative ${shakeCount > 0 && validationError ? 'animate-error-shake' : ''}`}
            >
              <User
                className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-[#71717A]"
                aria-hidden="true"
              />
              <input
                ref={nameInputRef}
                id="athlete-name-input"
                name="athleteName"
                type="text"
                autoComplete="name"
                autoCapitalize="words"
                enterKeyHint="go"
                maxLength={60}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder="Digite seu nome…"
                aria-invalid={Boolean(validationError)}
                aria-describedby={validationError ? 'athlete-name-error' : undefined}
                className={`h-14 w-full rounded-2xl border bg-[#141417] pr-4 pl-12 text-base font-semibold text-white placeholder-[#71717A] outline-none transition-[border-color,background-color,box-shadow] duration-150 focus:border-[#F5C518] focus:bg-[#19170F] focus:shadow-[0_0_0_4px_rgba(245,197,24,0.14)] ${
                  validationError ? 'border-[#F5C518]' : 'border-white/10'
                }`}
              />
            </div>
            <div aria-live="polite" className="min-h-5 pt-1.5">
              {validationError ? (
                <p id="athlete-name-error" className="text-xs font-semibold text-[#F5C518]">
                  {validationError}
                </p>
              ) : null}
            </div>
          </section>

          {/* Clean Borderless WOD Summary & Movements List */}
          <section aria-labelledby="tree-wod-title">
            <div className="flex items-center justify-between gap-3 pb-3">
              <div>
                <h2
                  id="tree-wod-title"
                  className="font-display text-2xl leading-none font-extrabold text-white"
                >
                  A Árvore de Natal
                </h2>
                <p className="mt-1 text-xs font-medium text-[#A1A1AA] tabular-nums">
                  {TOTAL_ROUNDS} rounds · {TOTAL_REPS} reps · ordem decrescente (R → 1)
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowMovements((v) => !v)}
                aria-expanded={showMovements}
                className="inline-flex h-10 items-center gap-1 rounded-xl px-2.5 text-xs font-bold text-[#A1A1AA] transition-colors hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
              >
                <span>{showMovements ? 'Ocultar' : 'Ver 12'}</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform duration-200 ${
                    showMovements ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
            </div>

            <div className="h-px w-full bg-white/10" aria-hidden="true" />

            {showMovements ? (
              <div className="animate-plate-enter pt-3">
                <div className="mb-3 space-y-0.5 text-xs leading-relaxed text-[#A1A1AA]">
                  <p>Cada round começa pelo número maior e desce até 1.</p>
                  <p>
                    Ex.:{' '}
                    <span className="font-semibold text-[#E4E4E7]">
                      R2 = 2 BMU / Pull-Up → 1 Macho Man Complex
                    </span>
                  </p>
                </div>

                <ol
                  translate="no"
                  className="grid grid-cols-1 gap-x-6 divide-y divide-white/[0.06] sm:grid-cols-2 sm:divide-y-0"
                >
                  {TREE_MOVEMENTS.map((mov) => (
                    <li
                      key={mov.number}
                      className="flex items-center gap-3 py-2 sm:border-b sm:border-white/[0.06]"
                    >
                      <span className="w-6 shrink-0 font-display text-xl leading-none font-extrabold text-[#F5C518] tabular-nums">
                        {String(mov.number).padStart(2, '0')}
                      </span>
                      <span className="truncate text-sm font-medium text-[#E4E4E7]">
                        {mov.name}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            ) : null}
          </section>
        </form>
      </main>

      {/* Soft-Fade Sticky Start CTA */}
      <div className="pb-safe fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#09090B] via-[#09090B]/95 to-transparent px-5 pt-6">
        <div className="mx-auto w-full max-w-md">
          <button
            type="submit"
            form="christmas-setup-form"
            disabled={submitting}
            className="flex h-15 w-full items-center justify-center gap-3 rounded-2xl bg-[#F5C518] px-6 font-display text-2xl font-extrabold tracking-wide text-[#09090B] shadow-[0_10px_30px_rgba(245,197,24,0.22)] transition-[background-color,transform] duration-150 hover:bg-[#FFE042] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE042] focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090B] disabled:opacity-60"
          >
            <Play className="h-6 w-6 fill-current" aria-hidden="true" />
            <span>{submitting ? 'INICIANDO…' : 'DAR PLAY NA ÁRVORE'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

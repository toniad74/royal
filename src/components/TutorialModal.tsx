import React, { useState } from 'react';
import {
  BookOpen,
  X,
  Trophy,
  Target,
  Flame,
  Smartphone,
  Shield,
  Zap,
  RotateCcw,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
}

const SECTIONS = [
  { id: 'overview', label: '1. Com es juga', icon: Trophy },
  { id: 'scoring', label: '2. Camp i Porters', icon: Target },
  { id: 'royale', label: '3. Paret, Gulag i Escuts', icon: Flame },
  { id: 'multi', label: '4. Multidispositiu', icon: Smartphone },
] as const;

type SectionId = (typeof SECTIONS)[number]['id'];

export const TutorialModal: React.FC<Props> = ({ open, onClose }) => {
  const [active, setActive] = useState<SectionId>('overview');

  if (!open) return null;

  const currentIndex = SECTIONS.findIndex((s) => s.id === active);

  const goPrev = () => {
    if (currentIndex > 0) setActive(SECTIONS[currentIndex - 1].id);
  };

  const goNext = () => {
    if (currentIndex < SECTIONS.length - 1) setActive(SECTIONS[currentIndex + 1].id);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="flex w-full max-w-2xl flex-col rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500/15 text-orange-400">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-white">
                Tutorial · 40x20 Royale
              </h2>
              <p className="text-[11px] text-slate-400">
                Guia ràpida per a entrenadors, anotadors i jugadors
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Tancar tutorial"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="grid grid-cols-2 gap-1.5 border-b border-slate-800 bg-slate-950/60 p-3 sm:grid-cols-4">
          {SECTIONS.map((s) => {
            const Icon = s.icon;
            const isActive = active === s.id;
            return (
              <button
                key={s.id}
                onClick={() => setActive(s.id)}
                className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-[11px] font-bold transition ${
                  isActive
                    ? 'border-orange-500 bg-orange-500/15 text-orange-300'
                    : 'border-slate-800 bg-slate-900 text-slate-400 hover:bg-slate-800'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{s.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs sm:text-sm text-slate-300">
          {active === 'overview' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-orange-500/30 bg-orange-500/10 p-4">
                <h3 className="font-black text-orange-300 text-sm mb-1">
                  Què és 40x20 Royale?
                </h3>
                <p className="text-slate-200 leading-relaxed">
                  És un entrenament d'handbol en format <strong>Battle Royale</strong>. Tots els
                  jugadors comencen vius a la <strong>Zona Segura</strong> (la pista) i han de
                  superar rondes d'exercicis sota pressió competitiva fins que només quedi{' '}
                  <strong>1 guanyador</strong> (<em>Victòria Magistral</em>).
                </p>
              </div>

              <div className="space-y-2.5">
                <h4 className="font-black text-white text-xs uppercase tracking-wider">
                  Flux d'una partida pas a pas
                </h4>
                <ol className="space-y-2">
                  {[
                    [
                      'Configura la sessió',
                      "Revisa la plantilla (jugadors de camp i porters), l'ordre dels exercicis, la durada de cada ronda i quants jugadors cauen per ronda.",
                    ],
                    [
                      'Inicia el temporitzador i anota',
                      'Durant la ronda, l’entrenador i els ajudants registren errades, gols i aturades amb un sol toc.',
                    ],
                    [
                      'Tanca la ronda i elimina',
                      "Quan s'acaba el temps (o les sèries), l'entrenador prem «Tancar Ronda i Eliminar». L'aplicació calcula automàticament qui passa a la Zona d'Eliminats.",
                    ],
                    [
                      'Ronda final i guanyador',
                      'Quan queda un sol supervivent (o l’entrenador finalitza la partida), es proclama el guanyador i es mostra el resum estadístic.',
                    ],
                  ].map(([title, desc], i) => (
                    <li
                      key={title}
                      className="flex gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3"
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-orange-500 font-mono text-xs font-black text-slate-950">
                        {i + 1}
                      </span>
                      <div>
                        <div className="font-bold text-white">{title}</div>
                        <p className="text-xs text-slate-400 mt-0.5">{desc}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          )}

          {active === 'scoring' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-red-500/30 bg-red-950/20 p-4 space-y-2">
                <h3 className="font-black text-red-300 text-sm">
                  🤾 Jugadors de camp (Errades individuals)
                </h3>
                <ul className="list-disc pl-5 space-y-1 text-xs text-slate-300">
                  <li>
                    Cada error (llançament fora o al pal, aturada del porter, pèrdua de pilota,
                    passes o dobles) suma <strong className="text-red-400">+1 Errada</strong>.
                  </li>
                  <li>
                    Els gols (<strong className="text-emerald-400">+1 Gol</strong>) serveixen per
                    desempatar i per guanyar l'<strong>Escut MVP</strong>.
                  </li>
                  <li>
                    Els jugadors amb més errades apareixen marcats en vermell com a{' '}
                    <strong className="text-red-400">EN PERILL</strong>.
                  </li>
                  <li>
                    <strong>Desempats:</strong> si hi ha empat al tall d'eliminació, el modal de
                    tancament t'avisa perquè facis un desempat ràpid (1 llançament o 7 m) i marquis
                    manualment qui cau.
                  </li>
                </ul>
              </div>

              <div className="rounded-2xl border border-sky-500/30 bg-sky-950/20 p-4 space-y-2">
                <h3 className="font-black text-sky-300 text-sm">
                  🧤 Porters (Quota mínima d'aturades)
                </h3>
                <ul className="list-disc pl-5 space-y-1 text-xs text-slate-300">
                  <li>
                    Els porters tenen una <strong>quota mínima d'aturades</strong> per ronda (per
                    exemple, 3 o 4 aturades).
                  </li>
                  <li>
                    Marca <strong className="text-emerald-400">+ Aturada</strong> o{' '}
                    <strong className="text-amber-300">Gol Enc.</strong> per calcular el percentatge
                    d'eficàcia i omplir la barra de progrés.
                  </li>
                  <li>
                    Si en tancar la ronda un porter no ha arribat a la quota mínima, queda proposat
                    per passar a la Zona d'Eliminats (sempre ajustable manualment).
                  </li>
                </ul>
              </div>
            </div>
          )}

          {active === 'royale' && (
            <div className="space-y-3">
              <div className="rounded-2xl border border-red-500/30 bg-slate-950/70 p-4">
                <div className="flex items-center gap-2 font-black text-orange-400 text-sm mb-1">
                  <Flame className="h-4 w-4" />
                  Zona d'Eliminats (Paret / Cursa)
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Cap jugador es queda aturat mirant. Quan algú cau eliminat, passa a la{' '}
                  <strong>Zona de Paret</strong> per fer la tasca definida a la ronda (passades
                  ràpides contra la paret, cursa contínua pel perímetre, skipping...).
                </p>
              </div>

              <div className="rounded-2xl border border-emerald-500/30 bg-slate-950/70 p-4">
                <div className="flex items-center gap-2 font-black text-emerald-400 text-sm mb-1">
                  <RotateCcw className="h-4 w-4" />
                  Mode Gulag (Repesca)
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Si el Mode Gulag està activat, un jugador eliminat que completi el repte de la
                  paret pot tornar a la pista. L'entrenador només ha d'obrir la pestanya{' '}
                  <strong>Zona Paret</strong> i prémer <strong>Reviure (Gulag)</strong> (màxim 1
                  repesca per jugador i partida).
                </p>
              </div>

              <div className="rounded-2xl border border-sky-500/30 bg-slate-950/70 p-4">
                <div className="flex items-center gap-2 font-black text-sky-400 text-sm mb-1">
                  <Shield className="h-4 w-4" />
                  Escut MVP de Ronda
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  El jugador de camp amb <strong>0 errades</strong> i més gols en acabar una ronda
                  guanya <strong>+1 Escut</strong>. A la ronda següent, l'escut absorbeix
                  automàticament la seva primera errada.
                </p>
              </div>

              <div className="rounded-2xl border border-purple-500/40 bg-purple-950/20 p-4">
                <div className="flex items-center gap-2 font-black text-purple-300 text-sm mb-1">
                  <Zap className="h-4 w-4" />
                  Esdeveniments de Tempesta
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  En qualsevol moment de la ronda, l'entrenador pot prémer{' '}
                  <strong>Llançar Esdeveniment de Tempesta</strong> per activar una regla sorpresa
                  en directe (<em>Tempesta x2</em>, <em>Mà no dominant</em>, <em>Sense bot</em>,{' '}
                  <em>Contrarellotge 5 s</em> o <em>Llançament picat</em>).
                </p>
              </div>
            </div>
          )}

          {active === 'multi' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-300 leading-relaxed">
                Diversos dispositius poden participar a la mateixa partida en temps real. Només cal
                prémer el botó <strong>SALA XXXX</strong> (icona QR) i escanejar el codi des d'un
                altre mòbil o tauleta.
              </p>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div className="rounded-xl border border-orange-500/30 bg-slate-950/70 p-3">
                  <div className="font-black text-orange-400 text-xs mb-1">Entrenador (Admin)</div>
                  <p className="text-[11px] text-slate-400">
                    Control total: rellotge, tempestes, tancament de rondes, repesques Gulag i
                    anotació.
                  </p>
                </div>
                <div className="rounded-xl border border-sky-500/30 bg-slate-950/70 p-3">
                  <div className="font-black text-sky-400 text-xs mb-1">Anotador (Ajudant)</div>
                  <p className="text-[11px] text-slate-400">
                    Ideal per a un segon entrenador o jugador lesionat. Pot filtrar només{' '}
                    <strong>Camp</strong> o només <strong>Porters</strong>.
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-500/30 bg-slate-950/70 p-3">
                  <div className="font-black text-emerald-400 text-xs mb-1">Marcador TV</div>
                  <p className="text-[11px] text-slate-400">
                    Vista de gran format només de lectura per projectar o posar en una tauleta a la
                    banqueta.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 text-xs text-slate-300 space-y-1.5">
                <div className="font-bold text-white">Consells útils a pista:</div>
                <p>
                  • <strong>Sense conflictes:</strong> cada toc es desa com un esdeveniment
                  independent, així que dues persones poden anotar al mateix segon sense trepitjar-se.
                </p>
                <p>
                  • <strong>Botó Desfer:</strong> cada dispositiu desfà únicament el seu propi
                  últim toc de la ronda actual.
                </p>
                <p>
                  • <strong>Mode Local vs. Firebase:</strong> sense configurar Firebase, funciona en
                  Mode Local (sincronitza pestanyes del mateix navegador). Per connectar mòbils
                  diferents al pavelló, configura el teu projecte des del botó{' '}
                  <strong>Connectar Firebase</strong> a la pantalla d'inici.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer navigation */}
        <div className="flex items-center justify-between border-t border-slate-800 px-5 py-3.5">
          <button
            onClick={goPrev}
            disabled={currentIndex === 0}
            className="flex items-center gap-1 rounded-xl border border-slate-700 px-3 py-2 text-xs font-bold text-slate-300 hover:bg-slate-800 disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" />
            Anterior
          </button>

          <div className="flex items-center gap-1.5">
            {SECTIONS.map((s) => (
              <span
                key={s.id}
                className={`h-2 rounded-full transition-all ${
                  active === s.id ? 'w-5 bg-orange-500' : 'w-2 bg-slate-700'
                }`}
              />
            ))}
          </div>

          {currentIndex < SECTIONS.length - 1 ? (
            <button
              onClick={goNext}
              className="flex items-center gap-1 rounded-xl bg-orange-500 px-4 py-2 text-xs font-black text-slate-950 hover:bg-orange-400"
            >
              Següent
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              onClick={onClose}
              className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-black text-slate-950 hover:bg-emerald-400"
            >
              Entesos!
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

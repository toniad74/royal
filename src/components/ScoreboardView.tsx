import React, { useEffect, useMemo, useState } from 'react';
import { Flame, Shield, Skull, Zap, ArrowLeft, QrCode, Users } from 'lucide-react';
import { GameEvent, RoomState } from '../types/game';
import {
  computeEliminationPreview,
  computeRoundStats,
  formatTime,
  getActiveDrill,
  getRemainingSeconds,
} from '../utils/stats';

interface Props {
  room: RoomState;
  events: GameEvent[];
  canReturnToControls: boolean;
  onReturnToControls: () => void;
  onOpenQr: () => void;
  onLeave: () => void;
}

export const ScoreboardView: React.FC<Props> = ({
  room,
  events,
  canReturnToControls,
  onReturnToControls,
  onOpenQr,
  onLeave,
}) => {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(t);
  }, []);

  const drill = getActiveDrill(room);
  const remainingSec = getRemainingSeconds(room.timer, now);
  const stats = useMemo(() => computeRoundStats(room, events, room.currentRound), [room, events]);
  const preview = useMemo(() => computeEliminationPreview(room, events), [room, events]);

  const aliveField = room.players
    .filter((p) => p.status === 'alive' && p.role === 'field')
    .sort((a, b) => stats[a.id].effectiveMisses - stats[b.id].effectiveMisses || stats[b.id].goals - stats[a.id].goals);
  const aliveGk = room.players.filter((p) => p.status === 'alive' && p.role === 'gk');
  const eliminated = room.players.filter((p) => p.status === 'eliminated');

  return (
    <div className="min-h-screen bg-slate-950 p-4 sm:p-6">
      <div className="mx-auto max-w-7xl space-y-5">
        {/* Header Banner */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-800 bg-gradient-to-r from-slate-900 via-slate-900 to-orange-950/40 p-5">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="rounded-xl bg-orange-500 px-3 py-1 text-xs font-black text-slate-950">
                RONDA {room.currentRound} / {room.drills.length}
              </span>
              <span className="text-sm font-bold text-slate-300">{room.settings.teamName}</span>
              <button
                onClick={onOpenQr}
                className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1 font-mono text-xs font-bold text-orange-400 hover:bg-slate-700"
              >
                <QrCode className="h-3.5 w-3.5" />
                {room.code}
              </button>
            </div>
            <h1 className="mt-2 text-2xl sm:text-4xl font-black text-white">{drill.name}</h1>
            <p className="mt-1 text-sm text-slate-400">
              S'eliminen <strong className="text-red-400">{drill.eliminateCount}</strong> jugadors
              de camp · Quota porter:{' '}
              <strong className="text-sky-400">{drill.gkMinSaves} aturades</strong>
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-center">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">Vius</div>
              <div className="flex items-center justify-center gap-1 font-mono text-3xl font-black text-emerald-400">
                <Users className="h-6 w-6" />
                {aliveField.length + aliveGk.length}
              </div>
            </div>

            <div
              className={`rounded-2xl border px-6 py-3 font-mono text-4xl sm:text-5xl font-black ${
                remainingSec <= 15 && room.timer.running
                  ? 'border-red-500 bg-red-500/20 text-red-300 animate-pulse'
                  : 'border-slate-700 bg-slate-950 text-white'
              }`}
            >
              {formatTime(remainingSec)}
            </div>
          </div>
        </div>

        {/* Storm Event */}
        {room.activeStormEvent && (
          <div className="flex items-center gap-3 rounded-2xl border-2 border-purple-500 bg-purple-500/20 px-5 py-3.5 shadow-lg shadow-purple-500/10">
            <Zap className="h-7 w-7 text-purple-300 shrink-0" />
            <div>
              <div className="text-sm font-black uppercase tracking-wider text-purple-200">
                ESDEVENIMENT DE TEMPESTA: {room.activeStormEvent.title}
              </div>
              <div className="text-sm text-purple-100">{room.activeStormEvent.description}</div>
            </div>
          </div>
        )}

        {/* Main 2-column layout */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {/* Survivors (2 cols) */}
          <div className="lg:col-span-2 space-y-4">
            <div className="rounded-3xl border border-slate-800 bg-slate-900/60 p-5">
              <h2 className="text-sm font-black uppercase tracking-wider text-emerald-400 mb-3">
                Zona Segura · Jugadors de Camp ({aliveField.length})
              </h2>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {aliveField.map((p) => {
                  const s = stats[p.id];
                  const danger = preview.fieldDangerIds.includes(p.id) && s.effectiveMisses > 0;
                  return (
                    <div
                      key={p.id}
                      className={`rounded-2xl border p-3 ${
                        danger
                          ? 'border-red-500 bg-red-500/15 animate-danger'
                          : 'border-slate-800 bg-slate-950/80'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-lg font-black text-slate-300">
                          #{p.number}
                        </span>
                        {p.shields > 0 && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-sky-500/20 px-1.5 py-0.5 text-xs font-bold text-sky-300">
                            <Shield className="h-3.5 w-3.5" /> {p.shields}
                          </span>
                        )}
                      </div>
                      <div className="mt-1 text-base font-extrabold text-white truncate">
                        {p.name}
                      </div>
                      <div className="mt-2 flex items-center justify-between text-xs">
                        <span className="font-bold text-red-400">{s.effectiveMisses} errades</span>
                        <span className="font-bold text-emerald-400">{s.goals} gols</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {aliveGk.length > 0 && (
              <div className="rounded-3xl border border-sky-500/30 bg-slate-900/60 p-5">
                <h2 className="text-sm font-black uppercase tracking-wider text-sky-400 mb-3">
                  Porters · Quota mínima: {drill.gkMinSaves} aturades
                </h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {aliveGk.map((gk) => {
                    const s = stats[gk.id];
                    const ok = s.saves >= drill.gkMinSaves;
                    const pct =
                      drill.gkMinSaves > 0
                        ? Math.min(100, Math.round((s.saves / drill.gkMinSaves) * 100))
                        : 100;
                    return (
                      <div
                        key={gk.id}
                        className="rounded-2xl border border-slate-800 bg-slate-950/80 p-3.5"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="font-extrabold text-white">
                            🧤 #{gk.number} {gk.name}
                          </div>
                          <div
                            className={`font-mono text-lg font-black ${
                              ok ? 'text-emerald-400' : 'text-amber-400'
                            }`}
                          >
                            {s.saves} / {drill.gkMinSaves}
                          </div>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                          <div
                            className={`h-full transition-all ${ok ? 'bg-emerald-400' : 'bg-amber-400'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Eliminated / Wall Zone (1 col) */}
          <div className="rounded-3xl border border-red-500/30 bg-red-950/15 p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-red-400 font-black text-sm uppercase tracking-wider">
                <Skull className="h-4 w-4" />
                Zona d'Eliminats ({eliminated.length})
              </div>
              <div className="mt-2 rounded-xl border border-red-500/30 bg-slate-950/70 p-3 text-xs text-slate-200">
                <div className="flex items-center gap-1.5 font-bold text-orange-400 mb-1">
                  <Flame className="h-3.5 w-3.5" />
                  EXERCICI OBLIGATORI
                </div>
                {drill.wallTask}
              </div>

              <div className="mt-4 space-y-2">
                {eliminated.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">
                    Encara no hi ha ningú eliminat.
                  </p>
                ) : (
                  eliminated.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-slate-950/60 px-3 py-2"
                    >
                      <span className="font-bold text-slate-300 text-sm">
                        #{p.number} {p.name}
                      </span>
                      <span className="text-[11px] font-semibold text-red-400">
                        R{p.eliminatedRound}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between gap-2 pt-4 border-t border-slate-800/80">
              {canReturnToControls ? (
                <button
                  onClick={onReturnToControls}
                  className="flex items-center gap-1.5 rounded-xl bg-slate-800 px-3 py-2 text-xs font-bold text-white hover:bg-slate-700"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Tornar als controls
                </button>
              ) : (
                <button
                  onClick={onLeave}
                  className="rounded-xl bg-slate-800 px-3 py-2 text-xs font-bold text-slate-300 hover:bg-slate-700"
                >
                  Sortir
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

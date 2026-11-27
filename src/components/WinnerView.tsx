import React, { useMemo } from 'react';
import { Trophy, RotateCcw, Home } from 'lucide-react';
import { GameEvent, RoomState } from '../types/game';
import { computeTotalStats } from '../utils/stats';

interface Props {
  room: RoomState;
  events: GameEvent[];
  isAdmin: boolean;
  onRematch: () => Promise<void>;
  onLeave: () => void;
}

export const WinnerView: React.FC<Props> = ({ room, events, isAdmin, onRematch, onLeave }) => {
  const totalStats = useMemo(() => computeTotalStats(room.players, events), [room.players, events]);
  const winners = room.players.filter((p) => room.winnerIds.includes(p.id));

  const ranked = [...room.players].sort((a, b) => {
    const aWin = room.winnerIds.includes(a.id) ? 1 : 0;
    const bWin = room.winnerIds.includes(b.id) ? 1 : 0;
    if (bWin !== aWin) return bWin - aWin;
    const ra = a.eliminatedRound ?? 999;
    const rb = b.eliminatedRound ?? 999;
    if (rb !== ra) return rb - ra;
    return totalStats[b.id].goals - totalStats[a.id].goals;
  });

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 px-4 py-8">
      <div className="mx-auto max-w-4xl">
        {/* Winner Hero */}
        <div className="rounded-3xl border border-amber-500/40 bg-gradient-to-br from-amber-500/15 via-orange-500/10 to-slate-900 p-8 text-center shadow-2xl">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 shadow-lg shadow-amber-500/30">
            <Trophy className="h-9 w-9 text-slate-950" />
          </div>
          <div className="mt-4 text-xs font-black uppercase tracking-widest text-amber-400">
            VICTÒRIA MAGISTRAL 40x20!
          </div>
          <h1 className="mt-2 text-3xl sm:text-5xl font-black text-white">
            {winners.length > 0
              ? winners.map((w) => `#${w.number} ${w.name}`).join(' i ')
              : 'Partida Finalitzada'}
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            {room.settings.teamName} · {room.currentRound}{' '}
            {room.currentRound === 1 ? 'ronda disputada' : 'rondes disputades'}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {isAdmin && (
              <button
                onClick={onRematch}
                className="flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-black text-slate-950 hover:bg-orange-400"
              >
                <RotateCcw className="h-4 w-4" />
                Revenja (Mateixa Sala)
              </button>
            )}
            <button
              onClick={onLeave}
              className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-bold text-slate-200 hover:bg-slate-800"
            >
              <Home className="h-4 w-4" />
              Tornar a l'Inici
            </button>
          </div>
        </div>

        {/* Full Stats Table */}
        <div className="mt-6 overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70">
          <div className="border-b border-slate-800 px-5 py-3.5 text-sm font-black text-white">
            Resum Estadístic de l'Entrenament
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/70 text-slate-400 uppercase">
                <tr>
                  <th className="px-4 py-3">Jugador</th>
                  <th className="px-4 py-3">Estat</th>
                  <th className="px-4 py-3 text-right">Gols / Aturades</th>
                  <th className="px-4 py-3 text-right">Errades / Enc.</th>
                  <th className="px-4 py-3 text-right">Eficàcia</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {ranked.map((p) => {
                  const s = totalStats[p.id];
                  const isWinner = room.winnerIds.includes(p.id);
                  return (
                    <tr key={p.id} className={isWinner ? 'bg-amber-500/10' : ''}>
                      <td className="px-4 py-3 font-bold text-white">
                        <span className="font-mono text-slate-400 mr-2">#{p.number}</span>
                        {p.role === 'gk' ? '🧤 ' : ''}
                        {p.name}
                      </td>
                      <td className="px-4 py-3">
                        {isWinner ? (
                          <span className="rounded-md bg-amber-500/20 px-2 py-0.5 font-black text-amber-300">
                            GUANYADOR
                          </span>
                        ) : (
                          <span className="text-slate-400">Eliminat R{p.eliminatedRound}</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-emerald-400">
                        {p.role === 'gk' ? `${s.saves} atur.` : `${s.goals} gols`}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-red-400">
                        {p.role === 'gk' ? `${s.conceded} enc.` : `${s.misses} err.`}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-slate-200">
                        {p.role === 'gk' ? `${s.savePct}%` : `${s.shotPct}%`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

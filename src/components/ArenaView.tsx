import React, { useEffect, useMemo, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  QrCode,
  Undo2,
  Zap,
  Shield,
  Skull,
  LogOut,
  Monitor,
  CheckCircle2,
  XCircle,
  Trophy,
  Plus,
  Flame,
  BookOpen,
} from 'lucide-react';
import { DeviceRole, EventType, GameEvent, RoomState, ScoreFilter } from '../types/game';
import { STORM_EVENTS } from '../data/defaults';
import {
  computeEliminationPreview,
  computeRoundStats,
  formatTime,
  getActiveDrill,
  getRemainingSeconds,
} from '../utils/stats';
import { CloseRoundModal } from './CloseRoundModal';

interface Props {
  room: RoomState;
  events: GameEvent[];
  deviceRole: DeviceRole;
  deviceId: string;
  deviceLabel: string;
  firebaseConnected: boolean;
  onRecordEvent: (playerId: string, type: EventType) => Promise<void>;
  onUndo: () => Promise<void>;
  onUpdateRoom: (patch: Partial<RoomState>) => Promise<void>;
  onOpenQr: () => void;
  onOpenTutorial: () => void;
  onSwitchToScoreboard: () => void;
  onLeave: () => void;
}

export const ArenaView: React.FC<Props> = ({
  room,
  events,
  deviceRole,
  deviceId,
  deviceLabel,
  firebaseConnected,
  onRecordEvent,
  onUndo,
  onUpdateRoom,
  onOpenQr,
  onOpenTutorial,
  onSwitchToScoreboard,
  onLeave,
}) => {
  const isAdmin = deviceRole === 'admin';
  const [filter, setFilter] = useState<ScoreFilter | 'eliminated'>('all');
  const [now, setNow] = useState(Date.now());
  const [closeModalOpen, setCloseModalOpen] = useState(false);
  const [lastFeedback, setLastFeedback] = useState<string | null>(null);

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(t);
  }, []);

  const drill = getActiveDrill(room);
  const remainingSec = getRemainingSeconds(room.timer, now);
  const roundStats = useMemo(() => computeRoundStats(room, events, room.currentRound), [room, events]);
  const preview = useMemo(() => computeEliminationPreview(room, events), [room, events]);

  const alivePlayers = room.players.filter((p) => p.status === 'alive');
  const eliminatedPlayers = room.players.filter((p) => p.status === 'eliminated');

  const canUndo = useMemo(
    () => events.some((e) => e.deviceId === deviceId && e.round === room.currentRound && !e.reverted),
    [events, deviceId, room.currentRound]
  );

  const flash = (msg: string) => {
    setLastFeedback(msg);
    window.setTimeout(() => setLastFeedback((prev) => (prev === msg ? null : prev)), 1500);
  };

  const handleTap = async (playerId: string, playerName: string, type: EventType) => {
    await onRecordEvent(playerId, type);
    const labels: Record<EventType, string> = {
      miss: `Errada → ${playerName}`,
      goal: `Gol → ${playerName}`,
      save: `Aturada → ${playerName}`,
      conceded: `Gol encaixat → ${playerName}`,
    };
    flash(labels[type]);
  };

  const handleToggleTimer = async () => {
    if (!isAdmin) return;
    if (room.timer.running) {
      const left = getRemainingSeconds(room.timer, Date.now());
      await onUpdateRoom({
        timer: { running: false, remainingSec: left, startedAt: null },
      });
    } else {
      await onUpdateRoom({
        timer: { running: true, remainingSec: remainingSec, startedAt: Date.now() },
      });
    }
  };

  const handleAddTime = async (sec: number) => {
    if (!isAdmin) return;
    const nextSec = Math.max(0, remainingSec + sec);
    await onUpdateRoom({
      timer: {
        running: room.timer.running,
        remainingSec: nextSec,
        startedAt: room.timer.running ? Date.now() : null,
      },
    });
  };

  const handleResetTimer = async () => {
    if (!isAdmin) return;
    await onUpdateRoom({
      timer: { running: false, remainingSec: drill.durationSec, startedAt: null },
    });
  };

  const handleRandomStorm = async () => {
    if (!isAdmin) return;
    const pool = STORM_EVENTS.filter((e) => e.id !== room.activeStormEvent?.id);
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    await onUpdateRoom({ activeStormEvent: chosen });
  };

  const handleClearStorm = async () => {
    if (!isAdmin) return;
    await onUpdateRoom({ activeStormEvent: null });
  };

  const handleConfirmCloseRound = async (
    eliminatedIds: string[],
    mvpId: string | null,
    finishMatch: boolean
  ) => {
    const nextRound = room.currentRound + 1;
    const nextDrillIdx = Math.min(nextRound - 1, room.drills.length - 1);
    const nextDrill = room.drills[nextDrillIdx];

    const updatedPlayers = room.players.map((p) => {
      if (eliminatedIds.includes(p.id)) {
        return {
          ...p,
          status: 'eliminated' as const,
          eliminatedRound: room.currentRound,
          eliminationReason:
            p.role === 'gk'
              ? `No ha arribat a ${drill.gkMinSaves} aturades`
              : `Errades a ${drill.name}`,
        };
      }
      if (p.status === 'alive') {
        const s = roundStats[p.id];
        const usedShield = p.shields > 0 && s.misses > 0 ? 1 : 0;
        const gainedShield = mvpId === p.id ? 1 : 0;
        return {
          ...p,
          shields: Math.max(0, p.shields - usedShield + gainedShield),
        };
      }
      return p;
    });

    const survivors = updatedPlayers.filter((p) => p.status === 'alive');
    const shouldFinish = finishMatch || survivors.length <= 1;

    await onUpdateRoom({
      players: updatedPlayers,
      status: shouldFinish ? 'finished' : 'playing',
      currentRound: shouldFinish ? room.currentRound : nextRound,
      winnerIds: shouldFinish ? survivors.map((s) => s.id) : [],
      activeStormEvent: null,
      timer: {
        running: false,
        remainingSec: nextDrill.durationSec,
        startedAt: null,
      },
    });
  };

  const handleReviveGulag = async (playerId: string) => {
    if (!isAdmin || !room.settings.gulagEnabled) return;
    const updatedPlayers = room.players.map((p) =>
      p.id === playerId
        ? { ...p, status: 'alive' as const, gulagUsed: true, eliminatedRound: null }
        : p
    );
    await onUpdateRoom({ players: updatedPlayers });
    flash('Jugador repescat del Gulag!');
  };

  const handleFinishNow = async () => {
    if (!isAdmin) return;
    const survivors = room.players.filter((p) => p.status === 'alive');
    await onUpdateRoom({
      status: 'finished',
      winnerIds: survivors.map((s) => s.id),
      timer: { ...room.timer, running: false, startedAt: null },
    });
  };

  const visibleAlive = alivePlayers.filter((p) => {
    if (filter === 'field') return p.role === 'field';
    if (filter === 'gk') return p.role === 'gk';
    return true;
  });

  return (
    <div className="min-h-screen bg-slate-950 pb-28">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/95 px-3 py-2.5 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              onClick={onOpenQr}
              className="flex items-center gap-1.5 rounded-xl border border-orange-500/40 bg-orange-500/10 px-2.5 py-1.5 font-mono text-xs font-black text-orange-400 hover:bg-orange-500/20"
              title="Mostrar QR per unir dispositius"
            >
              <QrCode className="h-4 w-4" />
              SALA {room.code}
            </button>
            <span className="rounded-lg bg-slate-900 px-2 py-1 text-[11px] font-bold text-slate-300 border border-slate-800">
              {isAdmin ? 'Entrenador' : `Anotador (${deviceLabel})`}
            </span>
            {!firebaseConnected && (
              <span className="hidden sm:inline rounded-lg bg-amber-500/15 px-2 py-1 text-[10px] font-bold text-amber-300">
                LOCAL
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={onOpenTutorial}
              className="flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800"
              title="Obrir el tutorial del joc"
            >
              <BookOpen className="h-4 w-4 text-orange-400" />
              <span className="hidden sm:inline">Tutorial</span>
            </button>
            <button
              onClick={onSwitchToScoreboard}
              className="flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-sky-300 hover:bg-slate-800"
            >
              <Monitor className="h-4 w-4" />
              <span className="hidden sm:inline">Marcador TV</span>
            </button>
            <button
              onClick={onLeave}
              className="rounded-xl border border-slate-800 bg-slate-900 p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              title="Sortir de la sala"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-3 pt-4 space-y-4">
        {/* Round & Timer HUD */}
        <section className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 to-slate-900/60 p-4 shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-orange-500 px-2 py-0.5 text-[11px] font-black text-slate-950">
                  RONDA {room.currentRound} / {room.drills.length}
                </span>
                <span className="text-xs font-bold text-emerald-400">
                  {alivePlayers.length} vius
                </span>
                <span className="text-xs font-bold text-red-400">
                  {eliminatedPlayers.length} eliminats
                </span>
              </div>
              <h2 className="mt-1 text-lg sm:text-xl font-black text-white">{drill.name}</h2>
              <p className="text-xs text-slate-400">
                Elimina <strong className="text-red-400">{drill.eliminateCount}</strong> de camp ·
                Quota porter: <strong className="text-sky-400">{drill.gkMinSaves} aturades</strong>
              </p>
            </div>

            {/* Timer */}
            <div className="flex items-center gap-2">
              <div
                className={`rounded-2xl border px-4 py-2 font-mono text-2xl sm:text-3xl font-black tracking-tight ${
                  remainingSec <= 15 && room.timer.running
                    ? 'border-red-500 bg-red-500/20 text-red-300 animate-pulse'
                    : 'border-slate-700 bg-slate-950 text-white'
                }`}
              >
                {formatTime(remainingSec)}
              </div>

              {isAdmin && (
                <div className="flex flex-col gap-1">
                  <div className="flex gap-1">
                    <button
                      onClick={handleToggleTimer}
                      className={`flex items-center justify-center rounded-xl px-3 py-2 text-xs font-black ${
                        room.timer.running
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-emerald-500 text-slate-950'
                      }`}
                    >
                      {room.timer.running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    </button>
                    <button
                      onClick={() => handleAddTime(30)}
                      className="rounded-xl bg-slate-800 px-2 py-2 text-[11px] font-bold text-slate-200 hover:bg-slate-700"
                    >
                      +30 s
                    </button>
                    <button
                      onClick={handleResetTimer}
                      className="rounded-xl bg-slate-800 p-2 text-slate-300 hover:bg-slate-700"
                      title="Reiniciar rellotge"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Active Storm Event Banner */}
          {room.activeStormEvent ? (
            <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-purple-500/50 bg-purple-500/15 px-3 py-2">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-purple-300 shrink-0" />
                <div className="text-xs">
                  <span className="font-black text-purple-200">{room.activeStormEvent.title}: </span>
                  <span className="text-purple-100">{room.activeStormEvent.description}</span>
                </div>
              </div>
              {isAdmin && (
                <button
                  onClick={handleClearStorm}
                  className="text-[11px] font-bold text-purple-300 hover:text-white shrink-0"
                >
                  Treure
                </button>
              )}
            </div>
          ) : (
            isAdmin && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
                <button
                  onClick={handleRandomStorm}
                  className="flex items-center gap-1.5 rounded-xl border border-purple-500/40 bg-purple-500/10 px-3 py-1.5 text-xs font-bold text-purple-300 hover:bg-purple-500/20"
                >
                  <Zap className="h-3.5 w-3.5" />
                  Llançar Esdeveniment de Tempesta
                </button>
                <div className="text-[11px] text-slate-400 truncate">
                  <strong className="text-orange-400">Zona Paret:</strong> {drill.wallTask}
                </div>
              </div>
            )
          )}
        </section>

        {/* Filter Bar + Undo */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {(
              [
                ['all', `Tots (${alivePlayers.length})`],
                ['field', `Camp (${alivePlayers.filter((p) => p.role === 'field').length})`],
                ['gk', `Porters (${alivePlayers.filter((p) => p.role === 'gk').length})`],
                ['eliminated', `Zona Paret (${eliminatedPlayers.length})`],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setFilter(id)}
                className={`whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  filter === id
                    ? id === 'eliminated'
                      ? 'bg-red-500 text-white'
                      : 'bg-orange-500 text-slate-950'
                    : 'bg-slate-900 text-slate-400 border border-slate-800 hover:bg-slate-800'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {lastFeedback && (
              <span className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-semibold text-orange-300">
                {lastFeedback}
              </span>
            )}
            <button
              onClick={onUndo}
              disabled={!canUndo}
              className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-800 disabled:opacity-35"
            >
              <Undo2 className="h-3.5 w-3.5" />
              Desfer
            </button>
          </div>
        </div>

        {/* ALIVE PLAYERS GRID */}
        {filter !== 'eliminated' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {visibleAlive.map((p) => {
              const s = roundStats[p.id];
              const isFieldDanger = p.role === 'field' && preview.fieldDangerIds.includes(p.id) && s.effectiveMisses > 0;
              const isGkDanger = p.role === 'gk' && s.saves < drill.gkMinSaves;
              const gkPctProgress =
                drill.gkMinSaves > 0 ? Math.min(100, Math.round((s.saves / drill.gkMinSaves) * 100)) : 100;

              return (
                <div
                  key={p.id}
                  className={`rounded-2xl border p-3.5 transition ${
                    isFieldDanger
                      ? 'border-red-500/80 bg-red-950/25 animate-danger'
                      : p.role === 'gk'
                      ? 'border-sky-500/30 bg-slate-900/90'
                      : 'border-slate-800 bg-slate-900/80'
                  }`}
                >
                  {/* Card Header */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex h-10 w-10 items-center justify-center rounded-xl font-mono text-base font-black ${
                          p.role === 'gk'
                            ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                            : isFieldDanger
                            ? 'bg-red-500 text-white'
                            : 'bg-slate-800 text-white'
                        }`}
                      >
                        {p.number}
                      </span>
                      <div>
                        <div className="font-bold text-white flex items-center gap-1.5">
                          {p.name}
                          {p.shields > 0 && (
                            <span
                              className="inline-flex items-center gap-0.5 rounded-md bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-bold text-sky-300"
                              title="Escut actiu: anul·la 1 errada"
                            >
                              <Shield className="h-3 w-3" /> {p.shields}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {p.role === 'gk' ? '🧤 PORTER' : `🤾 ${p.position || 'CAMP'}`}
                          {isFieldDanger && (
                            <span className="ml-1.5 font-black text-red-400">· EN PERILL</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Stat Pill */}
                    {p.role === 'field' ? (
                      <div className="text-right">
                        <div className="font-mono text-xl font-black text-red-400 leading-none">
                          {s.effectiveMisses}
                          <span className="text-[10px] font-sans font-semibold text-slate-400 ml-1">
                            errades
                          </span>
                        </div>
                        <div className="text-[11px] font-semibold text-emerald-400 mt-0.5">
                          {s.goals} gols
                        </div>
                      </div>
                    ) : (
                      <div className="text-right">
                        <div
                          className={`font-mono text-xl font-black leading-none ${
                            isGkDanger ? 'text-amber-400' : 'text-emerald-400'
                          }`}
                        >
                          {s.saves}/{drill.gkMinSaves}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {s.savePct}% · {s.conceded} enc.
                        </div>
                      </div>
                    )}
                  </div>

                  {/* GK Progress Bar */}
                  {p.role === 'gk' && (
                    <div className="mb-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full transition-all ${
                          isGkDanger ? 'bg-amber-400' : 'bg-emerald-400'
                        }`}
                        style={{ width: `${gkPctProgress}%` }}
                      />
                    </div>
                  )}

                  {/* Fast-tap Action Buttons */}
                  {p.role === 'field' ? (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => handleTap(p.id, p.name, 'miss')}
                        className="flex items-center justify-center gap-1.5 rounded-xl bg-red-500/20 border border-red-500/40 py-3 text-sm font-black text-red-300 hover:bg-red-500 hover:text-white active:scale-95 transition"
                      >
                        <XCircle className="h-4 w-4" />
                        + Errada
                      </button>
                      <button
                        onClick={() => handleTap(p.id, p.name, 'goal')}
                        className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/35 py-3 text-sm font-black text-emerald-300 hover:bg-emerald-500 hover:text-slate-950 active:scale-95 transition"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        + Gol
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => handleTap(p.id, p.name, 'save')}
                        className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 py-3 text-sm font-black text-emerald-300 hover:bg-emerald-500 hover:text-slate-950 active:scale-95 transition"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        + Aturada
                      </button>
                      <button
                        onClick={() => handleTap(p.id, p.name, 'conceded')}
                        className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-500/15 border border-amber-500/35 py-3 text-sm font-black text-amber-300 hover:bg-amber-500 hover:text-slate-950 active:scale-95 transition"
                      >
                        <Plus className="h-4 w-4" />
                        Gol Enc.
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* ELIMINATED / WALL ZONE */}
        {filter === 'eliminated' && (
          <div className="space-y-3">
            <div className="rounded-2xl border border-red-500/30 bg-red-950/20 p-4">
              <div className="flex items-center gap-2 text-red-400 font-black text-sm">
                <Flame className="h-4 w-4" />
                ZONA D'ELIMINATS (PARET / CURSA)
              </div>
              <p className="mt-1 text-xs text-slate-300">{drill.wallTask}</p>
            </div>

            {eliminatedPlayers.length === 0 ? (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-8 text-center text-sm text-slate-500">
                Encara no hi ha cap jugador eliminat en aquesta partida.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {eliminatedPlayers.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 p-3.5"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 font-mono text-sm font-black text-slate-400">
                        {p.number}
                      </span>
                      <div>
                        <div className="text-sm font-bold text-slate-200">{p.name}</div>
                        <div className="text-[11px] text-slate-400">
                          Eliminat a R{p.eliminatedRound} · {p.eliminationReason || 'Eliminat'}
                        </div>
                      </div>
                    </div>

                    {isAdmin && room.settings.gulagEnabled && !p.gulagUsed && (
                      <button
                        onClick={() => handleReviveGulag(p.id)}
                        className="rounded-xl bg-emerald-500/20 border border-emerald-500/40 px-3 py-1.5 text-xs font-black text-emerald-300 hover:bg-emerald-500 hover:text-slate-950"
                      >
                        Reviure (Gulag)
                      </button>
                    )}
                    {p.gulagUsed && (
                      <span className="text-[10px] font-bold text-slate-500">Gulag utilitzat</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Admin Sticky Bottom Action Bar */}
      {isAdmin && (
        <div className="fixed bottom-0 inset-x-0 z-30 border-t border-slate-800 bg-slate-950/95 p-3 backdrop-blur-md">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-2">
            <button
              onClick={handleFinishNow}
              className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs font-bold text-slate-300 hover:bg-slate-800"
            >
              <Trophy className="h-4 w-4 text-amber-400" />
              <span className="hidden sm:inline">Finalitzar Partida</span>
            </button>

            <button
              onClick={() => setCloseModalOpen(true)}
              className="flex flex-1 sm:flex-none items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-red-600 to-orange-500 px-6 py-3 text-sm font-black text-white shadow-lg shadow-red-600/25 hover:brightness-110"
            >
              <Skull className="h-5 w-5" />
              Tancar Ronda {room.currentRound} i Eliminar
            </button>
          </div>
        </div>
      )}

      {closeModalOpen && (
        <CloseRoundModal
          open={closeModalOpen}
          room={room}
          events={events}
          onClose={() => setCloseModalOpen(false)}
          onConfirmCloseRound={handleConfirmCloseRound}
        />
      )}
    </div>
  );
};

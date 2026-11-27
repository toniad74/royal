import React, { useMemo, useState } from 'react';
import { Skull, Shield, AlertTriangle, Check, X, Trophy } from 'lucide-react';
import { GameEvent, RoomState } from '../types/game';
import { computeEliminationPreview, computeRoundStats, getActiveDrill } from '../utils/stats';

interface Props {
  open: boolean;
  room: RoomState;
  events: GameEvent[];
  onClose: () => void;
  onConfirmCloseRound: (eliminatedIds: string[], mvpId: string | null, finishMatch: boolean) => Promise<void>;
}

export const CloseRoundModal: React.FC<Props> = ({
  open,
  room,
  events,
  onClose,
  onConfirmCloseRound,
}) => {
  const drill = getActiveDrill(room);
  const stats = useMemo(() => computeRoundStats(room, events, room.currentRound), [room, events]);
  const preview = useMemo(() => computeEliminationPreview(room, events), [room, events]);

  const [selectedIds, setSelectedIds] = useState<string[]>(() => [
    ...preview.fieldDangerIds,
    ...preview.gkFailIds,
  ]);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const alivePlayers = room.players.filter((p) => p.status === 'alive');
  const aliveField = alivePlayers
    .filter((p) => p.role === 'field')
    .sort((a, b) => stats[b.id].effectiveMisses - stats[a.id].effectiveMisses || stats[a.id].goals - stats[b.id].goals);
  const aliveGk = alivePlayers.filter((p) => p.role === 'gk');

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const remainingAliveCount = alivePlayers.length - selectedIds.length;
  const remainingFieldCount = aliveField.filter((p) => !selectedIds.includes(p.id)).length;
  const isFinal = remainingFieldCount <= 1 || remainingAliveCount <= 1;

  const handleConfirm = async (forceFinish: boolean) => {
    setSubmitting(true);
    await onConfirmCloseRound(selectedIds, preview.mvpId, forceFinish);
    setSubmitting(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xl rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Skull className="h-5 w-5 text-red-500" />
            <h2 className="text-lg font-black text-white">
              Tancar Ronda {room.currentRound} · {drill.name}
            </h2>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-800">
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="text-xs text-slate-400 mb-4">
          Revisa els jugadors marcats en vermell per enviar-los a la{' '}
          <strong className="text-red-300">Zona d'Eliminats</strong>. Pots tocar qualsevol jugador
          per ajustar-ho manualment (per exemple, després d'un desempat de 7 m).
        </p>

        {preview.hasFieldTie && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
            <div>
              <strong>Hi ha empat a la zona de tall!</strong> Fes un desempat ràpid (1 llançament o
              7 m) i marca a sota qui queda eliminat.
            </div>
          </div>
        )}

        {/* Field Players */}
        <div className="mb-4">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
            Jugadors de Camp (Regla: eliminar-ne {drill.eliminateCount})
          </div>
          <div className="space-y-1.5">
            {aliveField.map((p) => {
              const s = stats[p.id];
              const isSelected = selectedIds.includes(p.id);
              const isMvp = preview.mvpId === p.id && !isSelected;
              return (
                <button
                  key={p.id}
                  onClick={() => toggleSelect(p.id)}
                  className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left transition ${
                    isSelected
                      ? 'border-red-500 bg-red-500/15 text-white'
                      : 'border-slate-800 bg-slate-950/60 text-slate-200 hover:bg-slate-800/80'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-800 font-mono text-xs font-black">
                      {p.number}
                    </span>
                    <div>
                      <div className="text-sm font-bold flex items-center gap-1.5">
                        {p.name}
                        {p.shields > 0 && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] text-sky-300">
                            <Shield className="h-3 w-3" /> {p.shields}
                          </span>
                        )}
                        {isMvp && (
                          <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] text-emerald-300">
                            +1 Escut MVP
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Errades: <strong className="text-red-400">{s.effectiveMisses}</strong>
                        {s.misses !== s.effectiveMisses ? ` (brutes: ${s.misses})` : ''} · Gols:{' '}
                        <strong className="text-emerald-400">{s.goals}</strong>
                      </div>
                    </div>
                  </div>
                  <span
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-black ${
                      isSelected ? 'bg-red-500 text-white' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {isSelected ? 'ELIMINAT' : 'SALVAT'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Goalkeepers */}
        {aliveGk.length > 0 && (
          <div className="mb-4">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Porters (Quota mínima: {drill.gkMinSaves} aturades)
            </div>
            <div className="space-y-1.5">
              {aliveGk.map((gk) => {
                const s = stats[gk.id];
                const isSelected = selectedIds.includes(gk.id);
                const metQuota = s.saves >= drill.gkMinSaves;
                return (
                  <button
                    key={gk.id}
                    onClick={() => toggleSelect(gk.id)}
                    className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left transition ${
                      isSelected
                        ? 'border-red-500 bg-red-500/15 text-white'
                        : 'border-slate-800 bg-slate-950/60 text-slate-200 hover:bg-slate-800/80'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-500/20 font-mono text-xs font-black text-sky-300">
                        {gk.number}
                      </span>
                      <div>
                        <div className="text-sm font-bold">🧤 {gk.name}</div>
                        <div className="text-[11px] text-slate-400">
                          Aturades:{' '}
                          <strong className={metQuota ? 'text-emerald-400' : 'text-red-400'}>
                            {s.saves}/{drill.gkMinSaves}
                          </strong>{' '}
                          ({s.savePct}%) · Gols enc.: {s.conceded}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-black ${
                        isSelected ? 'bg-red-500 text-white' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {isSelected ? 'ELIMINAT' : 'SALVAT'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Wall Zone reminder */}
        <div className="mb-5 rounded-xl border border-slate-800 bg-slate-950/80 p-3 text-xs text-slate-300">
          <span className="font-bold text-orange-400">Zona d'Eliminats: </span>
          {drill.wallTask}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="rounded-xl border border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-300 hover:bg-slate-800"
          >
            Cancel·lar
          </button>

          {isFinal ? (
            <button
              onClick={() => handleConfirm(true)}
              disabled={submitting}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2.5 text-xs font-black text-slate-950 hover:brightness-110"
            >
              <Trophy className="h-4 w-4" />
              Confirmar i Proclamar Guanyador
            </button>
          ) : (
            <button
              onClick={() => handleConfirm(false)}
              disabled={submitting}
              className="flex items-center gap-2 rounded-xl bg-red-500 px-5 py-2.5 text-xs font-black text-white hover:bg-red-400"
            >
              <Check className="h-4 w-4" />
              Confirmar ({selectedIds.length} eliminats) → Següent Ronda
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

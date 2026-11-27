import {
  Drill,
  GameEvent,
  Player,
  PlayerRoundStats,
  PlayerTotalStats,
  RoomState,
  TimerState,
} from '../types/game';

export function getActiveDrill(room: RoomState): Drill {
  const idx = Math.min(Math.max(0, room.currentRound - 1), room.drills.length - 1);
  return room.drills[idx];
}

export function computeRoundStats(
  room: RoomState,
  events: GameEvent[],
  round: number = room.currentRound
): Record<string, PlayerRoundStats> {
  const result: Record<string, PlayerRoundStats> = {};
  const isDouble = Boolean(room.activeStormEvent?.doubleMissPenalty && round === room.currentRound);

  for (const p of room.players) {
    result[p.id] = {
      misses: 0,
      effectiveMisses: 0,
      goals: 0,
      saves: 0,
      conceded: 0,
      savePct: 0,
    };
  }

  for (const ev of events) {
    if (ev.reverted || ev.round !== round) continue;
    const s = result[ev.playerId];
    if (!s) continue;
    if (ev.type === 'miss') s.misses += 1;
    if (ev.type === 'goal') s.goals += 1;
    if (ev.type === 'save') s.saves += 1;
    if (ev.type === 'conceded') s.conceded += 1;
  }

  for (const p of room.players) {
    const s = result[p.id];
    const rawMisses = isDouble ? s.misses * 2 : s.misses;
    s.effectiveMisses = Math.max(0, rawMisses - p.shields);
    const totalShotsFaced = s.saves + s.conceded;
    s.savePct = totalShotsFaced > 0 ? Math.round((s.saves / totalShotsFaced) * 100) : 0;
  }

  return result;
}

export function computeTotalStats(
  players: Player[],
  events: GameEvent[]
): Record<string, PlayerTotalStats> {
  const result: Record<string, PlayerTotalStats> = {};
  for (const p of players) {
    result[p.id] = { misses: 0, goals: 0, saves: 0, conceded: 0, shotPct: 0, savePct: 0 };
  }

  for (const ev of events) {
    if (ev.reverted) continue;
    const s = result[ev.playerId];
    if (!s) continue;
    if (ev.type === 'miss') s.misses += 1;
    if (ev.type === 'goal') s.goals += 1;
    if (ev.type === 'save') s.saves += 1;
    if (ev.type === 'conceded') s.conceded += 1;
  }

  for (const p of players) {
    const s = result[p.id];
    const shots = s.goals + s.misses;
    s.shotPct = shots > 0 ? Math.round((s.goals / shots) * 100) : 0;
    const faced = s.saves + s.conceded;
    s.savePct = faced > 0 ? Math.round((s.saves / faced) * 100) : 0;
  }

  return result;
}

export interface EliminationPreview {
  fieldDangerIds: string[];
  hasFieldTie: boolean;
  tiedFieldIds: string[];
  gkFailIds: string[];
  mvpId: string | null;
}

export function computeEliminationPreview(
  room: RoomState,
  events: GameEvent[]
): EliminationPreview {
  const drill = getActiveDrill(room);
  const stats = computeRoundStats(room, events, room.currentRound);

  const aliveField = room.players.filter((p) => p.status === 'alive' && p.role === 'field');
  const aliveGk = room.players.filter((p) => p.status === 'alive' && p.role === 'gk');

  // Sort field players: worst first (highest effectiveMisses, then fewest goals)
  const sortedField = [...aliveField].sort((a, b) => {
    const sa = stats[a.id];
    const sb = stats[b.id];
    if (sb.effectiveMisses !== sa.effectiveMisses) return sb.effectiveMisses - sa.effectiveMisses;
    return sa.goals - sb.goals;
  });

  const maxToEliminate = Math.max(0, Math.min(drill.eliminateCount, aliveField.length - 1));
  const fieldDangerIds: string[] = [];
  let hasFieldTie = false;
  const tiedFieldIds: string[] = [];

  if (maxToEliminate > 0 && sortedField.length > 1) {
    // Only consider players who have at least 1 effective miss, OR if everyone has 0, still allow selection
    const cutoffPlayer = sortedField[maxToEliminate - 1];
    const nextPlayer = sortedField[maxToEliminate];
    const cutoffStats = stats[cutoffPlayer.id];
    const nextStats = nextPlayer ? stats[nextPlayer.id] : null;

    if (
      nextStats &&
      cutoffStats.effectiveMisses === nextStats.effectiveMisses &&
      cutoffStats.goals === nextStats.goals
    ) {
      hasFieldTie = true;
      for (const p of sortedField) {
        const sp = stats[p.id];
        if (sp.effectiveMisses === cutoffStats.effectiveMisses && sp.goals === cutoffStats.goals) {
          tiedFieldIds.push(p.id);
        }
      }
    }

    for (let i = 0; i < maxToEliminate; i++) {
      fieldDangerIds.push(sortedField[i].id);
    }
  }

  // Goalkeepers below save quota
  const gkFailIds = aliveGk
    .filter((gk) => stats[gk.id].saves < drill.gkMinSaves)
    .map((gk) => gk.id);

  // MVP of the round (0 misses and highest goals among surviving field players)
  let mvpId: string | null = null;
  if (room.settings.mvpShieldEnabled) {
    const candidates = aliveField
      .filter((p) => !fieldDangerIds.includes(p.id) && stats[p.id].misses === 0 && stats[p.id].goals > 0)
      .sort((a, b) => stats[b.id].goals - stats[a.id].goals);
    if (candidates.length > 0) {
      mvpId = candidates[0].id;
    }
  }

  return {
    fieldDangerIds,
    hasFieldTie,
    tiedFieldIds,
    gkFailIds,
    mvpId,
  };
}

export function getRemainingSeconds(timer: TimerState, now: number = Date.now()): number {
  if (!timer.running || !timer.startedAt) {
    return Math.max(0, Math.round(timer.remainingSec));
  }
  const elapsed = Math.floor((now - timer.startedAt) / 1000);
  return Math.max(0, Math.round(timer.remainingSec - elapsed));
}

export function formatTime(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

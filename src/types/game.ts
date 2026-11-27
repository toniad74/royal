export type PlayerRole = 'field' | 'gk';

export type PlayerStatus = 'alive' | 'eliminated';

export type DeviceRole = 'admin' | 'scorer' | 'scoreboard';

export type ScoreFilter = 'all' | 'field' | 'gk';

export type EventType = 'miss' | 'goal' | 'save' | 'conceded';

export interface Player {
  id: string;
  name: string;
  number: number;
  role: PlayerRole;
  position?: string; // PORTER, CENTRAL, LATERAL, EXTREM, PIVOT
  status: PlayerStatus;
  shields: number; // Escudo MVP: anula 1 fallo al evaluar la ronda
  gulagUsed: boolean; // Si ya fue repescado una vez
  eliminatedRound: number | null;
  eliminationReason?: string;
}

export interface Drill {
  id: string;
  name: string;
  description: string;
  durationSec: number;
  eliminateCount: number; // Cuántos jugadores de campo se eliminan al cerrar ronda
  gkMinSaves: number; // Cuota mínima de paradas para porteros en esta ronda
  wallTask: string; // Castigo o reto para la Zona de Eliminados
}

export interface StormEvent {
  id: string;
  title: string;
  description: string;
  doubleMissPenalty?: boolean;
}

export interface GameEvent {
  id: string;
  roomCode: string;
  round: number;
  playerId: string;
  type: EventType;
  deviceId: string;
  deviceLabel: string;
  timestamp: number;
  reverted?: boolean;
}

export interface RoomSettings {
  gulagEnabled: boolean;
  mvpShieldEnabled: boolean;
  teamName: string;
}

export interface TimerState {
  running: boolean;
  remainingSec: number;
  startedAt: number | null; // epoch ms cuando se pulsó Play
}

export interface RoomState {
  code: string;
  status: 'lobby' | 'playing' | 'finished';
  currentRound: number; // 1-based
  players: Player[];
  drills: Drill[];
  settings: RoomSettings;
  timer: TimerState;
  activeStormEvent: StormEvent | null;
  winnerIds: string[];
  createdAt: number;
  updatedAt: number;
}

export interface PlayerRoundStats {
  misses: number;
  effectiveMisses: number; // Tras aplicar doble penalización o escudos
  goals: number;
  saves: number;
  conceded: number;
  savePct: number;
}

export interface PlayerTotalStats {
  misses: number;
  goals: number;
  saves: number;
  conceded: number;
  shotPct: number;
  savePct: number;
}

export interface FirebaseConfigData {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

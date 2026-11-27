import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  addDoc,
  onSnapshot,
  query,
  orderBy,
  where,
  getDocs,
} from 'firebase/firestore';
import { Drill, GameEvent, Player, RoomState } from '../types/game';
import { getDb } from './firebase';

const DEVICE_ID_KEY = 'hbr_device_id_v1';
const ROSTER_KEY = 'hbr_saved_roster_v2_molins';
const DRILLS_KEY = 'hbr_saved_drills_v2_ca';
const LOCAL_ROOM_PREFIX = 'hbr_local_room_';
const LOCAL_EVENTS_PREFIX = 'hbr_local_events_';

const channel =
  typeof window !== 'undefined' && 'BroadcastChannel' in window
    ? new BroadcastChannel('hbr_local_sync_v1')
    : null;

export function getDeviceId(): string {
  let id = localStorage.getItem(DEVICE_ID_KEY);
  if (!id) {
    id = 'dev_' + Math.random().toString(36).slice(2, 10);
    localStorage.setItem(DEVICE_ID_KEY, id);
  }
  return id;
}

export function generateRoomCode(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export function loadSavedRoster(): Omit<Player, 'status' | 'shields' | 'gulagUsed' | 'eliminatedRound'>[] | null {
  try {
    const raw = localStorage.getItem(ROSTER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveRosterToLocal(players: Player[]): void {
  const minimal = players.map(({ id, name, number, role, position }) => ({
    id,
    name,
    number,
    role,
    position,
  }));
  localStorage.setItem(ROSTER_KEY, JSON.stringify(minimal));
}

export function loadSavedDrills(): Drill[] | null {
  try {
    const raw = localStorage.getItem(DRILLS_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveDrillsToLocal(drills: Drill[]): void {
  localStorage.setItem(DRILLS_KEY, JSON.stringify(drills));
}

// ---------- Local Storage Helpers ----------
function readLocalRoom(code: string): RoomState | null {
  try {
    const raw = localStorage.getItem(LOCAL_ROOM_PREFIX + code);
    return raw ? (JSON.parse(raw) as RoomState) : null;
  } catch {
    return null;
  }
}

function writeLocalRoom(room: RoomState): void {
  localStorage.setItem(LOCAL_ROOM_PREFIX + room.code, JSON.stringify(room));
  channel?.postMessage({ type: 'room_updated', code: room.code });
}

function readLocalEvents(code: string): GameEvent[] {
  try {
    const raw = localStorage.getItem(LOCAL_EVENTS_PREFIX + code);
    return raw ? (JSON.parse(raw) as GameEvent[]) : [];
  } catch {
    return [];
  }
}

function writeLocalEvents(code: string, events: GameEvent[]): void {
  localStorage.setItem(LOCAL_EVENTS_PREFIX + code, JSON.stringify(events));
  channel?.postMessage({ type: 'events_updated', code });
}

// ---------- Unified Store API (Firestore or Local) ----------
export async function createRoom(room: RoomState): Promise<void> {
  const db = getDb();
  if (db) {
    await setDoc(doc(db, 'rooms', room.code), room);
  } else {
    writeLocalRoom(room);
    writeLocalEvents(room.code, []);
  }
}

export async function roomExists(code: string): Promise<boolean> {
  const cleanCode = code.trim();
  if (!cleanCode) return false;
  const db = getDb();
  if (db) {
    const snap = await getDoc(doc(db, 'rooms', cleanCode));
    return snap.exists();
  }
  return readLocalRoom(cleanCode) !== null;
}

export async function updateRoom(code: string, patch: Partial<RoomState>): Promise<void> {
  const db = getDb();
  const payload = { ...patch, updatedAt: Date.now() };
  if (db) {
    await updateDoc(doc(db, 'rooms', code), payload);
  } else {
    const current = readLocalRoom(code);
    if (!current) return;
    writeLocalRoom({ ...current, ...payload });
  }
}

export async function addGameEvent(event: Omit<GameEvent, 'id'>): Promise<void> {
  const db = getDb();
  if (db) {
    await addDoc(collection(db, 'rooms', event.roomCode, 'events'), event);
  } else {
    const events = readLocalEvents(event.roomCode);
    const newEvent: GameEvent = {
      ...event,
      id: 'ev_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
    };
    events.push(newEvent);
    writeLocalEvents(event.roomCode, events);
  }
}

export async function undoLastDeviceEvent(
  roomCode: string,
  deviceId: string,
  round: number
): Promise<boolean> {
  const db = getDb();
  if (db) {
    const q = query(
      collection(db, 'rooms', roomCode, 'events'),
      where('deviceId', '==', deviceId),
      where('round', '==', round)
    );
    const snap = await getDocs(q);
    const active = snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<GameEvent, 'id'>) }))
      .filter((e) => !e.reverted)
      .sort((a, b) => b.timestamp - a.timestamp);
    if (active.length === 0) return false;
    await updateDoc(doc(db, 'rooms', roomCode, 'events', active[0].id), { reverted: true });
    return true;
  } else {
    const events = readLocalEvents(roomCode);
    for (let i = events.length - 1; i >= 0; i--) {
      if (events[i].deviceId === deviceId && events[i].round === round && !events[i].reverted) {
        events[i] = { ...events[i], reverted: true };
        writeLocalEvents(roomCode, events);
        return true;
      }
    }
    return false;
  }
}

export function subscribeRoom(
  code: string,
  onRoom: (room: RoomState | null) => void,
  onEvents: (events: GameEvent[]) => void
): () => void {
  const db = getDb();
  if (db) {
    const unsubRoom = onSnapshot(doc(db, 'rooms', code), (snap) => {
      onRoom(snap.exists() ? (snap.data() as RoomState) : null);
    });
    const eventsQuery = query(
      collection(db, 'rooms', code, 'events'),
      orderBy('timestamp', 'asc')
    );
    const unsubEvents = onSnapshot(eventsQuery, (snap) => {
      const list: GameEvent[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<GameEvent, 'id'>),
      }));
      onEvents(list);
    });
    return () => {
      unsubRoom();
      unsubEvents();
    };
  }

  // Local mode: initial emit + BroadcastChannel + storage event listener
  onRoom(readLocalRoom(code));
  onEvents(readLocalEvents(code));

  const onMessage = (ev: MessageEvent) => {
    if (ev.data?.code !== code) return;
    if (ev.data.type === 'room_updated') {
      onRoom(readLocalRoom(code));
    } else if (ev.data.type === 'events_updated') {
      onEvents(readLocalEvents(code));
    }
  };

  const onStorage = (ev: StorageEvent) => {
    if (ev.key === LOCAL_ROOM_PREFIX + code) {
      onRoom(readLocalRoom(code));
    } else if (ev.key === LOCAL_EVENTS_PREFIX + code) {
      onEvents(readLocalEvents(code));
    }
  };

  channel?.addEventListener('message', onMessage);
  window.addEventListener('storage', onStorage);

  // Also poll very lightly in case same-tab writes happen outside BroadcastChannel
  const interval = window.setInterval(() => {
    onRoom(readLocalRoom(code));
    onEvents(readLocalEvents(code));
  }, 500);

  return () => {
    channel?.removeEventListener('message', onMessage);
    window.removeEventListener('storage', onStorage);
    window.clearInterval(interval);
  };
}

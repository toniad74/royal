import React, { useEffect, useState } from 'react';
import { DeviceRole, Drill, EventType, GameEvent, Player, RoomSettings, RoomState } from './types/game';
import { initFirebaseDb } from './services/firebase';
import {
  addGameEvent,
  createRoom,
  generateRoomCode,
  getDeviceId,
  roomExists,
  subscribeRoom,
  undoLastDeviceEvent,
  updateRoom,
} from './services/gameStore';
import { LobbyView } from './components/LobbyView';
import { SetupView } from './components/SetupView';
import { ArenaView } from './components/ArenaView';
import { ScoreboardView } from './components/ScoreboardView';
import { WinnerView } from './components/WinnerView';
import { FirebaseConfigModal } from './components/FirebaseConfigModal';
import { QrModal } from './components/QrModal';
import { TutorialModal } from './components/TutorialModal';

type Screen = 'lobby' | 'setup' | 'room';

export const App: React.FC = () => {
  const [firebaseConnected, setFirebaseConnected] = useState(false);
  const [firebaseModalOpen, setFirebaseModalOpen] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [tutorialModalOpen, setTutorialModalOpen] = useState(false);

  const [screen, setScreen] = useState<Screen>('lobby');
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [deviceRole, setDeviceRole] = useState<DeviceRole>('admin');
  const [deviceLabel, setDeviceLabel] = useState('Entrenador');
  const [viewAsScoreboard, setViewAsScoreboard] = useState(false);

  const [room, setRoom] = useState<RoomState | null>(null);
  const [events, setEvents] = useState<GameEvent[]>([]);
  const [initialRoomParam, setInitialRoomParam] = useState('');

  const deviceId = getDeviceId();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const codeParam = params.get('room');
    if (codeParam) {
      setInitialRoomParam(codeParam);
    }

    initFirebaseDb().then((db) => {
      setFirebaseConnected(db !== null);
    });
  }, []);

  useEffect(() => {
    if (!roomCode) {
      setRoom(null);
      setEvents([]);
      return;
    }
    const unsub = subscribeRoom(roomCode, setRoom, setEvents);
    return () => unsub();
  }, [roomCode, firebaseConnected]);

  const handleStartRoom = async (players: Player[], drills: Drill[], settings: RoomSettings) => {
    const code = generateRoomCode();
    const firstDrill = drills[0];
    const newRoom: RoomState = {
      code,
      status: 'playing',
      currentRound: 1,
      players: players.map((p) => ({
        ...p,
        status: 'alive',
        shields: 0,
        gulagUsed: false,
        eliminatedRound: null,
      })),
      drills,
      settings,
      timer: {
        running: false,
        remainingSec: firstDrill.durationSec,
        startedAt: null,
      },
      activeStormEvent: null,
      winnerIds: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    await createRoom(newRoom);
    setDeviceRole('admin');
    setDeviceLabel('Entrenador');
    setViewAsScoreboard(false);
    setRoomCode(code);
    setScreen('room');
  };

  const handleJoinRoom = async (
    code: string,
    role: DeviceRole,
    label: string
  ): Promise<string | null> => {
    const exists = await roomExists(code);
    if (!exists) {
      return firebaseConnected
        ? `No s'ha trobat cap sala amb el codi ${code}.`
        : `No s'ha trobat la sala ${code} en Mode Local. (Per connectar un altre mòbil, configura primer Firebase).`;
    }
    setDeviceRole(role);
    setDeviceLabel(label);
    setViewAsScoreboard(role === 'scoreboard');
    setRoomCode(code);
    setScreen('room');
    return null;
  };

  const handleRecordEvent = async (playerId: string, type: EventType) => {
    if (!room) return;
    await addGameEvent({
      roomCode: room.code,
      round: room.currentRound,
      playerId,
      type,
      deviceId,
      deviceLabel,
      timestamp: Date.now(),
    });
  };

  const handleUndo = async () => {
    if (!room) return;
    await undoLastDeviceEvent(room.code, deviceId, room.currentRound);
  };

  const handleUpdateRoom = async (patch: Partial<RoomState>) => {
    if (!room) return;
    await updateRoom(room.code, patch);
  };

  const handleRematch = async () => {
    if (!room) return;
    const firstDrill = room.drills[0];
    await updateRoom(room.code, {
      status: 'playing',
      currentRound: 1,
      winnerIds: [],
      activeStormEvent: null,
      players: room.players.map((p) => ({
        ...p,
        status: 'alive',
        shields: 0,
        gulagUsed: false,
        eliminatedRound: null,
      })),
      timer: {
        running: false,
        remainingSec: firstDrill.durationSec,
        startedAt: null,
      },
    });
  };

  const handleLeave = () => {
    setRoomCode(null);
    setScreen('lobby');
    setViewAsScoreboard(false);
  };

  return (
    <>
      {screen === 'lobby' && (
        <LobbyView
          firebaseConnected={firebaseConnected}
          initialRoomCode={initialRoomParam}
          onCreateNew={() => setScreen('setup')}
          onJoinRoom={handleJoinRoom}
          onOpenFirebaseConfig={() => setFirebaseModalOpen(true)}
          onOpenTutorial={() => setTutorialModalOpen(true)}
        />
      )}

      {screen === 'setup' && (
        <SetupView
          onBack={() => setScreen('lobby')}
          onStartRoom={handleStartRoom}
          onOpenTutorial={() => setTutorialModalOpen(true)}
        />
      )}

      {screen === 'room' && !room && (
        <div className="flex min-h-screen items-center justify-center bg-slate-950 text-sm text-slate-400">
          Connectant amb la sala {roomCode}...
        </div>
      )}

      {screen === 'room' && room && room.status === 'finished' && (
        <WinnerView
          room={room}
          events={events}
          isAdmin={deviceRole === 'admin'}
          onRematch={handleRematch}
          onLeave={handleLeave}
        />
      )}

      {screen === 'room' && room && room.status !== 'finished' && viewAsScoreboard && (
        <ScoreboardView
          room={room}
          events={events}
          canReturnToControls={deviceRole !== 'scoreboard'}
          onReturnToControls={() => setViewAsScoreboard(false)}
          onOpenQr={() => setQrModalOpen(true)}
          onLeave={handleLeave}
        />
      )}

      {screen === 'room' && room && room.status !== 'finished' && !viewAsScoreboard && (
        <ArenaView
          room={room}
          events={events}
          deviceRole={deviceRole}
          deviceId={deviceId}
          deviceLabel={deviceLabel}
          firebaseConnected={firebaseConnected}
          onRecordEvent={handleRecordEvent}
          onUndo={handleUndo}
          onUpdateRoom={handleUpdateRoom}
          onOpenQr={() => setQrModalOpen(true)}
          onOpenTutorial={() => setTutorialModalOpen(true)}
          onSwitchToScoreboard={() => setViewAsScoreboard(true)}
          onLeave={handleLeave}
        />
      )}

      <FirebaseConfigModal
        open={firebaseModalOpen}
        onClose={() => setFirebaseModalOpen(false)}
        onConnectedChange={setFirebaseConnected}
      />

      <TutorialModal open={tutorialModalOpen} onClose={() => setTutorialModalOpen(false)} />

      {roomCode && (
        <QrModal open={qrModalOpen} roomCode={roomCode} onClose={() => setQrModalOpen(false)} />
      )}
    </>
  );
};

export default App;

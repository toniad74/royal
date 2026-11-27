import React, { useState } from 'react';
import {
  Trophy,
  Plus,
  LogIn,
  Flame,
  Shield,
  Monitor,
  ClipboardCheck,
  UserCog,
  Wifi,
  WifiOff,
  BookOpen,
} from 'lucide-react';
import { DeviceRole } from '../types/game';

interface Props {
  firebaseConnected: boolean;
  initialRoomCode: string;
  onCreateNew: () => void;
  onJoinRoom: (code: string, role: DeviceRole, deviceLabel: string) => Promise<string | null>;
  onOpenFirebaseConfig: () => void;
  onOpenTutorial: () => void;
}

export const LobbyView: React.FC<Props> = ({
  firebaseConnected,
  initialRoomCode,
  onCreateNew,
  onJoinRoom,
  onOpenFirebaseConfig,
  onOpenTutorial,
}) => {
  const [joinCode, setJoinCode] = useState(initialRoomCode);
  const [role, setRole] = useState<DeviceRole>('scorer');
  const [deviceLabel, setDeviceLabel] = useState('Ajudant 1');
  const [error, setError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!joinCode.trim()) {
      setError('Introdueix un codi de sala de 4 dígits.');
      return;
    }
    setJoining(true);
    const err = await onJoinRoom(joinCode.trim(), role, deviceLabel.trim() || 'Dispositiu');
    setJoining(false);
    if (err) setError(err);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 px-4 py-6 sm:py-10">
      <div className="mx-auto max-w-4xl">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-red-600 shadow-lg shadow-orange-500/20">
              <Trophy className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight text-white">40x20 ROYALE</h1>
              <p className="text-xs text-slate-400">Entrenament Battle Royale d'Handbol</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onOpenTutorial}
              className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 transition"
            >
              <BookOpen className="h-4 w-4 text-orange-400" />
              Tutorial
            </button>

            <button
              onClick={onOpenFirebaseConfig}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                firebaseConnected
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                  : 'border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
              }`}
            >
              {firebaseConnected ? (
                <>
                  <Wifi className="h-4 w-4" />
                  Firebase en Directe
                </>
              ) : (
                <>
                  <WifiOff className="h-4 w-4" />
                  Mode Local · Connectar Firebase
                </>
              )}
            </button>
          </div>
        </div>

        {/* Hero */}
        <div className="mb-8 rounded-3xl border border-slate-800 bg-slate-900/70 p-6 sm:p-8 shadow-2xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-orange-500/15 px-3 py-1 text-xs font-bold text-orange-400 mb-3">
            <Flame className="h-3.5 w-3.5" />
            MULTIDISPOSITIU EN TEMPS REAL
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-white leading-tight">
            Rondes eliminatòries, quotes de porter i Zona de Paret.
          </h2>
          <p className="mt-2 text-sm text-slate-400 max-w-2xl">
            Crea una sala a la tauleta de l'entrenador i connecta altres mòbils com a anotadors de
            camp o porteria, o obre el marcador en directe en una pantalla del pavelló.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Create new match */}
            <div className="flex flex-col justify-between rounded-2xl border border-orange-500/30 bg-gradient-to-br from-orange-500/10 to-red-600/5 p-5">
              <div>
                <div className="flex items-center gap-2 text-orange-400 font-bold text-sm mb-2">
                  <Shield className="h-4 w-4" />
                  ENTRENADOR PRINCIPAL
                </div>
                <h3 className="text-lg font-extrabold text-white">Crear una nova partida</h3>
                <p className="mt-1 text-xs text-slate-400">
                  Configura la plantilla (jugadors de camp i porters), la seqüència d'exercicis, les
                  regles d'eliminació i el Mode Gulag.
                </p>
              </div>
              <button
                onClick={onCreateNew}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 py-3 text-sm font-black text-slate-950 shadow-lg shadow-orange-500/20 hover:bg-orange-400 active:scale-[0.99] transition"
              >
                <Plus className="h-5 w-5" />
                Configurar i Crear Sala
              </button>
            </div>

            {/* Join existing match */}
            <form
              onSubmit={handleJoin}
              className="flex flex-col justify-between rounded-2xl border border-slate-700/80 bg-slate-950/60 p-5"
            >
              <div>
                <div className="flex items-center gap-2 text-sky-400 font-bold text-sm mb-2">
                  <LogIn className="h-4 w-4" />
                  UNIR-SE A UNA SALA ACTIVA
                </div>

                <div className="grid grid-cols-2 gap-2.5 mt-3">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-400 mb-1">
                      Codi de sala
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value)}
                      placeholder="4821"
                      className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-lg font-bold tracking-widest text-white placeholder-slate-600 focus:border-sky-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-400 mb-1">
                      Nom del dispositiu
                    </label>
                    <input
                      type="text"
                      value={deviceLabel}
                      onChange={(e) => setDeviceLabel(e.target.value)}
                      placeholder="Ajudant Porteria"
                      className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-xs text-white focus:border-sky-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="mt-3">
                  <label className="block text-[11px] font-medium text-slate-400 mb-1.5">
                    Rol d'aquest dispositiu
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        ['scorer', 'Anotador', ClipboardCheck],
                        ['scoreboard', 'Marcador TV', Monitor],
                        ['admin', 'Entrenador', UserCog],
                      ] as const
                    ).map(([id, label, Icon]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setRole(id)}
                        className={`flex flex-col items-center gap-1 rounded-xl border py-2 px-1 text-[11px] font-bold transition ${
                          role === id
                            ? 'border-sky-500 bg-sky-500/15 text-sky-300'
                            : 'border-slate-800 bg-slate-900 text-slate-400 hover:bg-slate-800'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {error && (
                  <p className="mt-2.5 rounded-lg bg-red-500/15 px-3 py-1.5 text-xs text-red-300">
                    {error}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={joining}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 py-3 text-sm font-black text-slate-950 hover:bg-sky-400 disabled:opacity-50 transition"
              >
                <LogIn className="h-4 w-4" />
                {joining ? 'Entrant...' : 'Entrar a la Sala'}
              </button>
            </form>
          </div>
        </div>

        {/* Quick guide */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs text-slate-400">
          <div className="rounded-2xl border border-slate-800/80 bg-slate-900/40 p-4">
            <div className="font-bold text-slate-200 mb-1">1. Sense trepitjar-se les dades</div>
            Cada errada, gol o aturada es desa com un esdeveniment independent. Dos entrenadors
            poden anotar alhora des de mòbils diferents.
          </div>
          <div className="rounded-2xl border border-slate-800/80 bg-slate-900/40 p-4">
            <div className="font-bold text-slate-200 mb-1">2. Camp i Porteria</div>
            Els jugadors de camp cauen per errades acumulades; els porters han de superar una quota
            mínima d'aturades a cada ronda.
          </div>
          <div className="rounded-2xl border border-slate-800/80 bg-slate-900/40 p-4">
            <div className="font-bold text-slate-200 mb-1">3. Zona de Paret i Gulag</div>
            Els eliminats passen a l'exercici de paret o cursa i, si actives el Gulag, es poden
            guanyar 1 repesca.
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import {
  ArrowLeft,
  Users,
  ListChecks,
  Play,
  Plus,
  Trash2,
  Shield,
  RotateCcw,
  Settings2,
  BookOpen,
} from 'lucide-react';
import { Drill, Player, PlayerRole, RoomSettings } from '../types/game';
import { DEFAULT_DRILLS, DEFAULT_TEAM_NAME, createInitialPlayers } from '../data/defaults';
import {
  loadSavedDrills,
  loadSavedRoster,
  saveDrillsToLocal,
  saveRosterToLocal,
} from '../services/gameStore';

interface Props {
  onBack: () => void;
  onStartRoom: (players: Player[], drills: Drill[], settings: RoomSettings) => Promise<void>;
  onOpenTutorial: () => void;
}

export const SetupView: React.FC<Props> = ({ onBack, onStartRoom, onOpenTutorial }) => {
  const [tab, setTab] = useState<'players' | 'drills' | 'rules'>('players');

  const [players, setPlayers] = useState<Player[]>(() => {
    const saved = loadSavedRoster();
    return createInitialPlayers(saved || undefined);
  });

  const [drills, setDrills] = useState<Drill[]>(() => loadSavedDrills() || DEFAULT_DRILLS);

  const [settings, setSettings] = useState<RoomSettings>({
    teamName: DEFAULT_TEAM_NAME,
    gulagEnabled: true,
    mvpShieldEnabled: true,
  });

  const [newName, setNewName] = useState('');
  const [newNumber, setNewNumber] = useState('');
  const [newRole, setNewRole] = useState<PlayerRole>('field');

  const [starting, setStarting] = useState(false);

  const addPlayer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const num = parseInt(newNumber, 10) || players.length + 1;
    const next: Player[] = [
      ...players,
      {
        id: 'p_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
        name: newName.trim(),
        number: num,
        role: newRole,
        position: newRole === 'gk' ? 'PORTER' : 'CAMP',
        status: 'alive',
        shields: 0,
        gulagUsed: false,
        eliminatedRound: null,
      },
    ];
    setPlayers(next);
    saveRosterToLocal(next);
    setNewName('');
    setNewNumber('');
  };

  const removePlayer = (id: string) => {
    const next = players.filter((p) => p.id !== id);
    setPlayers(next);
    saveRosterToLocal(next);
  };

  const toggleRole = (id: string) => {
    const next = players.map((p) =>
      p.id === id ? { ...p, role: p.role === 'field' ? ('gk' as const) : ('field' as const) } : p
    );
    setPlayers(next);
    saveRosterToLocal(next);
  };

  const updateDrill = (id: string, patch: Partial<Drill>) => {
    const next = drills.map((d) => (d.id === id ? { ...d, ...patch } : d));
    setDrills(next);
    saveDrillsToLocal(next);
  };

  const addDrill = () => {
    const next: Drill[] = [
      ...drills,
      {
        id: 'd_' + Date.now(),
        name: `Exercici Ronda ${drills.length + 1}`,
        description: "Descripció de l'exercici a pista.",
        durationSec: 180,
        eliminateCount: 2,
        gkMinSaves: 3,
        wallTask: 'Passades ràpides contra la paret + trot lateral',
      },
    ];
    setDrills(next);
    saveDrillsToLocal(next);
  };

  const removeDrill = (id: string) => {
    if (drills.length <= 1) return;
    const next = drills.filter((d) => d.id !== id);
    setDrills(next);
    saveDrillsToLocal(next);
  };

  const handleLaunch = async () => {
    if (players.length < 2) return;
    setStarting(true);
    saveRosterToLocal(players);
    saveDrillsToLocal(drills);
    await onStartRoom(players, drills, settings);
    setStarting(false);
  };

  const fieldCount = players.filter((p) => p.role === 'field').length;
  const gkCount = players.filter((p) => p.role === 'gk').length;

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-5 pb-28">
      <div className="mx-auto max-w-4xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2">
            <button
              onClick={onBack}
              className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
            >
              <ArrowLeft className="h-4 w-4" />
              Tornar
            </button>
            <button
              onClick={onOpenTutorial}
              className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
            >
              <BookOpen className="h-4 w-4 text-orange-400" />
              Tutorial
            </button>
          </div>
          <div className="text-right">
            <h1 className="text-lg font-black text-white">Configurar Entrenament</h1>
            <p className="text-xs text-slate-400">
              {fieldCount} de camp · {gkCount} porters · {drills.length} rondes
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-3 gap-2 mb-5">
          {(
            [
              ['players', `Plantilla (${players.length})`, Users],
              ['drills', `Exercicis (${drills.length})`, ListChecks],
              ['rules', 'Regles Royale', Settings2],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-bold transition ${
                tab === id
                  ? 'border-orange-500 bg-orange-500/15 text-orange-300'
                  : 'border-slate-800 bg-slate-900 text-slate-400 hover:bg-slate-800'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>

        {/* TAB 1: PLAYERS */}
        {tab === 'players' && (
          <div className="space-y-4">
            <form
              onSubmit={addPlayer}
              className="flex flex-wrap items-end gap-2 rounded-2xl border border-slate-800 bg-slate-900/70 p-4"
            >
              <div className="w-20">
                <label className="block text-[11px] text-slate-400 mb-1">Dorsal</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={newNumber}
                  onChange={(e) => setNewNumber(e.target.value)}
                  placeholder="#"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-bold text-white focus:border-orange-500 focus:outline-none"
                />
              </div>
              <div className="flex-1 min-w-[140px]">
                <label className="block text-[11px] text-slate-400 mb-1">Nom del jugador</label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Ex. Marc Vila"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-orange-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Posició</label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as PlayerRole)}
                  className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-orange-500 focus:outline-none"
                >
                  <option value="field">Camp</option>
                  <option value="gk">Porter</option>
                </select>
              </div>
              <button
                type="submit"
                className="flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-orange-400"
              >
                <Plus className="h-4 w-4" />
                Afegir
              </button>
            </form>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {players.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-lg font-mono text-sm font-black ${
                        p.role === 'gk'
                          ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                          : 'bg-slate-800 text-white'
                      }`}
                    >
                      {p.number}
                    </span>
                    <div>
                      <div className="text-sm font-bold text-white">{p.name}</div>
                      <button
                        onClick={() => toggleRole(p.id)}
                        className="text-[11px] font-semibold text-slate-400 hover:text-orange-400"
                      >
                        {p.role === 'gk'
                          ? '🧤 PORTER (prem per canviar)'
                          : `🤾 ${p.position || 'CAMP'} (prem per canviar)`}
                      </button>
                    </div>
                  </div>
                  <button
                    onClick={() => removePlayer(p.id)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-red-500/15 hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: DRILLS */}
        {tab === 'drills' && (
          <div className="space-y-3">
            {drills.map((d, idx) => (
              <div
                key={d.id}
                className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-lg bg-orange-500/15 px-2.5 py-1 text-xs font-black text-orange-400">
                    RONDA {idx + 1}
                  </span>
                  {drills.length > 1 && (
                    <button
                      onClick={() => removeDrill(d.id)}
                      className="rounded-lg p-1 text-slate-500 hover:bg-red-500/15 hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Nom de l'exercici</label>
                    <input
                      type="text"
                      value={d.name}
                      onChange={(e) => updateDrill(d.id, { name: e.target.value })}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm font-semibold text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      Tasca a la Zona d'Eliminats (Paret / Cursa)
                    </label>
                    <input
                      type="text"
                      value={d.wallTask}
                      onChange={(e) => updateDrill(d.id, { wallTask: e.target.value })}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-200"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Durada (seg.)</label>
                    <input
                      type="number"
                      min={30}
                      step={30}
                      value={d.durationSec}
                      onChange={(e) =>
                        updateDrill(d.id, { durationSec: Math.max(30, Number(e.target.value)) })
                      }
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm font-mono text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Eliminats (Camp)</label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={d.eliminateCount}
                      onChange={(e) =>
                        updateDrill(d.id, { eliminateCount: Math.max(1, Number(e.target.value)) })
                      }
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm font-mono text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Quota Aturades (POR)</label>
                    <input
                      type="number"
                      min={0}
                      max={30}
                      value={d.gkMinSaves}
                      onChange={(e) =>
                        updateDrill(d.id, { gkMinSaves: Math.max(0, Number(e.target.value)) })
                      }
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm font-mono text-white"
                    />
                  </div>
                </div>
              </div>
            ))}

            <button
              onClick={addDrill}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-700 py-3 text-xs font-bold text-slate-300 hover:border-orange-500 hover:text-orange-400"
            >
              <Plus className="h-4 w-4" />
              Afegir una nova ronda
            </button>
          </div>
        )}

        {/* TAB 3: RULES */}
        {tab === 'rules' && (
          <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Nom de l'equip / sessió
              </label>
              <input
                type="text"
                value={settings.teamName}
                onChange={(e) => setSettings({ ...settings, teamName: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>

            <label className="flex items-start justify-between gap-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4 cursor-pointer">
              <div className="flex gap-3">
                <RotateCcw className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-bold text-white">Mode Gulag (Repesca a la paret)</div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Permet a l'entrenador reviure (1 vegada per partida) els jugadors eliminats que
                    superin el repte de passades a la paret.
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.gulagEnabled}
                onChange={(e) => setSettings({ ...settings, gulagEnabled: e.target.checked })}
                className="h-5 w-5 accent-orange-500 mt-1"
              />
            </label>

            <label className="flex items-start justify-between gap-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4 cursor-pointer">
              <div className="flex gap-3">
                <Shield className="h-5 w-5 text-sky-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-bold text-white">Escut MVP de Ronda</div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    El jugador amb 0 errades i més gols en tancar la ronda rep +1 Escut (anul·la 1
                    errada a la ronda següent).
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.mvpShieldEnabled}
                onChange={(e) => setSettings({ ...settings, mvpShieldEnabled: e.target.checked })}
                className="h-5 w-5 accent-orange-500 mt-1"
              />
            </label>
          </div>
        )}
      </div>

      {/* Sticky Launch Footer */}
      <div className="fixed bottom-0 inset-x-0 border-t border-slate-800 bg-slate-950/95 p-4 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4">
          <div className="text-xs text-slate-400 hidden sm:block">
            Es generarà un <strong className="text-white">codi de sala + QR</strong> per connectar
            altres mòbils.
          </div>
          <button
            onClick={handleLaunch}
            disabled={starting || players.length < 2}
            className="flex flex-1 sm:flex-none items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-orange-500 to-red-500 px-7 py-3.5 text-sm font-black text-white shadow-lg shadow-orange-500/25 hover:brightness-110 disabled:opacity-40"
          >
            <Play className="h-5 w-5 fill-current" />
            {starting ? 'Creant sala...' : 'Iniciar Battle Royale'}
          </button>
        </div>
      </div>
    </div>
  );
};

import { Drill, Player, StormEvent } from '../types/game';

export const DEFAULT_TEAM_NAME = 'CH Molins · JUVENIL A MASC.';

export const DEFAULT_PLAYERS: Omit<Player, 'status' | 'shields' | 'gulagUsed' | 'eliminatedRound'>[] = [
  { id: 'molins_16', name: 'ÈRIC FERNÀNDEZ', number: 81, role: 'gk', position: 'PORTER' },
  { id: 'molins_1', name: 'ALBERT ROMEU', number: 82, role: 'gk', position: 'PORTER' },
  { id: 'molins_3', name: 'JOFRE SEGUÍ', number: 3, role: 'field', position: 'CENTRAL' },
  { id: 'molins_5', name: 'BLAI ROIG', number: 5, role: 'field', position: 'LATERAL' },
  { id: 'molins_9', name: 'PAU AMAYA', number: 9, role: 'field', position: 'LATERAL' },
  { id: 'molins_20', name: 'LLUÍS VALLESPÍ', number: 12, role: 'field', position: 'EXTREM' },
  { id: 'molins_14', name: 'PAU NOT', number: 14, role: 'field', position: 'PIVOT' },
  { id: 'molins_18', name: 'FERRÀN SELLARÉS', number: 15, role: 'field', position: 'PIVOT' },
  { id: 'molins_21', name: 'POL VÁZQUEZ', number: 27, role: 'field', position: 'LATERAL' },
  { id: 'molins_22', name: 'ROGER PEÑARANDA', number: 43, role: 'field', position: 'LATERAL' },
  { id: 'molins_10', name: 'MIQUEL ESTADA', number: 55, role: 'field', position: 'LATERAL' },
  { id: 'molins_11', name: 'BRUNO BARCO', number: 57, role: 'field', position: 'LATERAL' },
  { id: 'molins_13', name: 'ROC CABRERO', number: 60, role: 'field', position: 'EXTREM' },
  { id: 'molins_2', name: 'BERNAT BRASÉ', number: 70, role: 'field', position: 'PIVOT' },
  { id: 'molins_19', name: 'JAN TOMÁS', number: 73, role: 'field', position: 'EXTREM' },
  { id: 'molins_17', name: 'ADRIÀ RUBIÓ', number: 79, role: 'field', position: 'PIVOT' },
  { id: 'molins_15', name: 'ALEIX AMAYA', number: 86, role: 'field', position: 'EXTREM' },
  { id: 'molins_6', name: 'BIEL MATA', number: 92, role: 'field', position: 'EXTREM' },
  { id: 'molins_7', name: 'ORIOL COSTA', number: 99, role: 'field', position: 'LATERAL' },
  { id: 'molins_23', name: 'UNAI ESCALANTE', number: 100, role: 'field', position: 'LATERAL' },
];

export const DEFAULT_DRILLS: Drill[] = [
  {
    id: 'd1',
    name: 'Llançament en recolzament 9 m',
    description: 'Recepció en cursa i llançament exterior buscant els pals.',
    durationSec: 240,
    eliminateCount: 3,
    gkMinSaves: 3,
    wallTask: 'Passades ràpides contra la paret (sense que caigui) + 2 voltes de trot',
  },
  {
    id: 'd2',
    name: 'Contraatac i 1x0',
    description: 'Passada llarga del porter i definició ràpida a 6 metres.',
    durationSec: 240,
    eliminateCount: 3,
    gkMinSaves: 3,
    wallTask: 'Repte Gulag: 40 passades a la paret amb mà dominant + 15 skipping',
  },
  {
    id: 'd3',
    name: 'Llançament des dels extrems',
    description: 'Angle tancat amb varietat de recursos (rosca, vaselina, maluc).',
    durationSec: 210,
    eliminateCount: 3,
    gkMinSaves: 4,
    wallTask: 'Cursa contínua pel perímetre + 20 passades a la paret amb mà feble',
  },
  {
    id: 'd4',
    name: 'Duel 1x1 amb finta',
    description: 'Superar el defensor a 9 m i finalitzar amb precisió.',
    durationSec: 210,
    eliminateCount: 3,
    gkMinSaves: 3,
    wallTask: 'Passades a la paret en desplaçament lateral (zona de tempesta)',
  },
  {
    id: 'd5',
    name: 'Ronda Final — 7 Metres (Mort Sobtada)',
    description: 'Tanda decisiva de penals: cada errada et deixa fora.',
    durationSec: 180,
    eliminateCount: 1,
    gkMinSaves: 2,
    wallTask: 'Animar des de la banda i recollir pilotes',
  },
];

export const STORM_EVENTS: StormEvent[] = [
  {
    id: 'se-double',
    title: 'TEMPESTA x2',
    description: 'Cada errada en aquesta ronda compta DOBLE a la classificació.',
    doubleMissPenalty: true,
  },
  {
    id: 'se-weak-hand',
    title: 'MÀ NO DOMINANT',
    description: 'Totes les passades prèvies al llançament han de ser amb la mà feble.',
  },
  {
    id: 'se-5sec',
    title: 'CONTRARELLOTGE 5 s',
    description: 'Màxim 5 segons des de la recepció fins al llançament.',
  },
  {
    id: 'se-no-bounce',
    title: 'SENSE BOT',
    description: 'Prohibit botar la pilota: només cicle de 3 passes i llançament.',
  },
  {
    id: 'se-low-shot',
    title: 'LLANÇAMENT PICAT / BAIX',
    description: 'Només valen gols a la meitat inferior de la porteria.',
  },
];

export function createInitialPlayers(
  base: Omit<Player, 'status' | 'shields' | 'gulagUsed' | 'eliminatedRound'>[] = DEFAULT_PLAYERS
): Player[] {
  return base.map((p) => ({
    ...p,
    status: 'alive',
    shields: 0,
    gulagUsed: false,
    eliminatedRound: null,
  }));
}

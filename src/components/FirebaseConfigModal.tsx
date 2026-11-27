import React, { useState } from 'react';
import { Flame, X, CheckCircle2, Trash2, ClipboardPaste } from 'lucide-react';
import { FirebaseConfigData } from '../types/game';
import {
  getActiveFirebaseConfig,
  saveFirebaseConfig,
  initFirebaseDb,
} from '../services/firebase';

interface Props {
  open: boolean;
  onClose: () => void;
  onConnectedChange: (connected: boolean) => void;
}

export const FirebaseConfigModal: React.FC<Props> = ({ open, onClose, onConnectedChange }) => {
  const existing = getActiveFirebaseConfig();
  const [form, setForm] = useState<FirebaseConfigData>(
    existing || {
      apiKey: '',
      authDomain: '',
      projectId: '',
      storageBucket: '',
      messagingSenderId: '',
      appId: '',
    }
  );
  const [pasteBox, setPasteBox] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleParseSnippet = () => {
    try {
      const extract = (key: string) => {
        const regex = new RegExp(`${key}\\s*[:=]\\s*["']([^"']+)["']`);
        const m = pasteBox.match(regex);
        return m ? m[1] : '';
      };
      const next: FirebaseConfigData = {
        apiKey: extract('apiKey') || form.apiKey,
        authDomain: extract('authDomain') || form.authDomain,
        projectId: extract('projectId') || form.projectId,
        storageBucket: extract('storageBucket') || form.storageBucket,
        messagingSenderId: extract('messagingSenderId') || form.messagingSenderId,
        appId: extract('appId') || form.appId,
      };
      if (!next.apiKey || !next.projectId) {
        setStatusMsg("No s'han trobat apiKey ni projectId al text enganxat.");
        return;
      }
      setForm(next);
      setStatusMsg('Camps emplenats automàticament! Prem Desar i connectar.');
    } catch {
      setStatusMsg('Error en interpretar el bloc enganxat.');
    }
  };

  const handleSave = async () => {
    if (!form.apiKey.trim() || !form.projectId.trim() || !form.appId.trim()) {
      setStatusMsg('Omple almenys apiKey, projectId i appId.');
      return;
    }
    setSaving(true);
    saveFirebaseConfig({
      apiKey: form.apiKey.trim(),
      authDomain: form.authDomain.trim() || `${form.projectId.trim()}.firebaseapp.com`,
      projectId: form.projectId.trim(),
      storageBucket: form.storageBucket.trim() || `${form.projectId.trim()}.appspot.com`,
      messagingSenderId: form.messagingSenderId.trim(),
      appId: form.appId.trim(),
    });
    const db = await initFirebaseDb();
    setSaving(false);
    if (db) {
      onConnectedChange(true);
      setStatusMsg('Connectat a Firebase Firestore!');
      setTimeout(onClose, 700);
    } else {
      onConnectedChange(false);
      setStatusMsg("No s'ha pogut inicialitzar Firebase. Revisa les credencials.");
    }
  };

  const handleDisconnect = async () => {
    saveFirebaseConfig(null);
    await initFirebaseDb();
    onConnectedChange(false);
    setStatusMsg('Desconnectat. S\'està fent servir el Mode Local.');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Flame className="h-5 w-5 text-orange-500" />
            <h2 className="text-lg font-bold text-white">Configurar Firebase Firestore</h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="text-xs text-slate-400 mb-3">
          Connecta el teu projecte de Firebase per sincronitzar múltiples mòbils i tauletes en temps
          real. Sense Firebase, l'aplicació funciona en{' '}
          <strong className="text-slate-200">Mode Local</strong> (sincronitza entre pestanyes
          d'aquest navegador).
        </p>

        {/* Quick paste */}
        <div className="mb-4 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5 mb-1.5">
            <ClipboardPaste className="h-3.5 w-3.5 text-orange-400" />
            Enganxat ràpid (enganxa aquí l'objecte firebaseConfig de la consola)
          </label>
          <textarea
            value={pasteBox}
            onChange={(e) => setPasteBox(e.target.value)}
            rows={3}
            placeholder={`const firebaseConfig = {\n  apiKey: "...",\n  projectId: "...",\n  appId: "..."\n};`}
            className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-2 font-mono text-xs text-slate-200 focus:border-orange-500 focus:outline-none"
          />
          <button
            onClick={handleParseSnippet}
            className="mt-2 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            Autocompletar camps
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {(
            [
              ['apiKey', 'API Key *'],
              ['projectId', 'Project ID *'],
              ['appId', 'App ID *'],
              ['authDomain', 'Auth Domain'],
              ['storageBucket', 'Storage Bucket'],
              ['messagingSenderId', 'Messaging Sender ID'],
            ] as const
          ).map(([key, label]) => (
            <div key={key}>
              <label className="block text-[11px] font-medium text-slate-400 mb-1">{label}</label>
              <input
                type="text"
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-orange-500 focus:outline-none"
              />
            </div>
          ))}
        </div>

        {statusMsg && (
          <div className="mt-3 rounded-lg bg-slate-800 px-3 py-2 text-xs text-orange-300">
            {statusMsg}
          </div>
        )}

        <div className="mt-5 flex items-center justify-between gap-2">
          <button
            onClick={handleDisconnect}
            className="flex items-center gap-1.5 rounded-xl border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Fer servir Mode Local
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-orange-400 disabled:opacity-50"
          >
            <CheckCircle2 className="h-4 w-4" />
            {saving ? 'Connectant...' : 'Desar i connectar'}
          </button>
        </div>
      </div>
    </div>
  );
};

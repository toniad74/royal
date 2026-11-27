import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Copy, Check, X, Smartphone } from 'lucide-react';

interface Props {
  open: boolean;
  roomCode: string;
  onClose: () => void;
}

export const QrModal: React.FC<Props> = ({ open, roomCode, onClose }) => {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const shareUrl = `${window.location.origin}${window.location.pathname}?room=${roomCode}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-2xl border border-slate-700 bg-slate-900 p-6 text-center shadow-2xl">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-slate-200 font-bold text-sm">
            <Smartphone className="h-4 w-4 text-orange-400" />
            Unir un altre dispositiu
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-800">
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="text-xs text-slate-400 mb-4">
          Escaneja el QR amb un altre mòbil o tauleta per entrar com a{' '}
          <strong className="text-white">Anotador</strong> o{' '}
          <strong className="text-white">Marcador TV</strong>.
        </p>

        <div className="mx-auto inline-block rounded-2xl bg-white p-4 shadow-inner">
          <QRCodeSVG value={shareUrl} size={196} level="M" />
        </div>

        <div className="mt-4">
          <div className="text-[11px] uppercase tracking-wider text-slate-400">Codi de Sala</div>
          <div className="font-mono text-4xl font-black tracking-widest text-orange-400">
            {roomCode}
          </div>
        </div>

        <button
          onClick={handleCopy}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-800 py-2.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
        >
          {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
          {copied ? 'Enllaç copiat' : "Copiar enllaç d'invitació"}
        </button>
      </div>
    </div>
  );
};

import { Download, Sparkles, X } from 'lucide-react';
import type { AppUpdateInfo } from '../../lib/supabaseService';

interface AppUpdateModalProps {
  updateInfo: AppUpdateInfo;
  onDismiss: () => void;
}

export function AppUpdateModal({ updateInfo, onDismiss }: AppUpdateModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Pembaruan Aplikasi Tersedia"
    >
      <div className="w-full max-w-[360px] rounded-2xl bg-[#1A1F25] border border-amber-400/40 p-4 shadow-2xl space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/35 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 text-amber-300" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold text-white leading-tight">
                {updateInfo.forceUpdate ? 'Update Wajib Tersedia' : 'Update Aplikasi Tersedia'}
              </h2>
              <p className="text-[11px] font-clock text-amber-300 mt-0.5">
                Versi {updateInfo.versionName} (Build {updateInfo.latestVersionCode})
              </p>
            </div>
          </div>

          {!updateInfo.forceUpdate && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Tutup pemberitahuan update"
              className="w-8 h-8 rounded-lg bg-[#252B33] hover:bg-[#303843] text-[#CBD5E1] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="p-3 rounded-xl bg-[#13171C] border border-white/8 text-xs text-[#CBD5E1] leading-relaxed whitespace-pre-line">
          {updateInfo.releaseNotes}
        </div>

        <div className="flex items-center gap-2">
          {!updateInfo.forceUpdate && (
            <button
              type="button"
              onClick={onDismiss}
              className="min-h-[42px] px-4 rounded-xl bg-[#252B33] hover:bg-[#303843] border border-white/10 text-xs font-semibold text-[#D0D7E0] cursor-pointer"
            >
              Nanti
            </button>
          )}
          <a
            href={updateInfo.apkDownloadUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 min-h-[42px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#14171A] text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors"
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Unduh Update APK</span>
          </a>
        </div>
      </div>
    </div>
  );
}

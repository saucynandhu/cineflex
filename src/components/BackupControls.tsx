import { ChangeEvent, useRef } from 'react';
import { Download, Upload } from 'lucide-react';
import { BackupData, mergeBackup, parseBackup, serializeBackup } from '../lib/backup';
import { useProgressStore } from '../store/useProgressStore';
import { useToastStore } from '../store/useToastStore';
import { useUserListsStore } from '../store/useUserListsStore';

const BUTTON = 'inline-flex h-10 items-center gap-2 rounded border border-white/30 px-4 text-sm font-semibold transition-colors hover:border-white disabled:pointer-events-none disabled:opacity-40';

function readCurrent(): BackupData {
  const { watchLater, continueWatching, watched, finished } = useUserListsStore.getState();
  return { watchLater, continueWatching, watched, finished, progress: useProgressStore.getState().progress };
}

function apply({ progress, ...lists }: BackupData) {
  useUserListsStore.setState(lists);
  useProgressStore.getState().replace(progress);
}

export default function BackupControls() {
  const inputRef = useRef<HTMLInputElement>(null);
  const showToast = useToastStore((state) => state.show);
  const isEmpty = useUserListsStore((state) => !state.watchLater.length && !state.continueWatching.length && !state.watched.length);

  const download = () => {
    const url = URL.createObjectURL(new Blob([serializeBackup(readCurrent())], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `cineflex-backup-${new Date().toLocaleDateString('en-CA')}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Backup file saved');
  };

  const restore = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Lets the same file be picked again.
    event.target.value = '';
    if (!file) return;
    const backup = parseBackup(await file.text().catch(() => ''));
    if (!backup) {
      showToast("That file isn't a Cineflex backup");
      return;
    }
    const before = readCurrent();
    apply(mergeBackup(before, backup));
    showToast('Backup restored', () => apply(before));
  };

  return (
    <section className="mt-16 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t border-white/10 pt-6">
      <div>
        <h2 className="font-semibold">Keep your list safe</h2>
        <p className="mt-1 max-w-lg text-sm text-white/60">
          Your list and history live only in this browser. Save a backup file to move them to another device.
        </p>
      </div>
      <div className="flex gap-3">
        <button type="button" onClick={download} disabled={isEmpty} className={BUTTON}><Download size={16} /> Back up</button>
        <button type="button" onClick={() => inputRef.current?.click()} className={BUTTON}><Upload size={16} /> Restore</button>
        <input ref={inputRef} type="file" accept="application/json,.json" onChange={restore} className="hidden" aria-label="Backup file" />
      </div>
    </section>
  );
}

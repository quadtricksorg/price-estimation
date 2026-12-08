import { FilePlus2, FolderOpen, History, MoreHorizontal, Save, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../../context/AppStore';
import { useToast } from '../../context/Toast';
import { useCalculator } from '../../hooks/useCalculator';
import { useConfirm } from '../shared/ConfirmDialog';
import { Modal } from '../shared/Modal';

/** Save / Restore last / Start new / Clear saved data — available on every step. */
export function useEstimateActions() {
  const calc = useCalculator();
  const { clearAllData } = useAppStore();
  const confirm = useConfirm();
  const toast = useToast();
  const navigate = useNavigate();

  const save = () => {
    const saved = calc.saveEstimate();
    if (saved) toast.show(`Estimate saved on this device (${saved.id}).`, 'success', { label: 'View', onClick: () => navigate('/saved') });
    else toast.show('Choose a service and package first.', 'info');
  };

  const restoreLast = async () => {
    const last = calc.lastSaved;
    if (!last) {
      toast.show('No saved estimates yet.', 'info');
      return;
    }
    if (calc.hasSelection && !calc.isSaved) {
      const ok = await confirm({
        title: 'Restore last saved estimate?',
        message: `Your current unsaved selections will be replaced by "${last.name}".`,
        confirmLabel: 'Restore',
      });
      if (!ok) return;
    }
    calc.loadEstimate(last);
    toast.show(`Restored "${last.name}".`);
  };

  const startNew = async () => {
    if (calc.hasSelection && !calc.isSaved) {
      const ok = await confirm({
        title: 'Start a new estimate?',
        message: 'Your current selections have not been saved. Save them first if you want to come back to them.',
        confirmLabel: 'Start new',
        danger: true,
      });
      if (!ok) return;
    }
    calc.startNew();
    toast.show('Started a new estimate.', 'info');
  };

  const clearSaved = async () => {
    const ok = await confirm({
      title: 'Delete all saved estimates?',
      message: 'This removes all your saved estimates, your current estimate and the details you entered from this device. This cannot be undone.',
      confirmLabel: 'Delete everything',
      danger: true,
    });
    if (!ok) return;
    clearAllData();
    toast.show('Everything was deleted from this device.', 'info');
  };

  return { save, restoreLast, startNew, clearSaved, calc };
}

export function EstimateToolsMenu() {
  const [open, setOpen] = useState(false);
  const { save, restoreLast, startNew, clearSaved, calc } = useEstimateActions();
  const navigate = useNavigate();
  const run = (fn: () => void | Promise<void>) => () => {
    setOpen(false);
    void fn();
  };
  const items = [
    { icon: Save, label: 'Save estimate', onClick: run(save), disabled: !calc.estimate },
    { icon: History, label: 'Restore last estimate', onClick: run(restoreLast), disabled: !calc.lastSaved },
    { icon: FilePlus2, label: 'Start new estimate', onClick: run(startNew), disabled: !calc.hasSelection },
    { icon: FolderOpen, label: 'My saved estimates', onClick: run(() => navigate('/saved')) },
    { icon: Trash2, label: 'Delete all saved estimates', onClick: run(clearSaved), danger: true },
  ];
  return (
    <>
      <button className="btn-glass btn-sm !min-h-10" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <MoreHorizontal className="size-4" /> <span>Estimate tools</span>
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Estimate tools" description="Your estimates are saved on this device only." size="sm">
        <div className="grid gap-1.5 pb-2">
          {items.map((it) => (
            <button
              key={it.label}
              onClick={it.onClick}
              disabled={it.disabled}
              className={`flex min-h-13 items-center gap-3 rounded-2xl px-4 text-left text-[15px] font-medium transition hover:bg-white/6 disabled:opacity-40 ${
                it.danger ? 'text-destructive' : ''
              }`}
            >
              <it.icon className="size-5" aria-hidden /> {it.label}
            </button>
          ))}
        </div>
      </Modal>
    </>
  );
}

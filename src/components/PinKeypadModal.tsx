import { useEffect, useRef, useState } from 'react';
import { Delete, Lock, ShieldCheck, Terminal, X } from 'lucide-react';
import { IT_MANAGER_PIN } from './TerminalApp';

interface PinKeypadModalProps {
  open: boolean;
  onClose: () => void;
  onUnlock: () => void;
}

export function PinKeypadModal({ open, onClose, onUnlock }: PinKeypadModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [digits, setDigits] = useState('');
  const [status, setStatus] = useState<'idle' | 'error' | 'granted'>('idle');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setDigits('');
      setStatus('idle');
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const submitPin = (code: string) => {
    if (code === IT_MANAGER_PIN) {
      setStatus('granted');
      window.setTimeout(() => {
        onUnlock();
      }, 600);
    } else {
      setStatus('error');
      window.setTimeout(() => {
        setDigits('');
        setStatus('idle');
      }, 850);
    }
  };

  const pushDigit = (d: string) => {
    if (status === 'granted') return;
    if (digits.length >= 4) return;
    const next = digits + d;
    setDigits(next);
    setStatus('idle');
    if (next.length === 4) {
      submitPin(next);
    }
  };

  const handleBackspace = () => {
    if (status === 'granted') return;
    setDigits((prev) => prev.slice(0, -1));
    setStatus('idle');
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        pushDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Enter' && digits.length === 4) {
        submitPin(digits);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <dialog
      ref={dialogRef}
      className="pin-keypad-dialog"
      aria-label="IT Manager Office PIN Keypad"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <div className={`pin-keypad-card ${status}`}>
        <div className="pin-header">
          <div className="pin-header-title">
            {status === 'granted' ? (
              <ShieldCheck size={18} className="pin-icon-ok" />
            ) : (
              <Lock size={17} className="pin-icon-lock" />
            )}
            <div>
              <strong>IT Manager Office</strong>
              <span>Security Access Keypad</span>
            </div>
          </div>
          <button
            type="button"
            className="pin-close-btn"
            onClick={onClose}
            aria-label="Close keypad"
          >
            <X size={15} />
          </button>
        </div>

        {/* Electronic LED Display */}
        <div className={`pin-display ${status}`}>
          <div className="pin-led-row">
            <span className={`pin-led ${status}`} />
            <span className="pin-status-label">
              {status === 'granted'
                ? 'ACCESS GRANTED — UNLOCKING'
                : status === 'error'
                  ? 'ACCESS DENIED — WRONG PIN'
                  : 'ENTER 4-DIGIT PIN'}
            </span>
          </div>
          <div className="pin-slots">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className={`pin-slot ${digits[i] ? 'filled' : ''}`}>
                {digits[i] ? '•' : ''}
              </span>
            ))}
          </div>
        </div>

        {/* Numeric Keypad Grid */}
        <div className="pin-grid">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => (
            <button
              key={n}
              type="button"
              className="pin-key"
              onClick={() => pushDigit(n)}
            >
              {n}
            </button>
          ))}
          <button
            type="button"
            className="pin-key pin-key-fn"
            onClick={() => {
              setDigits('');
              setStatus('idle');
            }}
          >
            CLR
          </button>
          <button
            type="button"
            className="pin-key"
            onClick={() => pushDigit('0')}
          >
            0
          </button>
          <button
            type="button"
            className="pin-key pin-key-fn"
            onClick={handleBackspace}
            aria-label="Backspace"
          >
            <Delete size={15} />
          </button>
        </div>

        {/* Subtle CTF Clue */}
        <div className="pin-ctf-hint">
          <Terminal size={13} />
          <span>
            Need the PIN? Open the <strong>Terminal</strong> app on the Main Office Laptop to solve the CTF!
          </span>
        </div>
      </div>
    </dialog>
  );
}

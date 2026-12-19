import { Sparkles } from 'lucide-react';

interface LoadingScreenProps {
  visible: boolean;
}

export function LoadingScreen({ visible }: LoadingScreenProps) {
  return (
    <div
      className={`loading-overlay ${visible ? 'is-visible' : 'is-hidden'}`}
      aria-hidden={!visible}
    >
      <div className="loading-content">
        <div className="loading-emblem">
          <Sparkles size={26} className="accent-gold" />
        </div>
        <h2 className="loading-title">Lighting the Office Tree…</h2>
        <p className="loading-subtitle">Preparing your cozy 3D winter workspace</p>
        <div className="loading-bar">
          <div className="loading-bar-fill" />
        </div>
      </div>
    </div>
  );
}

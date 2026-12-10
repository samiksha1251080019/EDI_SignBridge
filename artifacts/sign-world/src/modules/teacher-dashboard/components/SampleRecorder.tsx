import { useCallback, useRef, useState } from 'react';
import { Download, Trash2 } from 'lucide-react';
import { ALPHABET_LETTERS } from '@/modules/alphabet-learning/data/alphabet';
import { clearUserSamples, loadUserSamples, saveUserSample } from '@/modules/sign-recognition/lib/dataset';
import { useHandTracker, type TrackedFrame } from '@/modules/sign-recognition/hooks/useHandTracker';
import type { Hand } from '@/modules/sign-recognition/lib/features';

/** Records real hand samples for a letter, improving the camera check for your own classroom. */
export function SampleRecorder() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const latest = useRef<Hand[]>([]);
  const [letter, setLetter] = useState('A');
  const [handsSeen, setHandsSeen] = useState(0);
  const [counts, setCounts] = useState<Record<string, number>>(() => countBy(loadUserSamples().map((s) => s.letter)));
  const [enabled, setEnabled] = useState(false);

  const onFrame = useCallback((f: TrackedFrame) => {
    latest.current = f.hands;
    setHandsSeen(f.hands.length);
  }, []);
  const { status, errorMessage } = useHandTracker(videoRef, onFrame, enabled);

  const capture = () => {
    if (latest.current.length === 0) return;
    saveUserSample(letter, latest.current);
    setCounts((c) => ({ ...c, [letter]: (c[letter] ?? 0) + 1 }));
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ version: 1, samples: loadUserSamples() }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'isl-landmarks-recorded.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="sw-teacher-detail">
      <p>
        Record a few real examples of each sign (different children, hands and distances). They are used immediately by the
        camera check on this device. Export the file and merge its <code>samples</code> into
        <code> public/data/isl-landmarks.json</code> to share them with every device.
      </p>
      {!enabled ? (
        <button className="sw-button" onClick={() => setEnabled(true)} type="button">Start camera</button>
      ) : (
        <div className="sw-recorder">
          <div className="sw-camera-frame">
            <video autoPlay className="sw-camera-video" muted playsInline ref={videoRef} />
            {status !== 'ready' && <div className="sw-camera-overlay">{status === 'loading' ? 'Starting camera…' : errorMessage}</div>}
          </div>
          <p className="sw-camera-message">{handsSeen === 0 ? 'No hands detected.' : `${handsSeen} hand${handsSeen > 1 ? 's' : ''} detected.`}</p>
        </div>
      )}
      <div className="sw-assign-letters">
        {ALPHABET_LETTERS.map((l) => (
          <button key={l} className={`sw-assign-letter ${l === letter ? 'sw-assign-on' : ''}`} onClick={() => setLetter(l)} type="button">
            {l}<small>{counts[l] ?? 0}</small>
          </button>
        ))}
      </div>
      <div className="sw-assign-row">
        <button className="sw-button" disabled={!enabled || handsSeen === 0} onClick={capture} type="button">Capture sign “{letter}”</button>
        <button className="sw-learner-btn" onClick={exportJson} type="button"><Download size={14} aria-hidden="true" /> Export JSON</button>
        <button className="sw-learner-btn" onClick={() => { if (window.confirm('Delete all recorded samples on this device?')) { clearUserSamples(); setCounts({}); } }} type="button">
          <Trash2 size={14} aria-hidden="true" /> Clear
        </button>
      </div>
    </div>
  );
}

function countBy(items: string[]): Record<string, number> {
  return items.reduce<Record<string, number>>((acc, i) => ({ ...acc, [i]: (acc[i] ?? 0) + 1 }), {});
}

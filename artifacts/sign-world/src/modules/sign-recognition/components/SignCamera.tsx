import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Camera, CheckCircle2, SkipForward } from 'lucide-react';
import { getSignImageUrl, getSignMediaType } from '@/modules/alphabet-learning/data/alphabet';
import { SignMediaCard } from '@/modules/alphabet-learning/components/SignMediaCard';
import { verifySign, type Dataset } from '../lib/classifier';
import { loadDataset } from '../lib/dataset';
import type { Hand } from '../lib/features';
import { useHandTracker, type TrackedFrame } from '../hooks/useHandTracker';

export type CameraOutcome = 'success' | 'timeout' | 'skipped';

type Props = {
  letter: string;
  /** Called once per challenge. Timeout/skip count as a miss for the adaptive engine. */
  onDone: (outcome: CameraOutcome) => void;
  timeoutMs?: number;
};

/** Frames in a row the sign must be held (≈0.7s at ~15 fps). */
const HOLD_FRAMES = 10;
const MISS_TOLERANCE = 3;

const HAND_LINKS: [number, number][] = [
  [0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],
  [9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17],
];

export function SignCamera({ letter, onDone, timeoutMs = 30000 }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [dataset, setDataset] = useState<Dataset | null>(null);
  const [datasetError, setDatasetError] = useState(false);
  const [closeness, setCloseness] = useState(0);
  const [message, setMessage] = useState('Show your hands to the camera.');
  const [success, setSuccess] = useState(false);
  const hold = useRef({ hits: 0, misses: 0, done: false });
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    loadDataset().then(setDataset).catch(() => setDatasetError(true));
  }, []);

  // New letter => reset the hold counter and the timer.
  useEffect(() => {
    hold.current = { hits: 0, misses: 0, done: false };
    setSuccess(false);
    setCloseness(0);
    setMessage('Show your hands to the camera.');
    const t = window.setTimeout(() => finish('timeout'), timeoutMs);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [letter, timeoutMs]);

  const finish = useCallback((outcome: CameraOutcome) => {
    if (hold.current.done) return;
    hold.current.done = true;
    if (outcome === 'success') setSuccess(true);
    window.setTimeout(() => doneRef.current(outcome), outcome === 'success' ? 900 : 0);
  }, []);

  const referenceHands = useMemo(
    () => dataset?.samples.find((s) => s.letter === letter)?.features.handCount ?? null,
    [dataset, letter],
  );

  const draw = useCallback((drawable: TrackedFrame['drawable']) => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255, 214, 64, 0.95)';
    ctx.fillStyle = 'rgba(70, 90, 230, 0.95)';
    for (const h of drawable) {
      for (const [a, b] of HAND_LINKS) {
        ctx.beginPath();
        ctx.moveTo(h[a].x * canvas.width, h[a].y * canvas.height);
        ctx.lineTo(h[b].x * canvas.width, h[b].y * canvas.height);
        ctx.stroke();
      }
      for (const p of h) {
        ctx.beginPath();
        ctx.arc(p.x * canvas.width, p.y * canvas.height, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, []);

  const onFrame = useCallback((frame: TrackedFrame) => {
    draw(frame.drawable);
    if (!dataset || hold.current.done) return;
    const hands: Hand[] = frame.hands;
    if (hands.length === 0) {
      hold.current.hits = 0;
      setCloseness(0);
      setMessage(
        referenceHands === 2 ? 'This sign uses two hands. Show both hands.' : 'Show your hand to the camera.',
      );
      return;
    }
    const v = verifySign(letter, hands, dataset);
    setCloseness(v.closeness);
    if (v.match) {
      hold.current.hits += 1;
      hold.current.misses = 0;
      setMessage('Great, hold it still…');
      if (hold.current.hits >= HOLD_FRAMES) finish('success');
      return;
    }
    hold.current.misses += 1;
    if (hold.current.misses > MISS_TOLERANCE) hold.current.hits = 0;
    if (referenceHands === 2 && hands.length === 1) setMessage('You need both hands for this sign.');
    else if (v.closeness > 0.5) setMessage('Almost there! Look at the picture and adjust your fingers.');
    else setMessage('Copy the picture on the left.');
  }, [dataset, draw, finish, letter, referenceHands]);

  const { status, errorMessage } = useHandTracker(videoRef, onFrame, !!dataset);

  const unavailable = status === 'denied' || status === 'no-camera' || status === 'error' || datasetError;

  return (
    <div className="sw-camera" data-testid="sign-camera">
      <div className="sw-camera-ref">
        <p className="sw-camera-label">Copy this sign</p>
        {getSignMediaType(letter) === 'image' ? (
          <img alt={`Sign for ${letter}`} className="sw-camera-ref-img" src={getSignImageUrl(letter)} />
        ) : (
          <SignMediaCard letter={letter} />
        )}
        <p className="sw-camera-letter" aria-hidden="true">{letter}</p>
      </div>

      <div className="sw-camera-live">
        <div className={`sw-camera-frame ${success ? 'sw-camera-frame-ok' : ''}`}>
          <video autoPlay className="sw-camera-video" muted playsInline ref={videoRef} />
          <canvas className="sw-camera-canvas" ref={canvasRef} />
          {status === 'loading' && !unavailable && (
            <div className="sw-camera-overlay"><Camera aria-hidden="true" /> Starting camera…</div>
          )}
          {success && (
            <div className="sw-camera-overlay sw-camera-overlay-ok">
              <CheckCircle2 aria-hidden="true" size={40} /> You did it!
            </div>
          )}
          {unavailable && (
            <div className="sw-camera-overlay">
              {datasetError ? 'Sign data could not be loaded.' : errorMessage}
            </div>
          )}
        </div>
        <div aria-hidden="true" className="sw-camera-meter">
          <div className="sw-camera-meter-fill" style={{ width: `${Math.round(closeness * 100)}%` }} />
        </div>
        <p aria-live="polite" className="sw-camera-message">{message}</p>
        <button className="sw-button sw-button-secondary" onClick={() => finish('skipped')} type="button">
          <SkipForward aria-hidden="true" size={16} /> Skip
        </button>
      </div>
    </div>
  );
}

/** Static hand shapes only: H, J and Y need movement, which this check cannot judge. */
export function isCameraCheckable(letter: string): boolean {
  return getSignMediaType(letter) === 'image';
}

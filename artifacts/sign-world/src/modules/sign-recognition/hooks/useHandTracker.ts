import { useEffect, useRef, useState } from 'react';
import type { Hands, Results } from '@mediapipe/hands';
import { assetUrl } from '@/lib/media';
import type { Hand } from '../lib/features';

declare global {
  interface Window {
    Hands?: typeof Hands;
  }
}

export type TrackerStatus = 'loading' | 'ready' | 'denied' | 'no-camera' | 'error';

export interface TrackedFrame {
  /** Landmarks in height units (x, z scaled by width/height). */
  hands: Hand[];
  /** Raw 0–1 landmarks for drawing on the overlay canvas. */
  drawable: { x: number; y: number }[][];
}

const SCRIPT_URL = () => assetUrl('/mediapipe/hands/hands.js');
let scriptPromise: Promise<void> | null = null;

/* MediaPipe's bundle is closure-compiled and does not survive a bundler, so it is
   loaded as a plain script from /public and used through window.Hands. */
function loadScript(): Promise<void> {
  if (window.Hands) return Promise.resolve();
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const el = document.createElement('script');
    el.src = SCRIPT_URL();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve();
    el.onerror = () => {
      scriptPromise = null;
      reject(new Error('Could not load the hand-tracking engine'));
    };
    document.head.appendChild(el);
  });
  return scriptPromise;
}

/**
 * Opens the webcam, runs MediaPipe Hands on every frame and reports detections.
 * The frame callback is kept in a ref so callers can pass an inline function.
 */
export function useHandTracker(
  videoRef: React.RefObject<HTMLVideoElement | null>,
  onFrame: (frame: TrackedFrame) => void,
  enabled = true,
) {
  const [status, setStatus] = useState<TrackerStatus>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const frameCb = useRef(onFrame);
  frameCb.current = onFrame;

  useEffect(() => {
    if (!enabled) return undefined;
    let cancelled = false;
    let raf = 0;
    let stream: MediaStream | null = null;
    let hands: Hands | null = null;
    setStatus('loading');

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus('no-camera');
        setErrorMessage('This browser cannot use the camera. Try Chrome, Edge or Safari over https.');
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false,
        });
      } catch (err) {
        const name = (err as DOMException).name;
        if (name === 'NotAllowedError' || name === 'SecurityError') {
          setStatus('denied');
          setErrorMessage('Camera permission was blocked. Allow the camera in your browser and try again.');
        } else {
          setStatus('no-camera');
          setErrorMessage('No camera was found on this device.');
        }
        return;
      }
      if (cancelled) { stream.getTracks().forEach((t) => t.stop()); return; }

      try {
        await loadScript();
        if (cancelled || !window.Hands) return;
        hands = new window.Hands({ locateFile: (file) => assetUrl(`/mediapipe/hands/${file}`) });
        hands.setOptions({
          maxNumHands: 2,
          modelComplexity: 1,
          minDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });
        hands.onResults((res: Results) => {
          const video = videoRef.current;
          const aspect = video && video.videoHeight ? video.videoWidth / video.videoHeight : 4 / 3;
          const lms = res.multiHandLandmarks ?? [];
          frameCb.current({
            hands: lms.map((h) => h.map((p) => [p.x * aspect, p.y, p.z * aspect] as [number, number, number])),
            drawable: lms.map((h) => h.map((p) => ({ x: p.x, y: p.y }))),
          });
        });
        await hands.initialize();

        const video = videoRef.current;
        if (!video || cancelled) return;
        video.srcObject = stream;
        await video.play();
        if (cancelled) return;
        setStatus('ready');

        let busy = false;
        const loop = async () => {
          if (cancelled) return;
          if (!busy && video.readyState >= 2 && hands) {
            busy = true;
            try { await hands.send({ image: video }); } catch { /* skip a bad frame */ }
            busy = false;
          }
          raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
      } catch (err) {
        if (cancelled) return;
        setStatus('error');
        setErrorMessage((err as Error).message || 'The hand-tracking engine failed to start.');
      }
    }

    void start();
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
      const v = videoRef.current;
      if (v) v.srcObject = null;
      void hands?.close();
    };
  }, [enabled, videoRef]);

  return { status, errorMessage };
}

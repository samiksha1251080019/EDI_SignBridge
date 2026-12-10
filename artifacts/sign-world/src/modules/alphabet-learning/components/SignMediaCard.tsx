import { useEffect, useRef } from 'react';
import {
  getSignImageUrl,
  getSignMediaType,
  getSignVideoUrl,
} from '../data/alphabet';

type SignMediaCardProps = {
  letter: string;
};

function SignImage({ letter }: SignMediaCardProps) {
  return (
    <div
      className="sw-media-card sw-video-media sw-page-in sw-delay-2"
      data-testid="card-sign-image"
    >
      <div className="sw-video-lines" aria-hidden="true" />
      <img
        alt={`Indian Sign Language sign for ${letter}`}
        className="sw-sign-media-image"
        data-testid="img-sign-media"
        src={getSignImageUrl(letter)}
      />
    </div>
  );
}

function SignVideo({ letter }: SignMediaCardProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.load();
      videoRef.current.currentTime = 0;
    }
  }, [letter]);

  return (
    <div
      className="sw-media-card sw-video-media sw-page-in sw-delay-2"
      data-testid="card-sign-video"
    >
      <div className="sw-video-lines" aria-hidden="true" />
      <video
        aria-label={`Indian Sign Language sign video for ${letter}`}
        className="sw-sign-video"
        controls
        muted
        onLoadedMetadata={() => {
          if (videoRef.current) {
            videoRef.current.currentTime = 0;
          }
        }}
        playsInline
        preload="metadata"
        ref={videoRef}
      >
        <source src={getSignVideoUrl(letter)} type="video/mp4" />
      </video>
    </div>
  );
}

export function SignMediaCard({ letter }: SignMediaCardProps) {
  return getSignMediaType(letter) === 'video' ? (
    <SignVideo letter={letter} />
  ) : (
    <SignImage letter={letter} />
  );
}

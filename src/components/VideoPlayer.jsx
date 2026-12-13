import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import Hls from 'hls.js';
import { ExternalLink, X } from 'lucide-react';

export default function VideoPlayer({ session, onProgress, onClose }) {
  const videoRef = useRef(null);
  const isYoutube = session?.mode === 'youtube' && session?.youtubeKey;

  useEffect(() => {
    if (isYoutube || !session?.streamUrl) return;
    const video = videoRef.current;
    if (!video) return;

    let hls;
    const url = session.streamUrl;

    if (url.includes('.m3u8') && Hls.isSupported()) {
      hls = new Hls({ enableWorker: true });
      hls.loadSource(url);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        if (session.startAt > 5) video.currentTime = session.startAt;
        video.play().catch(() => {});
      });
    } else {
      video.src = url;
      video.onloadedmetadata = () => {
        if (session.startAt > 5) video.currentTime = session.startAt;
        video.play().catch(() => {});
      };
    }

    const handleTime = () => {
      if (video.duration && video.currentTime > 2) {
        onProgress?.(session.item, video.currentTime, video.duration);
      }
    };

    video.addEventListener('timeupdate', handleTime);
    return () => {
      video.removeEventListener('timeupdate', handleTime);
      if (hls) hls.destroy();
    };
  }, [session, isYoutube, onProgress]);

  if (!session) return null;

  return (
    <motion.div
      className="player-screen"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22 }}
    >
      <div className="player-header">
        <div style={{ minWidth: 0 }}>
          <div
            style={{
              fontSize: 14,
              fontWeight: 700,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}
          >
            {session.item.title}
          </div>
          <div style={{ fontSize: 11, color: '#9CA3AF' }}>
            {isYoutube ? 'Официальный трейлер' : 'Потоковое воспроизведение'}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {isYoutube && (
            <a
              href={`https://www.youtube.com/watch?v=${session.youtubeKey}`}
              target="_blank"
              rel="noreferrer"
              className="glass-icon-btn"
              style={{ width: 36, height: 36 }}
              aria-label="Открыть в YouTube"
            >
              <ExternalLink size={15} />
            </a>
          )}
          <button
            className="glass-icon-btn"
            style={{ width: 36, height: 36 }}
            onClick={onClose}
            aria-label="Закрыть плеер"
          >
            <X size={17} />
          </button>
        </div>
      </div>

      <div className="player-stage">
        {isYoutube ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${session.youtubeKey}?autoplay=1&rel=0&playsinline=1`}
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
            title={session.item.title}
          />
        ) : (
          <video ref={videoRef} controls playsInline />
        )}
      </div>
    </motion.div>
  );
}

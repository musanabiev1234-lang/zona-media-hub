import React, { useEffect, useRef } from 'react';
import Hls from 'hls.js';
import { X } from 'lucide-react';

export default function VideoPlayer({ item, quality, onClose }) {
  const videoRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !item?.streamUrl) return;

    let hls;
    const isHls = item.streamUrl.includes('.m3u8');

    if (isHls && Hls.isSupported()) {
      hls = new Hls({ enableWorker: true });
      hls.loadSource(item.streamUrl);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.play().catch(() => {});
      });
    } else {
      video.src = item.streamUrl;
      video.play().catch(() => {});
    }

    return () => {
      if (hls) hls.destroy();
    };
  }, [item]);

  return (
    <div className="player-modal">
      <div className="player-topbar">
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 14, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {item.title}
          </div>
          <div style={{ fontSize: 11, color: '#9CA3AF' }}>
            {quality || item.quality} · HLS Поток
          </div>
        </div>
        <button className="icon-pill-btn" onClick={onClose} aria-label="Закрыть плеер">
          <X size={17} />
        </button>
      </div>

      <div className="player-video-wrap">
        <video ref={videoRef} controls playsInline />
      </div>
    </div>
  );
}

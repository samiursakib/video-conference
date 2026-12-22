import { useEffect, useRef, useState } from "react";
import { MdMicOff } from "react-icons/md";
export default function PeerVideo({ name, stream, own, audio, video }) {
  const ref = useRef(null);
  const [blocked, setBlocked] = useState(false);
  useEffect(() => {
    const el = ref.current;
    el.srcObject = stream;
    el.play().catch(() => {
      if (el.srcObject === stream) setBlocked(true);
    });
    return () => {
      el.srcObject = null;
    };
  }, [stream]);
  return (
    <figure>
      <video
        ref={ref}
        playsInline
        muted={!!own}
        className={video ? "" : "invisible"}
      />
      {!video && <span className="audio-participant">{name.slice(0, 1).toUpperCase()}</span>}
      <figcaption>
        {!audio && <MdMicOff aria-label="Muted" />}
        {name}
        {own ? " (you)" : ""}
      </figcaption>
      {blocked && (
        <button
          onClick={() =>
            ref.current
              .play()
              .then(() => setBlocked(false))
              .catch(() => setBlocked(true))
          }
        >
          Resume playback
        </button>
      )}
    </figure>
  );
}

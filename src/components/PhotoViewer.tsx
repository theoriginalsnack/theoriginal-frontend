import { useEffect, useRef, useState } from 'react';
import '../styles/photo-viewer.css';

/** Full-size photos over the page. Native dialog: Esc or a click outside closes it, arrow keys move between photos. */
export default function PhotoViewer({ photos, start, alt, onClose }: { photos: string[]; start: number; alt: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [at, setAt] = useState(start);
  const many = photos.length > 1;
  const move = (by: number) => setAt((i) => (i + by + photos.length) % photos.length);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog
      ref={ref} className="pv" aria-label={alt} onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
      onKeyDown={(e) => { if (many && e.key === 'ArrowRight') move(1); if (many && e.key === 'ArrowLeft') move(-1); }}
    >
      <img src={photos[at]} alt={many ? `${alt}, ${at + 1} of ${photos.length}` : alt} />
      <div className="pv-bar">
        {many && <button type="button" onClick={() => move(-1)}>Previous</button>}
        {many && <span aria-live="polite">{at + 1} / {photos.length}</span>}
        {many && <button type="button" onClick={() => move(1)}>Next</button>}
        <button type="button" autoFocus onClick={() => ref.current?.close()}>Close</button>
      </div>
    </dialog>
  );
}

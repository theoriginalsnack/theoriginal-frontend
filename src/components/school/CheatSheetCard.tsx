import { useCallback, useState } from 'react';
import { CHEATSHEET, SCHOOL } from '../../config/school.content';

/**
 * Designed Cheat Sheet card ("Cashew School in 1 image") with:
 * - "Save the cheat sheet": downloads /school/cheatsheet.png if present, else Web Share API, else copies URL.
 * - "Send this to a friend": WhatsApp share link with URL-encoded page URL.
 */
export default function CheatSheetCard() {
  const [status, setStatus] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);

  const pageUrl =
    typeof window !== 'undefined' ? window.location.href.split('#')[0] : 'https://theoriginal.in/cashew-school';

  const whatsappShareHref = `https://wa.me/?text=${encodeURIComponent(
    `Cashew School by THE ORIGINAL ${pageUrl}`,
  )}`;

  const handleSave = useCallback(async () => {
    if (saving || typeof window === 'undefined') return;
    setSaving(true);
    setStatus('');

    try {
      // 1. Check if /school/cheatsheet.png exists as a real image
      let hasImage = false;
      try {
        const res = await fetch(SCHOOL.cheatsheetImageSrc, { method: 'HEAD' });
        hasImage = res.ok && (res.headers.get('content-type') ?? '').toLowerCase().startsWith('image/');
      } catch {
        hasImage = false;
      }

      if (hasImage) {
        const link = document.createElement('a');
        link.href = SCHOOL.cheatsheetImageSrc;
        link.download = 'cashew-school-cheatsheet.png';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setStatus('Cheat sheet saved.');
        return;
      }

      // 2. Otherwise try Web Share API
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        try {
          await navigator.share({
            title: 'Cashew School | THE ORIGINAL',
            text: CHEATSHEET.title,
            url: pageUrl,
          });
          setStatus('Shared.');
          return;
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') return;
        }
      }

      // 3. Fallback: copy page URL
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(pageUrl);
        setStatus('Page link copied.');
      } else {
        setStatus(pageUrl);
      }
    } finally {
      setSaving(false);
    }
  }, [pageUrl, saving]);

  return (
    <div className="cs-cheat-wrap">
      <div className="cs-cheat-card">
        <div className="cs-cheat-head">
          <span className="cs-cheat-brand">THE ORIGINAL · PALASA</span>
          <h2 id="cs-cheatsheet-heading" className="cs-cheat-title">
            {CHEATSHEET.title}
          </h2>
        </div>

        <ul className="cs-cheat-list">
          {CHEATSHEET.lines.map((line, i) => (
            <li key={line} className="cs-cheat-item">
              <span className="cs-cheat-num" aria-hidden="true">
                0{i + 1}
              </span>
              <span>{line}</span>
            </li>
          ))}
        </ul>

        <div className="cs-cheat-actions">
          <button
            type="button"
            className="cp-btn cp-btn-primary cs-cheat-save"
            disabled={saving}
            onClick={handleSave}
          >
            Save the cheat sheet
          </button>

          <a
            href={whatsappShareHref}
            target="_blank"
            rel="noopener noreferrer"
            className="cs-cheat-wa"
          >
            Send this to a friend <span aria-hidden="true">→</span>
          </a>
        </div>

        {status && (
          <p className="cs-cheat-status" role="status" aria-live="polite">
            {status}
          </p>
        )}
      </div>
    </div>
  );
}

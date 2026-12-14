import { useState } from 'react';
import { Link } from 'react-router';
import { GRADE_CUTOUT_MAP, SCHOOL, isToConfirm } from '../../config/school.content';

export interface LessonPickerProps {
  debugMode: boolean;
}

/**
 * Lesson 2 interactive picker ("What are you buying for?").
 * Shows 4 accessible pill buttons; selecting one slides in the real cashew cutout,
 * grade name, optional confirmed "why" line (hidden if "TO CONFIRM" unless ?debug=1),
 * and a link to shop that grade.
 */
export default function LessonPicker({ debugMode }: LessonPickerProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [failedImg, setFailedImg] = useState<Record<string, boolean>>({});

  const selected = SCHOOL.picker.options.find((o) => o.id === selectedId) ?? null;
  const imgSrc = selected ? GRADE_CUTOUT_MAP[selected.grade] : null;
  const whyPending = selected ? isToConfirm(selected.why) : true;

  return (
    <div className="cs-picker">
      <p id="cs-picker-q" className="cs-picker-question">
        {SCHOOL.picker.question}
      </p>

      <div className="cs-picker-pills" role="group" aria-labelledby="cs-picker-q">
        {SCHOOL.picker.options.map((opt) => {
          const active = opt.id === selectedId;
          return (
            <button
              key={opt.id}
              type="button"
              className={`cs-picker-pill${active ? ' is-active' : ''}`}
              aria-pressed={active}
              onClick={() => setSelectedId(opt.id)}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      <div className="cs-picker-stage" aria-live="polite" aria-atomic="true">
        {selected ? (
          <div key={selected.id} className="cs-picker-result">
            <div className="cs-picker-visual">
              {imgSrc && !failedImg[selected.grade] && (
                <img
                  src={imgSrc}
                  alt={`Whole Palasa ${selected.grade} cashew kernel`}
                  width={200}
                  height={263}
                  loading="lazy"
                  decoding="async"
                  className="cs-picker-img"
                  onError={() => setFailedImg((prev) => ({ ...prev, [selected.grade]: true }))}
                />
              )}
            </div>

            <div className="cs-picker-copy">
              <span className="cs-picker-for">{selected.label}</span>
              <p className="cs-picker-grade">{selected.grade}</p>

              {!whyPending && <p className="cs-picker-why">{selected.why}</p>}
              {whyPending && debugMode && (
                <p className="cs-debug-chip">TO CONFIRM — edit picker.options[].why in school.content.ts</p>
              )}

              <Link to={`/products/${selected.grade.toLowerCase()}`} className="cs-picker-link">
                Shop {selected.grade} <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        ) : (
          <p className="cs-picker-empty">Choose an option above to see the recommended grade.</p>
        )}
      </div>
    </div>
  );
}

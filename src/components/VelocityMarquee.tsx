const WORDS = ['W180 Jumbo King', 'Hand sorted', 'W240', 'Sealed the same day', 'W320', 'Palasa soil', 'Pottu Pappu', 'Small batch roast'];

/** Display-type band that drifts on its own and leans/speeds with scroll velocity (--scroll-v, see motion.ts). */
export default function VelocityMarquee() {
  const row = (
    <div className="vm-row">
      {WORDS.map((w, i) => (
        <span key={w} className={i % 2 ? 'vm-word is-outline' : 'vm-word'}>
          {w}
          <span className="vm-star">✦</span>
        </span>
      ))}
    </div>
  );
  return (
    // Decorative: the same words are said in the sections below.
    <div className="vm" aria-hidden="true">
      <div className="vm-track">
        {row}
        {row}
      </div>
    </div>
  );
}

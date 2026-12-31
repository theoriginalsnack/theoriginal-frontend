import { Hero, PageShell, Section } from '../components/content/Blocks';
import { PRINTED_ON_PACKS, useManufacturers } from '../config/manufacturers';

/**
 * /manufacturers: printed on the back of the pack. Deliberately not linked from anywhere on the site.
 * The URL is on physical packs, so do not rename or remove the route.
 */
export default function Manufacturers() {
  const q = useManufacturers();
  const makers = q.data ?? (q.isError ? PRINTED_ON_PACKS : []);
  return (
    <PageShell
      title="Manufacturer Details"
      description="Name, address, FSSAI licence and GSTIN of the manufacturers of The Original cashews."
    >
      <Hero
        eyebrow="Pack information"
        title="Manufacturer details"
        sub="Name, address and licence details of the manufacturer of The Original cashews."
      />
      <Section>
        <div className="cp-makers">
          {q.isPending && <p role="status">Loading…</p>}
          {q.data?.length === 0 && <p>Details will be here soon. Please contact us if you need them now.</p>}
          {makers.map((m) => (
            <article key={m.id} className="cp-maker">
              <h2 className="cp-maker-name">{m.name}</h2>
              <dl className="cp-maker-list">
                <div className="cp-maker-wide">
                  <dt>Address</dt>
                  <dd>{m.address}</dd>
                </div>
                <div>
                  <dt>FSSAI Lic. No.</dt>
                  <dd>{m.fssai}</dd>
                </div>
                {m.gstin && (
                  <div>
                    <dt>GSTIN</dt>
                    <dd>{m.gstin}</dd>
                  </div>
                )}
                {m.batchCode && (
                  <div>
                    <dt>Batch code</dt>
                    <dd>{m.batchCode}</dd>
                  </div>
                )}
              </dl>
            </article>
          ))}
        </div>
      </Section>
    </PageShell>
  );
}

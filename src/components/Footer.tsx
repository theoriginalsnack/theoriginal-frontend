import { Link } from 'react-router';
import { BRAND } from '../content/site';

const COLUMNS: { heading: string; links: { label: string; to: string }[] }[] = [
  {
    heading: 'Shop',
    links: [
      { label: 'W180 Jumbo', to: '/products/w180-jumbo-cashews' },
      { label: 'W240 Medium', to: '/products/w240-medium-cashews' },
      { label: 'W320 Regular', to: '/products/w320-regular-cashews' },
      { label: '2 Splits', to: '/products/2-splits-cashews' },
      { label: 'Skinny', to: '/products/skinny-cashews' },
      { label: 'TO Box', to: '/to-box' },
    ],
  },
  {
    heading: 'Learn',
    links: [
      { label: 'Pack Calculator', to: '/pack-calculator' },
      { label: 'Cashew School', to: '/cashew-school' },
      { label: 'TO Coins', to: '/to-coins' },
      { label: 'Our Story', to: '/about' },
      { label: 'FAQ', to: '/faq' },
    ],
  },
];

const BUSINESS = [
  { label: 'Bulk Orders', to: '/bulk-orders' },
  { label: 'Contact', to: '/contact' },
];
const HELP = [
  { label: 'Delivery', to: '/delivery' },
  { label: 'Returns & Support', to: '/refund-policy' },
  { label: 'Privacy', to: '/privacy-policy' },
  { label: 'Terms', to: '/terms-conditions' },
];

// Brand glyphs from Bootstrap Icons (MIT), 16×16 viewBox.
const SOCIALS = [
  { label: 'Instagram', href: BRAND.instagramUrl, brand: 'instagram', d: 'M8 0C5.829 0 5.556.01 4.703.048 3.85.088 3.269.222 2.76.42a3.9 3.9 0 0 0-1.417.923A3.9 3.9 0 0 0 .42 2.76C.222 3.268.087 3.85.048 4.7.01 5.555 0 5.827 0 8.001c0 2.172.01 2.444.048 3.297.04.852.174 1.433.372 1.942.205.526.478.972.923 1.417.444.445.89.719 1.416.923.51.198 1.09.333 1.942.372C5.555 15.99 5.827 16 8 16s2.444-.01 3.298-.048c.851-.04 1.434-.174 1.943-.372a3.9 3.9 0 0 0 1.416-.923c.445-.445.718-.891.923-1.417.197-.509.332-1.09.372-1.942C15.99 10.445 16 10.173 16 8s-.01-2.445-.048-3.299c-.04-.851-.175-1.433-.372-1.941a3.9 3.9 0 0 0-.923-1.417A3.9 3.9 0 0 0 13.24.42c-.51-.198-1.092-.333-1.943-.372C10.443.01 10.172 0 7.998 0zm-.717 1.442h.718c2.136 0 2.389.007 3.232.046.78.035 1.204.166 1.486.275.373.145.64.319.92.599s.453.546.598.92c.11.281.24.705.275 1.485.039.843.047 1.096.047 3.231s-.008 2.389-.047 3.232c-.035.78-.166 1.203-.275 1.485a2.5 2.5 0 0 1-.599.919c-.28.28-.546.453-.92.598-.28.11-.704.24-1.485.276-.843.038-1.096.047-3.232.047s-2.39-.009-3.233-.047c-.78-.036-1.203-.166-1.485-.276a2.5 2.5 0 0 1-.92-.598 2.5 2.5 0 0 1-.6-.92c-.109-.281-.24-.705-.275-1.485-.038-.843-.046-1.096-.046-3.233s.008-2.388.046-3.231c.036-.78.166-1.204.276-1.486.145-.373.319-.64.599-.92s.546-.453.92-.598c.282-.11.705-.24 1.485-.276.738-.034 1.024-.044 2.515-.045zm4.988 1.328a.96.96 0 1 0 0 1.92.96.96 0 0 0 0-1.92m-4.27 1.122a4.109 4.109 0 1 0 0 8.217 4.109 4.109 0 0 0 0-8.217m0 1.441a2.667 2.667 0 1 1 0 5.334 2.667 2.667 0 0 1 0-5.334' },
  { label: 'WhatsApp', href: BRAND.whatsapp(), brand: 'whatsapp', d: 'M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.015-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232' },
];

const LinkList = ({ links }: { links: { label: string; to: string }[] }) => (
  <ul className="footer-nav-list">
    {links.map((l) => (
      <li key={l.label}>
        <Link to={l.to} className="footer-link">{l.label}</Link>
      </li>
    ))}
  </ul>
);

export default function Footer() {
  return (
    <footer className="footer" id="contact">
      <div className="footer-inner">
        <div className="footer-grid">
          <div className="footer-col footer-col-brand">
            <div className="footer-brand">
              <div className="footer-brand-mark">TO</div>
              <div className="footer-brand-text-wrap">
                <span className="footer-brand-title">The Original</span>
                <span className="footer-brand-sub">From the Cashew Capital, Palasa</span>
              </div>
            </div>
            <p className="footer-tagline">
              A modern day essential nuts brand. Pure Palasa cashews, one grade per pack, packed properly and sent to your door.
            </p>
            <div className="footer-contact-details">
              <a href={`tel:${BRAND.phoneE164}`} className="footer-contact-item">
                <span className="footer-contact-label">WhatsApp and call</span>
                <span className="footer-contact-value">{BRAND.phoneDisplay}</span>
              </a>
              <a href={`mailto:${BRAND.email}`} className="footer-contact-item">
                <span className="footer-contact-label">Email</span>
                <span className="footer-contact-value">{BRAND.email}</span>
              </a>
              <a href={BRAND.instagramUrl} target="_blank" rel="noopener noreferrer" className="footer-contact-item">
                <span className="footer-contact-label">Instagram</span>
                <span className="footer-contact-value">@{BRAND.instagram}</span>
              </a>
            </div>
            <div className="footer-origin-stamp">{BRAND.address}</div>
          </div>

          {COLUMNS.map((c) => (
            <div key={c.heading} className="footer-col">
              <h2 className="footer-heading">{c.heading}</h2>
              <LinkList links={c.links} />
            </div>
          ))}

          <div className="footer-col footer-col-contact">
            <h2 className="footer-heading">Business</h2>
            <LinkList links={BUSINESS} />
            <h2 className="footer-heading footer-heading-gap">Help</h2>
            <LinkList links={HELP} />
            <div className="footer-socials">
              <div className="footer-social-links">
                {SOCIALS.map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`footer-social-icon footer-social-${s.brand}`}
                    aria-label={`${s.label} (opens in a new tab)`}
                    title={s.label}
                  >
                    <svg width="18" height="18" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                      <path d={s.d} />
                    </svg>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="footer-watermark-wrap" aria-hidden="true">
          <span className="footer-watermark">THE ORIGINAL</span>
        </div>

        <div className="footer-bottom">
          <p className="footer-copy">
            FSSAI Lic. No. {BRAND.fssai} · GSTIN {BRAND.gstin}
          </p>
          <p className="footer-copy footer-price-note">{BRAND.priceNote}</p>
          <div className="footer-legal">
            <span>© {new Date().getFullYear()} The Original</span>
            <span>·</span>
            <span>{BRAND.signOff}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

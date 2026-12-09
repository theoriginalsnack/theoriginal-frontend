import { Link } from 'react-router';
import { BRAND } from '../content/site';
import { useCatalog } from '../data/catalog';
import '../styles/footer.css';

type FooterLink = { label: string; to: string };

const LEARN: FooterLink[] = [
  { label: 'Pack Calculator', to: '/pack-calculator' },
  { label: 'Cashew School', to: '/cashew-school' },
  { label: 'TO Coins', to: '/to-coins' },
  { label: 'About', to: '/about' },
];

const HELP: FooterLink[] = [
  { label: 'Delivery', to: '/delivery' },
  { label: 'Returns & Support', to: '/refund-policy' },
  { label: 'FAQ', to: '/faq' },
  { label: 'Bulk Orders', to: '/bulk-orders' },
  { label: 'Contact', to: '/contact' },
];

const LEGAL: FooterLink[] = [
  { label: 'Privacy', to: '/privacy-policy' },
  { label: 'Terms', to: '/terms-conditions' },
  { label: 'Shipping', to: '/shipping-policy' },
];

function Column({ heading, links }: { heading: string; links: FooterLink[] }) {
  return (
    <nav className="ft-col" aria-label={heading}>
      <h2 className="ft-heading">{heading}</h2>
      <ul>
        {links.map((l) => (
          <li key={l.to}><Link to={l.to}>{l.label}</Link></li>
        ))}
      </ul>
    </nav>
  );
}

export default function Footer() {
  const { products } = useCatalog();
  // Shop column lists whatever is published in Admin → Products.
  const shop: FooterLink[] = [...products.slice(0, 6).map((p) => ({ label: p.shortName, to: `/products/${p.id}` })), { label: 'TO Box', to: '/to-box' }];
  if (products.length > 6) shop.splice(6, 0, { label: 'Shop all', to: '/products' });

  return (
    <footer className="site-footer">
      <div className="ft-wrap">
        <div className="ft-top">
          <div className="ft-brand">
            <Link to="/" className="ft-logo" aria-label="The Original, home">
              <span className="ft-mark" aria-hidden="true">TO</span>
              <span className="ft-name">The Original</span>
            </Link>
            <p className="ft-about">
              A modern day essential nuts brand. Pure Palasa cashews, one grade per pack, packed properly and sent to your door.
            </p>
            <ul className="ft-contact">
              <li><span>WhatsApp &amp; call</span><a href={`tel:${BRAND.phoneE164}`}>{BRAND.phoneDisplay}</a></li>
              <li><span>Email</span><a href={`mailto:${BRAND.email}`}>{BRAND.email}</a></li>
              <li><span>Address</span><address>{BRAND.address}</address></li>
            </ul>
          </div>
          <Column heading="Shop" links={shop} />
          <Column heading="Learn" links={LEARN} />
          <Column heading="Help" links={HELP} />
        </div>

        <div className="ft-bottom">
          <p>© {new Date().getFullYear()} The Original · {BRAND.signOff}</p>
          <p>FSSAI Lic. No. {BRAND.fssai} · GSTIN {BRAND.gstin}</p>
          <ul className="ft-legal">
            {LEGAL.map((l) => <li key={l.to}><Link to={l.to}>{l.label}</Link></li>)}
          </ul>
        </div>
      </div>
    </footer>
  );
}

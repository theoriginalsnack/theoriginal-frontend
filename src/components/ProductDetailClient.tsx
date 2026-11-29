import { useState, useMemo, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { useCatalog, type Product } from '../data/catalog';
import { useWishlist } from '../data/account';
import ProductReviews from './ProductReviews';
import FaqSection from './FaqSection';
import { usePageMeta } from '../usePageMeta';
import { getProductFaqs } from '../data/faqData';
import { useShop } from '../context/ShopContext';

// Clean Real SVG Vector Icons (Eliminating AI-generated / emoji look)
function RealLocationPinIcon({ size = 16, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" fill="#DC2626" fillOpacity="0.12" stroke="#DC2626"></path>
      <circle cx="12" cy="10" r="3" fill="#DC2626" stroke="#DC2626"></circle>
    </svg>
  );
}

function RealDeliveryTruckIcon({ size = 18, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M1 3h15v13H1z" fill="#1E40AF" fillOpacity="0.1" stroke="#1E40AF"></path>
      <path d="M16 8h4l3 3v5h-7V8z" fill="#1E40AF" fillOpacity="0.1" stroke="#1E40AF"></path>
      <circle cx="5.5" cy="18.5" r="2.5" fill="#1E40AF" stroke="#1E40AF"></circle>
      <circle cx="18.5" cy="18.5" r="2.5" fill="#1E40AF" stroke="#1E40AF"></circle>
      <line x1="8" y1="18.5" x2="16" y2="18.5" stroke="#1E40AF"></line>
    </svg>
  );
}

// Authentic FSSAI Food Safety Insignia
function FssaiOfficialBadge({ licNo }: { licNo: string }) {
  return (
    <div className="fssai-official-badge" title={`FSSAI Central Food Safety License #${licNo}`}>
      <div className="fssai-symbol-wrap">
        <svg className="fssai-svg-mark" viewBox="0 0 110 32" height="22" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Dynamic Tricolor Swooshes representing FSSAI */}
          <path d="M14 20 C14 11, 28 6, 44 8 C52 9, 58 12, 62 16" stroke="#E65100" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M28 23 C38 23, 52 17, 62 9 C68 6, 76 6, 82 8" stroke="#2E7D32" strokeWidth="2.8" strokeLinecap="round" />
          {/* Official bold italic lowercase fssai typography */}
          <text x="3" y="27" fontFamily="'Trebuchet MS', 'Segoe UI', Arial, sans-serif" fontWeight="900" fontStyle="italic" fontSize="23" fill="#0C2340" letterSpacing="-0.8">fssai</text>
        </svg>
      </div>
      <div className="fssai-lic-col">
        <span className="fssai-tag-label">Govt. Registered</span>
        <span className="fssai-lic-code">Lic. #{licNo}</span>
      </div>
    </div>
  );
}

export default function ProductDetailClient({ product }: { product: Product }) {
  const gallery = product.gallery && product.gallery.length > 0 ? product.gallery : [product.image];

  // Image Gallery State — Clicking thumbnails dynamically updates active image
  const [activeImage, setActiveImage] = useState(gallery[0] || product.image);

  // Size & Custom Grade State
  const [selectedOptIdx, setSelectedOptIdx] = useState(0);
  const [selectedCustomGrade, setSelectedCustomGrade] = useState<string | null>(
    product.customGrades?.[0] ?? null
  );
  const [quantity, setQuantity] = useState(1);

  // Pincode Checker State
  const [pincode, setPincode] = useState('');
  const [pincodeStatus, setPincodeStatus] = useState<
    | { type: 'error'; message: string }
    | { type: 'success'; region: string; days: string; message: string }
    | null
  >(null);

  // Family Calculator State: Interactive "Thread / Drag Strip"
  const [familyMembers, setFamilyMembers] = useState(4); // 1 to 8+
  const [consumptionIndex, setConsumptionIndex] = useState(1); // 0 = 15g (Habit), 1 = 25g (Snack), 2 = 40g (Cooking)

  // Cart & Modals
  const { addToCart, guardOrder } = useShop();
  const navigate = useNavigate();
  const { recommendedFor } = useCatalog();
  const wishlist = useWishlist();
  const [toastMessage, setToastMessage] = useState('');

  // Recommended Products
  const recommended = useMemo(() => recommendedFor(product.id, 3), [recommendedFor, product.id]);

  // Product Specific FAQs
  const productFaqs = useMemo(() => getProductFaqs(product), [product]);

  // Active Option computation
  const activeOptions = useMemo(() => {
    if (product.hasGradeCustomization && selectedCustomGrade) {
      return product.gradeOptions?.[selectedCustomGrade] || product.options;
    }
    return product.options;
  }, [product, selectedCustomGrade]);

  const currentOpt = activeOptions[selectedOptIdx] || activeOptions[0];

  // Tab title follows the selected variant, e.g. "Chocolate Cashew W180 100g | The Original"
  const packSize = currentOpt.size.split(' ')[0];
  usePageMeta(
    [product.shortName, selectedCustomGrade, packSize].filter(Boolean).join(' '),
    `${product.tagline}. ${product.desc}`,
  );

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3200);
  };

  // Pincode Verification Logic
  const handleCheckPincode = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleanPin = pincode.trim();
    if (!cleanPin || cleanPin.length !== 6 || !/^\d{6}$/.test(cleanPin)) {
      setPincodeStatus({
        type: 'error',
        message: 'Please enter a valid 6-digit Indian postal pincode.',
      });
      return;
    }

    const firstTwo = cleanPin.substring(0, 2);
    // Andhra Pradesh & Telangana
    if (['50', '51', '52', '53'].includes(firstTwo)) {
      setPincodeStatus({
        type: 'success',
        region: 'Andhra Pradesh / Telangana',
        days: '2 – 3 business days',
        message: 'Direct dispatch from Kasibugga factory. Express Pan-India delivery.',
      });
    }
    // South India
    else if (['56', '57', '58', '59', '60', '61', '62', '63', '64'].includes(firstTwo)) {
      setPincodeStatus({
        type: 'success',
        region: 'South India Express',
        days: '3 – 4 business days',
        message: 'Direct dispatch via Bluedart / IndiaPost. Express Pan-India delivery.',
      });
    }
    // Major Metros (Mumbai 40, Delhi 11, Kolkata 70)
    else if (['40', '11', '70', '12', '20'].includes(firstTwo)) {
      setPincodeStatus({
        type: 'success',
        region: 'Metro Air Zone',
        days: '3 – 4 business days',
        message: 'Air express courier dispatch. Express Pan-India delivery.',
      });
    }
    // Rest of India
    else {
      setPincodeStatus({
        type: 'success',
        region: 'All India Delivery',
        days: '4 – 5 business days',
        message: 'Standard secure delivery. Express Pan-India delivery.',
      });
    }
  };

  // Family Calculator Calculation based on Drag Strips
  const consumptionRates = [
    { label: 'Daily Habit (~15g/day)', hint: 'Morning wellness & vitality', grams: 15 },
    { label: 'Active Snacking (~25g/day)', hint: 'Tea-time & fitness fuel', grams: 25 },
    { label: 'Cooking & Sweets (~40g/day)', hint: 'Curries, sweets & snacking', grams: 40 },
  ];

  const activeConsumption = consumptionRates[consumptionIndex] || consumptionRates[1];

  const familyCalculation = useMemo(() => {
    const gramsPerDay = activeConsumption.grams;
    const totalMonthlyGrams = familyMembers * gramsPerDay * 30;
    const monthlyKg = (totalMonthlyGrams / 1000).toFixed(1);

    let recommended500gPacks = Math.ceil(totalMonthlyGrams / 500);
    if (recommended500gPacks < 1) recommended500gPacks = 1;

    return {
      monthlyKg,
      recommendedPacks: recommended500gPacks,
    };
  }, [familyMembers, activeConsumption]);

  const handleApplyCalculatorToOrder = () => {
    // Find index of 500g option if available
    const idx500 = activeOptions.findIndex((opt) => opt.size.includes('500g'));
    if (idx500 !== -1) {
      setSelectedOptIdx(idx500);
    }
    setQuantity(familyCalculation.recommendedPacks);
    showToast(
      `Applied ${familyCalculation.recommendedPacks} × 500g packs based on your family calculation`
    );

    // Smooth scroll back to buy box
    const buyBox = document.getElementById('pdp-buy-box');
    if (buyBox) {
      buyBox.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Cart & Direct Order
  const handleAddToCart = async () => {
    if (!(await addToCart(currentOpt.variantId, quantity))) return;
    showToast(`Added ${quantity} × ${product.name} (${[selectedCustomGrade, currentOpt.size].filter(Boolean).join(' ')}) to bag`);
  };

  const handleBuyNow = async () => {
    if (!guardOrder()) return;
    if (await addToCart(currentOpt.variantId, quantity, false)) navigate('/checkout');
  };

  const inWishlist = wishlist.has(currentOpt.variantId);
  const toggleWishlist = async () => {
    await wishlist.toggle(currentOpt.variantId);
    showToast(inWishlist ? 'Removed from your wishlist' : 'Saved to your wishlist');
  };

  return (
    <div className="pdp-page">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="shop-toast" role="alert">
          <span className="toast-check">✓</span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Breadcrumbs */}
      <nav className="pdp-breadcrumb-wrap" aria-label="Breadcrumb">
        <div className="pdp-container pdp-breadcrumb-inner">
          <Link to="/" className="pdp-breadcrumb-link">Home</Link>
          <span className="pdp-breadcrumb-sep">/</span>
          <Link to="/products" className="pdp-breadcrumb-link">Products</Link>
          <span className="pdp-breadcrumb-sep">/</span>
          <span className="pdp-breadcrumb-current">{product.name}</span>
        </div>
      </nav>

      {/* Main PDP Showcase / Buy Box */}
      <section className="pdp-hero-section">
        <div className="pdp-container pdp-hero-grid">
          {/* Left Column: Media Showcase with Interactive Dynamic Image Switching */}
          <div className="pdp-gallery-wrap">
            <div className="pdp-main-image-box">
              <img
                src={activeImage}
                alt={product.name}
                width={1178}
                height={1280}
                className="pdp-main-img" fetchPriority="high"
              />
              {product.badge && <span className="pdp-badge">{product.badge}</span>}
            </div>

            {/* Thumbnail Preview Strip — Clicking switches the main image! */}
            <div className="pdp-thumbnails-strip" aria-label="Product Image Gallery">
              {gallery.map((imgSrc, idx) => (
                <button
                  key={idx}
                  type="button"
                  className={`pdp-thumb-btn ${activeImage === imgSrc ? 'active' : ''}`}
                  onClick={() => setActiveImage(imgSrc)}
                  aria-label={`View image ${idx + 1}`}
                >
                  <img loading="lazy" decoding="async" src={imgSrc} alt="" className="pdp-thumb-img" />
                </button>
              ))}
            </div>

            {/* Real FSSAI Official Insignia, Real Location Pin, and Real Truck Dispatch Ribbon */}
            <div className="pdp-guarantee-ribbon">
              <div className="guarantee-item fssai-guarantee">
                <FssaiOfficialBadge licNo={product.fssai} />
              </div>

              <div className="guarantee-item">
                <span className="guarantee-vector-icon location-color">
                  <RealLocationPinIcon size={16} />
                </span>
                <span className="guarantee-text">100% Palasa Origin</span>
              </div>

              <div className="guarantee-item">
                <span className="guarantee-vector-icon truck-color">
                  <RealDeliveryTruckIcon size={18} />
                </span>
                <span className="guarantee-text">Dispatches in 24h</span>
              </div>
            </div>
          </div>

          {/* Right Column: Product Info & Purchase Form */}
          <div className="pdp-info-wrap" id="pdp-buy-box">
            <span className="pdp-grade-label">{product.grade}</span>
            <h1 className="pdp-product-title">{product.name}</h1>
            <p className="pdp-tagline">{product.tagline}</p>

            {/* Rating & Reviews Anchor */}
            <div className="pdp-rating-row">
              {product.reviewCount > 0 ? (
                <>
                  <div className="pdp-stars" aria-hidden="true">
                    {'★'.repeat(Math.round(product.rating))}
                  </div>
                  <span className="pdp-rating-num">{product.rating.toFixed(1)}</span>
                  <span className="pdp-rating-sep">·</span>
                  <a href="#reviews" className="pdp-reviews-count-link">
                    {product.reviewCount} {product.reviewCount === 1 ? 'review' : 'reviews'}
                  </a>
                </>
              ) : (
                <a href="#reviews" className="pdp-reviews-count-link">
                  No reviews yet · Be the first to review
                </a>
              )}
            </div>

            {/* Price Stack */}
            <div className="pdp-price-box">
              <div className="pdp-price-line">
                <span className="pdp-current-price">₹{currentOpt.price}</span>
                {currentOpt.mrp && <span className="pdp-mrp-price">₹{currentOpt.mrp}</span>}
                {currentOpt.save && <span className="pdp-save-badge">{currentOpt.save}</span>}
              </div>
              <span className="pdp-tax-note">Inclusive of all taxes · Direct factory gate rate</span>
            </div>

            {/* Optional Grade Customization for Specialty Mixes */}
            {product.hasGradeCustomization && product.customGrades && (
              <div className="pdp-custom-grade-section">
                <span className="pdp-section-label">Select Cashew Caliber:</span>
                <div className="pdp-grade-pills">
                  {product.customGrades.map((g) => (
                    <button
                      key={g}
                      type="button"
                      className={`pdp-grade-btn ${selectedCustomGrade === g ? 'active' : ''}`}
                      onClick={() => {
                        setSelectedCustomGrade(g);
                        setSelectedOptIdx(0);
                      }}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Package Size Switcher */}
            <div className="pdp-size-section">
              <div className="pdp-size-header">
                <span className="pdp-section-label">Select Packaging Size:</span>
                <span className="pdp-selected-size-label">{currentOpt.size}</span>
              </div>
              <div className="pdp-size-pills">
                {activeOptions.map((opt, idx) => (
                  <button
                    key={opt.size}
                    type="button"
                    className={`pdp-size-btn ${selectedOptIdx === idx ? 'active' : ''}`}
                    onClick={() => setSelectedOptIdx(idx)}
                  >
                    <span className="size-btn-weight">{opt.size}</span>
                    <span className="size-btn-price">₹{opt.price}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Stock */}
            <p className={`product-stock-note ${currentOpt.inStock ? '' : 'is-out'}`}>
              {!currentOpt.inStock ? 'Out of stock' : currentOpt.available > 0 && currentOpt.available < 10 ? `Only ${currentOpt.available} left` : 'In stock · Ships from Palasa in 24–48h'}
            </p>

            {/* Quantity Selector & Primary Actions */}
            <div className="pdp-actions-row">
              <div className="pdp-qty-stepper">
                <button
                  type="button"
                  className="qty-btn"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                >
                  −
                </button>
                <span className="qty-value">{quantity}</span>
                <button
                  type="button"
                  className="qty-btn"
                  onClick={() => setQuantity((q) => Math.min(q + 1, currentOpt.maxQty ?? 20))}
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                className="btn-pdp-cart"
                onClick={handleAddToCart}
                disabled={!currentOpt.inStock}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="9" cy="21" r="1"></circle>
                  <circle cx="20" cy="21" r="1"></circle>
                  <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                </svg>
                <span>Add to cart</span>
              </button>

              <button
                type="button"
                className="btn-pdp-buy"
                onClick={handleBuyNow}
                disabled={!currentOpt.inStock}
              >
                <span>Buy now</span>
              </button>

              <button
                type="button"
                className={`btn-pdp-wishlist ${inWishlist ? 'is-active' : ''}`}
                onClick={toggleWishlist}
                aria-pressed={inWishlist}
                aria-label={inWishlist ? 'Remove from wishlist' : 'Save to wishlist'}
                title={inWishlist ? 'Saved to wishlist' : 'Save to wishlist'}
              >
                {inWishlist ? '♥' : '♡'}
              </button>
            </div>

            {/* Pincode Delivery Estimator with Real Location Pin */}
            <div className="pdp-pincode-card">
              <div className="pincode-card-header">
                <span className="pincode-vector-icon">
                  <RealLocationPinIcon size={16} />
                </span>
                <span className="pincode-title">Estimated Delivery to Your Pincode</span>
              </div>
              <form onSubmit={handleCheckPincode} className="pincode-form">
                <input
                  type="text"
                  maxLength={6}
                  placeholder="Enter 6-digit Pincode (e.g. 532222)"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                  className="pincode-input"
                />
                <button type="submit" className="pincode-check-btn">
                  Check
                </button>
              </form>

              {pincodeStatus && (
                <div className={`pincode-result-box ${pincodeStatus.type}`}>
                  {pincodeStatus.type === 'success' ? (
                    <>
                      <div className="pincode-result-top">
                        <RealDeliveryTruckIcon size={18} />
                        <span className="delivery-days">Delivery in {pincodeStatus.days}</span>
                        <span className="delivery-region">({pincodeStatus.region})</span>
                      </div>
                      <p className="delivery-sub">{pincodeStatus.message}</p>
                    </>
                  ) : (
                    <p className="delivery-error">{pincodeStatus.message}</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Family Cashew Calculator — Sleek "Thread / Drag Strip" */}
      <section className="pdp-calculator-section" id="family-calculator">
        <div className="pdp-container">
          <div className="calc-thread-container">
            <div className="calc-header-wrap">
              <span className="calc-eyebrow">SMART PORTION THREAD</span>
              <h2 className="calc-title">Family Consumption Calculator</h2>
              <p className="calc-subtitle">
                Drag the thread below to calculate your family’s monthly requirement. The recommendation and order button stay immediately visible.
              </p>
            </div>

            {/* Drag Thread Controller Strip */}
            <div className="calc-threads-wrapper">
              {/* Thread 1: Family Members Slider */}
              <div className="thread-control-card">
                <div className="thread-header-row">
                  <span className="thread-step-tag">THREAD 01</span>
                  <span className="thread-label">Household Size:</span>
                  <span className="thread-active-val">
                    {familyMembers} {familyMembers === 1 ? 'Person' : 'People'}
                  </span>
                </div>

                <div className="thread-slider-track-wrap">
                  <input
                    type="range"
                    min="1"
                    max="8"
                    step="1"
                    value={familyMembers}
                    onChange={(e) => setFamilyMembers(parseInt(e.target.value, 10))}
                    className="thread-range-slider"
                    aria-label="Drag household members"
                    style={{
                      background: `linear-gradient(to right, var(--navy-deep) 0%, var(--navy-deep) ${((familyMembers - 1) / 7) * 100}%, rgba(20,33,44,0.14) ${((familyMembers - 1) / 7) * 100}%, rgba(20,33,44,0.14) 100%)`
                    }}
                  />
                  <div className="thread-ticks-bar">
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                      <button
                        key={n}
                        type="button"
                        className={`thread-tick-mark ${familyMembers === n ? 'active' : ''}`}
                        onClick={() => setFamilyMembers(n)}
                        aria-label={`Select ${n} members`}
                      >
                        {n === 8 ? '8+' : n}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Thread 2: Daily Consumption Slider / Strip */}
              <div className="thread-control-card">
                <div className="thread-header-row">
                  <span className="thread-step-tag">THREAD 02</span>
                  <span className="thread-label">Consumption Level:</span>
                  <span className="thread-active-val">{activeConsumption.label}</span>
                </div>

                <div className="thread-slider-track-wrap">
                  <input
                    type="range"
                    min="0"
                    max="2"
                    step="1"
                    value={consumptionIndex}
                    onChange={(e) => setConsumptionIndex(parseInt(e.target.value, 10))}
                    className="thread-range-slider"
                    aria-label="Drag consumption style"
                    style={{
                      background: `linear-gradient(to right, var(--navy-deep) 0%, var(--navy-deep) ${(consumptionIndex / 2) * 100}%, rgba(20,33,44,0.14) ${(consumptionIndex / 2) * 100}%, rgba(20,33,44,0.14) 100%)`
                    }}
                  />
                  <div className="thread-ticks-bar segment-ticks">
                    <button
                      type="button"
                      className={`thread-tick-mark ${consumptionIndex === 0 ? 'active' : ''}`}
                      onClick={() => setConsumptionIndex(0)}
                    >
                      Habit (15g)
                    </button>
                    <button
                      type="button"
                      className={`thread-tick-mark ${consumptionIndex === 1 ? 'active' : ''}`}
                      onClick={() => setConsumptionIndex(1)}
                    >
                      Snack (25g)
                    </button>
                    <button
                      type="button"
                      className={`thread-tick-mark ${consumptionIndex === 2 ? 'active' : ''}`}
                      onClick={() => setConsumptionIndex(2)}
                    >
                      Cooking (40g)
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Immediately Visible Compact Recommendation Card + CTA */}
            <div className="calc-result-thread-banner">
              <div className="calc-result-thread-left">
                <span className="calc-result-tag">RECOMMENDED MONTHLY SUPPLY</span>
                <h3 className="calc-result-heading">
                  Your family needs approx <strong>{familyCalculation.monthlyKg} kg</strong> per month
                </h3>
                <p className="calc-result-desc">
                  Based on {familyMembers} {familyMembers === 1 ? 'person' : 'people'} enjoying {activeConsumption.hint}, we recommend <strong>{familyCalculation.recommendedPacks} × 500g vacuum packs</strong> of {product.name} for peak freshness.
                </p>
              </div>

              <div className="calc-result-thread-right">
                <button
                  type="button"
                  className="btn-apply-calc"
                  onClick={handleApplyCalculatorToOrder}
                >
                  <span>Select {familyCalculation.recommendedPacks} × 500g for Order</span>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="5" y1="12" x2="19" y2="12"></line>
                    <polyline points="12 5 19 12 12 19"></polyline>
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Product Specs & Nutrition */}
      <section className="pdp-specs-section">
        <div className="pdp-container">
          <div className="specs-section-header">
            <span className="specs-eyebrow">QUALITY TRANSPARENCY</span>
            <h2 className="specs-main-title">Kernel Specifications &amp; Nutrition</h2>
            <p className="specs-sub">Straightforward parameters so you know exactly what you are eating.</p>
          </div>

          <div className="specs-grid">
            {/* Specs Card */}
            <div className="specs-card">
              <h3 className="specs-card-title">Harvest Specifications</h3>
              <ul className="specs-list">
                {product.specs &&
                  Object.entries(product.specs).map(([key, val]) => (
                    <li key={key} className="specs-item">
                      <span className="specs-key">{key.replace(/([A-Z])/g, ' $1').toUpperCase()}:</span>
                      <span className="specs-val">{val}</span>
                    </li>
                  ))}
              </ul>
            </div>

            {/* Nutrition Card (only when verified values exist) */}
            {product.nutritionPer100g && (
              <div className="specs-card nutrition-card">
                <div className="nutrition-card-header">
                  <h3 className="specs-card-title">Nutritional Facts</h3>
                  <span className="nutrition-serving">Per 100g serving</span>
                </div>
                <div className="nutrition-grid">
                  {Object.entries(product.nutritionPer100g).map(([nutrient, val]) => (
                      <div key={nutrient} className="nutrition-item">
                        <span className="nutrient-val">{val}</span>
                        <span className="nutrient-name">
                          {nutrient.replace(/([A-Z])/g, ' $1').toLowerCase()}
                        </span>
                      </div>
                    ))}
                </div>
                {/* Sugar-free claim only holds for plain cashews, not chocolate/mixes */}
                {product.category === 'cashews' && (
                  <p className="nutrition-footnote">
                    * Zero added sugar. Zero cholesterol. Natural vitamins and minerals from coastal soil.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* A+ Content / Story Blocks */}
      {product.aPlusContent.length > 0 && (
        <section className="pdp-aplus-section">
          <div className="pdp-container">
            <div className="aplus-header">
              <span className="aplus-eyebrow">THE ORIGINAL HARVEST STANDARD</span>
              <h2 className="aplus-title">From Palasa Red Soils to Your Table</h2>
            </div>

            <div className="aplus-blocks-grid">
              {product.aPlusContent.map((block, idx) => (
                <div key={idx} className="aplus-block-card">
                  <span className="aplus-block-num">0{idx + 1}</span>
                  <h3 className="aplus-block-title">{block.title}</h3>
                  <h4 className="aplus-block-subtitle">{block.subtitle}</h4>
                  <p className="aplus-block-body">{block.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <ProductReviews product={product} variantId={currentOpt.variantId} />

      {/* Product Specific FAQ Accordion */}
      <FaqSection
        title={`Frequently Asked Questions · ${product.name}`}
        subtitle={`Detailed specifications, storage guidelines, and harvest origin standards for ${product.name} (${product.grade || ''}).`}
        badge="PRODUCT FAQ & SPECS"
        faqs={productFaqs}
        id="product-faq"
        showContactCta={true}
      />

      {/* Recommended Harvests */}
      <section className="pdp-recommended-section">
        <div className="pdp-container">
          <div className="recommended-header">
            <span className="recommended-eyebrow">FRESH FROM PALASA</span>
            <h2 className="recommended-title">Recommended Harvests</h2>
            <p className="recommended-sub">Explore other premium calibers handpicked in the same harvest season.</p>
          </div>

          <div className="recommended-grid">
            {recommended.map((item) => (
              <article key={item.id} className="recommended-card">
                <Link to={`/products/${item.id}`} className="rec-img-link">
                  <div className="rec-media-box">
                    <img loading="lazy" decoding="async" src={item.image} alt={item.name} className="rec-img" />
                    {item.badge && <span className="rec-badge">{item.badge}</span>}
                  </div>
                </Link>

                <div className="rec-body">
                  <span className="rec-grade">{item.grade}</span>
                  <Link to={`/products/${item.id}`} className="rec-title-link">
                    <h3 className="rec-title">{item.name}</h3>
                  </Link>
                  <p className="rec-desc">{item.desc}</p>
                  <div className="rec-footer">
                    <span className="rec-price">Starts at ₹{item.options[0].price}</span>
                    <Link to={`/products/${item.id}`} className="rec-action-btn">
                      View Details
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

    </div>
  );
}

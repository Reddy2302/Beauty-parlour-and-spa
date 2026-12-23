import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { BrowserRouter, Link, Route, Routes, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  CalendarDays, Check, ChevronRight, CircleDollarSign, ClipboardList, Clock, Eye, EyeOff, LogOut,
  MapPin, Menu, Phone, Plus, RefreshCw, Search, ShoppingBag, Sparkles, Star, Trash2, UserCog, UserRound, Users, X,
} from 'lucide-react'
import { api, clearSession, fetchOffers, fetchPackages, fetchServices, getErrorMessage, getSession, loginCustomer, registerCustomer, validateOffer, type ApiOffer, type ApiPackage, type ApiService, type ValidatedOffer } from './services/api'
import './App.css'

type Service = {
  id: string
  name: string
  category: string
  description: string
  duration: string
  durationMinutes: number
  price: number
  image: string
  isSamplePrice: boolean
}

const categoryImages: Record<string, string> = {
  Hair: 'https://images.unsplash.com/photo-1562322140-8baeececf3df?auto=format&fit=crop&w=900&q=85',
  Skin: 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=900&q=85',
  Makeup: 'https://images.unsplash.com/photo-1487412947147-5cebf100ffc2?auto=format&fit=crop&w=900&q=85',
  Spa: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=900&q=85',
  Nails: 'https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&w=900&q=85',
}

const homeServiceCategories = [
  { name: 'Hair', detail: 'Cut, style & shine' },
  { name: 'Skin', detail: 'Glow from within' },
  { name: 'Makeup', detail: 'Your moment, perfected' },
  { name: 'Nails', detail: 'The finishing touch' },
  { name: 'Spa', detail: 'Pause & restore' },
]

function mapService(service: ApiService): Service {
  return {
    id: service.id,
    name: service.name,
    category: service.category.name,
    description: service.description,
    duration: `${service.durationMinutes} min`,
    durationMinutes: service.durationMinutes,
    price: service.discountPrice ?? service.price,
    image: service.imageUrl || categoryImages[service.category.name] || categoryImages.Spa,
    isSamplePrice: service.isSamplePrice,
  }
}

function useSalonServices() {
  const [services, setServices] = useState<Service[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    fetchServices()
      .then(data => { if (active) setServices(data.map(mapService)) })
      .catch(reason => { if (active) setError(getErrorMessage(reason)) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  return { services, loading, error }
}

function useSalonOffers() {
  const [offers, setOffers] = useState<ApiOffer[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    fetchOffers()
      .then(data => { if (active) setOffers(data) })
      .catch(reason => { if (active) setError(getErrorMessage(reason)) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  return { offers, loading, error }
}

function useSalonPackages() {
  const [packages, setPackages] = useState<ApiPackage[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    fetchPackages()
      .then(data => { if (active) setPackages(data) })
      .catch(reason => { if (active) setError(getErrorMessage(reason)) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  return { packages, loading, error }
}

function PackageCard({ servicePackage }: { servicePackage: ApiPackage }) {
  const image = servicePackage.imageUrl
    || servicePackage.services[0]?.service.imageUrl
    || categoryImages.Makeup
  return (
    <article className="package-card">
      <div className="package-card-image"><img src={image} alt={servicePackage.name} /><span>{servicePackage.discountPercent}% PACKAGE SAVING</span></div>
      <div className="package-card-body">
        <span className="eyebrow">BRIDAL &amp; MAKEUP</span>
        <h3>{servicePackage.name}</h3>
        <p>{servicePackage.description}</p>
        <ul>{servicePackage.services.map(item => <li key={item.service.id}>{item.service.name}{item.quantity > 1 ? ` × ${item.quantity}` : ''}</li>)}</ul>
        <div className="package-pricing"><span>Regular price</span><del>₹{servicePackage.subtotal.toLocaleString('en-IN')}</del></div>
        <div className="package-pricing package-total"><span>Package price</span><strong>₹{servicePackage.totalAmount.toLocaleString('en-IN')}</strong></div>
        <p className="package-saving">You save ₹{servicePackage.discountAmount.toLocaleString('en-IN')}</p>
        <Link className="package-cta" to={`/booking?package=${encodeURIComponent(servicePackage.id)}`}>Book this package <ChevronRight size={16} /></Link>
      </div>
    </article>
  )
}

function Navbar() {
  const [open, setOpen] = useState(false)
  return (
    <header className="navbar">
      <div className="utility-bar">
        <div className="utility-booking"><span>BOOK YOUR VISIT IN</span><Link to="/locations">Bengaluru</Link></div>
        <div className="utility-actions"><Link to="/locations"><MapPin size={14} /> Bengaluru branches</Link><Link to="/account"><UserRound size={14} /> Login / My account</Link></div>
      </div>
      <Link className="brand" to="/" aria-label="Luxe home">
        <span>LUXE</span><small>BEAUTY &amp; SPA</small>
      </Link>
      <nav className={open ? 'nav-links open' : 'nav-links'}>
        <Link to="/" onClick={() => setOpen(false)}>Home</Link>
        <Link to="/about" onClick={() => setOpen(false)}>About</Link>
        <Link to="/services" onClick={() => setOpen(false)}>Services</Link>
        <Link to="/locations" onClick={() => setOpen(false)}>Branches</Link>
        <Link to="/packages" onClick={() => setOpen(false)}>Packages</Link>
        <Link to="/contact" onClick={() => setOpen(false)}>Contact</Link>
        <Link to="/account" onClick={() => setOpen(false)}>My account</Link>
      </nav>
      <div className="nav-actions">
        <Link className="icon-btn" to="/account" aria-label="My account"><UserRound size={19} /></Link>
        <Link className="book-btn" to="/booking">Book a treatment</Link>
        <button className="menu-btn" onClick={() => setOpen(!open)} aria-label="Toggle menu">
          {open ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  )
}

function ScrollToTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1))
      if (target) {
        target.scrollIntoView()
        return
      }
    }
    window.scrollTo(0, 0)
  }, [pathname, hash])
  return null
}

function NotFoundPage() {
  return (
    <main className="inner-page">
      <section className="page-hero">
        <span className="eyebrow">PAGE NOT FOUND</span>
        <h1>We couldn’t find<br /><em>that page.</em></h1>
      </section>
      <section className="section" style={{ textAlign: 'center' }}>
        <p className="api-message">The page you requested may have moved or doesn’t exist.</p>
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', marginTop: '20px', flexWrap: 'wrap' }}>
          <Link className="book-btn" to="/">Return home</Link>
          <Link className="branch-enquire-btn" to="/services">Explore services</Link>
        </div>
      </section>
    </main>
  )
}

function Footer() {
  const [newsletterEmail, setNewsletterEmail] = useState('')
  const [newsletterStatus, setNewsletterStatus] = useState('')

  function handleNewsletter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = newsletterEmail.trim()
    if (!trimmed || !trimmed.includes('@')) {
      setNewsletterStatus('Please enter a valid email address.')
      return
    }
    setNewsletterStatus('Thank you for subscribing to LUXE updates.')
    setNewsletterEmail('')
  }

  return (
    <footer>
      <div className="footer-brand"><div className="brand"><span>LUXE</span><small>BEAUTY &amp; SPA</small></div><p>Discover your beauty. Experience pure luxury.</p></div>
      <div><h4>Explore</h4><Link to="/about">Our story</Link><Link to="/locations">Branches</Link><Link to="/services">Services</Link><Link to="/packages">Packages</Link><Link to="/contact">Contact</Link><Link to="/booking">Appointments</Link></div>
      <div><h4>Visit us in Bengaluru</h4><p>Eight branches across the city.</p><Link to="/locations">Find your nearest branch</Link></div>
      <div>
        <h4>Newsletter</h4>
        <form className="newsletter" onSubmit={handleNewsletter} noValidate>
          <input type="email" value={newsletterEmail} onChange={event => { setNewsletterEmail(event.target.value); setNewsletterStatus('') }} placeholder="Email address" aria-label="Email address" />
          <button type="submit" aria-label="Subscribe"><ChevronRight /></button>
        </form>
        {newsletterStatus && <p style={{ fontSize: '12px', marginTop: '8px', opacity: 0.85 }}>{newsletterStatus}</p>}
      </div>
      <div className="copyright">© 2026 Luxe Beauty &amp; Spa. Crafted for your glow.</div>
    </footer>
  )
}

const bengaluruBranches = [
  {
    name: 'Indira Nagar',
    area: 'Indira Nagar',
    address: '404, 1st Cross, Hall 2nd Stage, 6th Main Road, Indira Nagar, Bengaluru, Karnataka 560038',
    phone: '9663369002',
    photo: 'https://images.unsplash.com/photo-1600948836101-f9ffda59d250?auto=format&fit=crop&w=1200&q=85',
  },
  {
    name: 'JP Nagar',
    area: 'JP Nagar 7th Phase',
    address: 'Ground, 124, 5th Main Road, 9th Cross, near SBI Bank, RBI Layout, JP Nagar 7th Phase, Bengaluru, Karnataka 560078',
    phone: '9663359004',
    photo: 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=1200&q=85',
  },
  {
    name: 'Koramangala',
    area: 'Koramangala',
    address: '#84, 16th C Main Road, 4th Cross Road, near Sony World Signal, Koramangala 4th Block, Bengaluru, Karnataka',
    phone: '9606992241',
    photo: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1200&q=85',
  },
  {
    name: 'Sanjaya Nagar',
    area: 'Sanjaya Nagar',
    address: 'No. 84, Sri Ragavendra Swami Road, NGEF Layout, Sanjayanagara, Bengaluru, Karnataka 560094',
    phone: '9632736004',
    photo: 'https://images.unsplash.com/photo-1562322140-8baeececf3df?auto=format&fit=crop&w=1200&q=85',
  },
  {
    name: 'Banashankari',
    area: 'Banashankari 3rd Stage',
    address: '230, 1st Cross Road, near Kathriguppe Circle, Banashankari 3rd Stage, Bengaluru, Karnataka 560085',
    phone: '9686627004',
    photo: 'https://images.unsplash.com/photo-1487412947147-5cebf100ffc2?auto=format&fit=crop&w=1200&q=85',
  },
  {
    name: 'Kalyan Nagar',
    area: 'HBR Layout',
    address: '114, opposite ISKCON Temple, 1st Block, HBR Layout 2nd Block, 1st Stage, Bengaluru, Karnataka 560043',
    phone: '9686427032',
    photo: 'https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&w=1200&q=85',
  },
  {
    name: 'HSR Layout',
    area: 'HSR Layout',
    address: 'Near 716, 15th Main Road, Sector 3, HSR Layout, Bengaluru, Karnataka 560102',
    phone: '9632767004',
    photo: 'https://images.unsplash.com/photo-1600948836101-f9ffda59d250?auto=format&fit=crop&w=1200&q=85',
  },
  {
    name: 'JP 1st Phase',
    area: 'JP Nagar 1st Phase',
    address: '805, 36th Main Road, Suvida, Nagarjun Enclave, JP Nagar 1st Phase, Bengaluru, Karnataka 560078',
    phone: '9686344685',
    photo: 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=1200&q=85',
  },
]

const branchAmenities = ['Single Room', 'Couple Room', 'Shower', 'Steam', 'Express Therapies', 'Foot Reflexology']

function HomeMarquee({ items, label }: { items: string[]; label: string }) {
  return (
    <div className="marquee-row marquee-row-right" role="group" aria-label={label}>
      <div className="marquee-track">
        {[0, 1].map(copy => (
          <div className="marquee-group" key={copy} aria-hidden={copy === 1}>
            {items.map(item => <span className="marquee-item" key={item}>{item}<Sparkles size={14} aria-hidden="true" /></span>)}
          </div>
        ))}
      </div>
    </div>
  )
}

function Home() {
  const navigate = useNavigate()
  const { services, loading, error } = useSalonServices()
  const { offers, loading: offersLoading, error: offersError } = useSalonOffers()
  const { packages, loading: packagesLoading, error: packagesError } = useSalonPackages()
  return (
    <main className="home-page">
      <section className="hero">
        <motion.div className="hero-copy" initial={{ opacity: 0, y: 25 }} animate={{ opacity: 1, y: 0 }}>
          <span className="eyebrow">YOUR BENGALURU BEAUTY &amp; SPA DESTINATION</span>
          <h1>Feel beautiful.<br /><em>Feel restored.</em></h1>
          <p>From salon hair, skin, and beauty services to restorative spa rituals, find the care you need in one place.</p>
          <div className="hero-actions">
            <button className="primary" onClick={() => navigate('/booking')}>Book a treatment</button>
            <button className="text-link" onClick={() => navigate('/services')}>Explore beauty &amp; spa <ChevronRight size={17} /></button>
          </div>
          <div className="hero-service-note"><span />HAIR · SKIN · MAKEUP · NAILS · SPA</div>
        </motion.div>
        <div className="hero-visual">
          <div className="hero-image" role="img" aria-label="A stylist caring for a guest in a salon" />
          <div className="hero-image-inset" role="img" aria-label="A quiet spa treatment room" />
          <span className="hero-visual-caption">BEAUTY · WELLNESS · BENGALURU</span>
          <aside className="hero-booking-card">
            <span className="eyebrow">THE LUXE EXPERIENCE</span>
            <h2>Your time,<br />well spent.</h2>
            <div><Clock size={17} /><span>Daily · 10:00 AM–8:00 PM</span></div>
            <div><MapPin size={17} /><span>Eight Bengaluru locations</span></div>
            <Link to="/locations">Find your nearest branch <ChevronRight size={16} /></Link>
          </aside>
        </div>
      </section>

      <section className="home-marquees" aria-label="Luxe highlights">
        <HomeMarquee
          label="Beauty and spa services and Bengaluru locations, scrolling left to right"
          items={['SIGNATURE HAIRCUTS', 'RADIANCE FACIALS', 'BRIDAL MAKEUP', 'BESPOKE NAIL ART', 'THAI YOGA MASSAGE', 'SWEDISH MASSAGE', 'EIGHT BENGALURU LOCATIONS']}
        />
      </section>

      <section className="home-categories" aria-labelledby="home-categories-title">
        <div className="home-section-heading">
          <div><span className="eyebrow">THE LUXE MENU</span><h2 id="home-categories-title">A little something for every mood.</h2></div>
          <Link className="text-link dark" to="/services">Explore all services <ChevronRight size={17} /></Link>
        </div>
        <div className="home-category-grid">
          {homeServiceCategories.map(category => (
            <Link className="home-category-card" to={`/services?category=${category.name}`} key={category.name} aria-label={`${category.name}: ${category.detail}`}>
              <img src={categoryImages[category.name]} alt="" />
              <span className="home-category-copy"><small>{category.detail}</small><strong>{category.name}</strong><ChevronRight size={18} /></span>
            </Link>
          ))}
        </div>
      </section>

      <section className="location-preview">
        <div className="location-preview-copy">
          <span className="eyebrow">BENGALURU · {bengaluruBranches.length} LOCATIONS</span>
          <h2>Find your LUXE nearby.</h2>
          <p>Visit us in Indira Nagar, JP Nagar, Koramangala, and more Bengaluru neighborhoods.</p>
          <Link className="location-preview-link" to="/locations">Explore all branches <ChevronRight size={17} /></Link>
        </div>
        <div className="location-preview-image" role="img" aria-label="A calm, softly lit spa interior" />
      </section>

      <section className="intro section">
        <div><span className="eyebrow">BEAUTY, WELLNESS &amp; YOU</span><h2>Care for how you look.<br />Make space for how you feel.</h2></div>
        <div><p>Refresh your hair, skin, makeup, or nails, then slow down with a thoughtful massage or spa ritual. Find all your self-care at LUXE.</p><Link className="text-link dark" to="/about">Discover LUXE <ChevronRight size={17} /></Link></div>
      </section>

      <section className="section featured parlour-featured" id="parlour">
        <div className="section-heading"><div><span className="eyebrow">HAIR, SKIN, MAKEUP &amp; NAILS</span><h2>Your parlour, your way.</h2></div><Link className="text-link dark" to="/services">Explore parlour services <ChevronRight size={17} /></Link></div>
        {loading && <p className="api-message">Loading beauty services…</p>}
        {error && <p className="api-message error">{error}</p>}
        <div className="service-grid">
          {services.filter(service => ['Hair', 'Skin', 'Makeup', 'Nails'].includes(service.category)).map((service, i) => (
            <motion.article className="service-card" key={service.name} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * .08 }}>
              <div className="service-photo"><img src={service.image} alt={service.name} /><Link className="service-photo-book" to="/booking" aria-label={`Book ${service.name}`}><ShoppingBag /></Link></div>
              <div className="service-info"><span>{service.category} · {service.duration}</span><h3>{service.name}</h3><p>{service.description}</p><div className="service-price-line"><span><strong>₹{service.price.toLocaleString('en-IN')}</strong>{service.isSamplePrice && <small className="sample-price-label">Sample price</small>}</span><Link to="/booking">Book now <ChevronRight size={16} /></Link></div></div>
            </motion.article>
          ))}
        </div>
      </section>

      <section className="section featured">
        <div className="section-heading"><div><span className="eyebrow">MASSAGE &amp; WELLNESS</span><h2>Choose your spa ritual</h2></div><Link className="text-link dark" to="/services?category=Spa">View all spa treatments <ChevronRight size={17} /></Link></div>
        {loading && <p className="api-message">Loading spa treatments…</p>}
        {error && <p className="api-message error">{error}</p>}
        <div className="service-grid">
          {services.filter(service => service.category === 'Spa').map((service, i) => (
            <motion.article className="service-card" key={service.name} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * .08 }}>
              <div className="service-photo"><img src={service.image} alt={service.name} /><Link className="service-photo-book" to="/booking" aria-label={`Book ${service.name}`}><ShoppingBag /></Link></div>
              <div className="service-info"><span>{service.category} · {service.duration}</span><h3>{service.name}</h3><p>{service.description}</p><div className="service-price-line"><span><strong>₹{service.price.toLocaleString('en-IN')}</strong>{service.isSamplePrice && <small className="sample-price-label">Sample price</small>}</span><Link to="/booking">Book now <ChevronRight size={16} /></Link></div></div>
            </motion.article>
          ))}
        </div>
      </section>

      <section className="wellness-section section">
        <div className="section-heading"><div><span className="eyebrow">MADE FOR YOUR RESET</span><h2>A little more space to unwind.</h2></div></div>
        <div className="wellness-grid">
          <article><span>01</span><h3>Rituals for your rhythm</h3><p>Explore Thai Yoga, Swedish, Balinese, candle, and steam-inspired treatments.</p></article>
          <article><span>02</span><h3>Comfort in the details</h3><p>Selected branches offer private rooms, couple rooms, showers, steam, and foot reflexology.</p></article>
          <article><span>03</span><h3>Close to your neighbourhood</h3><p>Find LUXE across eight Bengaluru locations, open daily from 10:00 AM to 8:00 PM.</p></article>
        </div>
      </section>

      <section className="section package-showcase">
        <div className="section-heading">
          <div><span className="eyebrow">YOUR WEDDING BEAUTY EDIT</span><h2>Bridal &amp; makeup packages</h2></div>
          <Link className="text-link dark" to="/packages">View all packages <ChevronRight size={17} /></Link>
        </div>
        {packagesLoading && <p className="api-message">Loading packages…</p>}
        {packagesError && <p className="api-message error">{packagesError}</p>}
        <div className="package-grid">
          {packages.slice(0, 3).map(servicePackage => <PackageCard key={servicePackage.id} servicePackage={servicePackage} />)}
        </div>
      </section>

      <section className="section offers-section" id="offers">
        <div className="section-heading">
          <div><span className="eyebrow">A GIFT FROM LUXE</span><h2>Little luxuries, just for you.</h2></div>
          <span className="offers-note">Your next moment of self-care awaits.</span>
        </div>
        {offersLoading && <p className="api-message">Loading current offers…</p>}
        {offersError && <p className="api-message error">{offersError}</p>}
        {!offersLoading && !offersError && offers.length === 0 && <p className="api-message">New offers are coming soon. Please check back.</p>}
        <div className="offer-grid">
          {offers.map(offer => (
            <article className="offer-card" key={offer.id}>
              <div className="offer-card-top"><Sparkles size={18} /><span>EXCLUSIVE OFFER</span></div>
              <strong className="offer-discount">{offer.discountPercent}<small>% OFF</small></strong>
              <h3>{offer.title}</h3>
              <p>{offer.description}</p>
              <div className="offer-code"><span>YOUR CODE</span><b>{offer.code}</b></div>
              <small className="offer-expiry">Valid through {new Date(offer.validUntil).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</small>
              <Link className="offer-cta" to={`/booking?offer=${encodeURIComponent(offer.code)}`}>Book with this offer <ChevronRight size={16} /></Link>
            </article>
          ))}
        </div>
      </section>

      <section className="membership">
        <div className="membership-image" />
        <div className="membership-copy"><span className="eyebrow">THE LUXE CIRCLE</span><h2>Beauty rewards,<br /><em>beautifully reimagined.</em></h2><p>Enjoy priority appointments, exclusive rituals, and elevated savings with every visit.</p><button className="secondary" onClick={() => navigate('/booking')}>Explore memberships</button></div>
      </section>

      <section className="spa-cta">
        <div><span className="eyebrow">YOUR MOMENT STARTS HERE</span><h2>Make room for feeling good.</h2><p>Choose a treatment, find your nearest branch, and book a time that works for you.</p></div>
        <div><Link className="primary" to="/booking">Reserve your visit <ChevronRight size={16} /></Link><Link className="text-link" to="/locations">Explore Bengaluru branches</Link></div>
      </section>

      <section className="section faq-section">
        <div className="section-heading"><div><span className="eyebrow">A LITTLE CLARITY</span><h2>Frequently asked questions</h2></div><Link className="text-link dark" to="/contact">Need more help? Contact us <ChevronRight size={17} /></Link></div>
        <div className="faq-list">
          <details><summary>How do I book an appointment?</summary><p>Choose a service or package, select an available time, and confirm your booking online. You can manage upcoming visits from My account.</p></details>
          <details><summary>Can I reschedule or cancel a visit?</summary><p>Sign in to My account to view upcoming appointments and use the available reschedule or cancellation options.</p></details>
          <details><summary>How do bridal and makeup packages work?</summary><p>Each package lists its included services, regular price, package savings, and total. Select “Book this package” to choose a date and time.</p></details>
          <details><summary>What should I tell the salon before a treatment?</summary><p>Please share your preferences, sensitivities, or special requests while booking so the team can discuss suitable preparation with you.</p></details>
        </div>
      </section>

      <section className="ritual-gallery section">
        <div className="section-heading"><div><span className="eyebrow">THE FEEL OF LUXE</span><h2>Quiet moments, thoughtfully made.</h2></div></div>
        <div className="ritual-gallery-grid">
          {[
            'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=700&q=85',
            'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=700&q=85',
            'https://images.unsplash.com/photo-1516975080664-ed2fc6a32937?auto=format&fit=crop&w=700&q=85',
            'https://images.unsplash.com/photo-1600948836101-f9ffda59d250?auto=format&fit=crop&w=700&q=85',
          ].map((src, i) => <div key={src}><img src={src} alt={`Spa atmosphere ${i + 1}`} /></div>)}
        </div>
      </section>
    </main>
  )
}

function ServicesPage() {
  const [searchParams] = useSearchParams()
  const [category, setCategory] = useState(searchParams.get('category') || 'All')
  const [query, setQuery] = useState('')
  const { services, loading, error } = useSalonServices()
  const filtered = useMemo(() => services.filter(s =>
    (category === 'All' || s.category === category) &&
    s.name.toLowerCase().includes(query.toLowerCase())
  ), [category, query, services])
  return (
    <main className="inner-page">
      <section className="page-hero services-hero"><span className="eyebrow">SPA, BEAUTY &amp; WELLNESS</span><h1>Find your ritual.<br /><em>Feel restored.</em></h1><p>Explore thoughtful treatments for your next moment of calm.</p></section>
      <section className="section service-browser">
        <div className="filters"><div>{['All','Hair','Skin','Makeup','Nails','Spa'].map(c => <button className={category === c ? 'active' : ''} onClick={() => setCategory(c)} key={c}>{c}</button>)}</div><label><Search size={18}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search treatments" /></label></div>
        {loading && <p className="api-message">Loading services…</p>}
        {error && <p className="api-message error">{error}</p>}
        <div className="service-grid">
          {filtered.map(service => <article className="service-card" key={service.name}><div className="service-photo"><img src={service.image} alt={service.name}/></div><div className="service-info"><span>{service.category} · {service.duration}</span><h3>{service.name}</h3><p>{service.description}</p><div className="service-price-line"><span><strong>₹{service.price.toLocaleString('en-IN')}</strong>{service.isSamplePrice && <small className="sample-price-label">Sample price</small>}</span><Link to="/booking">Book now <ChevronRight size={16}/></Link></div></div></article>)}
        </div>
      </section>
    </main>
  )
}

function PackagesPage() {
  const { packages, loading, error } = useSalonPackages()
  return (
    <main className="inner-page">
      <section className="page-hero"><span className="eyebrow">BRIDAL &amp; MAKEUP COLLECTION</span><h1>Beauty for<br /><em>your moment.</em></h1></section>
      <section className="section package-browser">
        <div className="section-heading"><div><span className="eyebrow">CURATED FOR YOUR CELEBRATION</span><h2>Choose your package</h2></div></div>
        {loading && <p className="api-message">Loading packages…</p>}
        {error && <p className="api-message error">{error}</p>}
        {!loading && !error && packages.length === 0 && <p className="api-message">Packages are being prepared. Please check back soon.</p>}
        <div className="package-grid">{packages.map(servicePackage => <PackageCard key={servicePackage.id} servicePackage={servicePackage} />)}</div>
      </section>
    </main>
  )
}

function LocationsPage() {
  return (
    <main className="inner-page locations-page">
      <section className="page-hero locations-hero">
        <span className="eyebrow">EIGHT LOCATIONS ACROSS BENGALURU</span>
        <h1>Beauty &amp; wellness<br />in <em>Bengaluru.</em></h1>
      </section>
      <section className="section locations-content">
        <div className="locations-heading">
          <div><span className="eyebrow">YOUR NEIGHBOURHOOD SALON</span><h2>Choose your nearest branch.</h2></div>
          <p>Every branch is open from 10:00 AM to 8:00 PM. Call your preferred location or get directions below.</p>
        </div>
        <div className="branch-list">
          {bengaluruBranches.map(branch => (
            <article className="branch-card" key={branch.name}>
              <div className="branch-card-photo">
                <img src={branch.photo} alt="" />
                <span>LUXE BEAUTY &amp; SPA</span>
              </div>
              <div className="branch-card-details">
                <div className="branch-card-topline">
                  <h3>{branch.name}</h3>
                  <div className="branch-ratings" aria-label="Ratings: Google 4.9, TripAdvisor 4.5, Justdial 4.2">
                    <span>Google <Star size={13} fill="currentColor" /> 4.9</span>
                    <span>TripAdvisor <Star size={13} fill="currentColor" /> 4.5</span>
                    <span>Justdial <Star size={13} fill="currentColor" /> 4.2</span>
                  </div>
                </div>
                <div className="branch-detail-row"><MapPin size={18} /><span><b>Address</b><small>{branch.address}</small></span></div>
                <div className="branch-facts">
                  <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(branch.address)}`} target="_blank" rel="noreferrer"><MapPin size={17} /> Get directions</a>
                  <a href={`tel:+91${branch.phone}`}><Phone size={17} /> {branch.phone}</a>
                  <span><MapPin size={17} /> {branch.area}</span>
                  <span><Clock size={17} /> 10 AM to 8 PM</span>
                  <a href="/#offers"><Star size={17} /> Exclusive offers</a>
                </div>
                <div className="branch-specialties"><div>{branchAmenities.map(amenity => <span key={amenity}>{amenity}</span>)}<span>+4 more</span></div></div>
                <div className="branch-card-actions">
                  <Link className="book-btn" to="/booking">Book an appointment <ChevronRight size={16} /></Link>
                  <Link className="branch-enquire-btn" to="/contact">Enquire now <ChevronRight size={16} /></Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  )
}

function ContactPage() {
  return (
    <main className="inner-page">
      <section className="page-hero contact-hero"><span className="eyebrow">WE’RE HERE FOR YOU</span><h1>Let’s plan your<br /><em>next visit.</em></h1></section>
      <section className="section contact-content">
        <div className="contact-intro"><span className="eyebrow">CONTACT LUXE</span><h2>We’d love to hear from you.</h2><p>For appointments and service questions, get in touch with the salon or book online at a time that suits you.</p><Link className="book-btn" to="/booking">Book an appointment <ChevronRight size={16} /></Link></div>
        <div className="contact-details">
          <div><MapPin size={20} /><span><b>{bengaluruBranches.length} Bengaluru locations</b><small>Indira Nagar, JP Nagar, Koramangala, and more</small></span></div>
          <div><Phone size={20} /><span><b>Call your preferred branch</b><small>Find branch phone numbers and directions</small></span></div>
          <div><Clock size={20} /><span><b>Opening hours</b><small>10:00 AM–8:00 PM</small></span></div>
          <div className="contact-location-note"><span className="eyebrow">VISIT LUXE IN BENGALURU</span><p>Choose your nearest location to get the address, phone number, and directions.</p><Link to="/locations">View all branches <ChevronRight size={15} /></Link></div>
        </div>
      </section>
    </main>
  )
}

function AboutPage() {
  return (
    <main className="inner-page">
      <section className="page-hero"><span className="eyebrow">OUR STORY</span><h1>Luxury, with<br /><em>intent.</em></h1></section>
      <section className="about section"><div><img src="https://images.unsplash.com/photo-1600948836101-f9ffda59d250?auto=format&fit=crop&w=1000&q=85" alt="Luxe salon interior" /></div><div><span className="eyebrow">BEAUTY WITH PURPOSE</span><h2>A sanctuary for<br />self-expression.</h2><p>Founded by passionate beauty professionals, Luxe pairs international expertise with warm, intuitive hospitality. Every treatment is designed to restore confidence and bring calm to the everyday.</p><div className="stats"><div><strong>12+</strong><span>Expert artists</span></div><div><strong>8</strong><span>Years of luxury</span></div><div><strong>15k</strong><span>Happy guests</span></div></div></div></section>
    </main>
  )
}

const appointmentTimes = ['10:00 AM','11:30 AM','12:45 PM','2:00 PM','3:30 PM','5:00 PM','6:30 PM']

type BusyInterval = { startAt: string; endAt: string }
type PublicStaff = { id: string; fullName: string; specialization: string; imageUrl: string | null }

function localDateString(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const salonToday = localDateString(new Date())

function appointmentDateTime(date: string, time: string) {
  const [year, month, day] = date.split('-').map(Number)
  const [clock, period] = time.split(' ')
  const [hours, minutes] = clock.split(':').map(Number)
  const hour24 = period === 'PM' ? hours % 12 + 12 : hours % 12
  return new Date(year, month - 1, day, hour24, minutes).toISOString()
}

function BookingPage() {
  const [searchParams] = useSearchParams()
  const packageId = searchParams.get('package')
  const { services, loading: servicesLoading, error: servicesError } = useSalonServices()
  const [step, setStep] = useState(1)
  const [selectedId, setSelectedId] = useState('')
  const [date, setDate] = useState(() => localDateString(new Date()))
  const [today] = useState(() => localDateString(new Date()))
  const [now] = useState(() => Date.now())
  const [time, setTime] = useState('')
  const [busyIntervals, setBusyIntervals] = useState<BusyInterval[]>([])
  const [availabilityLoading, setAvailabilityLoading] = useState(true)
  const [availabilityError, setAvailabilityError] = useState('')
  const [staffMembers, setStaffMembers] = useState<PublicStaff[]>([])
  const [staffId, setStaffId] = useState('')
  const [staffError, setStaffError] = useState('')
  const [authMode, setAuthMode] = useState<'register' | 'login'>('register')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [bookingNumber, setBookingNumber] = useState('')
  const [couponCode, setCouponCode] = useState(() => searchParams.get('offer') ?? '')
  const [appliedOffer, setAppliedOffer] = useState<ValidatedOffer | null>(null)
  const [offerLoading, setOfferLoading] = useState(false)
  const [offerError, setOfferError] = useState('')
  const [packageResult, setPackageResult] = useState<{ id: string; data: ApiPackage | null; error: string } | null>(null)
  const packageData = packageId && packageResult?.id === packageId ? packageResult : null
  const servicePackage = packageData?.data ?? null
  const packageLoading = Boolean(packageId) && !packageData
  const packageError = packageData?.error ?? ''
  const selected = packageId ? undefined : services.find(service => service.id === selectedId) ?? services[0]
  const bookingReady = packageId ? Boolean(servicePackage) : Boolean(selected)
  const bookingDurationMinutes = servicePackage?.durationMinutes ?? selected?.durationMinutes ?? 0
  const session = getSession()

  async function applyOffer() {
    if (!selected || servicePackage) return
    setOfferLoading(true)
    setOfferError('')
    setAppliedOffer(null)
    try {
      const offer = await validateOffer(couponCode, [selected.id])
      setCouponCode(offer.code)
      setAppliedOffer(offer)
    } catch (error) {
      setOfferError(getErrorMessage(error))
    } finally {
      setOfferLoading(false)
    }
  }

  useEffect(() => {
    if (!packageId) return
    let active = true
    fetchPackages()
      .then(packages => {
        const found = packages.find(item => item.id === packageId)
        if (!found) throw new Error('This package is no longer available.')
        if (active) setPackageResult({ id: packageId, data: found, error: '' })
      })
      .catch(error => { if (active) setPackageResult({ id: packageId, data: null, error: getErrorMessage(error) }) })
    return () => { active = false }
  }, [packageId])

  useEffect(() => {
    let active = true
    api.get<{ data: PublicStaff[] }>('/staff/public')
      .then(response => { if (active) setStaffMembers(response.data.data) })
      .catch(error => { if (active) setStaffError(getErrorMessage(error)) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    let active = true
    api.get<{ success: boolean; data: BusyInterval[] }>('/appointments/availability', { params: { date, ...(staffId ? { staffId } : {}) } })
      .then(response => { if (active) setBusyIntervals(response.data.data) })
      .catch(error => { if (active) setAvailabilityError(getErrorMessage(error)) })
      .finally(() => { if (active) setAvailabilityLoading(false) })
    return () => { active = false }
  }, [date, staffId])

  const availableTimes = useMemo(() => appointmentTimes.filter(slot => {
    if (!bookingReady || !bookingDurationMinutes) return false
    const start = new Date(appointmentDateTime(date, slot)).getTime()
    const end = start + bookingDurationMinutes * 60000
    if (start < now) return false
    return !busyIntervals.some(interval => start < Date.parse(interval.endAt) && Date.parse(interval.startAt) < end)
  }), [bookingDurationMinutes, bookingReady, busyIntervals, date, now])

  async function submitBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!bookingReady || !time) return
    setSubmitting(true)
    setSubmitError('')
    const form = new FormData(event.currentTarget)
    try {
      if (!session) {
        const email = String(form.get('email') || '')
        const password = String(form.get('password') || '')
        if (authMode === 'register') {
          const phone = String(form.get('phone') || '')
          await registerCustomer({
            name: String(form.get('name') || ''),
            email,
            password,
            phone,
          })
        } else {
          await loginCustomer({ email, password, phone: String(form.get('phone') || '') })
        }
      }
      const response = await api.post<{ success: boolean; data: { bookingNumber: string } }>('/appointments', {
        ...(servicePackage ? { packageId: servicePackage.id } : selected ? { serviceIds: [selected.id] } : {}),
        ...(staffId ? { staffId } : {}),
        appointmentAt: appointmentDateTime(date, time),
        notes: String(form.get('notes') || ''),
        ...(!packageId && appliedOffer ? { couponCode: appliedOffer.code } : {}),
      })
      setBookingNumber(response.data.data.bookingNumber)
    } catch (error) {
      setSubmitError(getErrorMessage(error))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="booking-page">
      <section className="booking-head"><span className="eyebrow">RESERVE YOUR EXPERIENCE</span><h1>Book an appointment</h1></section>
      {bookingNumber ? (
        <section className="booking-layout booking-complete">
          <div className="booking-confirmation">
            <span className="eyebrow">YOUR APPOINTMENT IS REQUESTED</span>
            <h2>Thank you for choosing LUXE.</h2>
            <p>Your booking reference is <strong>{bookingNumber}</strong>. You can view and manage your appointment after signing in.</p>
            <Link className="book-btn" to="/">Return home</Link>
          </div>
        </section>
      ) : (
        <section className="booking-layout">
          <div className="booking-steps">
            {['Service','Time','Details'].map((label,i) => <button className={step === i+1 ? 'active' : ''} onClick={() => setStep(i+1)} key={label}><b>{i+1}</b><span>{label}</span></button>)}
          </div>
          <div className="booking-panel">
            {step === 1 && <>
              <h2>{packageId ? 'Your chosen package' : 'Select a service'}</h2>
              {packageId ? <>
                {packageLoading && <p className="api-message">Loading package…</p>}
                {packageError && <p className="api-message error" role="alert">{packageError}</p>}
                {servicePackage && <div className="booking-package-preview">
                  <h3>{servicePackage.name}</h3>
                  <p>{servicePackage.description}</p>
                  <ul>{servicePackage.services.map(item => <li key={item.service.id}>{item.service.name} · {item.service.durationMinutes} min</li>)}</ul>
                  <p className="package-saving">Package saving: ₹{servicePackage.discountAmount.toLocaleString('en-IN')}</p>
                  <strong>Package price: ₹{servicePackage.totalAmount.toLocaleString('en-IN')}</strong>
                </div>}
              </> : <>
                {servicesLoading && <p className="api-message">Loading services…</p>}
                {servicesError && <p className="api-message error">{servicesError}</p>}
                {!servicesLoading && !servicesError && !services.length && <p className="api-message">No services are currently available.</p>}
                <div className="booking-services">{services.map(service => <button className={selectedId === service.id ? 'selected' : ''} onClick={() => { setSelectedId(service.id); setTime(''); setAppliedOffer(null); setOfferError('') }} key={service.id}><img src={service.image} alt="" /><span><b>{service.name}</b><small>{service.duration} · ₹{service.price.toLocaleString('en-IN')}{service.isSamplePrice ? ' · sample price' : ''}</small></span></button>)}</div>
              </>}
              <button className="primary" disabled={!bookingReady || packageLoading || Boolean(packageError)} onClick={() => setStep(2)}>Continue <ChevronRight /></button>
            </>}
            {step === 2 && <>
              <h2>Choose your preferred time</h2>
              <label className="date-label">Your professional<select value={staffId} onChange={event => { setTime(''); setAvailabilityLoading(true); setAvailabilityError(''); setStaffId(event.target.value) }}><option value="">First available</option>{staffMembers.map(member => <option value={member.id} key={member.id}>{member.fullName} · {member.specialization}</option>)}</select></label>
              {staffError && <p className="api-message error">{staffError}</p>}
              <label className="date-label">Appointment date<input type="date" min={today} value={date} onChange={event => { setTime(''); setAvailabilityError(''); setAvailabilityLoading(true); setDate(event.target.value) }} /></label>
              {availabilityLoading && <p className="api-message">Checking availability…</p>}
              {availabilityError && <p className="api-message error">{availabilityError}</p>}
              {!availabilityLoading && !availabilityError && <div className="time-grid">{availableTimes.map(slot => <button className={time === slot ? 'selected' : ''} onClick={() => setTime(slot)} key={slot}>{slot}</button>)}</div>}
              {!availabilityLoading && !availabilityError && availableTimes.length === 0 && <p className="api-message">No appointments are available on this date. Please choose another date.</p>}
              <button className="primary" disabled={!time || availabilityLoading || Boolean(availabilityError)} onClick={() => setStep(3)}>Continue <ChevronRight /></button>
            </>}
            {step === 3 && <>
              <h2>{session ? 'Confirm your appointment' : 'Your details'}</h2>
              <form className="booking-form" onSubmit={submitBooking}>
                {session ? <div className="session-notice">Signed in as {session.user.email}</div> : <>
                  {authMode === 'register' && <label>Full name<input name="name" required minLength={2} placeholder="Enter your name" /></label>}
                  <label>Email address<input name="email" type="email" required placeholder="you@example.com" /></label>
                  <label>Phone number<input name="phone" type="tel" required minLength={10} maxLength={20} autoComplete="tel" placeholder="+91 98765 43210" /></label>
                  <label>Password<input name="password" type="password" required minLength={8} placeholder="At least 8 characters" /></label>
                  <button className="auth-toggle" type="button" onClick={() => setAuthMode(authMode === 'register' ? 'login' : 'register')}>
                    {authMode === 'register' ? 'Already have an account? Sign in' : 'New to LUXE? Create an account'}
                  </button>
                </>}
                <label className="full-width">Special requests<textarea name="notes" placeholder="Tell us how we can prepare" /></label>
                {submitError && <p className="api-message error full-width" role="alert">{submitError}</p>}
                <button className="primary full-width" type="submit" disabled={submitting || !bookingReady || !time}>
                  {submitting ? 'Submitting…' : 'Confirm booking'}
                </button>
              </form>
            </>}
          </div>
          <aside className="booking-summary"><span className="eyebrow">YOUR EXPERIENCE</span>{servicePackage ? <><img src={servicePackage.imageUrl ?? servicePackage.services[0]?.service.imageUrl ?? categoryImages.Makeup} alt={servicePackage.name}/><h3>{servicePackage.name}</h3><p>{servicePackage.durationMinutes} min · Package</p>{servicePackage.services.map(item => <div key={item.service.id}><span>{item.service.name}</span><b>×{item.quantity}</b></div>)}<div className="discount-line"><span>Package savings</span><b>−₹{servicePackage.discountAmount.toLocaleString('en-IN')}</b></div></> : !packageId && selected && <><img src={selected.image} alt={selected.name}/><h3>{selected.name}</h3><p>{selected.duration}{selected.isSamplePrice ? ' · Sample price' : ''}</p><div><span>{selected.isSamplePrice ? 'Sample service price' : 'Service'}</span><b>₹{selected.price.toLocaleString('en-IN')}</b></div>{selected.isSamplePrice && <p className="sample-price-disclaimer">Sample pricing for preview; confirm final rates before launch.</p>}</>}<div><span>Date &amp; time</span><b>{time ? `${date} · ${time}` : 'Not selected'}</b></div>{!packageId && <div className="coupon-entry"><label htmlFor="offer-code">Offer code</label><div><input id="offer-code" value={couponCode} onChange={event => { setCouponCode(event.target.value.toUpperCase()); setAppliedOffer(null); setOfferError('') }} placeholder="Enter code" /><button type="button" onClick={() => void applyOffer()} disabled={!selected || !couponCode.trim() || offerLoading}>{offerLoading ? 'Checking…' : 'Apply'}</button></div>{offerError && <p className="api-message error" role="alert">{offerError}</p>}{appliedOffer && <p className="coupon-success" role="status">{appliedOffer.code} applied — {appliedOffer.discountPercent}% off</p>}</div>}<hr/>{!packageId && appliedOffer && <div className="discount-line"><span>Offer savings</span><b>−₹{appliedOffer.discountAmount.toLocaleString('en-IN')}</b></div>}<div className="total"><span>Total</span><b>{servicePackage ? `₹${servicePackage.totalAmount.toLocaleString('en-IN')}` : !packageId && selected ? `₹${(appliedOffer?.totalAmount ?? selected.price).toLocaleString('en-IN')}` : '—'}</b></div></aside>
        </section>
      )}
    </main>
  )
}

type CustomerAppointment = {
  id: string
  bookingNumber: string
  appointmentAt: string
  status: string
  totalAmount: number
  servicePackage?: { id: string; name: string } | null
  services: { quantity?: number; service: { name: string } }[]
}

function localDateTimeInput(value: string) {
  const date = new Date(value)
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset())
  return date.toISOString().slice(0, 16)
}

function AccountPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const adminLogin = searchParams.get('mode') === 'admin'
  const [session, setSession] = useState(getSession)
  const [now] = useState(() => Date.now())
  const [minimumRescheduleTime] = useState(() => localDateTimeInput(new Date().toISOString()))
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login')
  const [showPassword, setShowPassword] = useState(false)
  const [authError, setAuthError] = useState('')
  const [authLoading, setAuthLoading] = useState(false)
  const [appointments, setAppointments] = useState<CustomerAppointment[]>([])
  const [appointmentsLoading, setAppointmentsLoading] = useState(() => session?.user.role === 'CUSTOMER')
  const [appointmentsError, setAppointmentsError] = useState('')
  const [dashboardView, setDashboardView] = useState<'appointments' | 'packages'>('appointments')
  const [reschedulingId, setReschedulingId] = useState('')
  const [newAppointmentAt, setNewAppointmentAt] = useState('')
  const [actionError, setActionError] = useState('')
  const [actionLoading, setActionLoading] = useState(false)

  useEffect(() => {
    const updateSession = () => setSession(getSession())
    window.addEventListener('luxe-session-change', updateSession)
    return () => window.removeEventListener('luxe-session-change', updateSession)
  }, [])

  const loadAppointments = useCallback(async () => {
    try {
      const response = await api.get<{ success: boolean; data: CustomerAppointment[] }>('/appointments')
      setAppointments(response.data.data)
      setAppointmentsError('')
    } catch (error) {
      setAppointmentsError(getErrorMessage(error))
    } finally {
      setAppointmentsLoading(false)
    }
  }, [])

  useEffect(() => {
    if (session?.user.role === 'CUSTOMER') void loadAppointments()
  }, [loadAppointments, session?.token, session?.user.role])

  async function submitAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (authLoading) return
    const values = new FormData(event.currentTarget)
    const email = String(values.get('email') || '').trim().toLowerCase()
    const password = String(values.get('password') || '')
    if (!email || !password) {
      setAuthError('Please enter your email address and password.')
      return
    }
    setAuthLoading(true)
    setAuthError('')
    try {
      if (authMode === 'register' && !adminLogin) {
        await registerCustomer({
          name: String(values.get('name') || '').trim(),
          email,
          password,
          phone: String(values.get('phone') || '').trim(),
        })
      } else {
        const signedIn = await loginCustomer({
          email,
          password,
          ...(!adminLogin ? { phone: String(values.get('phone') || '').trim() } : {}),
        })
        if (adminLogin && signedIn.user.role !== 'ADMIN') {
          clearSession()
          setAuthError('This account does not have administrator access.')
          return
        }
        if (adminLogin || signedIn.user.role === 'ADMIN') navigate('/dashboard')
      }
    } catch (error) {
      setAuthError(getErrorMessage(error))
    } finally {
      setAuthLoading(false)
    }
  }

  async function cancelAppointment(id: string) {
    setActionLoading(true)
    setActionError('')
    try {
      await api.delete(`/appointments/${id}`)
      await loadAppointments()
    } catch (error) {
      setActionError(getErrorMessage(error))
    } finally {
      setActionLoading(false)
    }
  }

  async function rescheduleAppointment(id: string) {
    if (!newAppointmentAt) return
    setActionLoading(true)
    setActionError('')
    try {
      await api.put(`/appointments/${id}`, { appointmentAt: new Date(newAppointmentAt).toISOString() })
      setReschedulingId('')
      setNewAppointmentAt('')
      await loadAppointments()
    } catch (error) {
      setActionError(getErrorMessage(error))
    } finally {
      setActionLoading(false)
    }
  }

  const packageAppointments = appointments.filter(appointment => appointment.servicePackage)
  const regularAppointments = appointments.filter(appointment => !appointment.servicePackage)
  const visibleAppointments = dashboardView === 'packages' ? packageAppointments : regularAppointments

  return (
    <main className="account-page">
      <section className="account-heading">
        <span className="eyebrow">{adminLogin ? 'ADMINISTRATOR ACCESS' : 'YOUR LUXE ACCOUNT'}</span>
        <h1>{session ? `Welcome${session.user.name ? `, ${session.user.name}` : ''}.` : adminLogin ? 'Admin sign in.' : 'Your appointments, beautifully managed.'}</h1>
      </section>
      {!session ? (
        <section className="account-auth">
          {adminLogin
            ? <p className="admin-login-note">Sign in with your administrator account to open the management dashboard.</p>
            : <div className="auth-tabs"><button type="button" className={authMode === 'login' ? 'active' : ''} onClick={() => { setAuthMode('login'); setAuthError('') }}>Sign in</button><button type="button" className={authMode === 'register' ? 'active' : ''} onClick={() => { setAuthMode('register'); setAuthError('') }}>Create account</button></div>}
          <form className="booking-form" onSubmit={submitAuth}>
            {!adminLogin && authMode === 'register' && <label>Full name<input name="name" required minLength={2} disabled={authLoading} placeholder="Enter your name" /></label>}
            <label>Email address<input name="email" type="email" required disabled={authLoading} autoComplete="email" placeholder={adminLogin ? 'admin@luxespa.local' : 'you@example.com'} /></label>
            {!adminLogin && <label>Phone number<input name="phone" type="tel" required minLength={10} maxLength={20} disabled={authLoading} autoComplete="tel" placeholder="+91 98765 43210" /></label>}
            <label>Password<div className="password-input-wrap"><input name="password" type={showPassword ? 'text' : 'password'} required minLength={8} disabled={authLoading} autoComplete={authMode === 'register' && !adminLogin ? 'new-password' : 'current-password'} placeholder="At least 8 characters" /><button type="button" className="password-toggle-btn" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></label>
            {authError && <p className="api-message error full-width" role="alert">{authError}</p>}
            <button className="primary full-width" type="submit" disabled={authLoading}>{authLoading ? 'Signing in…' : adminLogin ? 'Sign in to admin dashboard' : authMode === 'register' ? 'Create account' : 'Sign in'}</button>
          </form>
          {adminLogin
            ? <Link className="admin-login-link" to="/account" onClick={() => setAuthError('')}>Return to customer sign in</Link>
            : <Link className="admin-login-link" to="/account?mode=admin" onClick={() => setAuthError('')}><UserCog size={15} /> Admin sign in</Link>}
        </section>
      ) : session.user.role !== 'CUSTOMER' ? (
        <section className="account-auth"><p>You’re signed in with a {session.user.role.toLowerCase()} account.</p><Link className="book-btn" to="/dashboard">Open dashboard</Link><button className="primary" onClick={() => { clearSession(); setSession(null) }}><LogOut size={16}/> Sign out</button></section>
      ) : (
        <section className="customer-dashboard">
          <div className="dashboard-toolbar">
            <div><span className="eyebrow">SIGNED IN AS</span><p>{session.user.email}</p></div>
            <button className="text-link dark" onClick={() => { clearSession(); setSession(null); setAppointments([]) }}><LogOut size={16}/> Sign out</button>
          </div>
          <div className="dashboard-tabs" aria-label="Customer dashboard sections">
            <button type="button" className={dashboardView === 'appointments' ? 'active' : ''} aria-pressed={dashboardView === 'appointments'} onClick={() => setDashboardView('appointments')}>Appointments <span>{regularAppointments.length}</span></button>
            <button type="button" className={dashboardView === 'packages' ? 'active' : ''} aria-pressed={dashboardView === 'packages'} onClick={() => setDashboardView('packages')}>My packages <span>{packageAppointments.length}</span></button>
          </div>
          <div className="account-subheading"><div><span className="eyebrow">{dashboardView === 'packages' ? 'YOUR BRIDAL & MAKEUP BOOKINGS' : 'YOUR VISITS'}</span><h2>{dashboardView === 'packages' ? 'My packages' : 'Appointments'}</h2></div><Link className="book-btn" to={dashboardView === 'packages' ? '/packages' : '/booking'}>{dashboardView === 'packages' ? <Sparkles size={16}/> : <CalendarDays size={16}/>} {dashboardView === 'packages' ? 'Browse packages' : 'Book a visit'}</Link></div>
          {actionError && <p className="api-message error" role="alert">{actionError}</p>}
          {appointmentsLoading && <p className="api-message">Loading your appointments…</p>}
          {appointmentsError && <p className="api-message error" role="alert">{appointmentsError}</p>}
          {!appointmentsLoading && !appointmentsError && visibleAppointments.length === 0 && <div className="empty-appointments"><p>{dashboardView === 'packages' ? 'You have not booked a package yet.' : 'Your appointment list is waiting for its first visit.'}</p><Link className="text-link dark" to={dashboardView === 'packages' ? '/packages' : '/booking'}>{dashboardView === 'packages' ? 'Explore bridal packages' : 'Explore services'} <ChevronRight size={16}/></Link></div>}
          <div className="appointment-list">
            {visibleAppointments.map(appointment => {
              const isUpcoming = new Date(appointment.appointmentAt).getTime() >= now
              const canManage = isUpcoming && !['CANCELLED', 'COMPLETED', 'NO_SHOW'].includes(appointment.status)
              return <article className="appointment-card" key={appointment.id}>
                <div className="appointment-date"><CalendarDays size={18}/><span>{new Date(appointment.appointmentAt).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</span><b>{new Date(appointment.appointmentAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</b></div>
                <div className="appointment-main"><span className={`appointment-status ${appointment.status.toLowerCase()}`}>{appointment.status.replace('_', ' ')}</span>{appointment.servicePackage && <span className="package-booking-label">BRIDAL &amp; MAKEUP PACKAGE</span>}<h3>{appointment.servicePackage?.name ?? appointment.services.map(item => item.service.name).join(', ')}</h3>{appointment.servicePackage && <p>Includes {appointment.services.map(item => item.service.name).join(', ')}</p>}<p>Booking {appointment.bookingNumber} · ₹{Number(appointment.totalAmount).toLocaleString('en-IN')}</p></div>
                {canManage && <div className="appointment-actions">{reschedulingId === appointment.id ? <><input aria-label="New appointment date and time" type="datetime-local" min={minimumRescheduleTime} value={newAppointmentAt} onChange={event => setNewAppointmentAt(event.target.value)} /><button className="small-action" disabled={!newAppointmentAt || actionLoading} onClick={() => void rescheduleAppointment(appointment.id)}>Save time</button><button className="small-action subtle" onClick={() => setReschedulingId('')}>Cancel</button></> : <><button className="small-action" onClick={() => { setReschedulingId(appointment.id); setNewAppointmentAt(localDateTimeInput(appointment.appointmentAt)) }}><RefreshCw size={14}/> Reschedule</button><button className="small-action subtle" disabled={actionLoading} onClick={() => void cancelAppointment(appointment.id)}>Cancel visit</button></>}</div>}
              </article>
            })}
          </div>
        </section>
      )}
    </main>
  )
}

type ChartPoint = { label: string; value: number }
type AdminStats = {
  totalRevenue: number
  totalCustomers: number
  totalAppointments: number
  todayBookings: number
  pendingBookings: number
  completedAppointments: number
  cancelledAppointments: number
  activeStaff: number
}
type AdminReports = {
  monthlyRevenue: ChartPoint[]
  weeklyAppointments: ChartPoint[]
  customerGrowth: ChartPoint[]
  popularServices: ChartPoint[]
  appointmentStatuses: ChartPoint[]
  staffPerformance: { name: string; completedAppointments: number }[]
}
type DashboardAppointment = CustomerAppointment & {
  status: string
  customer: { fullName: string }
  staff?: { fullName: string } | null
  services: { service: { name: string } }[]
}
type AdminStaffRecord = {
  id: string
  fullName: string
  specialization: string
  isActive: boolean
  user: { email: string; isActive: boolean }
}
type AdminCustomerRecord = {
  id: string
  fullName: string
  loyaltyPoints: number
  user: { email: string; phone: string | null; isActive: boolean }
}
type StaffSchedule = {
  fullName: string
  specialization: string
  user: { email: string; phone: string | null }
  appointments: {
    id: string
    bookingNumber: string
    appointmentAt: string
    status: string
    customer: { fullName: string }
    services: { service: { name: string } }[]
  }[]
  availability: { id: string; date: string; startTime: string; endTime: string }[]
}

function DashboardChart({ title, points, currency = false }: { title: string; points: ChartPoint[]; currency?: boolean }) {
  const maximum = Math.max(1, ...points.map(point => point.value))
  return (
    <section className="dashboard-chart">
      <h3>{title}</h3>
      {points.length === 0 ? <p className="api-message">No records to chart yet.</p> : <div className="bar-chart">
        {points.map(point => <div className="bar-row" key={point.label}>
          <span>{point.label}</span>
          <div className="bar-track"><div className="bar-fill" style={{ width: `${point.value === 0 ? 0 : Math.max(3, point.value / maximum * 100)}%` }} /></div>
          <b>{currency ? `₹${Math.round(point.value).toLocaleString('en-IN')}` : point.value}</b>
        </div>)}
      </div>}
    </section>
  )
}

function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [reports, setReports] = useState<AdminReports | null>(null)
  const [appointments, setAppointments] = useState<DashboardAppointment[]>([])
  const [staffMembers, setStaffMembers] = useState<AdminStaffRecord[]>([])
  const [customers, setCustomers] = useState<AdminCustomerRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [savingId, setSavingId] = useState('')
  const [staffSaving, setStaffSaving] = useState(false)

  const refresh = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [statsResponse, reportsResponse, appointmentsResponse, staffResponse, customersResponse] = await Promise.all([
        api.get<{ data: AdminStats }>('/admin/dashboard'),
        api.get<{ data: AdminReports }>('/admin/reports'),
        api.get<{ data: DashboardAppointment[] }>('/appointments'),
        api.get<{ data: AdminStaffRecord[] }>('/staff'),
        api.get<{ data: AdminCustomerRecord[] }>('/admin/customers'),
      ])
      setStats(statsResponse.data.data)
      setReports(reportsResponse.data.data)
      setAppointments(appointmentsResponse.data.data)
      setStaffMembers(staffResponse.data.data)
      setCustomers(customersResponse.data.data)
    } catch (reason) {
      setError(getErrorMessage(reason))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void refresh() }, [refresh])

  async function updateAppointment(id: string, status: string) {
    setSavingId(id)
    setActionError('')
    try {
      await api.put(`/appointments/${id}`, { status })
      await refresh()
    } catch (reason) {
      setActionError(getErrorMessage(reason))
    } finally {
      setSavingId('')
    }
  }

  async function createStaff(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    setStaffSaving(true)
    setActionError('')
    try {
      await api.post('/staff', {
        fullName: String(values.get('fullName') || ''),
        email: String(values.get('staffEmail') || ''),
        password: String(values.get('staffPassword') || ''),
        specialization: String(values.get('specialization') || ''),
        ...(String(values.get('staffPhone') || '').trim() ? { phone: String(values.get('staffPhone')).trim() } : {}),
      })
      form.reset()
      await refresh()
    } catch (reason) {
      setActionError(getErrorMessage(reason))
    } finally {
      setStaffSaving(false)
    }
  }

  async function archiveStaff(id: string) {
    setSavingId(id)
    setActionError('')
    try {
      await api.delete(`/staff/${id}`)
      await refresh()
    } catch (reason) {
      setActionError(getErrorMessage(reason))
    } finally {
      setSavingId('')
    }
  }

  const metricCards = stats ? [
    { label: 'Total revenue', value: `₹${stats.totalRevenue.toLocaleString('en-IN')}`, icon: CircleDollarSign },
    { label: 'Customers', value: stats.totalCustomers.toLocaleString('en-IN'), icon: Users },
    { label: 'Appointments', value: stats.totalAppointments.toLocaleString('en-IN'), icon: ClipboardList },
    { label: 'Today’s bookings', value: stats.todayBookings.toLocaleString('en-IN'), icon: CalendarDays },
    { label: 'Pending', value: stats.pendingBookings.toLocaleString('en-IN'), icon: Clock },
    { label: 'Completed', value: stats.completedAppointments.toLocaleString('en-IN'), icon: Check },
    { label: 'Cancelled', value: stats.cancelledAppointments.toLocaleString('en-IN'), icon: X },
    { label: 'Active staff', value: stats.activeStaff.toLocaleString('en-IN'), icon: UserCog },
  ] : []
  const recentAppointments = appointments.slice(0, 8)

  return (
    <main className="dashboard-page">
      <section className="dashboard-top" id="dashboard-overview">
        <div><span className="eyebrow">BUSINESS OVERVIEW</span><h1>Admin dashboard</h1><p>Live activity and performance for LUXE Beauty &amp; Spa.</p></div>
        <button className="small-action" onClick={() => void refresh()} disabled={loading}><RefreshCw size={15}/> Refresh data</button>
      </section>
      <nav className="dashboard-nav" aria-label="Dashboard sections">
        <a href="#dashboard-overview">Overview</a>
        <a href="#dashboard-analytics">Analytics</a>
        <a href="#dashboard-appointments">Appointments</a>
        <a href="#dashboard-staff">Staff</a>
        <a href="#dashboard-customers">Customers</a>
      </nav>
      {loading && <p className="api-message">Loading live business data…</p>}
      {error && <p className="api-message error" role="alert">{error}</p>}
      {actionError && <p className="api-message error" role="alert">{actionError}</p>}
      {stats && <div className="metric-grid">{metricCards.map(metric => {
        const Icon = metric.icon
        return <article className="metric-card" key={metric.label}><span className="metric-icon"><Icon size={18}/></span><span>{metric.label}</span><strong>{metric.value}</strong></article>
      })}</div>}
      {reports && <section className="dashboard-analytics" id="dashboard-analytics">
        <div className="dashboard-section-heading"><div><span className="eyebrow">ANALYTICS</span><h2>Business performance</h2><p>Revenue, bookings, customer growth, and service trends.</p></div></div>
        <div className="report-grid">
          <DashboardChart title="Monthly revenue" points={reports.monthlyRevenue} currency/>
          <DashboardChart title="Appointments — last 7 days" points={reports.weeklyAppointments}/>
          <DashboardChart title="Customer growth" points={reports.customerGrowth}/>
          <DashboardChart title="Most booked services" points={reports.popularServices}/>
          <DashboardChart title="Appointment status" points={reports.appointmentStatuses}/>
          <DashboardChart title="Completed appointments by staff" points={reports.staffPerformance.map(item => ({ label: item.name, value: item.completedAppointments }))}/>
        </div>
      </section>}
      <section className="dashboard-table" id="dashboard-appointments">
        <div className="dashboard-section-heading"><div><span className="eyebrow">LATEST ACTIVITY</span><h2>Appointments</h2></div><Link className="text-link dark" to="/services">Manage services <ChevronRight size={16}/></Link></div>
        {recentAppointments.length === 0 && !loading ? <p className="api-message">No appointments have been booked yet.</p> : <div className="table-scroll"><table><thead><tr><th>Booking</th><th>Customer</th><th>Service</th><th>Date &amp; time</th><th>Status</th><th>Action</th></tr></thead><tbody>
          {recentAppointments.map(item => <tr key={item.id}>
            <td>{item.bookingNumber}</td><td>{item.customer.fullName}</td><td>{item.services.map(entry => entry.service.name).join(', ')}</td>
            <td>{new Date(item.appointmentAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</td>
            <td><span className={`appointment-status ${item.status.toLowerCase()}`}>{item.status.replace('_', ' ')}</span></td>
            <td>{item.status === 'PENDING' ? <button className="small-action" disabled={savingId === item.id} onClick={() => void updateAppointment(item.id, 'CONFIRMED')}>Confirm</button> : item.status !== 'CANCELLED' && item.status !== 'COMPLETED' ? <button className="small-action subtle" disabled={savingId === item.id} onClick={() => void updateAppointment(item.id, 'CANCELLED')}>Cancel</button> : '—'}</td>
          </tr>)}
        </tbody></table></div>}
      </section>
      <section className="dashboard-table" id="dashboard-staff">
        <div className="dashboard-section-heading"><div><span className="eyebrow">TEAM</span><h2>Staff management</h2></div></div>
        <form className="staff-create-form" onSubmit={createStaff}>
          <label>Full name<input name="fullName" minLength={2} required placeholder="Staff member name"/></label>
          <label>Email<input name="staffEmail" type="email" required placeholder="name@example.com"/></label>
          <label>Temporary password<input name="staffPassword" type="password" minLength={8} required placeholder="At least 8 characters"/></label>
          <label>Specialization<input name="specialization" required placeholder="e.g. Hair stylist"/></label>
          <label>Phone<input name="staffPhone" type="tel" placeholder="Optional"/></label>
          <button className="small-action" type="submit" disabled={staffSaving}><Plus size={15}/> {staffSaving ? 'Creating…' : 'Add staff'}</button>
        </form>
        <div className="team-list">{staffMembers.map(member => <article key={member.id}>
          <div><b>{member.fullName}</b><span>{member.specialization} · {member.user.email}</span></div>
          <span className={`appointment-status ${member.isActive ? 'confirmed' : 'cancelled'}`}>{member.isActive ? 'ACTIVE' : 'ARCHIVED'}</span>
          {member.isActive && <button className="small-action subtle" disabled={savingId === member.id} onClick={() => void archiveStaff(member.id)}>Archive</button>}
        </article>)}</div>
        {!staffMembers.length && <p className="api-message">No staff accounts yet.</p>}
      </section>
      <section className="dashboard-table" id="dashboard-customers">
        <div className="dashboard-section-heading"><div><span className="eyebrow">CLIENT RELATIONSHIPS</span><h2>Recent customers</h2></div></div>
        {!customers.length ? <p className="api-message">No customers have registered yet.</p> : <div className="table-scroll"><table><thead><tr><th>Customer</th><th>Email</th><th>Phone</th><th>Loyalty points</th><th>Account</th></tr></thead><tbody>
          {customers.slice(0, 10).map(customer => <tr key={customer.id}><td>{customer.fullName}</td><td>{customer.user.email}</td><td>{customer.user.phone || '—'}</td><td>{customer.loyaltyPoints}</td><td>{customer.user.isActive ? 'Active' : 'Inactive'}</td></tr>)}
        </tbody></table></div>}
      </section>
    </main>
  )
}

function StaffDashboard() {
  const [profile, setProfile] = useState<StaffSchedule | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [actionError, setActionError] = useState('')
  const [availabilityDate, setAvailabilityDate] = useState(salonToday)
  const [availabilityStart, setAvailabilityStart] = useState('10:00')
  const [availabilityEnd, setAvailabilityEnd] = useState('18:00')

  const loadProfile = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await api.get<{ data: StaffSchedule }>('/staff/me')
      setProfile(response.data.data)
    } catch (reason) {
      setError(getErrorMessage(reason))
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => { void loadProfile() }, [loadProfile])

  async function setAppointmentStatus(id: string, status: string) {
    setSaving(true)
    setActionError('')
    try {
      await api.put(`/appointments/${id}`, { status })
      await loadProfile()
    } catch (reason) {
      setActionError(getErrorMessage(reason))
    } finally {
      setSaving(false)
    }
  }

  async function addAvailability(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setActionError('')
    try {
      await api.post('/staff/availability', { date: availabilityDate, startTime: availabilityStart, endTime: availabilityEnd })
      await loadProfile()
    } catch (reason) {
      setActionError(getErrorMessage(reason))
    } finally {
      setSaving(false)
    }
  }

  async function removeAvailability(id: string) {
    setSaving(true)
    setActionError('')
    try {
      await api.delete(`/staff/availability/${id}`)
      await loadProfile()
    } catch (reason) {
      setActionError(getErrorMessage(reason))
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="dashboard-page">
      <section className="dashboard-top">
        <div><span className="eyebrow">YOUR LUXE WORKSPACE</span><h1>{profile ? `Welcome, ${profile.fullName}.` : 'Staff dashboard'}</h1><p>{profile ? `${profile.specialization} · ${profile.user.email}` : 'Your appointments and availability.'}</p></div>
        <button className="small-action" onClick={() => void loadProfile()} disabled={loading}><RefreshCw size={15}/> Refresh schedule</button>
      </section>
      {loading && <p className="api-message">Loading your schedule…</p>}
      {error && <p className="api-message error" role="alert">{error}</p>}
      {actionError && <p className="api-message error" role="alert">{actionError}</p>}
      {profile && <>
        <section className="staff-availability">
          <div><span className="eyebrow">SCHEDULE YOUR HOURS</span><h2>Availability</h2></div>
          <form onSubmit={addAvailability}>
            <label>Date<input type="date" min={salonToday} value={availabilityDate} onChange={event => setAvailabilityDate(event.target.value)} required/></label>
            <label>From<input type="time" value={availabilityStart} onChange={event => setAvailabilityStart(event.target.value)} required/></label>
            <label>Until<input type="time" value={availabilityEnd} onChange={event => setAvailabilityEnd(event.target.value)} required/></label>
            <button className="small-action" type="submit" disabled={saving}><Plus size={15}/> Add hours</button>
          </form>
          <div className="availability-list">{profile.availability.map(slot => <article key={slot.id}><span>{new Date(slot.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' })}</span><b>{slot.startTime}–{slot.endTime}</b><button aria-label="Remove availability" disabled={saving} onClick={() => void removeAvailability(slot.id)}><Trash2 size={15}/></button></article>)}</div>
        </section>
        <section className="dashboard-table staff-schedule">
          <div className="dashboard-section-heading"><div><span className="eyebrow">UPCOMING</span><h2>Assigned appointments</h2></div></div>
          {!profile.appointments.length ? <p className="api-message">No upcoming appointments are assigned to you.</p> : <div className="table-scroll"><table><thead><tr><th>Date &amp; time</th><th>Customer</th><th>Service</th><th>Status</th><th>Update</th></tr></thead><tbody>
            {profile.appointments.map(item => <tr key={item.id}><td>{new Date(item.appointmentAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</td><td>{item.customer.fullName}</td><td>{item.services.map(entry => entry.service.name).join(', ')}</td><td><span className={`appointment-status ${item.status.toLowerCase()}`}>{item.status.replace('_', ' ')}</span></td><td>
              {item.status === 'CONFIRMED' || item.status === 'PENDING' ? <button className="small-action" disabled={saving} onClick={() => void setAppointmentStatus(item.id, 'IN_PROGRESS')}>Start</button> : item.status === 'IN_PROGRESS' ? <button className="small-action" disabled={saving} onClick={() => void setAppointmentStatus(item.id, 'COMPLETED')}>Complete</button> : '—'}
            </td></tr>)}
          </tbody></table></div>}
        </section>
      </>}
    </main>
  )
}

function DashboardPage() {
  const [session, setSession] = useState(getSession)
  useEffect(() => {
    const updateSession = () => setSession(getSession())
    window.addEventListener('luxe-session-change', updateSession)
    return () => window.removeEventListener('luxe-session-change', updateSession)
  }, [])
  if (!session) return <main className="dashboard-page"><section className="account-auth"><h2>Sign in to your dashboard</h2><p>Use your staff or administrator account to continue.</p><Link className="book-btn" to="/account">Go to sign in</Link></section></main>
  if (session.user.role === 'ADMIN') return <AdminDashboard/>
  if (session.user.role === 'STAFF') return <StaffDashboard/>
  return <main className="dashboard-page"><section className="account-auth"><p>Customer accounts use the customer dashboard.</p><Link className="book-btn" to="/account">Open my appointments</Link></section></main>
}

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/locations" element={<LocationsPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route path="/packages" element={<PackagesPage />} />
        <Route path="/booking" element={<BookingPage />} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <Footer />
    </BrowserRouter>
  )
}

export default App

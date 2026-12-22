// Central, easily editable configuration for public-facing site details.
// Update these values (or the env vars below) to change contact and developer info site-wide.
export const SITE_CONFIG = {
  contact: {
    email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || 'muhammadibsam63@gmail.com',
    whatsappDisplay: '0322 8742404',
    whatsappNumber: '923228742404',
    instagramUrl: 'https://www.instagram.com/muhammad_ibsam_09/',
    instagramHandle: '@muhammad_ibsam_09',
  },
  developer: {
    name: 'MD. IBSAM',
    role: 'Full-Stack Developer | IBSAM® TECH',
    tagline: 'Turning Ideas Into Digital Experiences.',
    credit: 'Crafted with passion by',
    portfolioUrl: '', // set a URL here to make the signature clickable
  },
  footer: {
    copyrightYear: 2026,
    bottomCenter: 'Good food deserves a better destination.',
  },
};

export const whatsappLink = (message = '') => {
  const base = `https://wa.me/${SITE_CONFIG.contact.whatsappNumber}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
};

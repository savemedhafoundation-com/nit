import { useEffect } from 'react';
import logoUrl from '../assets/photo/nit.svg';
import { SITE_URL, MEDICAL_ORGANIZATION_ID, normalizeUrl, DEFAULT_DESCRIPTION, DEFAULT_ROBOTS, truncateDescription } from '../utils/seo';

const DEFAULT_TITLE = 'Natural Immunotherapy';
const DEFAULT_IMAGE = `${SITE_URL}/Group-9479.webp`;

const setHeadElement = (tagName, selector, attributes, text) => {
  const [existing, ...duplicates] = document.head.querySelectorAll(selector);
  duplicates.forEach(element => element.remove());
  const element = existing || document.createElement(tagName);
  Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value));
  if (text !== undefined) element.textContent = text;
  if (!existing) document.head.appendChild(element);
};

const segmentLabels = {
  about: 'About',
  authors: 'Authors',
  blog: 'Blog',
  boosters: 'Natural Immunotherapy Booster Systems',
  'case-studies': 'Case Studies',
  contact: 'Contact',
  dashboard: 'Patient Dashboard',
  diseases: 'Diseases Treated',
  ebooks: 'Ebooks',
  login: 'Patient Login',
  'medical-review-board': 'Medical Review Board',
  register: 'Create Patient Account',
  'report-result': 'Report Explanation Results',
  'symptom-checker': 'Symptom Checker',
  'upload-report': 'Medical Report Explainer',
};

const cleanSchemaValue = value => {
  if (Array.isArray(value)) {
    const items = value.map(cleanSchemaValue).filter(Boolean);
    return items.length ? items : undefined;
  }

  if (value && typeof value === 'object') {
    const entries = Object.entries(value)
      .map(([key, entryValue]) => [key, cleanSchemaValue(entryValue)])
      .filter(([, entryValue]) => entryValue !== undefined);

    return entries.length ? Object.fromEntries(entries) : undefined;
  }

  if (value === undefined || value === null || value === '') return undefined;
  return value;
};

const stripBrandSuffix = value =>
  String(value || DEFAULT_TITLE)
    .replace(/\s*\|\s*NIT Care\s*$/i, '')
    .replace(/\s*\|\s*Natural Immunotherapy\s*$/i, '')
    .trim();

const formatSegmentLabel = value => {
  if (segmentLabels[value]) return segmentLabels[value];
  return String(value || '')
    .split('-')
    .filter(Boolean)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
};

const buildMedicalOrganizationSchema = imageUrl => ({
  '@type': 'MedicalOrganization',
  '@id': MEDICAL_ORGANIZATION_ID,
  name: 'NIT Care',
  alternateName: 'Natural Immunotherapy',
  url: SITE_URL,
  logo: normalizeUrl(logoUrl),
  image: imageUrl,
  description: DEFAULT_DESCRIPTION,
  email: 'info@nit.care',
  telephone: '+91 98008 08595',
  medicalSpecialty: [
    'Immunology',
    'Oncology',
    'Nephrology',
    'Integrative Medicine',
  ],
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Kolkata',
    addressRegion: 'West Bengal',
    addressCountry: 'IN',
  },
  contactPoint: {
    '@type': 'ContactPoint',
    contactType: 'patient support',
    telephone: '+91 98008 08595',
    email: 'info@nit.care',
    areaServed: 'IN',
    availableLanguage: ['English', 'Hindi', 'Bengali'],
  },
  sameAs: [
    'https://www.facebook.com/share/1BzsftFe27/',
    'https://www.instagram.com/savemedhafoundation?igsh=MXE3c2pnYTBhbTZwcA==',
    'https://www.linkedin.com/company/save-medha-foundation',
    'https://youtube.com/@savemedhafoundation7959',
  ],
});

const buildBreadcrumbSchema = ({ breadcrumbs, canonicalUrl, pageTitle }) => {
  if (breadcrumbs === false) return null;

  const crumbs = Array.isArray(breadcrumbs) && breadcrumbs.length
    ? breadcrumbs
    : (() => {
        const { pathname } = new URL(canonicalUrl);
        const segments = pathname.replace(/\/$/, '').split('/').filter(Boolean);
        if (!segments.length) return [];

        return [
          { name: 'Home', item: SITE_URL },
          ...segments.map((segment, index) => {
            const isLast = index === segments.length - 1;
            const item = `/${segments.slice(0, index + 1).join('/')}`;

            return {
              name: isLast ? stripBrandSuffix(pageTitle) : formatSegmentLabel(segment),
              item,
            };
          }),
        ];
      })();

  if (!crumbs.length) return null;

  return {
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: normalizeUrl(crumb.item || crumb.url || SITE_URL),
    })),
  };
};

const SEO = ({
  title = '',
  description = '',
  canonical = '',
  image = '',
  imageAlt = '',
  type = 'website',
  schema = [],
  breadcrumbs,
  robots = DEFAULT_ROBOTS,
  noIndex = false,
}) => {
  const pageTitle = title || DEFAULT_TITLE;
  const pageDescription = truncateDescription(description || DEFAULT_DESCRIPTION);
  const canonicalUrl = normalizeUrl(canonical);
  const imageUrl = normalizeUrl(image || DEFAULT_IMAGE);
  const schemaItems = [
    buildMedicalOrganizationSchema(imageUrl),
    buildBreadcrumbSchema({ breadcrumbs, canonicalUrl, pageTitle }),
    ...(Array.isArray(schema) ? schema : [schema]),
  ]
    .map(cleanSchemaValue)
    .filter(Boolean);
  const structuredData = schemaItems.length
    ? {
        '@context': 'https://schema.org',
        '@graph': schemaItems,
      }
    : null;
  const serializedSchema = structuredData
    ? JSON.stringify(structuredData).replace(/</g, '\\u003c').replace(/>/g, '\\u003e')
    : '';

  useEffect(() => {
    document.title = pageTitle;
    document.documentElement.lang = 'en';
    const metaTags = [
      ['name', 'robots', noIndex ? 'noindex, nofollow' : robots],
      ['name', 'description', pageDescription],
      ['name', 'author', 'Natural Immunotherapy'],
      ['name', 'theme-color', '#0f7a24'],
      ['property', 'og:type', type],
      ['property', 'og:site_name', 'Natural Immunotherapy'],
      ['property', 'og:locale', 'en_US'],
      ['property', 'og:title', pageTitle],
      ['property', 'og:description', pageDescription],
      ['property', 'og:url', canonicalUrl],
      ['property', 'og:image', imageUrl],
      ['property', 'og:image:alt', imageAlt || pageTitle],
      ['name', 'twitter:card', 'summary_large_image'],
      ['name', 'twitter:title', pageTitle],
      ['name', 'twitter:description', pageDescription],
      ['name', 'twitter:image', imageUrl],
      ['name', 'twitter:image:alt', imageAlt || pageTitle],
    ];
    metaTags.forEach(([attribute, name, content]) => {
      setHeadElement('meta', `meta[${attribute}="${name}"]`, { [attribute]: name, content });
    });
    setHeadElement('link', 'link[rel="canonical"]', { rel: 'canonical', href: canonicalUrl });
    if (serializedSchema) {
      setHeadElement('script', 'script[data-seo-schema="primary"]', {
        type: 'application/ld+json',
        'data-seo-schema': 'primary',
      }, serializedSchema);
    } else {
      document.head.querySelector('script[data-seo-schema="primary"]')?.remove();
    }
  }, [pageTitle, pageDescription, canonicalUrl, imageUrl, imageAlt, type, robots, noIndex, serializedSchema]);

  return null;
};

export default SEO;

import { Helmet } from 'react-helmet-async';
import logoUrl from '../assets/photo/nit.svg';
import { SITE_URL, MEDICAL_ORGANIZATION_ID, normalizeUrl } from '../utils/seo';

const DEFAULT_TITLE = 'Natural Immunotherapy';
const DEFAULT_DESCRIPTION =
  'Natural Immunotherapy success stories, detox journeys, and holistic recovery programs from nit.care.';
const DEFAULT_IMAGE = `${SITE_URL}/Group-9479.webp`;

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
  type = 'website',
  schema = [],
  breadcrumbs,
  noIndex = false,
}) => {
  const pageTitle = title || DEFAULT_TITLE;
  const pageDescription = description || DEFAULT_DESCRIPTION;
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

  return (
    <Helmet>
      <title>{pageTitle}</title>
      {noIndex && <meta name="robots" content="noindex, nofollow" />}
      <meta name="description" content={pageDescription} />
      <link rel="canonical" href={canonicalUrl} />

      <meta property="og:type" content={type} />
      <meta property="og:title" content={pageTitle} />
      <meta property="og:description" content={pageDescription} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:image" content={imageUrl} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={pageTitle} />
      <meta name="twitter:description" content={pageDescription} />
      <meta name="twitter:image" content={imageUrl} />
      {structuredData && (
        <script type="application/ld+json">
          {JSON.stringify(structuredData)}
        </script>
      )}
    </Helmet>
  );
};

export default SEO;

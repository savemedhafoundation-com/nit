import { useLocation } from 'react-router-dom';
import SEO from './SEO';
import { getSiteUrl, MEDICAL_ORGANIZATION_ID } from '../utils/seo';

const buildHomeSchema = siteUrl => ({
  '@type': 'WebSite',
  name: 'Natural Immunotherapy',
  url: siteUrl,
  description:
    'Explore Natural Immunotherapy programs, patient success stories, disease support pathways, and recovery guidance.',
  publisher: { '@id': MEDICAL_ORGANIZATION_ID },
});

const ROUTE_METADATA = {
  '/': {
    title: 'Natural Immunotherapy',
    description:
      'Explore Natural Immunotherapy programs, patient success stories, disease support pathways, and cellular healing guidance.',
    schema: buildHomeSchema,
  },
  '/about': {
    title: 'About Natural Immunotherapy',
    description:
      'Learn how Natural Immunotherapy restores cellular balance through detoxification, micronutrient replenishment, and immune-guided recovery.',
  },
  '/diseases': {
    title: 'Conditions Supported by NIT',
    description:
      'Browse the oncology, cardiology, neurology, renal, and immune-related conditions supported through Natural Immunotherapy care pathways.',
  },
  '/boosters': {
    title: 'Booster Systems',
    description:
      'Discover the Natural Immunotherapy booster systems used to support detox pathways, immune balance, and mitochondrial recovery.',
  },
  '/blog': {
    title: 'Blog',
    description:
      'Read Natural Immunotherapy articles, recovery insights, wellness education, and practitioner perspectives from the NIT team.',
  },
  '/case-studies': {
    title: 'Case Studies',
    description:
      'Review Natural Immunotherapy case studies, methodologies, observations, data analysis, and outcome reporting from active NIT research.',
  },
  '/contact': {
    title: 'Book a Discovery Consult',
    description:
      'Connect with Natural Immunotherapy practitioners, ask questions, and book a discovery consult for guided recovery support.',
  },
  '/symptom-checker': {
    title: 'Symptom Checker',
    description:
      'Use the NIT symptom checker to record symptoms, explore possible condition matches, and generate a guided health report.',
  },
  '/upload-report': {
    title: 'Upload Report',
    description:
      'Securely upload your health report for a private Natural Immunotherapy review.',
    noIndex: true,
  },
  '/report-result': {
    title: 'Report Result',
    description:
      'Private report results generated from your uploaded health data.',
    noIndex: true,
  },
};

const RouteSEO = () => {
  const { pathname } = useLocation();
  const metadata = ROUTE_METADATA[pathname];

  if (!metadata) return null;

  const siteUrl = getSiteUrl();
  const schema =
    typeof metadata.schema === 'function' ? metadata.schema(siteUrl) : metadata.schema;

  return (
    <SEO
      title={metadata.title}
      description={metadata.description}
      canonical={pathname}
      noIndex={metadata.noIndex}
      schema={schema}
    />
  );
};

export default RouteSEO;

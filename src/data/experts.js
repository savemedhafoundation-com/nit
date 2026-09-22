const slugify = value =>
  String(value || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const normalizeName = value =>
  String(value || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();

export const DEFAULT_AUTHOR_SLUG = 'nit-care-editorial-team';
export const DEFAULT_REVIEWER_SLUG = 'nit-medical-review-board';

export const authorProfiles = [
  {
    slug: DEFAULT_AUTHOR_SLUG,
    name: 'NIT Care Editorial Team',
    title: 'Healthcare Education Team',
    schemaType: 'Organization',
    group: 'author',
    qualification: 'Healthcare content research and patient education team',
    experience: 'Creates Natural Immunotherapy education, chronic care explainers, patient guidance, and clinic updates for NIT Care.',
    specialization: 'Natural Immunotherapy education, immunity support, detoxification education, chronic condition awareness',
    bio: 'The NIT Care Editorial Team prepares patient-friendly articles with input from clinical reviewers and the care coordination team.',
    aliases: ['nit', 'nit care', 'admin', 'natural immunotherapy', 'nit editorial team'],
  },
  {
    slug: 'save-medha-foundation',
    name: 'Save Medha Foundation Team',
    title: 'Patient Education Contributor',
    schemaType: 'Organization',
    group: 'author',
    qualification: 'Patient education and community health communication team',
    experience: 'Documents patient education, Natural Immunotherapy awareness, and foundation-led care initiatives.',
    specialization: 'Patient stories, community outreach, chronic disease education, Natural Immunotherapy awareness',
    bio: 'Save Medha Foundation contributors support NIT Care content with patient education and community health context.',
    aliases: ['save medha', 'save medha foundation', 'save medha foundation team'],
  },
];

export const medicalReviewBoard = [
  {
    slug: DEFAULT_REVIEWER_SLUG,
    name: 'NIT Medical Review Board',
    title: 'Clinical Governance & Medical Content Review',
    schemaType: 'MedicalOrganization',
    group: 'reviewer',
    qualification: 'Clinician-led medical content review process with credential verification maintained by NIT Care',
    experience: 'Reviews healthcare articles for safety language, responsible claims, patient context, and escalation guidance.',
    specialization: 'Immunology education, oncology support content, chronic disease education, integrative care safety review',
    bio: 'The NIT Medical Review Board reviews educational healthcare content before publication and keeps claims aligned with patient safety standards.',
    aliases: ['nit medical review board', 'medical review board', 'review board', 'nit reviewer'],
  },
  {
    slug: 'integrative-care-review-panel',
    name: 'Integrative Care Review Panel',
    title: 'Natural Immunotherapy Clinical Review',
    schemaType: 'MedicalOrganization',
    group: 'reviewer',
    qualification: 'Clinical review panel for Natural Immunotherapy education and care-pathway content',
    experience: 'Reviews content related to detoxification, micronutrient support, immune balance, and chronic disease support.',
    specialization: 'Natural Immunotherapy, detoxification education, micronutrient support, patient safety communication',
    bio: 'The Integrative Care Review Panel supports content review for Natural Immunotherapy topics and patient-facing treatment education.',
    aliases: ['integrative care review panel', 'natural immunotherapy review panel'],
  },
  {
    slug: 'oncology-support-review-team',
    name: 'Oncology Support Review Team',
    title: 'Cancer Support Content Review',
    schemaType: 'MedicalOrganization',
    group: 'reviewer',
    qualification: 'Clinical review workflow for cancer support and oncology-adjacent educational content',
    experience: 'Reviews oncology support articles, patient success stories, and safety disclaimers for cancer-related content.',
    specialization: 'Cancer support education, immune support, recovery stories, treatment-adjacent patient guidance',
    bio: 'The Oncology Support Review Team reviews cancer-related educational content for careful wording and responsible patient guidance.',
    aliases: ['oncology support review team', 'cancer support review team', 'oncology reviewer'],
  },
];

export const expertProfiles = [...authorProfiles, ...medicalReviewBoard];

export const profilePath = slug => `/authors/${slug}`;

export const findExpertBySlug = slug =>
  expertProfiles.find(profile => profile.slug === slug);

export const buildFallbackAuthorProfile = nameOrSlug => {
  const name = String(nameOrSlug || 'NIT Care Contributor')
    .replace(/-/g, ' ')
    .replace(/\b\w/g, char => char.toUpperCase())
    .trim();

  return {
    slug: slugify(nameOrSlug || DEFAULT_AUTHOR_SLUG),
    name: name || 'NIT Care Contributor',
    title: 'Healthcare Content Contributor',
    schemaType: 'Person',
    group: 'author',
    qualification: 'Healthcare content contributor profile pending credential confirmation',
    experience: 'Contributes patient education and Natural Immunotherapy articles for NIT Care.',
    specialization: 'Healthcare education, Natural Immunotherapy awareness, patient guidance',
    bio: 'This contributor profile is used for blog attribution while detailed credentials are finalized in the editorial workflow.',
    aliases: [],
  };
};

export const resolveAuthorProfile = writtenBy => {
  const cleanName = String(writtenBy || '').trim();
  if (!cleanName) return findExpertBySlug(DEFAULT_AUTHOR_SLUG);

  const normalized = normalizeName(cleanName);
  const directMatch = authorProfiles.find(profile =>
    [profile.name, profile.slug, ...(profile.aliases || [])]
      .map(normalizeName)
      .includes(normalized)
  );

  return directMatch || buildFallbackAuthorProfile(cleanName);
};

export const resolveReviewerProfile = reviewedBy => {
  const cleanName = String(reviewedBy || '').trim();
  if (!cleanName) return findExpertBySlug(DEFAULT_REVIEWER_SLUG);

  const normalized = normalizeName(cleanName);
  const directMatch = medicalReviewBoard.find(profile =>
    [profile.name, profile.slug, ...(profile.aliases || [])]
      .map(normalizeName)
      .includes(normalized)
  );

  return directMatch || findExpertBySlug(DEFAULT_REVIEWER_SLUG);
};

export const SITE_URL = import.meta.env.VITE_SITE_URL?.trim().replace(/\/+$/, '') || 'https://nit.care';
export const MEDICAL_ORGANIZATION_ID = `${SITE_URL}/#medicalorganization`;
export const DEFAULT_DESCRIPTION =
  'Explore Natural Immunotherapy programs, recovery stories, case studies, and cellular healing guidance from the NIT team.';
export const DEFAULT_ROBOTS = 'index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1';

export const getSiteUrl = () => SITE_URL;

export const normalizeUrl = value => {
  if (!value) return SITE_URL;
  if (/^https?:\/\//i.test(value)) return value;
  return `${SITE_URL}${value.startsWith('/') ? value : `/${value}`}`;
};

export const truncateDescription = (value, maxLength = 160) => {
  const normalized = String(value || '').replace(/\s+/g, ' ').trim();
  if (!normalized) return DEFAULT_DESCRIPTION;
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, maxLength - 3).trim()}...`;
};

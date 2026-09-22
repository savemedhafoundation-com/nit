export const SITE_URL = 'https://nit.care';
export const MEDICAL_ORGANIZATION_ID = `${SITE_URL}/#medicalorganization`;

export const normalizeUrl = value => {
  if (!value) return SITE_URL;
  if (/^https?:\/\//i.test(value)) return value;
  return `${SITE_URL}${value.startsWith('/') ? value : `/${value}`}`;
};

export const DEFAULT_CASE_STUDY_SECTION = 'disease-specific';
export const CASE_STUDY_READ_TIMEOUT_MS = 30000;

export const CASE_STUDY_SECTIONS = [
  { value: DEFAULT_CASE_STUDY_SECTION, label: 'Disease-Specific Case Studies' },
  { value: 'nutraceutical-intervention', label: 'Nutraceutical Intervention Case Studies' },
];

export const getCaseStudySection = value =>
  CASE_STUDY_SECTIONS.some(section => section.value === value)
    ? value
    : DEFAULT_CASE_STUDY_SECTION;

export const getCaseStudySectionLabel = value =>
  CASE_STUDY_SECTIONS.find(section => section.value === getCaseStudySection(value)).label;

export const getCaseStudiesPath = value => {
  const section = getCaseStudySection(value);
  return section === DEFAULT_CASE_STUDY_SECTION
    ? '/case-studies'
    : `/case-studies?section=${section}`;
};

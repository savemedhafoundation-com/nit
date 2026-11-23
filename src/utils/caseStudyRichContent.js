// Keep prose outside the scroll regions, including when a section has several tables.
export const wrapCaseStudyTables = (html, title) => {
  if (!html || !/<table\b/i.test(html)) return html;

  const document = new DOMParser().parseFromString(html, 'text/html');
  document.body.querySelectorAll('table').forEach((table, index) => {
    const scrollRegion = document.createElement('div');
    scrollRegion.className = 'case-study-table-scroll';
    scrollRegion.setAttribute('role', 'region');
    scrollRegion.setAttribute('aria-label', `${title}, table ${index + 1}`);
    scrollRegion.setAttribute('tabindex', '0');
    table.before(scrollRegion);
    scrollRegion.append(table);
  });

  return document.body.innerHTML;
};

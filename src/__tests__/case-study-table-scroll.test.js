import { describe, expect, it } from 'vitest';
import { wrapCaseStudyTables } from '../utils/caseStudyRichContent';

const parse = html => {
  const content = document.createElement('div');
  content.innerHTML = html;
  return content;
};

describe('case-study table scroll regions', () => {
  it('scrolls each table independently without including the surrounding prose', () => {
    const content = parse(wrapCaseStudyTables(`
      <p id="before">Text before the tables.</p>
      <table id="first"><tbody><tr><td>First result</td></tr></tbody></table>
      <p id="between">Text between the tables.</p>
      <table id="second"><tbody><tr><td>Second result</td></tr></tbody></table>
      <p id="after">Text after the tables.</p>
    `, 'Observation'));

    const regions = [...content.querySelectorAll('.case-study-table-scroll')];
    expect(regions).toHaveLength(2);
    expect(regions[0].querySelector('table')).toBe(content.querySelector('#first'));
    expect(regions[1].querySelector('table')).toBe(content.querySelector('#second'));
    expect(regions[0]).not.toContainElement(regions[1]);
    for (const id of ['before', 'between', 'after']) {
      expect(content.querySelector(`#${id}`).closest('.case-study-table-scroll')).toBeNull();
    }
    for (const [index, region] of regions.entries()) {
      expect(region).toHaveAttribute('role', 'region');
      expect(region).toHaveAttribute('tabindex', '0');
      expect(region).toHaveAttribute('aria-label', `Observation, table ${index + 1}`);
    }
  });

  it('preserves table structure, merged cells and editor sizing', () => {
    const content = parse(wrapCaseStudyTables(`
      <table style="width: 900px" class="ql-table">
        <colgroup><col style="width: 300px"><col span="2" style="width: 300px"></colgroup>
        <thead><tr><th colspan="3">Measurements</th></tr></thead>
        <tbody>
          <tr><td rowspan="2">Baseline</td><td>1</td><td>2</td></tr>
          <tr><td>3</td><td>4</td></tr>
        </tbody>
      </table>
    `, 'Results'));

    const table = content.querySelector('.case-study-table-scroll > table');
    expect(table).toHaveClass('ql-table');
    expect(table.style.width).toBe('900px');
    expect(table.querySelectorAll('colgroup col')).toHaveLength(2);
    expect(table.querySelector('col[span="2"]').style.width).toBe('300px');
    expect(table.querySelector('th')).toHaveAttribute('colspan', '3');
    expect(table.querySelector('td')).toHaveAttribute('rowspan', '2');
    expect(table.querySelectorAll('tbody tr')).toHaveLength(2);
    expect(table.textContent).toContain('Baseline');
  });

  it('leaves nested editor notes and inline images outside the table scroll region', () => {
    const content = parse(wrapCaseStudyTables(`
      <div class="ql-table-wrapper">
        <p id="editor-note">Editor note above the table.</p>
        <div class="editor-table-inner">
          <table><tbody><tr><td>Result</td></tr></tbody></table>
        </div>
      </div>
      <figure class="case-study-inline-image">
        <img src="https://example.com/result.jpg" alt="Result image" loading="lazy">
        <figcaption>Image caption</figcaption>
      </figure>
    `, 'Methodology'));

    const region = content.querySelector('.case-study-table-scroll');
    expect(region.querySelector('table')).not.toBeNull();
    expect(content.querySelector('#editor-note').closest('.case-study-table-scroll')).toBeNull();
    const image = content.querySelector('figure img');
    expect(image.closest('.case-study-table-scroll')).toBeNull();
    expect(image).toHaveAttribute('src', 'https://example.com/result.jpg');
    expect(image).toHaveAttribute('alt', 'Result image');
    expect(image).toHaveAttribute('loading', 'lazy');
    expect(content.querySelector('figcaption')).toHaveTextContent('Image caption');
  });

  it('leaves table-free content unchanged', () => {
    const html = '<p>A <strong>formatted</strong> paragraph &amp; a note.</p>';
    expect(wrapCaseStudyTables(html, 'Abstract')).toBe(html);
    expect(wrapCaseStudyTables('', 'Abstract')).toBe('');
  });
});

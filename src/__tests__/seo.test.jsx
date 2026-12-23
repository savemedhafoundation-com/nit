import { render, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';
import SEO from '../components/SEO';
import RouteSEO from '../components/RouteSEO';
import { MEDICAL_ORGANIZATION_ID, SITE_URL, truncateDescription } from '../utils/seo';

const withProvider = children => <HelmetProvider>{children}</HelmetProvider>;

describe('merged page metadata', () => {
  it('lets article metadata override route defaults without duplicate canonical tags', async () => {
    render(withProvider(
      <MemoryRouter initialEntries={['/blog']}>
        <RouteSEO />
        <SEO
          title="Recovery insights | NIT Care"
          canonical="/blog/recovery"
          description="A recovery article."
          image="/Group-9479.webp"
          imageAlt="Recovery insights"
          type="article"
          schema={{ '@type': 'Article', headline: 'Recovery insights' }}
        />
      </MemoryRouter>
    ));

    await waitFor(() => expect(document.title).toBe('Recovery insights | NIT Care'));
    expect(document.head.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
    expect(document.head.querySelector('link[rel="canonical"]')).toHaveAttribute('href', `${SITE_URL}/blog/recovery`);
    expect(document.head.querySelector('meta[property="og:image:alt"]')).toHaveAttribute('content', 'Recovery insights');
    expect(document.head.querySelector('meta[property="og:type"]')).toHaveAttribute('content', 'article');
    const schemas = [...document.head.querySelectorAll('script[type="application/ld+json"]')]
      .flatMap(script => JSON.parse(script.textContent)['@graph']);
    expect(schemas).toContainEqual(expect.objectContaining({ '@id': MEDICAL_ORGANIZATION_ID }));
    expect(schemas).toContainEqual({ '@type': 'Article', headline: 'Recovery insights' });
  });

  it('restores indexing metadata after leaving a private page', async () => {
    const view = render(withProvider(<SEO title="Private report" canonical="/report-result" noIndex />));
    await waitFor(() => expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow'));

    view.rerender(withProvider(<SEO title="Public article" canonical="/blog/public" />));
    await waitFor(() => expect(document.title).toBe('Public article'));
    expect(document.head.querySelectorAll('meta[name="robots"]')).toHaveLength(1);
    expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute('content', expect.stringContaining('index,follow'));
  });

  it('preserves structured data while escaping markup and limiting description length', async () => {
    const headline = 'A </script> recovery story';
    render(withProvider(<SEO title="Recovery" schema={{ '@type': 'Article', headline }} description={'Long description '.repeat(30)} />));
    await waitFor(() => expect(document.title).toBe('Recovery'));
    const script = document.head.querySelector('script[type="application/ld+json"]');
    expect(script.textContent).not.toContain('</script>');
    expect(JSON.parse(script.textContent)['@graph']).toContainEqual({ '@type': 'Article', headline });
    expect(document.head.querySelector('meta[name="description"]').content.length).toBeLessThanOrEqual(160);
    expect(truncateDescription('a'.repeat(200), 155)).toHaveLength(155);
  });
});

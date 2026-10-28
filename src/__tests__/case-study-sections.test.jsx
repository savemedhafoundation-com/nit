import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import CaseStudies from '../pages/CaseStudies';
import CaseStudyDetails from '../pages/CaseStudyDetails';
import api from '../utils/api';

vi.mock('../utils/api', () => ({ default: { get: vi.fn() } }));
vi.mock('../components/SEO', () => ({ default: () => null }));
vi.mock('jquery', () => ({ default: () => ({ find: () => ({ length: 0 }) }) }));

const DISEASE = 'disease-specific';
const NUTRA = 'nutraceutical-intervention';
const diseaseLabel = 'Disease-Specific Case Studies';
const nutraLabel = 'Nutraceutical Intervention Case Studies';
const study = (id, title, section) => ({
  _id: id, title, abstract: '<p>A published research summary.</p>', status: 'published',
  createdAt: '2026-10-27T00:00:00.000Z', ...(section ? { section } : {}),
});
const response = (items, page = 1, total = items.length, limit = 6) => ({
  data: { data: items, pagination: { page, total, limit, pages: Math.max(1, Math.ceil(total / limit)) } },
});

function Location() {
  const location = useLocation();
  const navigate = useNavigate();
  return <><output data-testid="location">{location.pathname}{location.search}</output><button onClick={() => navigate(-1)}>Browser back</button></>;
}
function mount(path = '/case-studies') {
  return render(<MemoryRouter initialEntries={[path]}><Location /><Routes>
    <Route path="/case-studies" element={<CaseStudies />} />
    <Route path="/case-studies/:id" element={<CaseStudyDetails />} />
  </Routes></MemoryRouter>);
}
function serve(items) {
  vi.mocked(api.get).mockImplementation(async (path, options) => {
    if (path !== '/case-studies') return { data: items.find(item => path.endsWith(`/${item._id}`)) };
    const { section, page, limit } = options.params;
    const filtered = items.filter(item => (item.section || DISEASE) === section && item.status === 'published');
    return response(filtered.slice((page - 1) * limit, page * limit), page, filtered.length, limit);
  });
}

beforeEach(() => {
  vi.mocked(api.get).mockReset();
  vi.stubGlobal('IntersectionObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
});
afterEach(() => vi.unstubAllGlobals());

describe('case-study section browsing', () => {
  it('defaults legacy studies to Disease-Specific and fetches each section separately', async () => {
    serve([study('legacy', 'Existing disease study'), study('nutrition', 'Nutrition research', NUTRA)]);
    mount();
    expect(screen.getByRole('button', { name: diseaseLabel })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('status', { name: `Loading ${diseaseLabel}` })).toBeInTheDocument();
    expect((await screen.findAllByRole('heading', { name: 'Existing disease study' })).length).toBe(2);
    expect(screen.queryByRole('heading', { name: 'Nutrition research' })).not.toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith('/case-studies', expect.objectContaining({ params: { section: DISEASE, page: 1, limit: 6 }, signal: expect.any(AbortSignal) }));

    fireEvent.click(screen.getByRole('button', { name: nutraLabel }));
    expect((await screen.findAllByRole('heading', { name: 'Nutrition research' })).length).toBe(2);
    expect(screen.queryByRole('heading', { name: 'Existing disease study' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: nutraLabel })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('location')).toHaveTextContent(`/case-studies?section=${NUTRA}`);
    for (const link of screen.getAllByRole('link', { name: 'Read Case Study' })) {
      expect(link).toHaveAttribute('href', `/case-studies/nutrition?section=${NUTRA}`);
    }
  });

  it('uses server pagination, resets page on section switch and supports browser back', async () => {
    const diseases = Array.from({ length: 8 }, (_, index) => study(`d${index}`, `Disease study ${index + 1}`, DISEASE));
    serve([...diseases, study('nutrition', 'Nutrition research', NUTRA)]);
    mount('/case-studies?page=2');
    expect(await screen.findByRole('heading', { name: 'Disease study 7' })).toBeInTheDocument();
    expect(screen.getByText('Page 2 of 2')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: nutraLabel }));
    await screen.findAllByRole('heading', { name: 'Nutrition research' });
    expect(screen.getByTestId('location')).not.toHaveTextContent('page=2');
    fireEvent.click(screen.getByRole('button', { name: 'Browser back' }));
    await screen.findByRole('heading', { name: 'Disease study 7' });
    expect(screen.getByTestId('location')).toHaveTextContent('/case-studies?page=2');
    expect(vi.mocked(api.get).mock.calls.some(([, options]) => options.params.section === DISEASE && options.params.page === 2 && options.params.limit === 6)).toBe(true);
  });

  it('ignores an old section response that resolves after switching', async () => {
    let resolveDisease;
    const nutrition = study('nutrition', 'Nutrition research', NUTRA);
    vi.mocked(api.get).mockImplementation((_path, options) => options.params.section === DISEASE
      ? new Promise(resolve => { resolveDisease = resolve; })
      : Promise.resolve(response([nutrition])));
    mount();
    const oldSignal = vi.mocked(api.get).mock.calls[0][1].signal;
    fireEvent.click(screen.getByRole('button', { name: nutraLabel }));
    await screen.findAllByRole('heading', { name: 'Nutrition research' });
    await act(async () => resolveDisease(response([study('legacy', 'Stale disease response')])));
    expect(oldSignal.aborted).toBe(true);
    expect(screen.queryByText('Stale disease response')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: nutraLabel })).toHaveAttribute('aria-pressed', 'true');
  });

  it('shows a section-specific empty state and safely retries a failed request', async () => {
    vi.mocked(api.get).mockRejectedValueOnce(new Error('private database details')).mockResolvedValue(response([]));
    mount();
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to load case studies right now.');
    expect(screen.queryByText(/private database/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('No published case studies in this section yet.')).toBeInTheDocument();
    expect(screen.getByText('0 published studies')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: nutraLabel }));
    await waitFor(() => expect(screen.getByRole('heading', { name: nutraLabel })).toBeInTheDocument());
    expect(await screen.findByText('No published case studies in this section yet.')).toBeInTheDocument();
  });

  it('clamps a stale page when the selected section has fewer pages', async () => {
    serve([study('legacy', 'Existing disease study')]);
    mount('/case-studies?page=99');
    await screen.findAllByRole('heading', { name: 'Existing disease study' });
    expect(screen.getByTestId('location')).toHaveTextContent('/case-studies');
    expect(screen.getByTestId('location')).not.toHaveTextContent('page=');
  });

  it.each([[NUTRA, nutraLabel, `/case-studies?section=${NUTRA}`], [undefined, diseaseLabel, '/case-studies']])(
    'keeps the correct section on direct detail links (%s)', async (section, label, href) => {
      serve([study('detail', 'Research detail', section)]);
      mount('/case-studies/detail');
      expect(await screen.findByRole('heading', { name: 'Research detail' })).toBeInTheDocument();
      expect(screen.getByText(label)).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Back to Case Studies' })).toHaveAttribute('href', href);
      expect(screen.getByRole('link', { name: 'Case Studies', exact: true })).toHaveAttribute('href', href);
    }
  );
});

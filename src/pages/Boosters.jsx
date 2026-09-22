import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchBoosters } from '../services/api';
import BoostersParticles from '../components/BoostersParticles';
import SEO from '../components/SEO';

const Boosters = () => {
  const [boosters, setBoosters] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const results = await fetchBoosters();
        setBoosters(results);
      } catch (err) {
        console.warn(err);
        setError('API offline. Showing sample booster stacks.');
        setBoosters([
          {
            id: 1,
            name: 'Lymph Accelerator',
            focus: 'Facilitates toxin mobilization while keeping immune responses balanced.',
          },
          {
            id: 2,
            name: 'Immune Mod Balance',
            focus: 'Botanical blend that eases Th1/Th2 dominance and supports microbiome diversity.',
          },
          {
            id: 3,
            name: 'Mito Renewal',
            focus: 'Mitochondrial nutrients and adaptogens that restore daily energy reserves.',
          },
        ]);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  return (
    <section className="bg-slate-900 text-slate-50">
      <SEO
        title="Natural Immunotherapy Booster Systems | NIT Care"
        description="Practitioner-guided booster systems designed to support detoxification, immunity and cellular recovery."
        canonical="/boosters"
      />
      <BoostersParticles name={"WHY CHOOSE NIT"} />
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-8 text-xs font-semibold uppercase tracking-[0.2em] text-slate-300">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link to="/" className="hover:text-white">
                Home
              </Link>
            </li>
            <li className="text-slate-500">&gt;</li>
            <li>
              <Link to="/diseases" className="hover:text-white">
                Diseases Treated
              </Link>
            </li>
            <li className="text-slate-500">&gt;</li>
            <li className="text-white">Booster Systems</li>
          </ol>
        </nav>
        <h1 className="text-3xl font-semibold text-white">Booster Systems</h1>
        <p className="mt-4 max-w-2xl text-sm text-slate-200">
          Our boosters are phased alongside practitioner oversight to ensure detox pathways stay open while supporting
          immune harmony and nervous system balance.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            to="/diseases"
            className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-900 transition hover:bg-slate-100"
          >
            Disease
          </Link>
          <Link
            to="/case-studies"
            className="rounded-full border border-white/25 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/10"
          >
            Success Story
          </Link>
          <Link
            to="/contact"
            className="rounded-full border border-white/25 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/10"
          >
            Contact
          </Link>
        </div>
        {loading ? (
          <p className="mt-10 text-sm text-slate-300">Loading booster stacks...</p>
        ) : (
          <>
            {error && <p className="mt-8 rounded-lg bg-white/10 p-4 text-sm text-amber-200">{error}</p>}
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {boosters.map(booster => (
                <div key={booster.id} className="rounded-2xl border border-white/10 bg-white/10 p-6 backdrop-blur">
                  <h3 className="text-lg font-semibold text-white">{booster.name}</h3>
                  <p className="mt-3 text-sm text-slate-200">{booster.focus}</p>
                  <div className="mt-6 flex flex-wrap gap-2">
                    <Link
                      to="/diseases"
                      className="rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-slate-900 transition hover:bg-white"
                    >
                      Disease
                    </Link>
                    <Link
                      to="/case-studies"
                      className="rounded-full border border-white/20 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-white/10"
                    >
                      Success Story
                    </Link>
                    <Link
                      to="/contact"
                      className="rounded-full border border-white/20 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-white/10"
                    >
                      Contact
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
};

export default Boosters;

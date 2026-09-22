import { Link, useParams } from 'react-router-dom';
import SEO from '../components/SEO';
import { MEDICAL_ORGANIZATION_ID, normalizeUrl } from '../utils/seo';
import {
  buildFallbackAuthorProfile,
  findExpertBySlug,
  medicalReviewBoard,
  profilePath,
} from '../data/experts';

const AuthorProfile = () => {
  const { slug = '' } = useParams();
  const profile = findExpertBySlug(slug) || buildFallbackAuthorProfile(slug);
  const isReviewer = profile.group === 'reviewer';
  const canonicalPath = profilePath(profile.slug);
  const canonicalUrl = normalizeUrl(canonicalPath);
  const profileSchema = {
    '@type': profile.schemaType,
    '@id': `${canonicalUrl}#profile`,
    name: profile.name,
    url: canonicalUrl,
    description: profile.bio,
    ...(profile.schemaType === 'Person' ? { jobTitle: profile.title } : {}),
    memberOf: {
      '@id': MEDICAL_ORGANIZATION_ID,
    },
    knowsAbout: profile.specialization.split(',').map(item => item.trim()),
  };

  return (
    <section className="bg-[#f6fbef] text-slate-900">
      <SEO
        title={`${profile.name} | NIT Care`}
        description={`${profile.name} profile at NIT Care, including qualification, experience and specialization.`}
        canonical={canonicalPath}
        schema={profileSchema}
        breadcrumbs={[
          { name: 'Home', item: '/' },
          {
            name: isReviewer ? 'Medical Review Board' : 'Health Blogs',
            item: isReviewer ? '/medical-review-board' : '/blog',
          },
          { name: profile.name, item: canonicalPath },
        ]}
      />

      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link to="/" className="hover:text-primary-600">
                Home
              </Link>
            </li>
            <li className="text-slate-300">&gt;</li>
            <li>
              <Link to={isReviewer ? '/medical-review-board' : '/blog'} className="hover:text-primary-600">
                {isReviewer ? 'Medical Review Board' : 'Authors'}
              </Link>
            </li>
            <li className="text-slate-300">&gt;</li>
            <li className="text-slate-800">{profile.name}</li>
          </ol>
        </nav>

        <div className="mt-8 rounded-3xl border border-primary-100 bg-white p-6 shadow-[0_24px_60px_-42px_rgba(0,0,0,0.55)] sm:p-8">
          <div className="grid gap-8 lg:grid-cols-[0.85fr,1.15fr]">
            <div>
              <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-500 to-lime-300 text-3xl font-semibold text-white">
                {profile.name
                  .split(' ')
                  .filter(Boolean)
                  .slice(0, 2)
                  .map(part => part[0])
                  .join('')}
              </div>
              <p className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-primary-600">
                {isReviewer ? 'Reviewed By' : 'Written By'}
              </p>
              <h1 className="mt-3 text-3xl font-semibold leading-tight text-slate-950 sm:text-4xl">
                {profile.name}
              </h1>
              <p className="mt-2 text-base font-semibold text-slate-500">{profile.title}</p>
              <p className="mt-5 text-sm leading-6 text-slate-700">{profile.bio}</p>
            </div>

            <dl className="grid gap-4 sm:grid-cols-2">
              {[
                ['Qualification', profile.qualification],
                ['Experience', profile.experience],
                ['Specialization', profile.specialization],
                ['Editorial Role', isReviewer ? 'Medical content review and safety oversight' : 'Healthcare article authorship and patient education'],
              ].map(([label, value]) => (
                <div key={label} className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                  <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">{label}</dt>
                  <dd className="mt-3 text-sm leading-6 text-slate-800">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            to="/blog"
            className="rounded-full bg-primary-500 px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-white transition hover:bg-primary-600"
          >
            Read Blogs
          </Link>
          <Link
            to="/medical-review-board"
            className="rounded-full border border-primary-200 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary-700 transition hover:border-primary-400"
          >
            Medical Review Board
          </Link>
        </div>

        {!isReviewer && (
          <div className="mt-10 rounded-2xl border border-primary-100 bg-white p-6">
            <h2 className="text-lg font-semibold text-slate-950">Medical Review Partners</h2>
            <div className="mt-4 grid gap-3 md:grid-cols-3">
              {medicalReviewBoard.map(reviewer => (
                <Link
                  key={reviewer.slug}
                  to={profilePath(reviewer.slug)}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-4 transition hover:border-primary-300"
                >
                  <p className="text-sm font-semibold text-slate-950">{reviewer.name}</p>
                  <p className="mt-1 text-xs leading-5 text-slate-600">{reviewer.specialization}</p>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default AuthorProfile;

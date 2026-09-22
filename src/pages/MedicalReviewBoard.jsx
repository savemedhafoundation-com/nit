import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import { MEDICAL_ORGANIZATION_ID, normalizeUrl } from '../utils/seo';
import { medicalReviewBoard, profilePath } from '../data/experts';

const reviewStandards = [
  'Healthcare claims are checked for responsible wording and patient safety.',
  'Educational articles are reviewed for clarity, context, and escalation guidance.',
  'Cancer and chronic disease content avoids replacing physician diagnosis or emergency care.',
  'Reviewers check that Natural Immunotherapy content remains supportive and evidence-aware.',
];

const MedicalReviewBoard = () => {
  const canonicalPath = '/medical-review-board';
  const canonicalUrl = normalizeUrl(canonicalPath);
  const boardSchema = {
    '@type': 'ItemList',
    '@id': `${canonicalUrl}#medical-review-board`,
    name: 'NIT Care Medical Review Board',
    itemListElement: medicalReviewBoard.map((profile, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': profile.schemaType,
        '@id': `${normalizeUrl(profilePath(profile.slug))}#profile`,
        name: profile.name,
        url: normalizeUrl(profilePath(profile.slug)),
        description: profile.bio,
        memberOf: {
          '@id': MEDICAL_ORGANIZATION_ID,
        },
        medicalSpecialty: profile.specialization.split(',').map(item => item.trim()),
      },
    })),
  };

  return (
    <section className="bg-[#f5faef] text-slate-900">
      <SEO
        title="Medical Review Board | NIT Care"
        description="Meet the NIT Care medical review board responsible for clinical review, healthcare content safety and Natural Immunotherapy education standards."
        canonical={canonicalPath}
        schema={boardSchema}
      />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link to="/" className="hover:text-primary-600">
                Home
              </Link>
            </li>
            <li className="text-slate-300">&gt;</li>
            <li className="text-slate-800">Medical Review Board</li>
          </ol>
        </nav>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1.05fr,0.95fr] lg:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-primary-600">
              Healthcare E-E-A-T
            </p>
            <h1 className="mt-4 max-w-3xl text-3xl font-semibold leading-tight text-slate-950 sm:text-5xl">
              Medical Review Board
            </h1>
            <p className="mt-5 max-w-3xl text-base leading-7 text-slate-700 sm:text-lg">
              NIT Care uses a medical content review process for healthcare articles, patient education, and
              Natural Immunotherapy guidance. The board reviews content for patient safety, responsible claims,
              and clear escalation language.
            </p>
          </div>

          <div className="rounded-2xl border border-primary-100 bg-white p-6 shadow-[0_20px_45px_-35px_rgba(0,0,0,0.55)]">
            <h2 className="text-lg font-semibold text-slate-950">Review Standards</h2>
            <ul className="mt-4 space-y-3 text-sm leading-6 text-slate-700">
              {reviewStandards.map(item => (
                <li key={item} className="flex gap-3">
                  <span className="mt-2 h-2 w-2 rounded-full bg-primary-500" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {medicalReviewBoard.map(profile => (
            <article
              key={profile.slug}
              className="flex h-full flex-col rounded-2xl border border-primary-100 bg-white p-6 shadow-[0_18px_38px_-32px_rgba(0,0,0,0.55)]"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary-600">
                Doctor / Reviewer Information
              </p>
              <h2 className="mt-3 text-xl font-semibold text-slate-950">{profile.name}</h2>
              <p className="mt-1 text-sm font-semibold text-slate-500">{profile.title}</p>

              <dl className="mt-6 flex flex-1 flex-col gap-4 text-sm leading-6">
                <div>
                  <dt className="font-semibold text-slate-950">Qualification</dt>
                  <dd className="mt-1 text-slate-600">{profile.qualification}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-950">Experience</dt>
                  <dd className="mt-1 text-slate-600">{profile.experience}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-950">Specialization</dt>
                  <dd className="mt-1 text-slate-600">{profile.specialization}</dd>
                </div>
              </dl>

              <Link
                to={profilePath(profile.slug)}
                className="mt-6 inline-flex w-fit rounded-full bg-primary-500 px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-white transition hover:bg-primary-600"
              >
                View Profile
              </Link>
            </article>
          ))}
        </div>

        <div className="mt-12 rounded-2xl bg-slate-950 p-6 text-white sm:p-8">
          <p className="max-w-4xl text-sm leading-6 text-white/80">
            NIT Care content is educational and should not replace diagnosis, emergency care, or treatment from a
            licensed medical professional. Patients should consult their treating physician before making healthcare
            decisions.
          </p>
        </div>
      </div>
    </section>
  );
};

export default MedicalReviewBoard;

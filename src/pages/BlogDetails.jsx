import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FaFacebookF, FaLinkedinIn, FaWhatsapp } from 'react-icons/fa';
import { FaXTwitter } from 'react-icons/fa6';
import { FiCopy } from 'react-icons/fi';
import { MdEmail } from 'react-icons/md';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import heroImageOne from '../assets/photo/recovery.webp';
import api from '../utils/api';
import SEO from '../components/SEO';
import { IoClose } from "react-icons/io5";
import { MEDICAL_ORGANIZATION_ID, normalizeUrl, truncateDescription } from '../utils/seo';
import { profilePath, resolveAuthorProfile, resolveReviewerProfile } from '../data/experts';

const RELATED_TREATMENTS = [
  {
    label: 'Cancer Support',
    to: '/diseases#oncology',
    description: 'Immune and detox support for oncology care.',
    keywords: ['cancer', 'tumor', 'oncology', 'leukemia', 'thalassemia', 'chemotherapy'],
  },
  {
    label: 'Kidney & Renal Support',
    to: '/diseases#nephrology',
    description: 'Natural Immunotherapy support for kidney stress and detox load.',
    keywords: ['kidney', 'renal', 'dialysis', 'creatinine', 'urinary', 'nephrology'],
  },
  {
    label: 'Immune Reset Programs',
    to: '/diseases#immune-reset',
    description: 'Programs for chronic inflammation, fatigue and immune imbalance.',
    keywords: ['immune', 'immunity', 'autoimmune', 'fatigue', 'inflammation', 'long covid'],
  },
  {
    label: 'Heart & Circulation Support',
    to: '/diseases#interventional-cardiology',
    description: 'Cardio-protective care focused on vascular and metabolic resilience.',
    keywords: ['heart', 'cardiac', 'hypertension', 'blood pressure', 'stroke', 'circulation'],
  },
  {
    label: 'Neurology Support',
    to: '/diseases#neurology',
    description: 'Neuro-immune pathways for brain, nerve and recovery support.',
    keywords: ['nerve', 'brain', 'neurology', 'parkinson', 'epilepsy', 'migraine', 'sleep'],
  },
  {
    label: 'Booster Systems',
    to: '/boosters',
    description: 'Practitioner-guided booster stacks for detox, immunity and cellular repair.',
    keywords: ['booster', 'detox', 'cellular', 'micronutrient', 'mitochondria', 'lymph'],
  },
];

const isActiveCaseStudy = item => {
  const status = String(item?.status || '')
    .trim()
    .toLowerCase();
  return status === 'active' || status === 'published';
};

const profileToSchema = profile => ({
  '@type': profile.schemaType || 'Person',
  '@id': `${normalizeUrl(profilePath(profile.slug))}#profile`,
  name: profile.name,
  url: normalizeUrl(profilePath(profile.slug)),
  description: profile.bio,
  ...(profile.schemaType === 'Person' ? { jobTitle: profile.title } : {}),
});

const BlogDetails = () => {
  const { id } = useParams();
  const [post, setPost] = useState(null);
  const [status, setStatus] = useState({ loading: true, error: '' });
  const [commentForm, setCommentForm] = useState({ name: '', phoneNumber: '', comment: '' });
  const [commentStatus, setCommentStatus] = useState({ loading: false, error: '', success: '' });
  const [liked, setLiked] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [relatedPosts, setRelatedPosts] = useState([]);
  const [relatedCaseStudies, setRelatedCaseStudies] = useState([]);

  useEffect(() => {
    let isMounted = true;

    const loadPost = async () => {
      setStatus({ loading: true, error: '' });
      try {
        const { data } = await api.get(`/blogs/${id}`);
        if (isMounted) {
          setPost(data);
          setStatus({ loading: false, error: '' });
        }
      } catch {
        if (isMounted) {
          setPost(null);
          setStatus({ loading: false, error: 'Unable to load this blog right now.' });
        }
      }
    };

    if (id) {
      loadPost();
    } else {
      setStatus({ loading: false, error: 'Missing blog id.' });
    }

    return () => {
      isMounted = false;
    };
  }, [id]);

  const formatDate = value => {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const stripHtml = value =>
    value
      ? value
          .replace(/<(.|\n)*?>/g, ' ')
          .replace(/&nbsp;/gi, ' ')
          .replace(/&amp;/gi, '&')
          .replace(/&lt;/gi, '<')
          .replace(/&gt;/gi, '>')
          .replace(/&quot;/gi, '"')
          .replace(/&#39;/gi, "'")
          .replace(/\s+/g, ' ')
          .trim()
      : '';

  const truncateText = (value, maxLength) => {
    if (!value) return '';
    if (value.length <= maxLength) return value;
    return `${value.slice(0, maxLength).trim()}...`;
  };

  const readTime = value => {
    const text = stripHtml(value);
    if (!text) return '';
    const words = text.split(/\s+/).filter(Boolean).length;
    const minutes = Math.max(1, Math.ceil(words / 200));
    return `${minutes} min read`;
  };

  const scoreTextMatch = (source, keywords = []) => {
    const text = String(source || '').toLowerCase();
    return keywords.reduce((score, keyword) => (text.includes(keyword) ? score + 1 : score), 0);
  };

  const keyPoints = Array.isArray(post?.keyPoints)
    ? post.keyPoints
    : Array.isArray(post?.metadata)
    ? post.metadata
    : [];

  const buildYouTubeEmbed = link => {
    if (!link) return '';
    const match = link.match(
      /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([A-Za-z0-9_-]{6,})/
    );
    return match ? `https://www.youtube.com/embed/${match[1]}` : '';
  };

  const wrapLooseListItems = value => {
    if (!value) return value;
    if (!/<li[\s>]/i.test(value)) return value;
    if (/<\s*(ul|ol)[\s>]/i.test(value)) return value;
    if (typeof window === 'undefined') return value;

    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(`<div>${value}</div>`, 'text/html');
      const container = doc.body.firstElementChild;
      if (!container) return value;

      const output = doc.createElement('div');
      let group = [];

      const flushGroup = () => {
        if (!group.length) return;
        const ul = doc.createElement('ul');
        ul.className = 'list-disc pl-6';
        group.forEach(node => ul.appendChild(node));
        output.appendChild(ul);
        group = [];
      };

      Array.from(container.childNodes).forEach(node => {
        if (node.nodeName === 'LI') {
          group.push(node);
        } else {
          flushGroup();
          output.appendChild(node);
        }
      });
      flushGroup();

      return output.innerHTML || value;
    } catch {
      return value;
    }
  };

  const renderDescription = () => {
    const html = post?.description || '';
    if (!html) return null;

    const tokens = ['AdminStatement', 'youtubevideo', 'image1', 'image2'];
    const parts = html.split(new RegExp(`(${tokens.join('|')})`, 'g'));
    const youtubeEmbed = buildYouTubeEmbed(post?.videoLinks?.[0]);
    const blogImageUrl = post?.blogImage?.[0]?.imageUrl;
    const blogImage2Url = post?.blogImage?.[1]?.imageUrl;

    return parts.map((part, index) => {
      if (part === 'AdminStatement') {
        if (
          post?.adminStatement &&
          (post.adminStatement.photoUrl ||
            post.adminStatement.quotation ||
            post.adminStatement.name ||
            post.adminStatement.designation)
        ) {
          return (
            <div
              key={`admin-${index}`}
              className="relative my-8 rounded-2xl border border-slate-200 bg-white px-6 pb-6 pt-12 shadow-sm"
            >
              {post.adminStatement.photoUrl && (
                <img
                  className="absolute left-1/2 top-0 h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white object-cover shadow-lg"
                  src={post.adminStatement.photoUrl}
                  alt={post.adminStatement.name || 'Admin'}
                  loading="lazy"
                  decoding="async"
                />
              )}
              <div className="space-y-3 text-sm text-slate-700">
                {post.adminStatement.quotation && (
                  <p className="italic">"{post.adminStatement.quotation}"</p>
                )}
                {(post.adminStatement.name || post.adminStatement.designation) && (
                  <div className="text-sm font-semibold text-slate-900">
                    {post.adminStatement.name || 'Admin'}
                    {post.adminStatement.designation
                      ? `, ${post.adminStatement.designation}`
                      : ''}
                  </div>
                )}
              </div>
            </div>
          );
        }
        return null;
      }

      if (part === 'youtubevideo') {
        if (!youtubeEmbed) return null;
        return (
          <div key={`video-${index}`} className="my-6 overflow-hidden rounded-2xl">
            <iframe
              title="YouTube video"
              src={youtubeEmbed}
              className="h-64 w-full sm:h-80"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        );
      }

      if (part === 'image1') {
        if (!blogImageUrl) return null;
        return (
          <div key={`image-${index}`} className="my-6 overflow-hidden rounded-2xl">
            <img
              className="h-full w-full object-cover"
              src={blogImageUrl}
              alt="Blog"
              loading="lazy"
              decoding="async"
            />
          </div>
        );
      }
      if (part === 'image2') {
        if (!blogImage2Url) return null;
        return (
          <div key={`image-${index}`} className="my-6 overflow-hidden rounded-2xl">
            <img
              className="h-full w-full object-cover"
              src={blogImage2Url}
              alt="Blog"
              loading="lazy"
              decoding="async"
            />
          </div>
        );
      }

      const normalizedPart = wrapLooseListItems(part);
      if (!normalizedPart.trim()) return null;
      return (
        <div
          key={`html-${index}`}
          className="prose prose-slate max-w-none"
          dangerouslySetInnerHTML={{ __html: normalizedPart }}
        />
      );
    });
  };

  const loadingBar = (
    <div className="mt-6 flex items-center justify-center">
      <div className="h-2 w-full max-w-[320px] overflow-hidden rounded-full bg-slate-200">
        <div className="h-full w-2/3 animate-pulse rounded-full bg-slate-400/60" />
      </div>
    </div>
  );

  const handleLike = async () => {
    if (!post?._id) return;
    if (liked) return;
    try {
      const { data } = await api.post(`/blogs/${post._id}/like`);
      setPost(prev => (prev ? { ...prev, likesCount: data.likesCount } : prev));
      setLiked(true);
      localStorage.setItem(`liked-blog-${post._id}`, 'true');
    } catch {
      setStatus(prev => ({ ...prev, error: 'Unable to update likes right now.' }));
    }
  };

  const handleShare = async () => {
    if (!post?._id) return;
    setShareOpen(true);
  };

  const handleCommentChange = event => {
    const { name, value } = event.target;
    setCommentForm(prev => ({ ...prev, [name]: value }));
  };

  const handleCommentSubmit = async event => {
    event.preventDefault();
    if (!post?._id) return;

    const payload = {
      name: commentForm.name.trim(),
      phoneNumber: commentForm.phoneNumber.trim(),
      comment: commentForm.comment.trim(),
    };

    if (!payload.name || !payload.phoneNumber || !payload.comment) {
      setCommentStatus({ loading: false, error: 'All comment fields are required.', success: '' });
      return;
    }

    try {
      setCommentStatus({ loading: true, error: '', success: '' });
      const { data } = await api.post(`/blogs/${post._id}/comments`, payload);
      setPost(prev =>
        prev ? { ...prev, comments: [...(prev.comments || []), data] } : prev
      );
      setCommentForm({ name: '', phoneNumber: '', comment: '' });
      setCommentStatus({ loading: false, error: '', success: 'Comment added.' });
    } catch (error) {
      setCommentStatus({
        loading: false,
        error: error.response?.data?.message || 'Unable to add comment.',
        success: '',
      });
    }
  };

  const handleShareClick = async platform => {
    if (!post?._id) return;
    const shareUrl = window.location.href;
    const title = post.title || 'Blog';
    const text = `Check out this blog: ${title}`;
    const links = {
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
      twitter: `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(text)}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`,
      whatsapp: `https://wa.me/?text=${encodeURIComponent(`${text} ${shareUrl}`)}`,
      email: `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${text}\n${shareUrl}`)}`,
    };

    if (platform === 'copy') {
      try {
        await navigator.clipboard.writeText(shareUrl);
        toast.success('Link copied.');
      } catch {
        toast.error('Unable to copy the link.');
      }
    } else if (links[platform]) {
      window.open(links[platform], '_blank', 'noopener,noreferrer');
    }

    try {
      const { data } = await api.post(`/blogs/${post._id}/share`);
      setPost(prev => (prev ? { ...prev, sharesCount: data.sharesCount } : prev));
    } catch {
      setStatus(prev => ({ ...prev, error: 'Unable to update shares right now.' }));
    }
  };

  useEffect(() => {
    if (!post?._id) return;
    const stored = localStorage.getItem(`liked-blog-${post._id}`) === 'true';
    setLiked(stored);
  }, [post?._id]);

  useEffect(() => {
    if (!post?._id) {
      setRelatedPosts([]);
      return;
    }

    let isMounted = true;

    const loadRelated = async () => {
      try {
        const { data } = await api.get('/blogs?limit=12');
        const items = Array.isArray(data?.data) ? data.data : [];
        const otherPosts = items.filter(item => item?._id && item._id !== post._id);
        const category = String(post?.category || '').toLowerCase();
        const filtered = (
          category
            ? otherPosts.filter(item => String(item?.category || '').toLowerCase() === category)
            : []
        );
        const selected = (filtered.length ? filtered : otherPosts).slice(0, 3);
        if (isMounted) {
          setRelatedPosts(selected);
        }
      } catch {
        if (isMounted) {
          setRelatedPosts([]);
        }
      }
    };

    loadRelated();

    return () => {
      isMounted = false;
    };
  }, [post?._id, post?.category]);

  useEffect(() => {
    if (!post?._id) {
      setRelatedCaseStudies([]);
      return;
    }

    let isMounted = true;

    const loadRelatedCaseStudies = async () => {
      try {
        const { data } = await api.get('/case-studies', { params: { limit: 12 } });
        const items = Array.isArray(data?.data) ? data.data : [];
        const blogContext = stripHtml(
          `${post?.title || ''} ${post?.category || ''} ${post?.description || ''}`
        ).toLowerCase();

        const activeItems = items.filter(isActiveCaseStudy);
        const scoredItems = activeItems
          .map(item => {
            const title = stripHtml(item?.title);
            const summary = stripHtml(item?.abstract || item?.introduction || item?.discussion);
            const caseContext = `${title} ${summary}`.toLowerCase();
            const score = blogContext
              .split(/\s+/)
              .filter(token => token.length > 4)
              .slice(0, 24)
              .reduce((total, token) => (caseContext.includes(token) ? total + 1 : total), 0);

            return {
              id: item?._id,
              title: title || 'Patient Success Story',
              excerpt: truncateText(summary, 96),
              score,
            };
          })
          .filter(item => item.id);

        const matchedItems = scoredItems.filter(item => item.score > 0);
        const selected = (matchedItems.length ? matchedItems : scoredItems).slice(0, 3);

        if (isMounted) {
          setRelatedCaseStudies(selected);
        }
      } catch {
        if (isMounted) {
          setRelatedCaseStudies([]);
        }
      }
    };

    loadRelatedCaseStudies();

    return () => {
      isMounted = false;
    };
  }, [post?._id, post?.title, post?.category, post?.description]);

  const seoTitle = post?.title
    ? `${truncateText(stripHtml(post.title), 65)} | NIT Care`
    : 'Health Blog | NIT Care';
  const seoDescription = truncateDescription(
    stripHtml(post?.description) || stripHtml(post?.summary) || stripHtml(post?.excerpt) ||
      'Read healthcare, immunity and Natural Immunotherapy insights from NIT Care.',
    155
  );
  const seoImage = post?.imageUrl || heroImageOne;
  const canonicalPath = id ? `/blog/${id}` : '/blog';
  const canonicalUrl = normalizeUrl(canonicalPath);
  const authorProfile = useMemo(
    () => resolveAuthorProfile(post?.writtenBy),
    [post?.writtenBy]
  );
  const reviewerProfile = useMemo(
    () => resolveReviewerProfile(post?.reviewedBy),
    [post?.reviewedBy]
  );
  const relatedTreatments = useMemo(() => {
    const context = stripHtml(`${post?.title || ''} ${post?.category || ''} ${post?.description || ''}`);
    const matched = RELATED_TREATMENTS
      .map(treatment => ({
        ...treatment,
        score: scoreTextMatch(context, treatment.keywords),
      }))
      .filter(treatment => treatment.score > 0)
      .sort((a, b) => b.score - a.score);

    return (matched.length ? matched : RELATED_TREATMENTS).slice(0, 3);
  }, [post?.title, post?.category, post?.description]);
  const faqSchemaItems = Array.isArray(post?.faqs)
    ? post.faqs
        .map(faq => ({
          question: stripHtml(faq?.question),
          answer: stripHtml(faq?.answer),
        }))
        .filter(faq => faq.question && faq.answer)
    : [];
  const articleSchema = post && !status.error
    ? {
        '@type': 'Article',
        '@id': `${canonicalUrl}#article`,
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': canonicalUrl,
        },
        headline: stripHtml(post.title) || 'Health Blog',
        description: seoDescription,
        image: [normalizeUrl(seoImage)],
        datePublished: post.createdAt,
        dateModified: post.updatedAt || post.createdAt,
        author: profileToSchema(authorProfile),
        reviewedBy: profileToSchema(reviewerProfile),
        publisher: {
          '@id': MEDICAL_ORGANIZATION_ID,
        },
        articleSection: post.category,
        keywords: Array.isArray(post.tags) ? post.tags : undefined,
      }
    : null;
  const faqSchema = faqSchemaItems.length
    ? {
        '@type': 'FAQPage',
        '@id': `${canonicalUrl}#faq`,
        mainEntity: faqSchemaItems.map(faq => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      }
    : null;

  return (
    <section className="bg-[#f3f1ec] text-slate-900" style={{ fontFamily: '"Source Sans 3", sans-serif' }}>
      <SEO
        title={seoTitle}
        description={seoDescription}
        canonical={canonicalPath}
        image={seoImage}
        imageAlt={post?.title || 'Blog article'}
        type="article"
        schema={[articleSchema, faqSchema]}
      />
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700&family=Source+Sans+3:wght@400;500;600&display=swap');

        .blog-description {
          min-width: 0;
          overflow-wrap: break-word;
          word-break: break-word;
        }

        .blog-description * {
          max-width: 100%;
        }

        .blog-description p,
        .blog-description li,
        .blog-description h1,
        .blog-description h2,
        .blog-description h3,
        .blog-description h4,
        .blog-description h5,
        .blog-description h6,
        .blog-description blockquote {
          white-space: normal;
          overflow-wrap: break-word;
          word-break: break-word;
        }

        .blog-description ol {
          list-style: decimal;
          padding-left: 1.5rem;
        }

        .blog-description ul {
          list-style: disc;
          padding-left: 1.5rem;
        }

        .blog-description li {
          margin: 0.35rem 0;
        }

        .blog-description .ql-indent-1 {
          margin-left: 1.5rem;
        }

        .blog-description .ql-indent-2 {
          margin-left: 3rem;
        }

        .blog-description .ql-indent-3 {
          margin-left: 4.5rem;
        }
      `}</style>
      <div className="mx-auto w-full max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link className="hover:text-[#4d6b2f]" to="/">
                Home
              </Link>
            </li>
            <li className="text-slate-400">/</li>
            <li>
              <Link className="hover:text-[#4d6b2f]" to="/blog">
                Blog
              </Link>
            </li>
            <li className="text-slate-400">/</li>
            <li className="text-slate-700">{post?.category || 'Blog'}</li>
          </ol>
        </nav>

        <div className="mt-6 grid gap-8 lg:grid-cols-[2.1fr_1fr]">
          <article className="min-w-0 overflow-hidden rounded-[28px] bg-white shadow-[0_24px_60px_-40px_rgba(0,0,0,0.6)]">
            <div className="relative aspect-[16/9] sm:aspect-[16/9] lg:aspect-[16/9]">
              {!status.loading && (
                <img
                  className="h-full w-full object-cover lg:object-contain"
                  src={post?.imageUrl || heroImageOne}
                  alt={post?.title || 'Blog'}
                  fetchPriority="high"
                  decoding="async"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/20 to-transparent" />
              <span className="absolute left-6 top-6 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-slate-700">
                {post?.category || 'Blog'}
              </span>
            </div>
            <div className="p-8">
              {status.loading && loadingBar}
              {!status.loading && status.error && (
                <p className="text-xs uppercase tracking-[0.25em] text-red-500">{status.error}</p>
              )}
              {!status.loading && !status.error && (
                <p className="text-xs uppercase tracking-[0.25em] text-slate-400">
                  {formatDate(post?.createdAt)}
                </p>
              )}
              <h1
                className="mt-3 text-3xl font-semibold text-slate-900 sm:text-4xl"
                style={{ fontFamily: '"Playfair Display", serif' }}
              >
                {post?.title || 'Blog'}
              </h1>
              <div className="mt-4 grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm sm:grid-cols-2">
                <Link
                  to={profilePath(authorProfile.slug)}
                  className="rounded-xl bg-white p-3 transition hover:text-[#0d7120]"
                >
                  <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    Written By
                  </span>
                  <span className="mt-1 block font-semibold text-slate-900">
                    {post?.writtenBy || authorProfile.name}
                  </span>
                  <span className="mt-1 block text-xs text-slate-500">{authorProfile.title}</span>
                </Link>
                <Link
                  to={profilePath(reviewerProfile.slug)}
                  className="rounded-xl bg-white p-3 transition hover:text-[#0d7120]"
                >
                  <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    Reviewed By
                  </span>
                  <span className="mt-1 block font-semibold text-slate-900">
                    {post?.reviewedBy || reviewerProfile.name}
                  </span>
                  <span className="mt-1 block text-xs text-slate-500">{reviewerProfile.title}</span>
                </Link>
                <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.18em] text-slate-500 sm:col-span-2">
                  <span>{readTime(post?.description)}</span>
                  <span className="text-slate-300">|</span>
                  <Link to="/medical-review-board" className="hover:text-[#0d7120]">
                    Review Policy
                  </Link>
                </div>
              </div>
              {!status.loading && !status.error && (
                <>
                  <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-slate-600">
                    <span>Likes: {post?.likesCount ?? 0}</span>
                    <span className="text-slate-300">|</span>
                    <span>Shares: {post?.sharesCount ?? 0}</span>
                    <span className="text-slate-300">|</span>
                    <span>Comments: {post?.comments?.length ?? 0}</span>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={handleLike}
                      disabled={liked}
                      className="rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-700"
                    >
                      {liked ? 'Liked' : 'Like'}
                    </button>
                    <button
                      type="button"
                      onClick={handleShare}
                      className="rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-700"
                    >
                      Share
                    </button>
                  </div>
                </>
              )}

              {!status.loading && post?.description && (
                <div className="blog-description mt-6 min-w-0">{renderDescription()}</div>
              )}

              {!status.loading && Array.isArray(post?.faqs) && post.faqs.length > 0 && (
                <div className="mt-8 rounded-2xl bg-[#f6f2ea] p-6">
                  <h3
                    className="text-lg font-semibold text-slate-900"
                    style={{ fontFamily: '"Playfair Display", serif' }}
                  >
                    FAQs
                  </h3>
                  <div className="mt-4 space-y-4 text-sm text-slate-700">
                    {post.faqs.map(faq => (
                      <div key={faq._id || faq.question}>
                        <p className="font-semibold text-slate-900">{faq.question}</p>
                        <p className="mt-1">{faq.answer}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </article>

          <aside className="space-y-6">
            {keyPoints.length > 0 && (
              <div className="rounded-2xl bg-[#e7e3dc] p-6 shadow-sm">
                <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-600">Key Points</h3>
                <ul className="mt-4 space-y-3 text-sm text-slate-700">
                  {keyPoints.map(point => (
                    <li key={point} className="flex gap-3">
                      <span className="mt-1 h-2 w-2 rounded-full bg-gradient-to-r from-[#0d7120] via-[#4fae3c] to-[#9be15d]" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {!status.loading && (
              <div className="rounded-2xl bg-white p-6 shadow-sm">
              <h3
                className="text-lg font-semibold text-slate-900"
                style={{ fontFamily: '"Playfair Display", serif' }}
              >
                Comments
              </h3>
              <form className="mt-4 space-y-3" onSubmit={handleCommentSubmit}>
                <input
                  className="w-full rounded-full border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700"
                  name="name"
                  placeholder="Your name"
                  value={commentForm.name}
                  onChange={handleCommentChange}
                />
                <input
                  className="w-full rounded-full border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700"
                  name="phoneNumber"
                  placeholder="Phone number"
                  value={commentForm.phoneNumber}
                  onChange={handleCommentChange}
                />
                <textarea
                  className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700"
                  name="comment"
                  placeholder="Write a comment..."
                  rows="3"
                  value={commentForm.comment}
                  onChange={handleCommentChange}
                />
                {commentStatus.error && (
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-500">
                    {commentStatus.error}
                  </p>
                )}
                {commentStatus.success && (
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-600">
                    {commentStatus.success}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={commentStatus.loading}
                className="rounded-full bg-gradient-to-r from-[#0d7120] via-[#4fae3c] to-[#9be15d] px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-white shadow-md"

                >
                  {commentStatus.loading ? 'Posting...' : 'Post comment'}
                </button>
              </form>
              {Array.isArray(post?.comments) && post.comments.length > 0 && (
                <div className="mt-5 max-h-72 space-y-3 overflow-y-auto pr-2 text-sm text-slate-700">
                  {post.comments.map(item => (
                    <div
                      key={item._id || `${item.name}-${item.createdAt}`}
                      className="rounded-2xl border border-slate-200 bg-slate-50 p-4 shadow-sm"
                    >
                      <p className="font-semibold text-slate-900">{item.name}</p>
                      {/* <p className="text-xs text-slate-400">{item.phoneNumber}</p> */}
                      <p className="mt-2 text-sm text-slate-600">{item.comment}</p>
                    </div>
                  ))}
                </div>
              )}
              </div>
            )}

            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <h3
                className="text-lg font-semibold text-slate-900"
                style={{ fontFamily: '"Playfair Display", serif' }}
              >
                Continue Your Care Journey
              </h3>
              <p className="mt-3 text-sm text-slate-600">
                Move from this article into treatment guidance, patient outcomes, or a consultation request.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  className="rounded-full bg-gradient-to-r from-[#0d7120] via-[#4fae3c] to-[#9be15d] px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-white shadow-md"
                  to="/blog"
                >
                  All Blogs
                </Link>
                <Link
                  className="rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-700"
                  to="/contact"
                >
                  Contact Care Team
                </Link>
              </div>
            </div>

            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <h3
                className="text-lg font-semibold text-slate-900"
                style={{ fontFamily: '"Playfair Display", serif' }}
              >
                Related Blogs
              </h3>
              <div className="mt-4 space-y-4">
                {relatedPosts.length > 0 ? (
                  relatedPosts.map(item => (
                    <Link
                      key={item._id}
                      to={`/blog/${item._id}`}
                      className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 transition hover:border-slate-300"
                    >
                      <img
                        className="h-16 w-16 rounded-lg object-cover"
                        src={item.imageUrl}
                        alt={item.title || 'Related blog'}
                        loading="lazy"
                        decoding="async"
                      />
                      <div>
                        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
                          {readTime(item.description)}
                        </p>
                        <p className="mt-1 text-sm font-semibold text-slate-800">
                          {truncateText(item.title || 'Blog', 58)}
                        </p>
                      </div>
                    </Link>
                  ))
                ) : (
                  <Link
                    to="/blog"
                    className="block rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm font-semibold text-slate-700 transition hover:border-[#0d7120] hover:text-[#0d7120]"
                  >
                    Browse all healthcare and Natural Immunotherapy blogs
                  </Link>
                )}
              </div>
            </div>

            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <h3
                className="text-lg font-semibold text-slate-900"
                style={{ fontFamily: '"Playfair Display", serif' }}
              >
                Related Treatments
              </h3>
              <div className="mt-4 space-y-3">
                {relatedTreatments.map(treatment => (
                  <Link
                    key={treatment.to}
                    to={treatment.to}
                    className="block rounded-xl border border-slate-200 bg-slate-50 p-4 transition hover:border-[#0d7120]"
                  >
                    <p className="text-sm font-semibold text-slate-900">{treatment.label}</p>
                    <p className="mt-1 text-xs leading-5 text-slate-600">{treatment.description}</p>
                  </Link>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <h3
                className="text-lg font-semibold text-slate-900"
                style={{ fontFamily: '"Playfair Display", serif' }}
              >
                Related Case Studies
              </h3>
              <div className="mt-4 space-y-3">
                {relatedCaseStudies.length > 0 ? (
                  relatedCaseStudies.map(caseStudy => (
                    <Link
                      key={caseStudy.id}
                      to={`/case-studies/${caseStudy.id}`}
                      className="block rounded-xl border border-slate-200 bg-slate-50 p-4 transition hover:border-[#0d7120]"
                    >
                      <p className="text-sm font-semibold text-slate-900">{caseStudy.title}</p>
                      {caseStudy.excerpt && (
                        <p className="mt-1 text-xs leading-5 text-slate-600">{caseStudy.excerpt}</p>
                      )}
                    </Link>
                  ))
                ) : (
                  <Link
                    to="/case-studies"
                    className="block rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm font-semibold text-slate-700 transition hover:border-[#0d7120] hover:text-[#0d7120]"
                  >
                    View patient success stories and recovery case studies
                  </Link>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
      {shareOpen && (
        <div className="fixed inset-0 z-10 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3
                className="text-lg font-semibold text-slate-900"
                style={{ fontFamily: '"Playfair Display", serif' }}
              >
                Share this blog
              </h3>
              <button
                type="button"
                onClick={() => setShareOpen(false)}
                className="rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-slate-700"
              >
                <IoClose className="text-2xl" />
              </button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <button
                type="button"
                onClick={() => handleShareClick('facebook')}
                className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-[#1877F2]"
                aria-label="Share on Facebook"
              >
                <FaFacebookF className="mx-auto h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => handleShareClick('twitter')}
                className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-black"
                aria-label="Share on X"
              >
                <FaXTwitter className="mx-auto h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => handleShareClick('linkedin')}
                className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-[#0A66C2]"
                aria-label="Share on LinkedIn"
              >
                <FaLinkedinIn className="mx-auto h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => handleShareClick('whatsapp')}
                className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-[#25D366]"
                aria-label="Share on WhatsApp"
              >
                <FaWhatsapp className="mx-auto h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => handleShareClick('email')}
                className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-[#EA4335]"
                aria-label="Share via email"
              >
                <MdEmail className="mx-auto h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => handleShareClick('copy')}
                className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-700"
                aria-label="Copy link"
              >
                <FiCopy className="mx-auto h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      )}
      <ToastContainer position="bottom-center" autoClose={2200} hideProgressBar theme="colored" />
    </section>
  );
};

export default BlogDetails;

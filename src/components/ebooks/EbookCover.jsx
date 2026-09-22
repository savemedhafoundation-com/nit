// @ts-check
import { useState } from 'react';
import { FiBookOpen } from 'react-icons/fi';
import { safeAssetUrl } from '../../utils/ebooks';

/** @param {{title: string, url?: string, className?: string, fit?: 'contain' | 'cover'}} props */
export default function EbookCover({ title, url, className = '', fit = 'contain' }) {
  const [failedUrl, setFailedUrl] = useState('');
  const source = safeAssetUrl(url);

  return (
    <div className={`relative flex items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-primary-800 to-primary-500 ${className}`}>
      {source && failedUrl !== source ? (
        <img
          src={source}
          alt={`Cover of ${title}`}
          loading="lazy"
          decoding="async"
          className={`absolute inset-0 h-full w-full ${fit === 'cover' ? 'object-cover' : 'object-contain'}`}
          onError={() => setFailedUrl(source)}
        />
      ) : (
        <div className="flex h-full w-full flex-col justify-between p-6 text-white" role="img" aria-label={`Cover placeholder for ${title}`}>
          <span className="text-[10px] font-semibold uppercase tracking-[0.24em] text-white/75">NIT Care · Ebooks</span>
          <FiBookOpen className="my-5 h-12 w-12 text-accent" aria-hidden="true" />
          <p className="line-clamp-3 font-lora text-xl font-semibold leading-snug">{title}</p>
          <div className="mt-5 h-1 w-10 rounded-full bg-accent" />
        </div>
      )}
    </div>
  );
}

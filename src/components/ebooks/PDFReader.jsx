// @ts-check
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { FiChevronLeft, FiChevronRight, FiLoader, FiMaximize, FiMinus, FiPlus, FiRefreshCw } from 'react-icons/fi';
import { getDocument, GlobalWorkerOptions, TextLayer } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import './PDFReader.css';
import { formatEbookSize, safeAssetUrl } from '../../utils/ebooks';

GlobalWorkerOptions.workerSrc = workerUrl;

/** @typedef {import('pdfjs-dist').PDFDocumentProxy} PDFDocumentProxy */
/** @typedef {import('pdfjs-dist').PDFPageProxy} PDFPageProxy */
/** @typedef {import('pdfjs-dist').RenderTask} RenderTask */

const controlClass = 'inline-flex h-10 min-w-10 items-center justify-center rounded-lg border border-slate-200 bg-white px-2 text-slate-700 transition hover:bg-primary-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-500 disabled:cursor-not-allowed disabled:opacity-35';

const PAGE_GAP = 16;

/** Find the page at a scroll position without measuring every page in the DOM.
 * @param {number[]} offsets @param {number} y
 */
function pageAt(offsets, y) {
  let first = 1;
  let last = offsets.length - 1;
  while (first < last) {
    const middle = Math.floor((first + last) / 2);
    if (offsets[middle] <= y) first = middle + 1;
    else last = middle;
  }
  return first;
}

/** @typedef {'loading' | 'ready' | 'error'} PageStatus */
/** @param {{pdf: PDFDocumentProxy, pageNumber: number, title: string, width: number, top: number, height: number,
 *   active: boolean, onMeasure: (page: number, ratio: number) => void, onStatus: (status: PageStatus) => void}} props
 */
function PDFPage({ pdf, pageNumber, title, width, top, height, active, onMeasure, onStatus }) {
  const pageRef = useRef(/** @type {HTMLDivElement | null} */ (null));
  const [status, setStatus] = useState(/** @type {PageStatus} */ ('loading'));

  // Neighboring pages can finish out of order. Only report the active page.
  useEffect(() => {
    if (active) onStatus(status);
  }, [active, status, onStatus]);

  useEffect(() => {
    const host = pageRef.current;
    if (!host) return;
    let cancelled = false;
    /** @type {PDFPageProxy | undefined} */
    let page;
    /** @type {RenderTask | undefined} */
    let renderTask;
    /** @type {TextLayer | undefined} */
    let textLayer;
    /** @type {HTMLCanvasElement | undefined} */
    let canvas;
    setStatus('loading');

    const renderPage = async () => {
      try {
        page = await pdf.getPage(pageNumber);
        if (cancelled) { page.cleanup(); return; }
        const naturalViewport = page.getViewport({ scale: 1 });
        onMeasure(pageNumber, naturalViewport.height / naturalViewport.width);
        const viewport = page.getViewport({ scale: width / naturalViewport.width });
        // Bound canvas memory on mobile, high-DPI displays and unusually large PDF pages.
        const outputScale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(8_000_000 / (viewport.width * viewport.height)));
        canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.floor(viewport.width * outputScale));
        canvas.height = Math.max(1, Math.floor(viewport.height * outputScale));
        canvas.style.width = `${viewport.width}px`;
        canvas.style.height = `${viewport.height}px`;
        canvas.setAttribute('aria-label', `${title}, page ${pageNumber} of ${pdf.numPages}`);
        canvas.setAttribute('role', 'img');
        canvas.className = 'block';
        const textContainer = document.createElement('div');
        textContainer.className = 'textLayer';
        textContainer.setAttribute('aria-label', `Page ${pageNumber} text`);
        textContainer.style.setProperty('--total-scale-factor', String(viewport.scale * viewport.userUnit));
        host.replaceChildren(canvas, textContainer);
        renderTask = page.render({
          canvas,
          viewport,
          transform: outputScale === 1 ? undefined : [outputScale, 0, 0, outputScale, 0, 0],
        });
        await renderTask.promise;
        if (cancelled) return;
        setStatus('ready');
        textLayer = new TextLayer({ textContentSource: page.streamTextContent(), container: textContainer, viewport });
        // A missing text layer must not hide an otherwise readable scanned PDF page.
        await textLayer.render().catch(() => {});
      } catch (cause) {
        if (!cancelled && /** @type {{name?: string}} */ (cause)?.name !== 'RenderingCancelledException') {
          setStatus('error');
        }
      }
    };
    void renderPage();
    return () => {
      cancelled = true;
      textLayer?.cancel();
      renderTask?.cancel();
      const oldCanvas = canvas;
      const release = () => {
        page?.cleanup();
        if (oldCanvas) { oldCanvas.width = 0; oldCanvas.height = 0; }
      };
      if (renderTask) void renderTask.promise.then(release, release);
      else release();
      host.replaceChildren();
    };
  }, [pdf, pageNumber, width, title, onMeasure]);

  return <div ref={pageRef} className="absolute left-0 bg-white shadow-md" style={{ top, width, height }} />;
}

/** Keep a document handle and page dimensions, never the raw PDF bytes.
 * @param {{url: string, title: string, sizeBytes: number, revision?: number, onRefresh: () => void}} props
 */
export default function PDFReader({ url, title, sizeBytes, revision = 0, onRefresh }) {
  const containerRef = useRef(/** @type {HTMLDivElement | null} */ (null));
  const [pdf, setPdf] = useState(/** @type {PDFDocumentProxy | null} */ (null));
  const pageCount = pdf?.numPages || 0;
  const [view, setView] = useState({ first: 1, last: 1, pageNumber: 1 });
  const { first, last, pageNumber } = view;
  const position = useRef({ page: 1, offset: 0, scrollTop: 0 });
  const [ratios, setRatios] = useState(/** @type {Record<number, number>} */ ({}));
  const [zoom, setZoom] = useState(1);
  const [width, setWidth] = useState(760);
  const [loading, setLoading] = useState(true);
  const [height, setHeight] = useState(0);
  const [status, setStatus] = useState(/** @type {PageStatus} */ ('loading'));
  const [loadedBytes, setLoadedBytes] = useState(0);
  const [loadError, setError] = useState('');

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const measure = () => {
      setWidth(Math.max(240, container.clientWidth - 32));
      setHeight(container.clientHeight);
    };
    measure();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    observer?.observe(container);
    window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    setLoadedBytes(0);
    const source = safeAssetUrl(url);
    if (!source) {
      setError('This ebook does not have an available PDF.');
      setLoading(false);
      return;
    }

    const assetBase = `${import.meta.env.BASE_URL}pdfjs/`;
    const task = getDocument({
      url: source,
      withCredentials: false,
      disableRange: false,
      // Both flags are required to prevent PDF.js fetching the whole book in the background.
      disableAutoFetch: true,
      disableStream: true,
      rangeChunkSize: 256 * 1024,
      cMapUrl: `${assetBase}cmaps/`,
      cMapPacked: true,
      standardFontDataUrl: `${assetBase}standard_fonts/`,
      wasmUrl: `${assetBase}wasm/`,
      iccUrl: `${assetBase}iccs/`,
      enableXfa: false,
      maxImageSize: 32 * 1024 * 1024,
      canvasMaxAreaInBytes: 32 * 1024 * 1024,
    });
    task.onProgress = (/** @type {{loaded: number}} */ { loaded }) => {
      if (!cancelled) setLoadedBytes(Math.min(loaded, sizeBytes || loaded));
    };
    task.onPassword = () => {
      if (!cancelled) {
        setError('This PDF is password protected. Please contact NIT Care for an accessible copy.');
        setLoading(false);
      }
      void task.destroy().catch(() => {});
    };
    task.promise.then(document => {
      if (cancelled) return;
      setPdf(document);
      setLoading(false);
    }).catch(() => {
      if (!cancelled) {
        setError(current => current || 'We couldn’t load the PDF. Check your connection and try again.');
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
      // Aborts pending ranges and terminates the dedicated PDF worker.
      void task.destroy().catch(() => {});
    };
  }, [url, sizeBytes, revision]);

  const pageWidth = width * zoom;
  const measurePage = useCallback((/** @type {number} */ page, /** @type {number} */ ratio) => {
    setRatios(previous => {
      const known = previous[page] ?? previous[1];
      return known === ratio ? previous : { ...previous, [page]: ratio };
    });
  }, []);

  // Reserve the full scroll range using the cover's proportions until a page is visited.
  const offsets = useMemo(() => {
    const starts = [0];
    for (let page = 1; page <= pageCount; page++) {
      const ratio = ratios[page] ?? ratios[1] ?? 4 / 3;
      starts.push(starts[page - 1] + pageWidth * ratio + PAGE_GAP);
    }
    return starts;
  }, [pageCount, pageWidth, ratios]);

  const updateView = useCallback((restore = false) => {
    const container = containerRef.current;
    if (!container || !pageCount) return;
    const anchor = position.current;
    if (restore) {
      // Preserve the reading position on zoom, resize and mixed-size page measurements.
      anchor.page = Math.min(anchor.page, pageCount);
      const target = offsets[anchor.page - 1] + anchor.offset * pageWidth;
      // Avoid interrupting touch momentum when a nearby page finishes loading.
      if (Math.abs(container.scrollTop - target) > 0.5) container.scrollTop = target;
    } else {
      if (anchor.scrollTop === container.scrollTop) return;
      const top = Math.max(0, container.scrollTop);
      const leading = pageAt(offsets, top);
      const atEnd = top > 0 && top + height >= container.scrollHeight - 1;
      const midpoint = Math.min(height, offsets[leading] - offsets[leading - 1]) / 2;
      anchor.page = atEnd ? pageCount : pageAt(offsets, top + midpoint);
      anchor.offset = (top - offsets[anchor.page - 1]) / pageWidth;
    }
    anchor.scrollTop = container.scrollTop;

    // Keep a small buffer for smooth scrolling without rendering the entire ebook.
    const buffer = Math.min(height * 0.6, pageWidth);
    const first = pageAt(offsets, anchor.scrollTop - buffer);
    const last = pageAt(offsets, anchor.scrollTop + height + buffer);
    const pageNumber = anchor.page;
    setView(previous => previous.first === first && previous.last === last && previous.pageNumber === pageNumber
      ? previous : { first, last, pageNumber });
  }, [height, offsets, pageCount, pageWidth]);

  useLayoutEffect(() => { updateView(true); }, [updateView]);

  const goToPage = (/** @type {number} */ page) => {
    position.current = { page, offset: 0, scrollTop: 0 };
    updateView(true);
  };

  const busy = loading || (!loadError && status === 'loading');
  const error = loadError || (!loading && status === 'error' ? 'This page could not be displayed. Please retry or choose another page.' : '');
  return (
    <section
      aria-label={`PDF reader for ${title}`}
      tabIndex={0}
      onKeyDown={event => {
        if (event.target instanceof HTMLInputElement || event.target instanceof HTMLButtonElement) return;
        if (event.key === 'ArrowRight' && pageNumber < pageCount) { event.preventDefault(); goToPage(pageNumber + 1); }
        if (event.key === 'ArrowLeft' && pageNumber > 1) { event.preventDefault(); goToPage(pageNumber - 1); }
      }}
      className="ebook-pdf-reader overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-500"
    >
      <div className="flex flex-wrap items-center justify-center gap-3 border-b border-slate-200 px-3 py-3 sm:justify-between sm:px-5">
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Previous page" disabled={loading || pageNumber <= 1} onClick={() => goToPage(pageNumber - 1)} className={controlClass}><FiChevronLeft className="h-5 w-5" aria-hidden="true" /></button>
          <label htmlFor="ebook-page-number" className="sr-only">Page number</label>
          <input id="ebook-page-number" type="number" inputMode="numeric" min={1} max={pageCount || 1} value={pageNumber} disabled={loading} onChange={event => { const next = Number(event.target.value); if (Number.isInteger(next) && next >= 1 && next <= pageCount) goToPage(next); }} className="h-10 w-16 rounded-lg border border-slate-200 text-center text-sm outline-none focus:border-primary-500 disabled:opacity-40" />
          <span className="min-w-12 text-xs text-slate-500" aria-live="polite">of {pageCount || '—'}</span>
          <button type="button" aria-label="Next page" disabled={loading || pageNumber >= pageCount} onClick={() => goToPage(pageNumber + 1)} className={controlClass}><FiChevronRight className="h-5 w-5" aria-hidden="true" /></button>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Zoom out" disabled={loading || zoom <= 0.5} onClick={() => setZoom(current => Math.max(0.5, current - 0.25))} className={controlClass}><FiMinus aria-hidden="true" /></button>
          <span className="w-12 text-center text-xs text-slate-600" aria-live="polite">{Math.round(zoom * 100)}%</span>
          <button type="button" aria-label="Zoom in" disabled={loading || zoom >= 2.5} onClick={() => setZoom(current => Math.min(2.5, current + 0.25))} className={controlClass}><FiPlus aria-hidden="true" /></button>
          <button type="button" aria-label="Fit page width" disabled={loading} onClick={() => setZoom(1)} className={controlClass}><FiMaximize aria-hidden="true" /></button>
        </div>
      </div>
      {error && <div role="alert" className="border-b border-amber-200 bg-amber-50 p-5 text-center text-sm text-amber-900"><p>{error}</p><button type="button" onClick={onRefresh} className="mt-3 inline-flex items-center gap-2 rounded-lg border border-amber-300 bg-white px-4 py-2 font-semibold"><FiRefreshCw aria-hidden="true" />Retry PDF</button></div>}
      <div role="status" aria-live="polite" className="flex min-h-10 items-center justify-center gap-2 px-4 text-xs text-slate-500">
        {busy ? <><FiLoader className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />{loading ? 'Opening PDF…' : `Loading page ${pageNumber}…`}{loadedBytes > 0 && <span>({formatEbookSize(loadedBytes)} received)</span>}</> : !error ? `Page ${pageNumber} of ${pageCount}. Scroll to read.` : null}
      </div>
      <div ref={containerRef} tabIndex={0} role="group" aria-label="PDF pages" aria-busy={busy}
        onScroll={() => updateView()} className="max-h-[80vh] min-h-72 overflow-auto bg-slate-200/70 p-4 [overflow-anchor:none]">
        {pdf && (
          <div className="relative mx-auto" style={{ width: pageWidth, height: offsets[pageCount] - PAGE_GAP }}>
            {!loading && !loadError && Array.from({ length: last - first + 1 }, (_, index) => {
              const page = first + index;
              return <PDFPage key={page} pdf={pdf} pageNumber={page} title={title} width={pageWidth}
                top={offsets[page - 1]} height={offsets[page] - offsets[page - 1] - PAGE_GAP}
                active={page === pageNumber} onMeasure={measurePage} onStatus={setStatus} />;
            })}
          </div>
        )}
      </div>
    </section>
  );
}

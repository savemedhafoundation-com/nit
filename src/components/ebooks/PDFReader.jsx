// @ts-check
import { useEffect, useRef, useState } from 'react';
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

/** Only a document handle and one rendered page are retained; PDF bytes never enter React state.
 * @param {{url: string, title: string, sizeBytes: number, revision?: number, onRefresh: () => void}} props
 */
export default function PDFReader({ url, title, sizeBytes, revision = 0, onRefresh }) {
  const containerRef = useRef(/** @type {HTMLDivElement | null} */ (null));
  const pageRef = useRef(/** @type {HTMLDivElement | null} */ (null));
  const documentRef = useRef(/** @type {PDFDocumentProxy | null} */ (null));
  const [documentVersion, setDocumentVersion] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [pageCount, setPageCount] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [width, setWidth] = useState(760);
  const [loading, setLoading] = useState(true);
  const [rendering, setRendering] = useState(false);
  const [loadedBytes, setLoadedBytes] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const measure = () => setWidth(Math.max(240, container.clientWidth - 32));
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
    documentRef.current = null;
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
      documentRef.current = document;
      setPageCount(document.numPages);
      setPageNumber(current => Math.min(Math.max(1, current), document.numPages));
      setDocumentVersion(current => current + 1);
      setLoading(false);
    }).catch(() => {
      if (!cancelled) {
        setError(current => current || 'We couldn’t load the PDF. Check your connection and try again.');
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
      documentRef.current = null;
      // Aborts pending ranges and terminates the dedicated PDF worker.
      void task.destroy().catch(() => {});
    };
  }, [url, sizeBytes, revision]);

  useEffect(() => {
    const pdf = documentRef.current;
    const host = pageRef.current;
    if (!pdf || !host) return;
    let cancelled = false;
    /** @type {PDFPageProxy | undefined} */
    let page;
    /** @type {RenderTask | undefined} */
    let renderTask;
    /** @type {TextLayer | undefined} */
    let textLayer;
    /** @type {HTMLCanvasElement | undefined} */
    let canvas;
    setRendering(true);
    setError('');

    const renderPage = async () => {
      try {
        page = await pdf.getPage(pageNumber);
        if (cancelled) { page.cleanup(); return; }
        const naturalViewport = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: width / naturalViewport.width * zoom });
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
        host.style.width = `${viewport.width}px`;
        host.style.height = `${viewport.height}px`;
        host.replaceChildren(canvas, textContainer);
        renderTask = page.render({
          canvas,
          viewport,
          transform: outputScale === 1 ? undefined : [outputScale, 0, 0, outputScale, 0, 0],
        });
        await renderTask.promise;
        if (cancelled) return;
        textLayer = new TextLayer({ textContentSource: page.streamTextContent(), container: textContainer, viewport });
        // A missing text layer must not hide an otherwise readable scanned PDF page.
        await textLayer.render().catch(() => {});
      } catch (cause) {
        if (!cancelled && /** @type {{name?: string}} */ (cause)?.name !== 'RenderingCancelledException') {
          setError('This page could not be displayed. Please retry or choose another page.');
        }
      } finally {
        if (!cancelled) setRendering(false);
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
  }, [documentVersion, pageNumber, zoom, width, title, url, revision]);

  const busy = loading || rendering;
  return (
    <section
      aria-label={`PDF reader for ${title}`}
      tabIndex={0}
      onKeyDown={event => {
        if (event.target instanceof HTMLInputElement || event.target instanceof HTMLButtonElement) return;
        if (event.key === 'ArrowRight' && pageNumber < pageCount) { event.preventDefault(); setPageNumber(current => current + 1); }
        if (event.key === 'ArrowLeft' && pageNumber > 1) { event.preventDefault(); setPageNumber(current => current - 1); }
      }}
      className="ebook-pdf-reader overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-500"
    >
      <div className="flex flex-wrap items-center justify-center gap-3 border-b border-slate-200 px-3 py-3 sm:justify-between sm:px-5">
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Previous page" disabled={loading || pageNumber <= 1} onClick={() => setPageNumber(current => current - 1)} className={controlClass}><FiChevronLeft className="h-5 w-5" aria-hidden="true" /></button>
          <label htmlFor="ebook-page-number" className="sr-only">Page number</label>
          <input id="ebook-page-number" type="number" inputMode="numeric" min={1} max={pageCount || 1} value={pageNumber} disabled={loading} onChange={event => { const next = Number(event.target.value); if (Number.isInteger(next) && next >= 1 && next <= pageCount) setPageNumber(next); }} className="h-10 w-16 rounded-lg border border-slate-200 text-center text-sm outline-none focus:border-primary-500 disabled:opacity-40" />
          <span className="min-w-12 text-xs text-slate-500" aria-live="polite">of {pageCount || '—'}</span>
          <button type="button" aria-label="Next page" disabled={loading || pageNumber >= pageCount} onClick={() => setPageNumber(current => current + 1)} className={controlClass}><FiChevronRight className="h-5 w-5" aria-hidden="true" /></button>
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
        {busy ? <><FiLoader className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />{loading ? 'Opening PDF…' : `Loading page ${pageNumber}…`}{loadedBytes > 0 && <span>({formatEbookSize(loadedBytes)} received)</span>}</> : !error ? `Page ${pageNumber} of ${pageCount}. Use the arrow keys or page controls to continue.` : null}
      </div>
      <div ref={containerRef} className="max-h-[80vh] min-h-72 overflow-auto bg-slate-200/70 p-4" aria-busy={busy}>
        <div ref={pageRef} className={`relative mx-auto bg-white shadow-md ${loading ? 'invisible' : ''}`} />
      </div>
    </section>
  );
}

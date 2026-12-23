"use client";

import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import gsap from 'gsap';

export interface CardItem {
  imgUrl: string;
  alt?: string;
  linkUrl?: string;
}

interface SocialCardsProps {
  cards: CardItem[];
  renderImage?: (card: CardItem) => ReactNode;
  children?: (index: number) => ReactNode;
}

const FAN_POSITIONS = [
  { rot: -21, scale: 0.7756, x: -30, y: 7.3, zIndex: 1 },
  { rot: -14, scale: 0.8498, x: -22, y: 4.0, zIndex: 2 },
  { rot:  -7, scale: 0.9346, x: -11, y: 1.3, zIndex: 3 },
  { rot:   0, scale: 1,      x:   0, y: 0.0, zIndex: 10 },
  { rot:   7, scale: 0.9346, x:  11, y: 1.3, zIndex: 3 },
  { rot:  14, scale: 0.8498, x:  22, y: 4.0, zIndex: 2 },
  { rot:  21, scale: 0.7756, x:  30, y: 7.3, zIndex: 1 },
];

function getSlotConfig(count: number, slot: number) {
  if (count === FAN_POSITIONS.length) return FAN_POSITIONS[slot];
  const center = Math.floor(count / 2);
  // Spread each side independently so even collections still fill the fan.
  const distance = count === 2 ? (slot ? 0.46 : -0.46)
    : (slot - center) / Math.max(1, slot < center ? center : count - center - 1);
  return {
    rot: distance * 21,
    scale: 1 - 0.2244 * distance ** 2,
    x: distance * 30,
    y: distance ** 2 * 7.3,
    zIndex: 10 - Math.abs(slot - center),
  };
}

const wrap = (index: number, length: number) => (index + length) % length;
const arrowClasses = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-primary-800/15 bg-white/80 text-primary-700 shadow-sm backdrop-blur-md transition-colors hover:border-primary-500 hover:bg-primary-50 focus-visible:outline-primary-500';

export default function SocialCards({ cards, renderImage, children }: SocialCardsProps) {
  const container = useRef<HTMLDivElement>(null);
  const previous = useRef<Map<number, number>>(new Map());
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState(0);
  const [hovered, setHovered] = useState<number | null>(null);
  const total = cards.length;
  const current = selected < total ? selected : 0;
  const capacity = width < 320 ? 3 : width < 760 ? 5 : FAN_POSITIONS.length;
  const count = Math.min(capacity, total);
  const center = Math.floor(count / 2);
  const cardWidth = Math.min(280, width * (width < 440 ? 0.44 : width < 760 ? 0.32 : 0.218));
  const spread = count === 2 ? cardWidth * 0.85
    : Math.min(width * 0.375, (width - cardWidth * 1.08) / 2, cardWidth * 0.32 * (count - 1));
  const drop = cardWidth * 0.42 * Math.min(1, (count - 1) / 4);
  const visible = useMemo(() => {
    const slots = new Map<number, number>();
    for (let slot = 0; slot < count; slot++) slots.set(wrap(current + slot - center, total), slot);
    return slots;
  }, [current, total, count, center]);

  useLayoutEffect(() => {
    const element = container.current;
    if (!element) return;
    const resize = () => setWidth(element.clientWidth || window.innerWidth);
    resize();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resize);
    observer?.observe(element);
    window.addEventListener('resize', resize);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, [total]);

  useLayoutEffect(() => {
    if (!container.current || !width) return;
    const elements = Array.from(container.current.querySelectorAll<HTMLElement>('.fan-card'));
    const last = previous.current;
    const entering = last.size === 0;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const active = hovered === null ? undefined : visible.get(hovered);
    const cycling = !entering && last.get(current) !== center;

    elements.forEach((card, index) => {
      const slot = visible.get(index);
      const old = last.get(index);
      if (slot === undefined) {
        if (old === undefined || reduced) gsap.set(card, { autoAlpha: 0 });
        else gsap.to(card, { x: (old < center ? -1 : 1) * width * 0.55, scale: 0.5, autoAlpha: 0, zIndex: 0, duration: 0.4, ease: 'power2.in' });
        return;
      }

      const base = getSlotConfig(count, slot);
      const distance = active === undefined ? 0 : Math.abs(slot - active);
      const side = active === undefined ? 0 : Math.sign(slot - active);
      const push = 8 * (1 - Math.abs(base.x) / 30) * (1 + 0.2 * Math.max(0, 3 - distance));
      const raised = slot === active;
      const target = {
        x: (base.x + side * push) * spread / 30,
        y: base.y * drop / 7.3 - (raised ? cardWidth * 0.14 : 0),
        rotation: base.rot + side * 3 / (distance + 1),
        scale: base.scale * (raised ? 1.08 : 1),
        autoAlpha: 1,
      };
      gsap.set(card, { zIndex: raised ? 20 : base.zIndex });
      if (reduced) {
        gsap.set(card, target);
        return;
      }
      if (entering) {
        gsap.set(card, { x: 0, y: cardWidth * 0.68, rotation: 0, scale: 0.5, autoAlpha: 0 });
        gsap.to(card, { ...target, duration: 1.2, ease: 'elastic.out(1.05,.78)', delay: 0.2 + slot * 0.06 });
      } else if (old === undefined || (cycling && count > 2 && Math.abs(old - slot) === count - 1)) {
        const sign = slot < center ? -1 : 1;
        gsap.set(card, { x: sign * width * 0.55, y: target.y, rotation: sign * 30, scale: 0.5, autoAlpha: 0 });
        gsap.to(card, { ...target, duration: 0.6, ease: 'power2.out' });
      } else {
        gsap.to(card, { ...target, duration: 0.5, delay: distance * 0.02, ease: cycling ? 'power2.out' : 'elastic.out(1,.75)' });
      }
    });
    previous.current = visible;
    return () => { gsap.killTweensOf(elements); };
  }, [width, current, hovered, visible, count, center, cardWidth, spread, drop]);

  if (!total) return null;
  const select = (index: number) => {
    setHovered(null);
    setSelected(wrap(index, total));
  };

  return (
    <section aria-label="Ebook covers" aria-roledescription="carousel" className="relative isolate mx-auto w-full max-w-[80rem]"
      onKeyDown={event => {
        if (event.altKey || event.ctrlKey || event.metaKey || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
        event.preventDefault();
        const next = wrap(current + (event.key === 'ArrowRight' ? 1 : -1), total);
        select(next);
        if (container.current?.contains(event.target as Node)) {
          container.current.querySelectorAll<HTMLElement>('.fan-card')[next]?.focus({ preventScroll: true });
        }
      }}>
      <div ref={container} className="fan-layout relative flex w-full touch-pan-y touch-pinch-zoom justify-center"
        style={{ height: cardWidth * 1.46 + (count > 2 ? drop : 0) }}
        onMouseLeave={() => setHovered(null)}
        onTouchStart={event => {
          const point = event.touches[0];
          touch.current = event.touches.length === 1 ? { x: point.clientX, y: point.clientY } : null;
        }}
        onTouchEnd={event => {
          if (!touch.current) return;
          const point = event.changedTouches[0];
          const dx = point.clientX - touch.current.x;
          const dy = point.clientY - touch.current.y;
          touch.current = null;
          if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) select(current + (dx < 0 ? 1 : -1));
        }}>
        {cards.map((card, index) => {
          const shown = visible.has(index);
          const image = renderImage ? renderImage(card) : (
            <img src={card.imgUrl} alt={card.alt || `Card ${index + 1}`} loading="lazy" className="h-full w-full object-cover" />
          );
          const props = {
            className: 'fan-card absolute aspect-[4/5] overflow-hidden rounded-xl bg-white shadow-[0_12px_30px_-8px_rgba(18,43,30,0.32)] ring-1 ring-black/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-500',
            style: { width: cardWidth, top: cardWidth * 0.18, pointerEvents: shown ? 'auto' as const : 'none' as const },
            'aria-hidden': !shown,
            onPointerEnter: (event: React.PointerEvent) => { if (event.pointerType === 'mouse') setHovered(index); },
            onFocus: () => setHovered(index),
            onBlur: () => setHovered(null),
          };
          return card.linkUrl ? (
            <Link key={card.linkUrl} {...props} to={card.linkUrl} tabIndex={shown ? 0 : -1}
              aria-label={card.alt ? `Read ${card.alt}` : undefined}
              target={card.linkUrl.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer">
              {image}
            </Link>
          ) : <div key={index} {...props}>{image}</div>;
        })}
      </div>
      {total > 1 && (
        <div className="relative mt-6 flex items-center justify-center gap-3 sm:gap-5">
          <button type="button" className={arrowClasses} onClick={() => select(current - 1)} aria-label="Previous ebook">
            <ChevronLeft size={20} />
          </button>
          <div className="flex items-center justify-center">
            {cards.map((card, index) => (
              <button key={index} type="button" aria-label={`Show ${card.alt || index + 1}`} aria-current={index === current}
                onClick={() => select(index)} className="flex h-10 w-3.5 items-center justify-center rounded-full focus-visible:outline-primary-500 sm:w-5">
                <span className={`h-2 w-2 rounded-full motion-safe:transition-transform ${index === current ? 'scale-125 bg-primary-600' : 'bg-primary-900/20'}`} />
              </button>
            ))}
          </div>
          <button type="button" className={arrowClasses} onClick={() => select(current + 1)} aria-label="Next ebook">
            <ChevronRight size={20} />
          </button>
        </div>
      )}
      {children?.(current)}
    </section>
  );
}

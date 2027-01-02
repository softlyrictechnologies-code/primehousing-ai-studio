import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';

type RevealDirection = 'up' | 'fade' | 'left' | 'right' | 'scale';

/**
 * Shared IntersectionObserver pool keyed by (threshold, rootMargin) so
 * scroll-triggered reveals reuse observers cleanly instead of allocating one
 * observer per element.
 */
interface ObserverEntryRecord {
  onEnter: () => void;
}

const observerPool = new Map<
  string,
  { observer: IntersectionObserver; targets: Map<Element, ObserverEntryRecord> }
>();

function observeOnce(
  element: Element,
  onEnter: () => void,
  threshold = 0.16,
  rootMargin = '0px 0px -36px 0px'
): () => void {
  if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
    onEnter();
    return () => {};
  }

  const key = `${threshold}|${rootMargin}`;
  let bucket = observerPool.get(key);

  if (!bucket) {
    const targets = new Map<Element, ObserverEntryRecord>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.intersectionRatio >= threshold) {
            const record = targets.get(entry.target);
            observer.unobserve(entry.target);
            targets.delete(entry.target);
            record?.onEnter();
          }
        }
      },
      { threshold, rootMargin }
    );
    bucket = { observer, targets };
    observerPool.set(key, bucket);
  }

  bucket.targets.set(element, { onEnter });
  bucket.observer.observe(element);

  return () => {
    const current = observerPool.get(key);
    if (!current) return;
    current.observer.unobserve(element);
    current.targets.delete(element);
    if (current.targets.size === 0) {
      current.observer.disconnect();
      observerPool.delete(key);
    }
  };
}

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(media.matches);
    update();

    if (typeof media.addEventListener === 'function') {
      media.addEventListener('change', update);
      return () => media.removeEventListener('change', update);
    }
    media.addListener(update);
    return () => media.removeListener(update);
  }, []);

  return reduced;
}

export function useInViewOnce<T extends HTMLElement>(
  options?: {
    threshold?: number;
    rootMargin?: string;
    immediate?: boolean;
    disabled?: boolean;
  }
) {
  const threshold = options?.threshold ?? 0.16;
  const rootMargin = options?.rootMargin ?? '0px 0px -36px 0px';
  const immediate = Boolean(options?.immediate);
  const disabled = Boolean(options?.disabled);

  const reducedMotion = usePrefersReducedMotion();
  const ref = useRef<T | null>(null);
  const [isVisible, setIsVisible] = useState<boolean>(disabled || reducedMotion);
  const [ready, setReady] = useState<boolean>(false);

  useEffect(() => {
    if (disabled || reducedMotion) {
      setIsVisible(true);
      setReady(false);
      return;
    }

    if (immediate) {
      setReady(true);
      const raf = window.requestAnimationFrame(() => setIsVisible(true));
      return () => window.cancelAnimationFrame(raf);
    }

    const node = ref.current;
    if (!node) {
      setIsVisible(true);
      return;
    }

    // Fail-safe: ensure elements already above the fold or if IO is unavailable stay visible.
    if (typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    setReady(true);
    const cleanup = observeOnce(
      node,
      () => setIsVisible(true),
      threshold,
      rootMargin
    );

    return cleanup;
  }, [disabled, reducedMotion, immediate, threshold, rootMargin]);

  return { ref, isVisible, ready, reducedMotion };
}

export interface ScrollRevealProps {
  children: ReactNode;
  variant?: RevealDirection;
  duration?: number;
  delay?: number;
  threshold?: number;
  rootMargin?: string;
  immediate?: boolean;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

export function ScrollReveal({
  children,
  variant = 'up',
  duration = 600,
  delay = 0,
  threshold = 0.16,
  rootMargin = '0px 0px -36px 0px',
  immediate = false,
  disabled = false,
  className = '',
  style,
}: ScrollRevealProps) {
  const { ref, isVisible, ready } = useInViewOnce<HTMLDivElement>({
    threshold,
    rootMargin,
    immediate,
    disabled,
  });

  if (disabled) {
    return (
      <div className={className} style={style}>
        {children}
      </div>
    );
  }

  const clampedDuration = Math.min(Math.max(duration, 250), 700);
  const clampedDelay = Math.max(delay, 0);

  return (
    <div
      ref={ref}
      data-ph-ready={ready ? 'true' : undefined}
      data-ph-visible={isVisible ? 'true' : 'false'}
      className={`ph-reveal ph-reveal-${variant} ${className}`.trim()}
      style={{
        ...style,
        ['--ph-duration' as string]: `${clampedDuration}ms`,
        ['--ph-delay' as string]: `${clampedDelay}ms`,
      }}
    >
      {children}
    </div>
  );
}

export function FadeUp(props: Omit<ScrollRevealProps, 'variant'>) {
  return <ScrollReveal variant="up" {...props} />;
}

export function FadeIn(props: Omit<ScrollRevealProps, 'variant'>) {
  return <ScrollReveal variant="fade" {...props} />;
}

export function SlideLeft(props: Omit<ScrollRevealProps, 'variant'>) {
  return <ScrollReveal variant="left" {...props} />;
}

export function SlideRight(props: Omit<ScrollRevealProps, 'variant'>) {
  return <ScrollReveal variant="right" {...props} />;
}

interface StaggerContainerProps {
  children: ReactNode;
  className?: string;
}

/**
 * Semantic container for staggered reveal groups. Children control their own
 * delay via ScrollReveal props so rows/cards never wait for an entire grid.
 */
export function StaggerContainer({ children, className = '' }: StaggerContainerProps) {
  return <div className={className}>{children}</div>;
}

export interface AnimatedCounterProps {
  value: number;
  suffix?: string;
  prefix?: string;
  duration?: number;
  className?: string;
}

/**
 * Accessible count-up statistic that:
 * - Animates once when scrolled into view (ease-out cubic)
 * - Reserves fixed width using an invisible copy of the final value (zero CLS)
 * - Exposes only the final value to screen readers
 * - Displays final value immediately when prefers-reduced-motion is enabled
 */
export function AnimatedCounter({
  value,
  suffix = '',
  prefix = '',
  duration = 1000,
  className = '',
}: AnimatedCounterProps) {
  const { ref, isVisible, reducedMotion } = useInViewOnce<HTMLSpanElement>({
    threshold: 0.25,
    rootMargin: '0px 0px -20px 0px',
  });
  const [displayValue, setDisplayValue] = useState<number>(reducedMotion ? value : 0);
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    if (reducedMotion) {
      setDisplayValue(value);
      hasAnimatedRef.current = true;
      return;
    }

    if (!isVisible || hasAnimatedRef.current) return;
    hasAnimatedRef.current = true;

    const clampedDuration = Math.min(Math.max(duration, 600), 1400);
    const startTime = performance.now();
    let frameId = 0;

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / clampedDuration, 1);
      // Ease-out cubic for refined deceleration
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = Math.round(eased * value);
      setDisplayValue(next);
      if (progress < 1) {
        frameId = window.requestAnimationFrame(step);
      } else {
        setDisplayValue(value);
      }
    };

    frameId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frameId);
  }, [isVisible, reducedMotion, value, duration]);

  const finalText = `${prefix}${value}${suffix}`;
  const currentText = `${prefix}${displayValue}${suffix}`;

  return (
    <span ref={ref} className={`inline-grid grid-cols-1 grid-rows-1 tabular-nums ${className}`}>
      <span className="sr-only">{finalText}</span>
      <span aria-hidden="true" className="col-start-1 row-start-1 invisible select-none">
        {finalText}
      </span>
      <span aria-hidden="true" className="col-start-1 row-start-1">
        {currentText}
      </span>
    </span>
  );
}

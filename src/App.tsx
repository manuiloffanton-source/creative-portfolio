import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  OPTICAL_MODES,
  SITE_CONFIG,
  type NavItem,
  type OpticalModeId,
} from './config/site';
import type { ProjectCase } from './config/projects';
import { useWebGLSupport } from './hooks/useWebGLSupport';
import { useMediaQuery } from './hooks/useMediaQuery';
import { sceneBridge } from './scene/sceneState';
import { StaticOrbFallback } from './scene/StaticOrbFallback';
import { Header } from './components/Header';
import { MobileMenu } from './components/MobileMenu';
import { HeroOverlay } from './components/HeroOverlay';
import { SelectedWorks } from './components/SelectedWorks';
import { ProjectDetailDrawer } from './components/ProjectDetailDrawer';
import { LuxuryCursor } from './components/LuxuryCursor';

gsap.registerPlugin(ScrollTrigger);

const OrbSceneCanvas = lazy(() => import('./scene/OrbSceneCanvas'));

const CHAPTERS = [
  { id: '01', label: 'Introduction', progress: 0 },
  { id: '02', label: 'Approach', progress: 0.28 },
  { id: '03', label: 'Immersion', progress: 0.56 },
  { id: '04', label: 'Selected Works', progress: 1.0 },
] as const;

function getPhaseIndex(progress: number): number {
  if (progress < 0.22) return 0;
  if (progress < 0.48) return 1;
  if (progress < 0.72) return 2;
  return 3;
}

function getPhaseCaption(progress: number): string {
  const names = [
    '01 / INTRODUCTION',
    '02 / APPROACH',
    '03 / IMMERSION',
    '04 / REVEAL',
  ];
  return names[getPhaseIndex(progress)];
}

export function App() {
  const { webglSupported, prefersReducedMotion, isTouchDevice } =
    useWebGLSupport();
  const isMobile = useMediaQuery('(max-width: 899px)');

  const shellRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLElement>(null);
  const heroOverlayRef = useRef<HTMLDivElement>(null);
  const interludeRef = useRef<HTMLDivElement>(null);
  const irisOuterRef = useRef<HTMLDivElement>(null);
  const irisInnerRef = useRef<HTMLDivElement>(null);
  const phaseHudRef = useRef<HTMLDivElement>(null);
  const phaseTextRef = useRef<HTMLSpanElement>(null);
  const phaseBarRef = useRef<HTMLSpanElement>(null);
  const railFillRef = useRef<HTMLSpanElement>(null);
  const worksSectionRef = useRef<HTMLElement>(null);

  const [opticalMode, setOpticalMode] = useState<OpticalModeId>('pearl');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<ProjectCase | null>(
    null,
  );
  const [activeSection, setActiveSection] = useState<'home' | 'projects'>(
    'home',
  );
  const [activeChapter, setActiveChapter] = useState(0);
  const [canvasActive, setCanvasActive] = useState(true);
  const [sceneReady, setSceneReady] = useState(false);

  const triggerPulse = useCallback(() => {
    sceneBridge.pulseEnergy = 1.0;
    sceneBridge.pulsePhase = 0;
  }, []);

  const handleModeChange = useCallback(
    (mode: OpticalModeId) => {
      if (sceneBridge.mode !== mode) {
        sceneBridge.mode = mode;
        setOpticalMode(mode);
      }
      triggerPulse();
    },
    [triggerPulse],
  );

  const handleCycleMode = useCallback(
    (dir: 1 | -1) => {
      const idx = OPTICAL_MODES.findIndex((m) => m.id === sceneBridge.mode);
      const nextIdx =
        (idx + dir + OPTICAL_MODES.length) % OPTICAL_MODES.length;
      handleModeChange(OPTICAL_MODES[nextIdx].id);
    },
    [handleModeChange],
  );

  // Keyboard shortcuts: 1 / 2 / 3 & ArrowLeft / ArrowRight morph between the 3 spheres
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey
      ) {
        return;
      }
      if (e.key === '1') handleModeChange('pearl');
      else if (e.key === '2') handleModeChange('chrome');
      else if (e.key === '3') handleModeChange('prism');
      else if (e.key === 'ArrowRight' && sceneBridge.progress < 0.25) {
        handleCycleMode(1);
      } else if (e.key === 'ArrowLeft' && sceneBridge.progress < 0.25) {
        handleCycleMode(-1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleModeChange, handleCycleMode]);

  // Lightweight RAF FPS & frame-pacing stability sampler for factual QA
  useEffect(() => {
    let frames = 0;
    let lastStamp = performance.now();
    let prevFrame = lastStamp;
    let maxFrameMs = 0;
    let minFps = 999;
    let settledWindows = 0;
    let rafId = 0;

    const tick = (now: number) => {
      const dt = now - prevFrame;
      prevFrame = now;
      frames += 1;

      // Ignore the initial mount spike window (first 1s), then track real runtime pacing
      if (settledWindows >= 1 && dt < 250 && dt > maxFrameMs) {
        maxFrameMs = dt;
      }

      const elapsed = now - lastStamp;
      if (elapsed >= 1000) {
        const fps = Math.round((frames * 1000) / elapsed);
        if (settledWindows >= 1) {
          minFps = Math.min(minFps, fps);
        }
        settledWindows += 1;
        if (shellRef.current) {
          shellRef.current.dataset.measuredFps = String(fps);
          if (minFps < 999) {
            shellRef.current.dataset.minFps = String(minFps);
            shellRef.current.dataset.maxFrameMs = maxFrameMs.toFixed(1);
          }
        }
        frames = 0;
        lastStamp = now;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // 4-Act Cinematic Scroll Choreography (GSAP ScrollTrigger — native scroll preserved)
  useEffect(() => {
    const stageEl = stageRef.current;
    const worksEl = worksSectionRef.current;
    if (!stageEl || !worksEl) return;

    if (prefersReducedMotion) {
      sceneBridge.progress = 0;
      worksEl.style.clipPath = 'none';
      worksEl.style.pointerEvents = 'auto';
      return;
    }

    const heroEl = heroOverlayRef.current;
    const heroLeft = heroEl?.querySelector<HTMLElement>('[data-hero-left]');
    const heroRight = heroEl?.querySelector<HTMLElement>('[data-hero-right]');
    const heroBottom = heroEl?.querySelector<HTMLElement>('[data-hero-bottom]');
    const interludeEl = interludeRef.current;
    const irisOuter = irisOuterRef.current;
    const irisInner = irisInnerRef.current;
    const hudEl = phaseHudRef.current;
    const phaseTextEl = phaseTextRef.current;
    const phaseBarEl = phaseBarRef.current;
    const railFillEl = railFillRef.current;

    let lastActiveSection: 'home' | 'projects' = 'home';
    let lastChapter = 0;
    let lastCanvasActive = true;

    const applyProgress = (p: number) => {
      sceneBridge.progress = p;

      // 1. Act 01 -> Act 02: Hero Typography Split & Departure (5%..35%)
      const heroFade = Math.max(0, Math.min(1, (p - 0.05) / 0.30));
      const heroOpacity = 1 - heroFade;

      if (heroEl) {
        heroEl.style.opacity = String(heroOpacity);
        heroEl.style.pointerEvents = heroOpacity > 0.15 ? 'auto' : 'none';
      }
      if (heroLeft) {
        heroLeft.style.transform = `translate3d(${(-heroFade * 54).toFixed(1)}px, ${(-heroFade * 22).toFixed(1)}px, 0)`;
      }
      if (heroRight) {
        heroRight.style.transform = `translate3d(${(heroFade * 54).toFixed(1)}px, ${(-heroFade * 14).toFixed(1)}px, 0)`;
      }
      if (heroBottom) {
        heroBottom.style.transform = `translate3d(0, ${(heroFade * 28).toFixed(1)}px, 0)`;
      }

      // 2. Act 03: Kinetic Editorial Interlude gliding over full-bleed liquid orb (44%..74%)
      if (interludeEl) {
        const interIn = Math.max(0, Math.min(1, (p - 0.43) / 0.12));
        const interOut = 1 - Math.max(0, Math.min(1, (p - 0.63) / 0.10));
        const interOpacity = interIn * interOut;
        const interScale = 0.94 + Math.max(0, Math.min(1, (p - 0.43) / 0.30)) * 0.12;
        interludeEl.style.opacity = String(interOpacity);
        interludeEl.style.transform = `translate3d(-50%, -50%, 0) scale(${interScale.toFixed(3)})`;
      }

      // 3. Telemetry & Right-Edge Architectural Rail
      if (hudEl && phaseTextEl && phaseBarEl) {
        const hudIn = Math.max(0, Math.min(1, (p - 0.12) / 0.12));
        const hudOut = 1 - Math.max(0, Math.min(1, (p - 0.84) / 0.10));
        hudEl.style.opacity = String(hudIn * hudOut);
        phaseTextEl.textContent = getPhaseCaption(p);
        phaseBarEl.style.transform = `scaleX(${Math.max(0.04, p).toFixed(3)})`;
      }
      if (railFillEl) {
        railFillEl.style.transform = `scaleY(${Math.max(0.02, p).toFixed(3)})`;
      }

      // 4. Act 04: Dual-Ring Precision Optical Aperture Reveal (68%..98%)
      const revealT = Math.max(0, Math.min(1, (p - 0.68) / 0.30));
      const easedReveal =
        revealT < 0.5
          ? 2 * revealT * revealT
          : 1 - Math.pow(-2 * revealT + 2, 2) / 2;

      if (p >= 0.985) {
        worksEl.style.clipPath = 'none';
        worksEl.style.pointerEvents = 'auto';
      } else if (revealT <= 0.001) {
        worksEl.style.clipPath = 'circle(0% at 50% 50%)';
        worksEl.style.pointerEvents = 'none';
      } else {
        const radiusPct = easedReveal * 122;
        worksEl.style.clipPath = `circle(${radiusPct.toFixed(2)}% at 50% 50%)`;
        worksEl.style.pointerEvents = revealT > 0.65 ? 'auto' : 'none';
      }

      if (irisOuter && irisInner) {
        if (revealT > 0.01 && revealT < 0.96) {
          const ringOpacity = Math.sin(revealT * Math.PI) * 0.78;
          const outerScale = easedReveal * 2.52;
          const innerScale = easedReveal * 2.34;
          irisOuter.style.opacity = String(ringOpacity);
          irisOuter.style.transform = `translate3d(-50%, -50%, 0) scale(${outerScale.toFixed(3)})`;
          irisInner.style.opacity = String(ringOpacity * 0.62);
          irisInner.style.transform = `translate3d(-50%, -50%, 0) scale(${innerScale.toFixed(3)})`;
        } else {
          irisOuter.style.opacity = '0';
          irisInner.style.opacity = '0';
        }
      }

      // 5. Sync Header Nav, Chapter Rail & Off-Screen WebGL Pause
      const nextSection = p > 0.78 ? 'projects' : 'home';
      if (nextSection !== lastActiveSection) {
        lastActiveSection = nextSection;
        setActiveSection(nextSection);
      }

      const nextChapter = getPhaseIndex(p);
      if (nextChapter !== lastChapter) {
        lastChapter = nextChapter;
        setActiveChapter(nextChapter);
      }

      const shouldRenderCanvas = p < 0.992;
      if (shouldRenderCanvas !== lastCanvasActive) {
        lastCanvasActive = shouldRenderCanvas;
        setCanvasActive(shouldRenderCanvas);
      }
    };

    applyProgress(0);

    const trigger = ScrollTrigger.create({
      trigger: stageEl,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      invalidateOnRefresh: true,
      onUpdate: (self) => applyProgress(self.progress),
    });

    const io = new IntersectionObserver(
      (entries) => {
        const isIntersecting = entries[0]?.isIntersecting ?? true;
        if (!isIntersecting && sceneBridge.progress >= 0.98) {
          lastCanvasActive = false;
          setCanvasActive(false);
        } else if (isIntersecting && sceneBridge.progress < 0.99) {
          lastCanvasActive = true;
          setCanvasActive(true);
        }
      },
      { threshold: 0 },
    );
    io.observe(stageEl);

    return () => {
      trigger.kill();
      io.disconnect();
    };
  }, [prefersReducedMotion]);

  const scrollToProgress = useCallback(
    (progress: number) => {
      const behavior: ScrollBehavior = prefersReducedMotion ? 'auto' : 'smooth';
      const stageEl = stageRef.current;
      if (!stageEl || prefersReducedMotion) {
        window.scrollTo({
          top: progress >= 0.9 ? (worksSectionRef.current?.offsetTop ?? 0) : 0,
          behavior,
        });
        return;
      }
      const travel = Math.max(0, stageEl.offsetHeight - window.innerHeight);
      const y = stageEl.offsetTop + travel * progress;
      window.scrollTo({ top: Math.round(y), behavior });
    },
    [prefersReducedMotion],
  );

  const scrollToTarget = useCallback(
    (target: 'home' | 'projects' | 'contact') => {
      const behavior: ScrollBehavior = prefersReducedMotion ? 'auto' : 'smooth';
      if (target === 'home') {
        window.scrollTo({ top: 0, behavior });
        return;
      }
      if (target === 'projects') {
        scrollToProgress(1.0);
        return;
      }
      if (target === 'contact') {
        document.getElementById('contact')?.scrollIntoView({ behavior });
      }
    },
    [prefersReducedMotion, scrollToProgress],
  );

  const handleNavigate = useCallback(
    (item: NavItem) => {
      if (item.id === 'home') scrollToTarget('home');
      else if (item.id === 'projects') scrollToTarget('projects');
      else scrollToTarget('contact');
    },
    [scrollToTarget],
  );

  return (
    <div
      id="home"
      ref={shellRef}
      className="app-shell"
      data-optical-mode={opticalMode}
      data-canvas-active={canvasActive ? 'true' : 'false'}
    >
      <LuxuryCursor
        disabled={prefersReducedMotion || isTouchDevice || isMobile}
      />

      <Header
        activeSection={activeSection}
        mobileMenuOpen={mobileMenuOpen}
        onToggleMobileMenu={() => setMobileMenuOpen((v) => !v)}
        onNavigate={handleNavigate}
      />

      <MobileMenu
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        onNavigate={handleNavigate}
      />

      {/* Interactive Right-Edge Chapter Stepper Rail */}
      {!prefersReducedMotion && (
        <aside className="chapter-rail" aria-label="Навигация по фазам сцены">
          <span className="chapter-rail__track" aria-hidden="true">
            <span ref={railFillRef} className="chapter-rail__fill" />
          </span>
          <div className="chapter-rail__dots">
            {CHAPTERS.map((chapter, idx) => (
              <button
                key={chapter.id}
                type="button"
                className={`chapter-rail__btn ${
                  activeChapter === idx ? 'is-active' : ''
                }`}
                onClick={() => scrollToProgress(chapter.progress)}
                aria-label={`${chapter.id} — ${chapter.label}`}
                title={`${chapter.id} — ${chapter.label}`}
              >
                <span className="chapter-rail__tick" aria-hidden="true" />
                <span className="chapter-rail__code">{chapter.id}</span>
              </button>
            ))}
          </div>
        </aside>
      )}

      <main>
        {/* 4-Act Scroll-Driven Optical Stage */}
        <section
          ref={stageRef}
          className={`experience-stage ${
            prefersReducedMotion ? 'is-reduced-motion' : ''
          }`}
          aria-label="Интерактивная сцена Iridescent Orb Edition II"
        >
          <div className="stage-sticky">
            <div className={`stage-webgl ${sceneReady ? 'is-ready' : ''}`}>
              {webglSupported ? (
                <Suspense fallback={<StaticOrbFallback />}>
                  <OrbSceneCanvas
                    isMobile={isMobile}
                    reducedMotion={prefersReducedMotion}
                    active={canvasActive}
                    onReady={() => setSceneReady(true)}
                  />
                </Suspense>
              ) : (
                <StaticOrbFallback />
              )}
            </div>

            {/* Act 03 — Kinetic Typographic Interlude over full-bleed liquid pearl */}
            {!prefersReducedMotion && (
              <div
                ref={interludeRef}
                className="immersion-interlude"
                aria-hidden="true"
              >
                <span className="immersion-interlude__eyebrow">
                  SIGNATURE EXPERIENCE
                </span>
                <div className="immersion-interlude__lines">
                  {SITE_CONFIG.hero.immersionStatement.map((line) => (
                    <span key={line} className="immersion-interlude__line">
                      {line}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Act 04 — Dual-Ring Optical Iris Aperture */}
            {!prefersReducedMotion && (
              <>
                <div
                  ref={irisOuterRef}
                  className="optical-iris-ring optical-iris-ring--outer"
                  aria-hidden="true"
                />
                <div
                  ref={irisInnerRef}
                  className="optical-iris-ring optical-iris-ring--inner"
                  aria-hidden="true"
                />
              </>
            )}

            {/* Scroll Telemetry HUD */}
            {!prefersReducedMotion && (
              <div ref={phaseHudRef} className="phase-hud" aria-hidden="true">
                <span ref={phaseTextRef} className="phase-hud__label">
                  01 / INTRODUCTION
                </span>
                <span className="phase-hud__track">
                  <span ref={phaseBarRef} className="phase-hud__fill" />
                </span>
              </div>
            )}

            <HeroOverlay
              ref={heroOverlayRef}
              opticalMode={opticalMode}
              onChangeMode={handleModeChange}
              onCycleMode={handleCycleMode}
              onTriggerPulse={triggerPulse}
              onScrollToWorks={() => scrollToTarget('projects')}
            />
          </div>
        </section>

        {/* Selected Works + Craft Architecture */}
        <section
          id="projects"
          ref={worksSectionRef}
          className={`selected-works ${
            prefersReducedMotion ? 'is-reduced-motion' : ''
          }`}
          aria-label="Избранные проекты"
        >
          <SelectedWorks onOpenDetail={setSelectedProject} />
        </section>
      </main>

      <ProjectDetailDrawer
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />

      <span className="sr-only">{SITE_CONFIG.footer.motto}</span>
    </div>
  );
}

export default App;

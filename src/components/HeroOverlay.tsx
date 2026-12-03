import { forwardRef, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  OPTICAL_MODES,
  SITE_CONFIG,
  type OpticalModeId,
} from '../config/site';
import { sceneBridge } from '../scene/sceneState';
import { Magnetic } from './Magnetic';

interface HeroOverlayProps {
  opticalMode: OpticalModeId;
  onChangeMode: (mode: OpticalModeId) => void;
  onCycleMode: (dir: 1 | -1) => void;
  onTriggerPulse: () => void;
  onScrollToWorks: () => void;
}

export const HeroOverlay = forwardRef<HTMLDivElement, HeroOverlayProps>(
  function HeroOverlay(
    {
      opticalMode,
      onChangeMode,
      onCycleMode,
      onTriggerPulse,
      onScrollToWorks,
    },
    ref,
  ) {
    const activeMeta =
      OPTICAL_MODES.find((m) => m.id === opticalMode) ?? OPTICAL_MODES[0];

    // Deliberate press-and-drag inspection only (zero passive mouse-hover movement!)
    const dragRef = useRef({
      down: false,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      moved: false,
    });

    const handleOrbPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      e.currentTarget.setPointerCapture(e.pointerId);
      dragRef.current = {
        down: true,
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        moved: false,
      };
    };

    const handleOrbPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      if (!dragRef.current.down) return;
      const dx = e.clientX - dragRef.current.lastX;
      const dy = e.clientY - dragRef.current.lastY;
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;

      if (
        Math.hypot(
          e.clientX - dragRef.current.startX,
          e.clientY - dragRef.current.startY,
        ) > 6
      ) {
        dragRef.current.moved = true;
      }

      // Feed smooth weighted angular velocity to 3D sculpture
      sceneBridge.dragVelX = Math.max(-2.4, Math.min(2.4, dx * 0.085));
      sceneBridge.dragVelY = Math.max(-1.8, Math.min(1.8, dy * 0.065));
    };

    const handleOrbPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
      if (!dragRef.current.down) return;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      const wasClick = !dragRef.current.moved;
      dragRef.current.down = false;

      // Quick click/tap on the sculpture morphs to the next 3D sphere with optical pulse
      if (wasClick) {
        onCycleMode(1);
      }
    };

    return (
      <div ref={ref} className="hero-overlay">
        {/* Main asymmetric middle band */}
        <div className="hero-grid">
          {/* Left editorial display lockup + 3-sphere sculpture deck */}
          <div className="hero-title-block" data-hero-left>
            <h1 className="hero-heading">
              <span className="hero-heading__mask">
                <span className="hero-heading__italic hero-reveal hero-reveal--1">
                  {SITE_CONFIG.hero.titleItalic}
                </span>
              </span>
              <span className="hero-heading__mask">
                <span className="hero-heading__display hero-reveal hero-reveal--2">
                  {SITE_CONFIG.hero.titleDisplay}
                </span>
              </span>
            </h1>

            <span
              className="hero-title-block__rule hero-rule-draw"
              aria-hidden="true"
            />

            {/* Interactive 3-Sculpture Switcher + Optical Pulse Control */}
            <div
              className="optical-switcher hero-reveal hero-reveal--3"
              role="group"
              aria-label="Выбор трёхмерной сферы"
            >
              <div className="optical-switcher__row">
                {OPTICAL_MODES.map((opt) => {
                  const isSelected = opt.id === opticalMode;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      className={`optical-pill ${isSelected ? 'is-active' : ''}`}
                      aria-pressed={isSelected}
                      data-cursor-label={opt.label}
                      onClick={() => onChangeMode(opt.id)}
                    >
                      <span className="optical-pill__idx">{opt.index}</span>
                      <span className="optical-pill__name">{opt.label}</span>
                      {isSelected && (
                        <motion.span
                          layoutId="optical-mode-bar"
                          className="optical-pill__bar"
                          transition={{
                            duration: 0.34,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                        />
                      )}
                    </button>
                  );
                })}

                <div className="optical-switcher__controls">
                  <button
                    type="button"
                    className="optical-icon-btn"
                    aria-label="Предыдущая сфера"
                    title="Предыдущая сфера (←)"
                    onClick={() => onCycleMode(-1)}
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    className="optical-icon-btn"
                    aria-label="Следующая сфера"
                    title="Следующая сфера (→)"
                    onClick={() => onCycleMode(1)}
                  >
                    →
                  </button>
                  <button
                    type="button"
                    className="optical-pulse-btn"
                    aria-label="Запустить оптический импульс"
                    data-cursor-label="PULSE"
                    onClick={onTriggerPulse}
                  >
                    <span className="optical-pulse-btn__dot" aria-hidden="true" />
                    <span>PULSE</span>
                  </button>
                </div>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeMeta.id}
                  className="optical-switcher__meta"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                >
                  <span className="optical-switcher__spec">
                    {activeMeta.spec}
                  </span>
                  <p className="optical-switcher__caption">
                    {activeMeta.caption}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Center deliberate drag-to-rotate / click-to-morph interactive zone */}
          <div className="hero-orb-spacer">
            <div
              className="orb-interact-pad"
              role="button"
              tabIndex={0}
              aria-label="Перетащите, чтобы вращать сферу, или нажмите для смены формы"
              data-cursor-label="DRAG"
              onPointerDown={handleOrbPointerDown}
              onPointerMove={handleOrbPointerMove}
              onPointerUp={handleOrbPointerUp}
              onPointerCancel={handleOrbPointerUp}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onCycleMode(1);
                }
              }}
            />
          </div>

          {/* Right concise Russian editorial statement + whisper interaction cue */}
          <div
            className="hero-statement hero-reveal hero-reveal--3"
            data-hero-right
          >
            <span className="hero-statement__rule" aria-hidden="true" />
            <p className="hero-statement__text">{SITE_CONFIG.hero.statement}</p>
            <span className="hero-statement__hint">
              DRAG ORB · CLICK TO MORPH · 1–3
            </span>
          </div>
        </div>

        {/* Bottom editorial bar */}
        <div
          className="hero-footer hero-reveal hero-reveal--4"
          data-hero-bottom
        >
          <div className="hero-footer__availability">
            <span className="hero-footer__role">
              {SITE_CONFIG.availability.roleCaption}
            </span>
            <span className="hero-footer__status">
              {SITE_CONFIG.availability.statusLabel}
            </span>
          </div>

          <span className="hero-footer__line" aria-hidden="true" />

          <div className="hero-footer__links">
            {SITE_CONFIG.socials.map((social) =>
              social.url ? (
                <a
                  key={social.id}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="social-link"
                  data-cursor-label="OPEN"
                >
                  <span>{social.label}</span>
                  <span className="social-link__arrow" aria-hidden="true">
                    ↗
                  </span>
                </a>
              ) : (
                <a
                  key={social.id}
                  href="#contact"
                  className="social-link is-unconfigured"
                  title="Укажите ваш профиль в src/config/site.ts"
                >
                  <span>{social.label}</span>
                  <span className="social-link__arrow" aria-hidden="true">
                    ↗
                  </span>
                </a>
              ),
            )}
          </div>

          <span className="hero-footer__divider" aria-hidden="true" />

          <Magnetic strength={0.2}>
            <button
              type="button"
              className="scroll-cue"
              onClick={onScrollToWorks}
              data-cursor-label="SCROLL"
              aria-label="Перейти к избранным проектам"
            >
              <span className="scroll-cue__icon" aria-hidden="true">
                ↓
              </span>
              <span className="scroll-cue__label">
                {SITE_CONFIG.hero.scrollSubLabel}
              </span>
            </button>
          </Magnetic>
        </div>
      </div>
    );
  },
);

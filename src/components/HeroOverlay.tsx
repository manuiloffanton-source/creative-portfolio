import { forwardRef } from 'react';
import { motion } from 'motion/react';
import {
  OPTICAL_MODES,
  SITE_CONFIG,
  type OpticalModeId,
} from '../config/site';
import { Magnetic } from './Magnetic';

interface HeroOverlayProps {
  opticalMode: OpticalModeId;
  onChangeMode: (mode: OpticalModeId) => void;
  onScrollToWorks: () => void;
}

export const HeroOverlay = forwardRef<HTMLDivElement, HeroOverlayProps>(
  function HeroOverlay({ opticalMode, onChangeMode, onScrollToWorks }, ref) {
    const activeMeta =
      OPTICAL_MODES.find((m) => m.id === opticalMode) ?? OPTICAL_MODES[0];

    return (
      <div ref={ref} className="hero-overlay">
        {/* Main asymmetric middle band */}
        <div className="hero-grid">
          {/* Left editorial display lockup + live optical shader switcher */}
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

            {/* Real-time GLSL Optical Material Switcher */}
            <div
              className="optical-switcher hero-reveal hero-reveal--3"
              role="group"
              aria-label="Переключатель оптического материала сферы"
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
              </div>
              <p className="optical-switcher__caption">{activeMeta.caption}</p>
            </div>
          </div>

          {/* Center open frame showcasing the sovereign 3-layer optical orb */}
          <div className="hero-orb-spacer" aria-hidden="true" />

          {/* Right concise Russian editorial statement */}
          <div
            className="hero-statement hero-reveal hero-reveal--3"
            data-hero-right
          >
            <span className="hero-statement__rule" aria-hidden="true" />
            <p className="hero-statement__text">{SITE_CONFIG.hero.statement}</p>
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

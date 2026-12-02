import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { ProjectCase } from '../config/projects';
import { Magnetic } from './Magnetic';

type PreviewMode = 'split' | 'desktop' | 'mobile' | 'live';

interface ProjectShowcaseProps {
  project: ProjectCase;
  onOpenDetail: (project: ProjectCase) => void;
}

export function ProjectShowcase({
  project,
  onOpenDetail,
}: ProjectShowcaseProps) {
  const [mode, setMode] = useState<PreviewMode>('split');
  const [liveLoaded, setLiveLoaded] = useState(false);

  const modes: { id: PreviewMode; label: string }[] = [
    { id: 'split', label: 'Split' },
    { id: 'desktop', label: 'Desktop' },
    { id: 'mobile', label: 'Mobile' },
    { id: 'live', label: 'Live Site' },
  ];

  const specLabel =
    mode === 'live'
      ? 'INTERACTIVE LIVE EMBED'
      : mode === 'mobile'
        ? `MOBILE · ${project.previews.mobile.resolution}`
        : mode === 'desktop'
          ? `DESKTOP · ${project.previews.desktop.resolution}`
          : 'DESKTOP + MOBILE';

  return (
    <article
      className="project-case"
      aria-labelledby={`project-title-${project.id}`}
    >
      {/* Left Metadata & Magnetic Actions */}
      <div className="project-case__info">
        <div className="project-case__top-meta">
          <span className="project-case__index">{project.index}</span>
          <span className="project-case__year">{project.year}</span>
        </div>

        <div className="project-case__titles">
          <p className="project-case__category">{project.category}</p>
          <h3 id={`project-title-${project.id}`} className="project-case__title">
            <span>{project.title}</span>
            {project.edition && (
              <span className="project-case__edition"> — {project.edition}</span>
            )}
          </h3>
        </div>

        <p className="project-case__summary">{project.summary}</p>

        <div className="project-case__stack" aria-label="Ключевые направления">
          {project.caseDetails.stack.map((item) => (
            <span key={item} className="project-case__tag">
              {item}
            </span>
          ))}
        </div>

        <div className="project-case__actions">
          <Magnetic strength={0.18}>
            <a
              href={project.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="action-btn action-btn--primary"
              data-cursor-label="VISIT"
            >
              <span>Открыть сайт</span>
              <span className="action-btn__icon" aria-hidden="true">
                ↗
              </span>
            </a>
          </Magnetic>
          <Magnetic strength={0.18}>
            <button
              type="button"
              className="action-btn action-btn--secondary"
              onClick={() => onOpenDetail(project)}
              data-cursor-label="CASE"
            >
              <span>Подробный кейс</span>
              <span className="action-btn__icon" aria-hidden="true">
                +
              </span>
            </button>
          </Magnetic>
        </div>
      </div>

      {/* Right Interactive Preview & Live Embed Stage */}
      <div className="project-case__visuals">
        <div className="preview-toolbar">
          <div
            className="preview-toolbar__tabs"
            role="tablist"
            aria-label="Режим превью"
          >
            {modes.map((tab) => {
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`preview-tab ${active ? 'is-active' : ''}`}
                  onClick={() => {
                    if (tab.id === 'live') setLiveLoaded(false);
                    setMode(tab.id);
                  }}
                >
                  <span>{tab.label}</span>
                  {active && (
                    <motion.span
                      layoutId={`preview-underline-${project.id}`}
                      className="preview-tab__indicator"
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    />
                  )}
                </button>
              );
            })}
          </div>
          <span className="preview-toolbar__spec">{specLabel}</span>
        </div>

        <div className={`preview-stage preview-stage--${mode}`}>
          <span className="preview-stage__corner preview-stage__corner--tl" aria-hidden="true" />
          <span className="preview-stage__corner preview-stage__corner--tr" aria-hidden="true" />
          <span className="preview-stage__corner preview-stage__corner--bl" aria-hidden="true" />
          <span className="preview-stage__corner preview-stage__corner--br" aria-hidden="true" />

          <AnimatePresence mode="wait">
            {mode === 'split' && (
              <motion.div
                key="split"
                className="preview-split"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              >
                <button
                  type="button"
                  className="device-frame device-frame--interactive device-frame--desktop"
                  onClick={() => onOpenDetail(project)}
                  data-cursor-label="CASE"
                  aria-label="Открыть подробный кейс NOIR COFFEE"
                >
                  <div className="device-frame__bar">
                    <span>DESKTOP</span>
                    <span>{project.previews.desktop.resolution}</span>
                  </div>
                  <div className="device-frame__viewport">
                    <img
                      src={project.previews.desktop.src}
                      alt={project.previews.desktop.alt}
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                </button>

                <button
                  type="button"
                  className="device-frame device-frame--interactive device-frame--mobile-inset"
                  onClick={() => setMode('mobile')}
                  data-cursor-label="ZOOM"
                  aria-label="Переключить на мобильное превью"
                >
                  <div className="device-frame__bar">
                    <span>MOBILE</span>
                    <span>{project.previews.mobile.resolution}</span>
                  </div>
                  <div className="device-frame__viewport">
                    <img
                      src={project.previews.mobile.src}
                      alt={project.previews.mobile.alt}
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                </button>
              </motion.div>
            )}

            {mode === 'desktop' && (
              <motion.button
                key="desktop"
                type="button"
                className="device-frame device-frame--interactive device-frame--desktop-solo"
                onClick={() => onOpenDetail(project)}
                data-cursor-label="CASE"
                aria-label="Открыть подробный кейс NOIR COFFEE"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="device-frame__bar">
                  <span>DESKTOP VIEWPORT</span>
                  <span>{project.previews.desktop.resolution}</span>
                </div>
                <div className="device-frame__viewport">
                  <img
                    src={project.previews.desktop.src}
                    alt={project.previews.desktop.alt}
                    loading="lazy"
                    decoding="async"
                  />
                </div>
              </motion.button>
            )}

            {mode === 'mobile' && (
              <motion.button
                key="mobile"
                type="button"
                className="device-frame device-frame--interactive device-frame--mobile-solo"
                onClick={() => onOpenDetail(project)}
                data-cursor-label="CASE"
                aria-label="Открыть подробный кейс NOIR COFFEE"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="device-frame__bar">
                  <span>MOBILE VIEWPORT</span>
                  <span>{project.previews.mobile.resolution}</span>
                </div>
                <div className="device-frame__viewport">
                  <img
                    src={project.previews.mobile.src}
                    alt={project.previews.mobile.alt}
                    loading="lazy"
                    decoding="async"
                  />
                </div>
              </motion.button>
            )}

            {mode === 'live' && (
              <motion.div
                key="live"
                className="device-frame device-frame--live"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="device-frame__bar">
                  <span className="live-indicator">
                    <span className="live-indicator__dot" aria-hidden="true" />
                    LIVE INTERACTIVE PREVIEW
                  </span>
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="live-external-link"
                  >
                    OPEN FULLSCREEN ↗
                  </a>
                </div>
                <div className="live-iframe-shell">
                  {!liveLoaded && (
                    <div className="live-iframe-loader">
                      <span>LOADING LIVE SITE...</span>
                    </div>
                  )}
                  <iframe
                    src={project.liveUrl}
                    title={`${project.title} — интерактивный просмотр`}
                    className={`live-iframe ${liveLoaded ? 'is-loaded' : ''}`}
                    loading="lazy"
                    onLoad={() => setLiveLoaded(true)}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </article>
  );
}

import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { ProjectCase } from '../config/projects';

interface ProjectDetailDrawerProps {
  project: ProjectCase | null;
  onClose: () => void;
}

export function ProjectDetailDrawer({
  project,
  onClose,
}: ProjectDetailDrawerProps) {
  useEffect(() => {
    if (!project) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [project, onClose]);

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          className="case-drawer-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="case-drawer-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.aside
            className="case-drawer"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="case-drawer__header">
              <span className="case-drawer__index">
                CASE {project.index} / {project.year}
              </span>
              <button
                type="button"
                className="case-drawer__close"
                onClick={onClose}
                aria-label="Закрыть подробный кейс"
              >
                CLOSE [ESC]
              </button>
            </div>

            <div className="case-drawer__body">
              <p className="project-case__category">{project.category}</p>
              <h2 id="case-drawer-title" className="case-drawer__title">
                {project.title}
                {project.edition && (
                  <span className="case-drawer__edition">
                    {' '}
                    — {project.edition}
                  </span>
                )}
              </h2>

              <div className="case-drawer__media-grid">
                <div className="device-frame">
                  <div className="device-frame__bar">
                    <span>DESKTOP</span>
                    <span>{project.previews.desktop.resolution}</span>
                  </div>
                  <div className="device-frame__viewport">
                    <img
                      src={project.previews.desktop.src}
                      alt={project.previews.desktop.alt}
                    />
                  </div>
                </div>
                <div className="device-frame case-drawer__mobile-shot">
                  <div className="device-frame__bar">
                    <span>MOBILE</span>
                    <span>{project.previews.mobile.resolution}</span>
                  </div>
                  <div className="device-frame__viewport">
                    <img
                      src={project.previews.mobile.src}
                      alt={project.previews.mobile.alt}
                    />
                  </div>
                </div>
              </div>

              <div className="case-drawer__section">
                <h3 className="case-drawer__label">Концепция</h3>
                <p className="case-drawer__copy">{project.caseDetails.concept}</p>
              </div>

              <div className="case-drawer__section">
                <h3 className="case-drawer__label">Типографика</h3>
                <p className="case-drawer__copy">
                  {project.caseDetails.typography}
                </p>
              </div>

              <div className="case-drawer__section">
                <h3 className="case-drawer__label">Архитектура</h3>
                <ul className="case-drawer__list">
                  {project.caseDetails.architecture.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>

              <div className="case-drawer__section">
                <h3 className="case-drawer__label">Интерактивность</h3>
                <ul className="case-drawer__list">
                  {project.caseDetails.interactions.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>

              <div className="case-drawer__footer-cta">
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="action-btn action-btn--primary"
                >
                  <span>Перейти на живой сайт</span>
                  <span aria-hidden="true">↗</span>
                </a>
              </div>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

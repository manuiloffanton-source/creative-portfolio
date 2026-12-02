import { PROJECTS, type ProjectCase } from '../config/projects';
import { SITE_CONFIG } from '../config/site';
import { ProjectShowcase } from './ProjectShowcase';
import { CraftManifesto } from './CraftManifesto';

interface SelectedWorksProps {
  onOpenDetail: (project: ProjectCase) => void;
}

export function SelectedWorks({ onOpenDetail }: SelectedWorksProps) {
  return (
    <div className="selected-works__container">
      <div className="works-header">
        <div className="works-header__left">
          <span className="works-header__eyebrow">02 — SELECTED WORKS</span>
          <h2 className="works-header__title">
            <span className="works-header__italic">Selected</span>{' '}
            <span className="works-header__display">WORKS.</span>
          </h2>
        </div>

        <div className="works-header__meta">
          <span className="works-header__count">
            {String(PROJECTS.length).padStart(2, '0')} / ARCHIVE
          </span>
          <p className="works-header__caption">
            Избранные реализованные проекты. Каждый кейс — самостоятельная
            визуальная и инженерная система.
          </p>
        </div>
      </div>

      <div className="works-list">
        {PROJECTS.map((project) => (
          <ProjectShowcase
            key={project.id}
            project={project}
            onOpenDetail={onOpenDetail}
          />
        ))}
      </div>

      <CraftManifesto />

      <footer id="contact" className="works-footer">
        <div className="works-footer__grid">
          <div className="works-footer__status">
            <span className="works-footer__eyebrow">
              {SITE_CONFIG.footer.phaseTag}
            </span>
            <p className="works-footer__availability">
              <span className="header-status__dot" aria-hidden="true" />
              <span>{SITE_CONFIG.availability.statusLabel}</span>
            </p>
          </div>

          <div className="works-footer__socials">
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
                  <span aria-hidden="true">↗</span>
                </a>
              ) : (
                <span
                  key={social.id}
                  className="social-link is-unconfigured"
                  title="Настройте ссылку в src/config/site.ts"
                >
                  <span>{social.label}</span>
                  <span aria-hidden="true">↗</span>
                </span>
              ),
            )}
          </div>

          <p className="works-footer__motto">{SITE_CONFIG.footer.motto}</p>
        </div>
      </footer>
    </div>
  );
}

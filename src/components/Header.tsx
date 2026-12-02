import { SITE_CONFIG, type NavItem } from '../config/site';

interface HeaderProps {
  activeSection: 'home' | 'projects';
  mobileMenuOpen: boolean;
  onToggleMobileMenu: () => void;
  onNavigate: (item: NavItem) => void;
}

export function Header({
  activeSection,
  mobileMenuOpen,
  onToggleMobileMenu,
  onNavigate,
}: HeaderProps) {
  return (
    <header className="site-header" role="banner">
      <div className="site-header__inner">
        <a
          href="#home"
          className="brand-mark"
          aria-label={SITE_CONFIG.brand.ariaLabel}
          onClick={(e) => {
            e.preventDefault();
            onNavigate(SITE_CONFIG.navigation[0]);
          }}
        >
          <span className="brand-mark__stack">
            {SITE_CONFIG.brand.lines.map((line) => (
              <span key={line} className="brand-mark__line">
                {line}
              </span>
            ))}
          </span>
          <span className="brand-mark__edition">
            {SITE_CONFIG.brand.editionTag}
          </span>
        </a>

        <div className="header-status" aria-label={SITE_CONFIG.availability.statusLabel}>
          <span className="header-status__rule" aria-hidden="true" />
          <div className="header-status__content">
            <span className="header-status__dot" aria-hidden="true" />
            <span className="header-status__text">
              {SITE_CONFIG.availability.statusLabel}
            </span>
          </div>
        </div>

        <nav className="desktop-nav" aria-label="Основная навигация">
          {SITE_CONFIG.navigation.map((item) => {
            const isActive = item.id === activeSection;
            const isPhaseTwo = item.phase === '02';
            return (
              <a
                key={item.id}
                href={item.href}
                className={`desktop-nav__link ${isActive ? 'is-active' : ''} ${
                  isPhaseTwo ? 'is-muted' : ''
                }`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(item);
                }}
              >
                <span>{item.label}</span>
                {isActive && (
                  <span className="desktop-nav__arrow" aria-hidden="true">
                    ↗
                  </span>
                )}
              </a>
            );
          })}
        </nav>

        <div className="mobile-header-actions">
          <span
            className="mobile-status-dot"
            title={SITE_CONFIG.availability.statusLabel}
            aria-hidden="true"
          />
          <button
            type="button"
            className="mobile-menu-trigger"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation-overlay"
            aria-label={mobileMenuOpen ? 'Закрыть меню' : 'Открыть меню'}
            onClick={onToggleMobileMenu}
          >
            <span className="mobile-menu-trigger__label">
              {mobileMenuOpen ? 'CLOSE' : 'MENU'}
            </span>
            <span
              className={`mobile-menu-trigger__bars ${mobileMenuOpen ? 'is-open' : ''}`}
            >
              <span />
              <span />
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}

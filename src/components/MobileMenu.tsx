import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { SITE_CONFIG, type NavItem } from '../config/site';

interface MobileMenuProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (item: NavItem) => void;
}

export function MobileMenu({ open, onClose, onNavigate }: MobileMenuProps) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          id="mobile-navigation-overlay"
          className="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Мобильная навигация"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="mobile-menu__inner">
            <div className="mobile-menu__meta">
              <span className="mobile-menu__status">
                <span className="header-status__dot" aria-hidden="true" />
                {SITE_CONFIG.availability.statusLabel}
              </span>
              <span className="mobile-menu__tag">EDITION II</span>
            </div>

            <nav className="mobile-menu__nav" aria-label="Разделы сайта">
              {SITE_CONFIG.navigation.map((item, idx) => (
                <motion.a
                  key={item.id}
                  href={item.href}
                  className={`mobile-menu__link ${item.phase === '02' ? 'is-muted' : ''}`}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  transition={{
                    duration: 0.36,
                    delay: 0.05 + idx * 0.05,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  onClick={(e) => {
                    e.preventDefault();
                    onClose();
                    onNavigate(item);
                  }}
                >
                  <span className="mobile-menu__index">0{idx + 1}</span>
                  <span className="mobile-menu__label">{item.label}</span>
                  <span className="mobile-menu__arrow" aria-hidden="true">
                    {item.phase === '02' ? 'PHASE 02' : '↗'}
                  </span>
                </motion.a>
              ))}
            </nav>

            <div className="mobile-menu__footer">
              <div className="mobile-menu__socials">
                {SITE_CONFIG.socials.map((social) =>
                  social.url ? (
                    <a
                      key={social.id}
                      href={social.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="social-link"
                    >
                      <span>{social.label}</span>
                      <span aria-hidden="true">↗</span>
                    </a>
                  ) : (
                    <span
                      key={social.id}
                      className="social-link is-unconfigured"
                      title="Добавьте ссылку в src/config/site.ts"
                    >
                      <span>{social.label}</span>
                      <span aria-hidden="true">↗</span>
                    </span>
                  ),
                )}
              </div>
              <p className="mobile-menu__motto">{SITE_CONFIG.footer.motto}</p>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

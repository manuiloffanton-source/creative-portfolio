import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CRAFT_DISCIPLINES } from '../config/site';

/**
 * Interactive Monochrome Brutalist Craft Index.
 * Demonstrates editorial craft & interaction engineering without fabricating fake services or metrics.
 */
export function CraftManifesto() {
  const [openIndex, setOpenIndex] = useState<string>('01');

  return (
    <section className="craft-band" aria-label="Инженерный и визуальный подход">
      <div className="craft-band__header">
        <span className="works-header__eyebrow">03 — CRAFT & ARCHITECTURE</span>
        <span className="craft-band__note">DESIGN · CODE · OPTICS</span>
      </div>

      <div className="craft-list">
        {CRAFT_DISCIPLINES.map((item) => {
          const isOpen = openIndex === item.index;
          return (
            <div
              key={item.index}
              className={`craft-row ${isOpen ? 'is-open' : ''}`}
            >
              <button
                type="button"
                className="craft-row__trigger"
                aria-expanded={isOpen}
                onClick={() =>
                  setOpenIndex((prev) => (prev === item.index ? '' : item.index))
                }
                data-cursor-label={isOpen ? 'HIDE' : 'READ'}
              >
                <span className="craft-row__index">{item.index}</span>
                <span className="craft-row__title">{item.title}</span>
                <span className="craft-row__tag">{item.tag}</span>
                <span className="craft-row__plus" aria-hidden="true">
                  {isOpen ? '—' : '+'}
                </span>
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    className="craft-row__panel"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <p className="craft-row__statement">{item.statement}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </section>
  );
}

# IRIDESCENT ORB — Creative Developer Portfolio

https://manuiloffanton-source.github.io/creative-portfolio/

Персональный сайт-портфолио независимого creative developer в концепции **IRIDESCENT ORB**: абсолютный чёрный фон `#000000`, редакционная контрастная типографика, трёхслойная оптическая WebGL-сфера с переключением материалов в реальном времени (`PEARL` / `CHROME` / `PRISM`), живое отражение на влажном чёрном камне и 4-актный scroll-driven переход в **Selected Works**.

---

## Возможности

- **3-слойная оптическая сфера (Three.js + R3F + Custom GLSL)**:
  - Двухслойное внутреннее преломление (`refract`), резкие скульптурные складки жидкого стекла, тонкоплёночная интерференция, высокоэкспонентные студийные блики и внешний хрустальный мениск.
  - Живой морфинг материалов **`01 PEARL` / `02 CHROME` / `03 PRISM`** (кликом или клавишами `1` / `2` / `3`) без перезагрузки.
  - Автономное плавное вращение и парение без дёргания при наведении курсора.
- **Живое отражение на влажном чёрном камне**:
  - Круглый диск (`circleGeometry`) с органической `alphaMap`-маской (без квадратных углов и границ), процедурные PBR-карты (`<20ms` генерации) и `MeshReflectorMaterial` в реальном времени.
- **4-актная скролл-хореография (`GSAP ScrollTrigger`)**:
  - `01 Introduction` → `02 Approach` (криволинейный подлёт камеры) → `03 Immersion` (типографическая интерлюдия) → `04 Reveal` (двойное оптическое кольцо апертуры).
- **Selected Works (`NOIR COFFEE — Signature Edition`)**:
  - Режимы `Split` / `Desktop` / `Mobile` / `Live Site` (интерактивный просмотр живого сайта), шторка подробного кейса (`Motion for React`) и интерактивный блок `03 — Craft & Architecture`.
- **Производительность (60 FPS)**:
  - Оптимизированный 4-выборочный GLSL-шейдер с аналитической производной нормали, адаптивный DPR + `<PerformanceMonitor>`, автоматическая пауза WebGL вне viewport и при скрытии вкладки, поддержка `prefers-reduced-motion` и fallback при отсутствии WebGL.

---

## Запуск и сборка

```bash
npm install
npm run dev
npm run typecheck
npm run build
```

---

## Конфигурация

- [`src/config/site.ts`](./src/config/site.ts) — логотип, статус доступности, ссылки GitHub / Telegram, режимы оптики и тексты.
- [`src/config/projects.ts`](./src/config/projects.ts) — массив `PROJECTS` для добавления новых работ.

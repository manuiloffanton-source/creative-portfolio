/**
 * Централизованный конфигурационный файл персональных данных и ссылок (Edition II).
 * Все персональные данные и внешние профили редактируются в одном месте.
 */

export interface NavItem {
  id: 'home' | 'projects' | 'services' | 'contact';
  label: string;
  href: string;
  phase?: '01' | '02';
}

export interface SocialLink {
  id: 'github' | 'telegram';
  label: string;
  url: string;
}

export type OpticalModeId = 'pearl' | 'chrome' | 'prism';

export interface OpticalModeOption {
  id: OpticalModeId;
  index: string;
  label: string;
  shortcut: string;
  spec: string;
  caption: string;
}

export interface CraftDiscipline {
  index: string;
  title: string;
  tag: string;
  statement: string;
}

export const OPTICAL_MODES: OpticalModeOption[] = [
  {
    id: 'pearl',
    index: '01',
    label: 'PEARL',
    shortcut: '1',
    spec: 'IOR 1.46 · SILK GLASS SPHERE',
    caption: 'Перламутровое стекло с двойным преломлением',
  },
  {
    id: 'chrome',
    index: '02',
    label: 'CHROME',
    shortcut: '2',
    spec: 'MORPH · LIQUID MERCURY',
    caption: 'Жидкий хром с объёмной 3D-пластикой',
  },
  {
    id: 'prism',
    index: '03',
    label: 'PRISM',
    shortcut: '3',
    spec: '8-FLUTE · HELICAL CRYSTAL',
    caption: 'Витой обсидиановый кристалл с дисперсией',
  },
];

export const CRAFT_DISCIPLINES: CraftDiscipline[] = [
  {
    index: '01',
    title: 'WebGL & GLSL Shaders',
    tag: 'REAL-TIME OPTICS',
    statement:
      'Авторские фрагментные и вершинные шейдеры, тонкоплёночная интерференция, живые отражения и процедурные PBR-поверхности с прицелом на плавные 60 FPS.',
  },
  {
    index: '02',
    title: 'Kinetic Typography',
    tag: 'EDITORIAL SYSTEMS',
    statement:
      'Архитектурные сетки, контрастные шрифтовые пары, точные hairline-ритмы и скролл-хореография, где текст работает как часть визуальной сцены.',
  },
  {
    index: '03',
    title: 'Interactive Art Direction',
    tag: 'SIGNATURE EXPERIENCE',
    statement:
      'Цельная визуальная драматургия от первого кадра до микровзаимодействий — без шаблонных UI-блоков и случайного визуального шума.',
  },
  {
    index: '04',
    title: 'Performance Engineering',
    tag: 'SMOOTH EXECUTION',
    statement:
      'Адаптивный DPR, приостановка рендера вне viewport, ленивая загрузка 3D-сцены, поддержка prefers-reduced-motion и независимая мобильная архитектура.',
  },
];

export const SITE_CONFIG = {
  brand: {
    lines: ['PERSONAL', 'PORTFOLIO®'] as const,
    editionTag: 'EDITION II',
    ariaLabel: 'Personal Portfolio — Creative Developer',
  },

  availability: {
    statusLabel: 'Доступен для проектов',
    roleCaption: 'Независимый разработчик',
    isAvailable: true,
  },

  hero: {
    titleItalic: 'Creative',
    titleDisplay: 'DEVELOPER.',
    statement:
      'Создаю выразительные сайты на пересечении дизайна, технологий и интерактивного опыта.',
    immersionStatement: ['DESIGN.', 'DEVELOPMENT.', 'DIGITAL EXPERIENCES.'] as const,
    scrollSubLabel: 'Scroll to explore',
  },

  navigation: [
    { id: 'home', label: 'Home', href: '#home', phase: '01' },
    { id: 'projects', label: 'Projects', href: '#projects', phase: '01' },
    { id: 'services', label: 'Services', href: '#services', phase: '02' },
    { id: 'contact', label: 'Contact', href: '#contact', phase: '02' },
  ] satisfies NavItem[],

  socials: [
    {
      id: 'github',
      label: 'GitHub',
      url: 'https://github.com/manuiloffanton-source',
    },
    {
      id: 'telegram',
      label: 'Telegram',
      // Укажите ваш Telegram-профиль, например: 'https://t.me/your_handle'
      url: '',
    },
  ] satisfies SocialLink[],

  footer: {
    phaseTag: 'IRIDESCENT ORB — EDITION II',
    motto: 'DESIGN. DEVELOPMENT. DIGITAL EXPERIENCES.',
  },
} as const;

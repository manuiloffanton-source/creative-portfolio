/**
 * Реестр избранных проектов (Edition II).
 * Без вымышленных проектов, клиентов или бизнес-метрик.
 */

export interface ProjectCase {
  id: string;
  index: string;
  title: string;
  edition?: string;
  category: string;
  year: string;
  summary: string;
  liveUrl: string;
  previews: {
    desktop: {
      src: string;
      alt: string;
      resolution: string;
    };
    mobile: {
      src: string;
      alt: string;
      resolution: string;
    };
  };
  caseDetails: {
    concept: string;
    typography: string;
    architecture: string[];
    interactions: string[];
    stack: string[];
  };
}

export const PROJECTS: ProjectCase[] = [
  {
    id: 'noir-coffee-signature',
    index: '01',
    title: 'NOIR COFFEE',
    edition: 'Signature Edition',
    category: 'Editorial Brand Experience / Specialty Coffee',
    year: '2026',
    summary:
      'Многостраничный редакционный сайт спешелти-кофейни с архитектурным минимализмом, ритмичной типографикой и интерактивными сценариями подачи атмосферы.',
    liveUrl: 'https://manuiloffanton-source.github.io/noir-coffee-signature/',
    previews: {
      desktop: {
        src: './previews/noir-coffee-desktop.png',
        alt: 'NOIR COFFEE — Signature Edition, превью десктопной версии',
        resolution: '1440 × 900',
      },
      mobile: {
        src: './previews/noir-coffee-mobile.png',
        alt: 'NOIR COFFEE — Signature Edition, превью мобильной версии',
        resolution: '390 × 844',
      },
    },
    caseDetails: {
      concept:
        'Тихий архитектурный минимализм в палитре тёплого известняка, тёмного эспрессо и акцентов латте. Интерфейс выстроен вокруг ощущения паузы, ритуала ручной экстракции и тактильных материалов пространства.',
      typography:
        'Редакционная антиква Cormorant Garamond с выразительным курсивом в паре с геометрическим гротеском Manrope и тонкими hairline-разделителями.',
      architecture: [
        'Пятиактная драматургия главной страницы: Ателье, Ритуал, Ремесло, Ритм дня и Пространство',
        'Полноценные разделы Меню, О нас, Контакты и выдвижная панель навигации',
        'Отдельная адаптивная мобильная композиция с компактным хедером и горизонтальными переключателями',
      ],
      interactions: [
        'Переключатель сцен атмосферы на первом экране (Ателье вкуса, Ручная воронка, Архитектура зала)',
        'Интерактивные карточки ремесла (Обжарка, Экстракция, Архитектура) и сценарии ритма дня (Утро / День / Вечер)',
        'Плавающая вертикальная навигация по актам, плавные скролл-появления и непрерывная бегущая строка',
      ],
      stack: [
        'Editorial UI/UX',
        'Responsive Architecture',
        'Custom Motion',
        'Interactive Storytelling',
      ],
    },
  },
];

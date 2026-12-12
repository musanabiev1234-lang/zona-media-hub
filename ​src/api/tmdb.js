const TMDB_KEY = import.meta.env.VITE_TMDB_API_KEY;
const TMDB_BASE = 'https://api.themoviedb.org/3';
const IMG_BASE = 'https://image.tmdb.org/t/p/w780';

// Публичные тестовые HLS-потоки для мгновенной проверки плеера
const DEMO_HLS = 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8';

export const FALLBACK_CATALOG = [
  {
    id: 'local-1',
    title: 'Бегущий по лезвию 2049',
    category: 'movie',
    catLabel: 'Фильм',
    year: '2017',
    rating: 8.9,
    quality: '4K HDR',
    size: '28.4 ГБ',
    seeds: 1420,
    wide: false,
    gradient:
      'radial-gradient(circle at 78% 24%, rgba(245, 158, 11, 0.38), transparent 52%), linear-gradient(135deg, #1f1914, #0a0a0c)',
    overview:
      'Офицер полиции Лос-Анджелеса Кей раскрывает давно погребённую тайну, способную погрузить остатки общества в хаос.',
    qualities: ['4K HDR · 28.4 ГБ', '1080p · 9.6 ГБ', '720p · 3.8 ГБ'],
    streamUrl: DEMO_HLS
  },
  {
    id: 'local-2',
    title: 'Разделение',
    category: 'series',
    catLabel: 'Сериал',
    year: '2025',
    rating: 8.8,
    quality: '4K DV',
    size: '14.2 ГБ',
    seeds: 2340,
    wide: true,
    gradient:
      'radial-gradient(circle at 75% 30%, rgba(56, 189, 248, 0.34), transparent 55%), linear-gradient(135deg, #0f1a24, #0a0a0c)',
    overview:
      'Сотрудники корпорации Lumon проходят процедуру хирургического разделения рабочих и личных воспоминаний.',
    qualities: ['4K Dolby Vision · 14.2 ГБ', '1080p WEB-DL · 6.4 ГБ'],
    streamUrl: DEMO_HLS
  },
  {
    id: 'local-3',
    title: 'Интерстеллар',
    category: 'movie',
    catLabel: 'Фильм',
    year: '2014',
    rating: 9.2,
    quality: 'IMAX 4K',
    size: '31.5 ГБ',
    seeds: 2890,
    wide: false,
    gradient:
      'radial-gradient(circle at 60% 28%, rgba(167, 139, 250, 0.34), transparent 55%), linear-gradient(135deg, #141322, #0a0a0c)',
    overview:
      'Команда исследователей отправляется через червоточину в поисках новой планеты для спасения человечества.',
    qualities: ['4K IMAX · 31.5 ГБ', '1080p · 11.2 ГБ'],
    streamUrl: DEMO_HLS
  },
  {
    id: 'local-4',
    title: 'Cyberpunk 2077: Ultimate',
    category: 'game',
    catLabel: 'Игра',
    year: '2024',
    rating: 9.1,
    quality: 'v2.2 GOG',
    size: '82.0 ГБ',
    seeds: 3180,
    wide: false,
    gradient:
      'radial-gradient(circle at 25% 25%, rgba(250, 204, 21, 0.3), transparent 52%), radial-gradient(circle at 80% 80%, rgba(236, 72, 153, 0.28), transparent 50%), linear-gradient(135deg, #1d1520, #0a0a0c)',
    overview:
      'Полное издание с дополнением Phantom Liberty, трассировкой пути и всеми актуальными обновлениями.',
    qualities: ['Полный образ · 82.0 ГБ', 'Repack · 54.1 ГБ'],
    streamUrl: DEMO_HLS
  },
  {
    id: 'local-5',
    title: 'Кинопремьера HD',
    category: 'tv',
    catLabel: 'ТВ-эфир',
    year: 'LIVE',
    rating: 8.5,
    quality: '1080p 60fps',
    size: 'Поток',
    seeds: 740,
    wide: false,
    gradient:
      'radial-gradient(circle at 50% 25%, rgba(52, 211, 153, 0.3), transparent 55%), linear-gradient(135deg, #0e1e1a, #0a0a0c)',
    overview:
      'Круглосуточный прямой эфир мировых премьер кино в стабильном HLS-потоке с высоким битрейтом.',
    qualities: ['1080p 60fps · Live', '720p · Live'],
    streamUrl: DEMO_HLS
  },
  {
    id: 'local-6',
    title: 'Дюна: Часть вторая',
    category: 'movie',
    catLabel: 'Фильм',
    year: '2024',
    rating: 8.7,
    quality: '4K HDR',
    size: '26.1 ГБ',
    seeds: 4120,
    wide: true,
    gradient:
      'radial-gradient(circle at 72% 60%, rgba(234, 88, 12, 0.35), transparent 55%), linear-gradient(135deg, #21150f, #0a0a0c)',
    overview:
      'Пол Атрейдес объединяется с фрименами на Арракисе, чтобы отомстить заговорщикам, уничтожившим его семью.',
    qualities: ['4K HDR · 26.1 ГБ', '1080p · 10.4 ГБ'],
    streamUrl: DEMO_HLS
  }
];

function mapTmdbItem(item, type, index) {
  const isTv = type === 'tv' || item.media_type === 'tv';
  return {
    id: `tmdb-${item.id}`,
    title: item.title || item.name || 'Без названия',
    category: isTv ? 'series' : 'movie',
    catLabel: isTv ? 'Сериал' : 'Фильм',
    year: (item.release_date || item.first_air_date || '2025').slice(0, 4),
    rating: Number((item.vote_average || 7.8).toFixed(1)),
    quality: '4K HDR',
    size: isTv ? '16.8 ГБ' : '22.4 ГБ',
    seeds: Math.floor(600 + (item.popularity || 50) * 12),
    wide: index === 1 || index === 5,
    poster: item.backdrop_path ? `${IMG_BASE}${item.backdrop_path}` : null,
    gradient:
      'radial-gradient(circle at 70% 25%, rgba(255, 255, 255, 0.14), transparent 55%), linear-gradient(135deg, #18181b, #09090b)',
    overview: item.overview || 'Описание скоро появится в каталоге.',
    qualities: ['4K HDR · Поток', '1080p Full HD', '720p HD'],
    streamUrl: DEMO_HLS
  };
}

export async function fetchCatalog(category = 'all') {
  if (!TMDB_KEY || category === 'game' || category === 'tv') {
    return FALLBACK_CATALOG;
  }

  try {
    const endpoint =
      category === 'series'
        ? `${TMDB_BASE}/trending/tv/week?api_key=${TMDB_KEY}&language=ru-RU`
        : category === 'movie'
          ? `${TMDB_BASE}/trending/movie/week?api_key=${TMDB_KEY}&language=ru-RU`
          : `${TMDB_BASE}/trending/all/week?api_key=${TMDB_KEY}&language=ru-RU`;

    const res = await fetch(endpoint);
    if (!res.ok) throw new Error('TMDB unavailable');
    const data = await res.json();

    const mapped = (data.results || [])
      .filter((i) => i.media_type !== 'person')
      .slice(0, 10)
      .map((item, idx) => mapTmdbItem(item, category === 'series' ? 'tv' : 'movie', idx));

    const extras = FALLBACK_CATALOG.filter(
      (i) => i.category === 'game' || i.category === 'tv'
    );
    return category === 'all' ? [...mapped, ...extras] : mapped;
  } catch {
    return FALLBACK_CATALOG;
  }
}

export async function searchCatalog(query) {
  if (!query.trim()) return FALLBACK_CATALOG;

  if (!TMDB_KEY) {
    const q = query.toLowerCase();
    return FALLBACK_CATALOG.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.catLabel.toLowerCase().includes(q)
    );
  }

  try {
    const res = await fetch(
      `${TMDB_BASE}/search/multi?api_key=${TMDB_KEY}&language=ru-RU&query=${encodeURIComponent(query)}`
    );
    const data = await res.json();
    return (data.results || [])
      .filter((i) => i.media_type === 'movie' || i.media_type === 'tv')
      .slice(0, 12)
      .map((item, idx) => mapTmdbItem(item, item.media_type, idx));
  } catch {
    return FALLBACK_CATALOG;
  }
}

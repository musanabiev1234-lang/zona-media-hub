const TMDB_BASE = 'https://api.themoviedb.org/3';
const TMDB_IMG_POSTER = 'https://image.tmdb.org/t/p/w500';
const TMDB_IMG_BACKDROP = 'https://image.tmdb.org/t/p/w1280';
const TMDB_IMG_PROFILE = 'https://image.tmdb.org/t/p/w185';
const TVMAZE_BASE = 'https://api.tvmaze.com';

const GENRE_RU = {
  28: 'Боевик',
  12: 'Приключения',
  16: 'Анимация',
  35: 'Комедия',
  80: 'Криминал',
  99: 'Документальный',
  18: 'Драма',
  10751: 'Семейный',
  14: 'Фэнтези',
  36: 'История',
  27: 'Ужасы',
  10402: 'Музыка',
  9648: 'Детектив',
  10749: 'Мелодрама',
  878: 'Фантастика',
  53: 'Триллер',
  10752: 'Военный',
  37: 'Вестерн',
  10759: 'Экшен',
  10765: 'Фантастика'
};

export function getStoredTmdbKey() {
  try {
    return (
      localStorage.getItem('zona_tmdb_key') ||
      import.meta.env.VITE_TMDB_API_KEY ||
      ''
    ).trim();
  } catch {
    return (import.meta.env.VITE_TMDB_API_KEY || '').trim();
  }
}

export function setStoredTmdbKey(key) {
  try {
    const clean = key.trim();
    if (clean) localStorage.setItem('zona_tmdb_key', clean);
    else localStorage.removeItem('zona_tmdb_key');
  } catch {
    // ignore storage errors
  }
}

export function getActiveProvider() {
  return getStoredTmdbKey() ? 'tmdb' : 'tvmaze';
}

async function tmdbFetch(path, customKey) {
  const key = (customKey ?? getStoredTmdbKey()).trim();
  if (!key) throw new Error('NO_KEY');

  const isBearer = key.length > 45;
  const separator = path.includes('?') ? '&' : '?';
  const url = isBearer
    ? `${TMDB_BASE}${path}`
    : `${TMDB_BASE}${path}${separator}api_key=${encodeURIComponent(key)}`;

  const headers = isBearer ? { Authorization: `Bearer ${key}` } : {};
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`TMDB_HTTP_${res.status}`);
  return res.json();
}

export async function verifyTmdbKey(key) {
  try {
    await tmdbFetch('/configuration', key);
    return true;
  } catch {
    return false;
  }
}

function stripHtml(html) {
  return (html || '').replace(/<[^>]+>/g, '').trim();
}

function mapTmdbItem(item, forcedType) {
  const mediaType = forcedType || (item.media_type === 'tv' || item.first_air_date ? 'tv' : 'movie');
  const genres = (item.genre_ids || [])
    .map((id) => GENRE_RU[id])
    .filter(Boolean);

  return {
    id: `tmdb-${mediaType}-${item.id}`,
    rawId: item.id,
    provider: 'tmdb',
    mediaType,
    category: mediaType === 'tv' ? 'series' : 'movie',
    catLabel: mediaType === 'tv' ? 'Сериал' : 'Фильм',
    title: item.title || item.name || 'Без названия',
    originalTitle: item.original_title || item.original_name || '',
    year: (item.release_date || item.first_air_date || '').slice(0, 4) || '—',
    rating: item.vote_average ? Number(item.vote_average.toFixed(1)) : null,
    genres: genres.length ? genres : (item.genres || []).map((g) => g.name),
    poster: item.poster_path ? `${TMDB_IMG_POSTER}${item.poster_path}` : null,
    backdrop: item.backdrop_path
      ? `${TMDB_IMG_BACKDROP}${item.backdrop_path}`
      : item.poster_path
        ? `${TMDB_IMG_POSTER}${item.poster_path}`
        : null,
    overview: item.overview || 'Описание пока не добавлено.'
  };
}

function mapTvMazeShow(show) {
  return {
    id: `tvmaze-${show.id}`,
    rawId: show.id,
    provider: 'tvmaze',
    mediaType: 'tv',
    category: 'series',
    catLabel: 'Сериал',
    title: show.name || 'Untitled',
    originalTitle: show.name || '',
    year: (show.premiered || '').slice(0, 4) || '—',
    rating: show.rating?.average ? Number(show.rating.average.toFixed(1)) : null,
    genres: show.genres || [],
    poster: show.image?.medium || show.image?.original || null,
    backdrop: show.image?.original || show.image?.medium || null,
    overview: stripHtml(show.summary) || 'Описание отсутствует.',
    runtime: show.averageRuntime || show.runtime || null
  };
}

export async function fetchCatalog(tab = 'all') {
  const key = getStoredTmdbKey();

  if (key) {
    let endpoint = '/trending/all/week?language=ru-RU';
    if (tab === 'movie') endpoint = '/movie/popular?language=ru-RU&page=1';
    if (tab === 'series') endpoint = '/tv/popular?language=ru-RU&page=1';

    const data = await tmdbFetch(endpoint);
    return (data.results || [])
      .filter((item) => item.media_type !== 'person' && (item.poster_path || item.backdrop_path))
      .map((item) => mapTmdbItem(item, tab === 'movie' ? 'movie' : tab === 'series' ? 'tv' : null));
  }

  // Живой открытый каталог без ключа (TVMaze)
  if (tab === 'movie') return [];

  const res = await fetch(`${TVMAZE_BASE}/shows?page=0`);
  if (!res.ok) throw new Error('TVMAZE_ERROR');
  const shows = await res.json();

  return shows
    .filter((s) => s.image?.medium)
    .sort((a, b) => (b.weight || 0) - (a.weight || 0))
    .slice(0, 40)
    .map(mapTvMazeShow);
}

export async function searchCatalog(query) {
  const clean = query.trim();
  if (!clean) return [];

  const key = getStoredTmdbKey();
  if (key) {
    const data = await tmdbFetch(
      `/search/multi?language=ru-RU&query=${encodeURIComponent(clean)}&include_adult=false`
    );
    return (data.results || [])
      .filter((i) => (i.media_type === 'movie' || i.media_type === 'tv') && (i.poster_path || i.backdrop_path))
      .slice(0, 24)
      .map((i) => mapTmdbItem(i));
  }

  const res = await fetch(`${TVMAZE_BASE}/search/shows?q=${encodeURIComponent(clean)}`);
  if (!res.ok) throw new Error('TVMAZE_SEARCH_ERROR');
  const rows = await res.json();
  return rows
    .map((r) => r.show)
    .filter((s) => s && s.image?.medium)
    .slice(0, 24)
    .map(mapTvMazeShow);
}

export async function fetchItemDetails(item) {
  if (item.provider === 'tmdb') {
    const data = await tmdbFetch(
      `/${item.mediaType}/${item.rawId}?language=ru-RU&append_to_response=credits,videos,similar`
    );

    const videos = data.videos?.results || [];
    const trailer =
      videos.find((v) => v.site === 'YouTube' && v.type === 'Trailer') ||
      videos.find((v) => v.site === 'YouTube');

    // Если русского трейлера нет, пробуем взять оригинальный
    let trailerKey = trailer?.key || null;
    if (!trailerKey) {
      try {
        const enVids = await tmdbFetch(`/${item.mediaType}/${item.rawId}/videos?language=en-US`);
        const enTrailer = (enVids.results || []).find((v) => v.site === 'YouTube');
        trailerKey = enTrailer?.key || null;
      } catch {
        // ignore
      }
    }

    const cast = (data.credits?.cast || []).slice(0, 10).map((person) => ({
      id: person.id,
      name: person.name,
      photo: person.profile_path ? `${TMDB_IMG_PROFILE}${person.profile_path}` : null
    }));

    const similar = (data.similar?.results || [])
      .filter((s) => s.poster_path)
      .slice(0, 6)
      .map((s) => mapTmdbItem(s, item.mediaType));

    return {
      ...item,
      overview: data.overview || item.overview,
      runtime: data.runtime || data.episode_run_time?.[0] || null,
      seasonsCount: data.number_of_seasons || null,
      genres: (data.genres || []).map((g) => g.name),
      trailerKey,
      cast,
      similar,
      episodes: []
    };
  }

  // TVMaze подробности: актёры + список серий
  const res = await fetch(`${TVMAZE_BASE}/shows/${item.rawId}?embed[]=cast&embed[]=episodes`);
  if (!res.ok) return item;
  const data = await res.json();

  const cast = (data._embedded?.cast || []).slice(0, 10).map((entry) => ({
    id: entry.person.id,
    name: entry.person.name,
    photo: entry.person.image?.medium || null
  }));

  const episodes = (data._embedded?.episodes || []).slice(-12).reverse().map((ep) => ({
    id: ep.id,
    code: `S${String(ep.season).padStart(2, '0')}E${String(ep.number).padStart(2, '0')}`,
    name: ep.name,
    runtime: ep.runtime
  }));

  return {
    ...item,
    cast,
    episodes,
    trailerKey: null,
    similar: []
  };
}

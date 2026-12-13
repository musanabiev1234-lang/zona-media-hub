import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play,
  Bookmark,
  Check,
  Star,
  X,
  KeyRound,
  Link2,
  RefreshCw,
  ChevronRight,
  Clock,
  Trash2
} from 'lucide-react';
import Navbar from './components/Navbar.jsx';
import VideoPlayer from './components/VideoPlayer.jsx';
import {
  fetchCatalog,
  searchCatalog,
  fetchItemDetails,
  getActiveProvider,
  getStoredTmdbKey,
  setStoredTmdbKey,
  verifyTmdbKey
} from './api/tmdb.js';

const SPRING = { type: 'spring', stiffness: 360, damping: 32 };

function readJson(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('Все');
  const [provider, setProvider] = useState(getActiveProvider);

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [savedItems, setSavedItems] = useState(() => readJson('zona_saved_v2', []));
  const [history, setHistory] = useState(() => readJson('zona_history_v2', []));
  const [customStreams, setCustomStreams] = useState(() => readJson('zona_streams_v2', {}));

  const [activeItem, setActiveItem] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [streamInputOpen, setStreamInputOpen] = useState(false);
  const [streamUrlDraft, setStreamUrlDraft] = useState('');

  const [playerSession, setPlayerSession] = useState(null);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tmdbDraft, setTmdbDraft] = useState(getStoredTmdbKey);
  const [keyStatus, setKeyStatus] = useState('');
  const [checkingKey, setCheckingKey] = useState(false);

  const loadData = useCallback(async () => {
    if (activeTab === 'saved' && !searchQuery.trim()) {
      setLoading(false);
      setError('');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const data = searchQuery.trim()
        ? await searchCatalog(searchQuery)
        : await fetchCatalog(activeTab);
      setItems(data);
    } catch {
      setError('Не удалось загрузить каталог. Проверьте соединение или VPN.');
    } finally {
      setLoading(false);
    }
  }, [activeTab, searchQuery, provider]);

  useEffect(() => {
    const delay = searchQuery.trim() ? 350 : 0;
    const t = setTimeout(loadData, delay);
    return () => clearTimeout(t);
  }, [loadData, searchQuery]);

  useEffect(() => {
    setSelectedGenre('Все');
  }, [activeTab, searchQuery]);

  const isSaved = (id) => savedItems.some((s) => s.id === id);

  const toggleSave = (item) => {
    setSavedItems((prev) => {
      const exists = prev.some((x) => x.id === item.id);
      const next = exists ? prev.filter((x) => x.id !== item.id) : [item, ...prev];
      localStorage.setItem('zona_saved_v2', JSON.stringify(next));
      return next;
    });
  };

  const handleOpenItem = async (item) => {
    setActiveItem(item);
    setStreamInputOpen(false);
    setStreamUrlDraft(customStreams[item.id] || '');
    setDetailsLoading(true);
    try {
      const full = await fetchItemDetails(item);
      setActiveItem((curr) => (curr?.id === item.id ? full : curr));
    } finally {
      setDetailsLoading(false);
    }
  };

  const saveCustomStream = (itemId) => {
    const clean = streamUrlDraft.trim();
    const next = { ...customStreams };
    if (clean) next[itemId] = clean;
    else delete next[itemId];
    setCustomStreams(next);
    localStorage.setItem('zona_streams_v2', JSON.stringify(next));
    setStreamInputOpen(false);
  };

  const handleWatchProgress = useCallback((item, currentTime, duration) => {
    const pct = Math.min(99, Math.max(2, Math.round((currentTime / duration) * 100)));
    setHistory((prev) => {
      const filtered = prev.filter((h) => h.item.id !== item.id);
      const next = [{ item, currentTime, duration, pct, updatedAt: Date.now() }, ...filtered].slice(0, 10);
      localStorage.setItem('zona_history_v2', JSON.stringify(next));
      return next;
    });
  }, []);

  const launchPlay = (item, details = null) => {
    const customUrl = customStreams[item.id];
    const hist = history.find((h) => h.item.id === item.id);
    if (customUrl) {
      setPlayerSession({
        mode: 'stream',
        item,
        streamUrl: customUrl,
        startAt: hist?.currentTime || 0
      });
      return;
    }

    const ytKey = details?.trailerKey || item.trailerKey;
    if (ytKey) {
      setPlayerSession({ mode: 'youtube', item, youtubeKey: ytKey });
      return;
    }

    // Если нет ни трейлера, ни ссылки — открываем поле добавления ссылки
    setStreamInputOpen(true);
  };

  const handleSaveTmdbKey = async () => {
    const clean = tmdbDraft.trim();
    if (!clean) {
      setStoredTmdbKey('');
      setProvider('tvmaze');
      setKeyStatus('Ключ удалён. Активен открытый каталог TVMaze.');
      return;
    }

    setCheckingKey(true);
    setKeyStatus('');
    const ok = await verifyTmdbKey(clean);
    setCheckingKey(false);

    if (ok) {
      setStoredTmdbKey(clean);
      setProvider('tmdb');
      setKeyStatus('Каталог TMDB подключён.');
      setTimeout(() => setSettingsOpen(false), 650);
    } else {
      setKeyStatus('Ключ не подошёл или TMDB недоступен в текущей сети.');
    }
  };

  const sourceList = activeTab === 'saved' && !searchQuery.trim() ? savedItems : items;

  const genres = useMemo(() => {
    const counts = new Map();
    sourceList.forEach((item) => {
      (item.genres || []).forEach((g) => counts.set(g, (counts.get(g) || 0) + 1));
    });
    const top = [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([name]) => name);
    return ['Все', ...top];
  }, [sourceList]);

  const filteredList = useMemo(() => {
    if (selectedGenre === 'Все') return sourceList;
    return sourceList.filter((i) => (i.genres || []).includes(selectedGenre));
  }, [sourceList, selectedGenre]);

  const showHero = !searchQuery.trim() && activeTab === 'all' && filteredList.length > 0 && !loading;
  const heroItem = showHero ? filteredList[0] : null;
  const gridItems = showHero ? filteredList.slice(1) : filteredList;

  const headingMap = {
    all: 'Сейчас в тренде',
    movie: 'Популярные фильмы',
    series: 'Популярные сериалы',
    saved: 'Избранное'
  };

  return (
    <>
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onOpenSettings={() => {
          setKeyStatus('');
          setSettingsOpen(true);
        }}
        isTmdbActive={provider === 'tmdb'}
      />

      <main className="main-wrap">
        {/* HERO BENTO + КОМПАКТНЫЕ ПЛИТКИ */}
        {showHero && heroItem && (
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
          >
            <motion.article
              whileTap={{ scale: 0.99 }}
              className="bento-card hero-bento"
              onClick={() => handleOpenItem(heroItem)}
            >
              {heroItem.backdrop && (
                <img className="hero-img" src={heroItem.backdrop} alt={heroItem.title} />
              )}
              <div className="hero-vignette" />

              <div className="hero-body">
                <div className="meta-line">
                  {heroItem.rating && (
                    <span className="rating-tag">
                      <Star size={13} fill="#FFFFFF" /> {heroItem.rating}
                    </span>
                  )}
                  <span>{heroItem.catLabel}</span>
                  <span>·</span>
                  <span>{heroItem.year}</span>
                  {heroItem.genres?.[0] && (
                    <>
                      <span>·</span>
                      <span>{heroItem.genres[0]}</span>
                    </>
                  )}
                </div>

                <h1 className="hero-title">{heroItem.title}</h1>
                <p className="hero-overview">{heroItem.overview}</p>

                <div className="actions-row">
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    className="btn btn-white"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenItem(heroItem);
                    }}
                  >
                    <Play size={15} fill="currentColor" /> Открыть
                  </motion.button>

                  <motion.button
                    whileTap={{ scale: 0.94 }}
                    className="btn btn-subtle btn-icon-only"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSave(heroItem);
                    }}
                    aria-label="В избранное"
                  >
                    {isSaved(heroItem.id) ? <Check size={17} /> : <Bookmark size={17} />}
                  </motion.button>
                </div>
              </div>
            </motion.article>

            <div className="bento-tiles">
              <motion.div
                whileTap={{ scale: 0.97 }}
                className="bento-card mini-bento"
                onClick={() => setActiveTab('saved')}
              >
                <div className="mini-bento-top">
                  <span>Избранное</span>
                  <ChevronRight size={15} />
                </div>
                <div>
                  <div className="mini-bento-val">{savedItems.length}</div>
                  <div className="mini-bento-sub">Сохранённые тайтлы</div>
                </div>
              </motion.div>

              <motion.div
                whileTap={{ scale: 0.97 }}
                className="bento-card mini-bento"
                onClick={() => {
                  setKeyStatus('');
                  setSettingsOpen(true);
                }}
              >
                <div className="mini-bento-top">
                  <span>Источник</span>
                  <KeyRound size={14} />
                </div>
                <div>
                  <div className="mini-bento-val">
                    {provider === 'tmdb' ? 'TMDB · RU' : 'TVMaze'}
                  </div>
                  <div className="mini-bento-sub">
                    {provider === 'tmdb' ? 'Полный каталог' : 'Подключить TMDB'}
                  </div>
                </div>
              </motion.div>
            </div>
          </motion.section>
        )}

        {/* РЕАЛЬНАЯ ИСТОРИЯ ПРОСМОТРА (только если есть сохранённый прогресс) */}
        {!searchQuery.trim() && activeTab === 'all' && history.length > 0 && (
          <section>
            <div className="section-head">
              <h2>Продолжить</h2>
            </div>
            <div className="history-strip">
              {history.map((entry) => (
                <motion.div
                  key={entry.item.id}
                  whileTap={{ scale: 0.97 }}
                  className="bento-card history-card"
                  onClick={() => launchPlay(entry.item)}
                >
                  <div className="history-thumb">
                    {entry.item.backdrop && (
                      <img src={entry.item.backdrop} alt={entry.item.title} loading="lazy" />
                    )}
                    <div className="history-progress">
                      <div style={{ width: `${entry.pct}%` }} />
                    </div>
                  </div>
                  <div className="history-info">
                    <h4>{entry.item.title}</h4>
                    <span>Просмотрено {entry.pct}%</span>
                  </div>
                </motion.div>
              ))}
            </div>
          </section>
        )}

        {/* ЗАГОЛОВОК РАЗДЕЛА И ЖАНРЫ */}
        <section>
          <div className="section-head">
            <h2>
              {searchQuery.trim() ? `«${searchQuery.trim()}»` : headingMap[activeTab]}
            </h2>
            {!loading && <span className="section-count">{filteredList.length}</span>}
          </div>

          {genres.length > 2 && !loading && (
            <div className="pills-strip">
              {genres.map((g) => (
                <button
                  key={g}
                  className={`filter-pill ${selectedGenre === g ? 'active' : ''}`}
                  onClick={() => setSelectedGenre(g)}
                >
                  {g}
                </button>
              ))}
            </div>
          )}

          {/* СОСТОЯНИЯ: ЗАГРУЗКА / ОШИБКА / ПУСТО / СЕТКА */}
          {loading ? (
            <div className="poster-grid">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div key={idx} className="bento-card">
                  <div className="poster-frame skeleton" />
                  <div className="poster-meta">
                    <div className="skeleton" style={{ height: 15, width: '78%', borderRadius: 6, marginBottom: 8 }} />
                    <div className="skeleton" style={{ height: 11, width: '42%', borderRadius: 6 }} />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="bento-card empty-card">
              <h3>Нет ответа от каталога</h3>
              <p style={{ maxWidth: 320, fontSize: 14 }}>{error}</p>
              <button className="btn btn-white" onClick={loadData}>
                <RefreshCw size={15} /> Повторить
              </button>
            </div>
          ) : activeTab === 'movie' && provider !== 'tmdb' && !searchQuery.trim() ? (
            <div className="bento-card empty-card">
              <h3>Каталог фильмов</h3>
              <p style={{ maxWidth: 360, fontSize: 14 }}>
                Базовый источник TVMaze содержит только сериалы. Подключите бесплатный ключ TMDB в настройках, чтобы открыть полную базу фильмов на русском языке.
              </p>
              <button className="btn btn-white" onClick={() => setSettingsOpen(true)}>
                <KeyRound size={15} /> Подключить TMDB
              </button>
            </div>
          ) : gridItems.length === 0 ? (
            <div className="bento-card empty-card">
              <h3>Ничего не найдено</h3>
              <p style={{ fontSize: 14 }}>
                {activeTab === 'saved'
                  ? 'Нажимайте на закладку в карточках, чтобы собирать свою коллекцию.'
                  : 'Попробуйте другой запрос или сбросьте фильтр.'}
              </p>
            </div>
          ) : (
            <div className="poster-grid">
              {gridItems.map((item, idx) => (
                <motion.article
                  key={item.id}
                  className="bento-card poster-card"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.32,
                    delay: Math.min(idx * 0.025, 0.25),
                    ease: [0.22, 1, 0.36, 1]
                  }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => handleOpenItem(item)}
                >
                  <div className="poster-frame">
                    {item.poster && (
                      <img src={item.poster} alt={item.title} loading="lazy" />
                    )}
                    {item.rating && <span className="poster-score">{item.rating}</span>}
                  </div>
                  <div className="poster-meta">
                    <h3 className="poster-title">{item.title}</h3>
                    <div className="poster-sub">
                      {item.year}
                      {item.genres?.[0] ? ` · ${item.genres[0]}` : ''}
                    </div>
                  </div>
                </motion.article>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* ДЕТАЛЬНАЯ ШТОРКА ФИЛЬМА / СЕРИАЛА */}
      <AnimatePresence>
        {activeItem && (
          <motion.div
            className="sheet-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveItem(null)}
          >
            <motion.div
              className="sheet-panel"
              initial={{ y: 60, opacity: 0.4 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 70, opacity: 0 }}
              transition={SPRING}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sheet-hero">
                {activeItem.backdrop && (
                  <img src={activeItem.backdrop} alt={activeItem.title} />
                )}
                <button
                  className="sheet-close"
                  onClick={() => setActiveItem(null)}
                  aria-label="Закрыть"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="sheet-content">
                <div className="meta-line">
                  {activeItem.rating && (
                    <span className="rating-tag">
                      <Star size={13} fill="#FFFFFF" /> {activeItem.rating}
                    </span>
                  )}
                  <span>{activeItem.catLabel}</span>
                  <span>·</span>
                  <span>{activeItem.year}</span>
                  {activeItem.runtime && (
                    <>
                      <span>·</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Clock size={12} /> {activeItem.runtime} мин
                      </span>
                    </>
                  )}
                </div>

                <h2>{activeItem.title}</h2>
                {activeItem.genres?.length > 0 && (
                  <p style={{ fontSize: 13, color: '#9CA3AF', marginBottom: 14 }}>
                    {activeItem.genres.join(' · ')}
                  </p>
                )}

                <div className="actions-row" style={{ marginBottom: 18 }}>
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    className="btn btn-white"
                    onClick={() => launchPlay(activeItem, activeItem)}
                  >
                    <Play size={15} fill="currentColor" />
                    {customStreams[activeItem.id]
                      ? 'Смотреть поток'
                      : activeItem.trailerKey
                        ? 'Трейлер'
                        : 'Добавить поток'}
                  </motion.button>

                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    className="btn btn-subtle"
                    onClick={() => setStreamInputOpen((v) => !v)}
                  >
                    <Link2 size={15} /> Поток
                  </motion.button>

                  <motion.button
                    whileTap={{ scale: 0.94 }}
                    className="btn btn-subtle btn-icon-only"
                    onClick={() => toggleSave(activeItem)}
                    aria-label="Сохранить"
                  >
                    {isSaved(activeItem.id) ? <Check size={17} /> : <Bookmark size={17} />}
                  </motion.button>
                </div>

                {/* ПОЛЕ СВОЕЙ ССЫЛКИ (.m3u8 / .mp4) */}
                <AnimatePresence>
                  {streamInputOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      style={{ overflow: 'hidden', marginBottom: 18 }}
                    >
                      <div
                        style={{
                          padding: 14,
                          borderRadius: 16,
                          background: 'rgba(255,255,255,0.03)',
                          border: '1px solid rgba(255,255,255,0.08)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 10
                        }}
                      >
                        <span style={{ fontSize: 12, color: '#9CA3AF' }}>
                          Прямая ссылка на видео (.m3u8 или .mp4)
                        </span>
                        <input
                          className="field-input"
                          value={streamUrlDraft}
                          onChange={(e) => setStreamUrlDraft(e.target.value)}
                          placeholder="https://.../playlist.m3u8"
                        />
                        <div className="actions-row">
                          <button
                            className="btn btn-white"
                            style={{ padding: '9px 16px', fontSize: 13 }}
                            onClick={() => saveCustomStream(activeItem.id)}
                          >
                            Сохранить ссылку
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <p style={{ fontSize: 14 }}>{activeItem.overview}</p>

                {/* АКТЁРЫ */}
                {activeItem.cast?.length > 0 && (
                  <div className="sheet-section">
                    <span className="sheet-label">В ролях</span>
                    <div className="cast-strip">
                      {activeItem.cast.map((p) => (
                        <div key={p.id} className="cast-item">
                          {p.photo ? (
                            <img className="cast-avatar" src={p.photo} alt={p.name} loading="lazy" />
                          ) : (
                            <div className="cast-avatar" />
                          )}
                          <div className="cast-name">{p.name}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* СЕРИИ (TVMaze) */}
                {activeItem.episodes?.length > 0 && (
                  <div className="sheet-section">
                    <span className="sheet-label">Последние серии</span>
                    <div className="episode-list">
                      {activeItem.episodes.map((ep) => (
                        <div key={ep.id} className="episode-row">
                          <span style={{ color: '#FFFFFF', fontWeight: 500 }}>
                            <span style={{ color: '#9CA3AF', marginRight: 8 }}>{ep.code}</span>
                            {ep.name}
                          </span>
                          {ep.runtime && <span style={{ color: '#6B7280' }}>{ep.runtime} мин</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* ПОХОЖИЕ (TMDB) */}
                {activeItem.similar?.length > 0 && (
                  <div className="sheet-section">
                    <span className="sheet-label">Похожие</span>
                    <div className="cast-strip">
                      {activeItem.similar.map((sim) => (
                        <div
                          key={sim.id}
                          style={{ flex: '0 0 104px', cursor: 'pointer' }}
                          onClick={() => handleOpenItem(sim)}
                        >
                          <img
                            src={sim.poster}
                            alt={sim.title}
                            style={{
                              width: 104,
                              height: 152,
                              borderRadius: 14,
                              objectFit: 'cover',
                              border: '1px solid rgba(255,255,255,0.08)',
                              marginBottom: 6
                            }}
                          />
                          <div className="cast-name" style={{ textAlign: 'left' }}>
                            {sim.title}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {detailsLoading && (
                  <p style={{ fontSize: 12, color: '#6B7280', marginTop: 14 }}>
                    Загружаем подробности...
                  </p>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* НАСТРОЙКИ КАТАЛОГА (TMDB) */}
      <AnimatePresence>
        {settingsOpen && (
          <motion.div
            className="sheet-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSettingsOpen(false)}
          >
            <motion.div
              className="sheet-panel"
              style={{ padding: '24px 20px 30px' }}
              initial={{ y: 60, opacity: 0.4 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 60, opacity: 0 }}
              transition={SPRING}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <h2 style={{ fontSize: 22 }}>Каталог</h2>
                <button
                  className="glass-icon-btn"
                  style={{ width: 36, height: 36 }}
                  onClick={() => setSettingsOpen(false)}
                >
                  <X size={17} />
                </button>
              </div>

              <p style={{ fontSize: 14, marginBottom: 16 }}>
                Вставьте бесплатный API-ключ или Read Access Token с <strong>themoviedb.org</strong> — приложение сразу переключится на полную русскоязычную базу фильмов, сериалов и трейлеров.
              </p>

              <span className="sheet-label">TMDB API Key / Token</span>
              <input
                className="field-input"
                value={tmdbDraft}
                onChange={(e) => setTmdbDraft(e.target.value)}
                placeholder="Вставьте ключ TMDB..."
              />

              {keyStatus && (
                <p style={{ fontSize: 13, color: '#E5E7EB', marginTop: 10 }}>{keyStatus}</p>
              )}

              <div className="actions-row" style={{ marginTop: 16 }}>
                <button
                  className="btn btn-white"
                  disabled={checkingKey}
                  onClick={handleSaveTmdbKey}
                >
                  {checkingKey ? 'Проверяем...' : 'Подключить'}
                </button>
                {history.length > 0 && (
                  <button
                    className="btn btn-subtle"
                    onClick={() => {
                      setHistory([]);
                      localStorage.removeItem('zona_history_v2');
                      setKeyStatus('История просмотров очищена.');
                    }}
                  >
                    <Trash2 size={15} /> Очистить историю
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ПЛЕЕР */}
      <AnimatePresence>
        {playerSession && (
          <VideoPlayer
            session={playerSession}
            onProgress={handleWatchProgress}
            onClose={() => setPlayerSession(null)}
          />
        )}
      </AnimatePresence>
    </>
  );
}

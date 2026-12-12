import React, { useEffect, useMemo, useState } from 'react';
import {
  Play,
  Bookmark,
  Star,
  Download,
  Check,
  ChevronRight,
  X
} from 'lucide-react';
import Navbar from './components/Navbar.jsx';
import VideoPlayer from './components/VideoPlayer.jsx';
import { fetchCatalog, searchCatalog, FALLBACK_CATALOG } from './api/tmdb.js';

const AUDIO_TRACKS = ['Дубляж Studio', 'Оригинал + Sub', 'Многоголосый'];

const TAB_HEADINGS = {
  all: 'Популярное сейчас',
  movie: 'Фильмы в 4K',
  series: 'Сериалы',
  game: 'Игры',
  tv: 'Прямой эфир ТВ',
  saved: 'Избранное'
};

export default function App() {
  const [activeTab, setActiveTab] = useState('all');
  const [sortBy, setSortBy] = useState('popular');
  const [searchQuery, setSearchQuery] = useState('');
  const [items, setItems] = useState(FALLBACK_CATALOG);
  const [loading, setLoading] = useState(false);

  const [selectedItem, setSelectedItem] = useState(null);
  const [selectedQuality, setSelectedQuality] = useState('');
  const [selectedAudio, setSelectedAudio] = useState(AUDIO_TRACKS[0]);
  const [playingItem, setPlayingItem] = useState(null);

  const [savedIds, setSavedIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('zona_saved') || '[]');
    } catch {
      return [];
    }
  });

  const [downloads, setDownloads] = useState([
    { id: 'd1', name: 'Severance.S02.4K.mkv', progress: 76 },
    { id: 'd2', name: 'Blade.Runner.2049.HDR.mkv', progress: 42 }
  ]);

  // Загрузка каталога и живой поиск
  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      const data = searchQuery.trim()
        ? await searchCatalog(searchQuery)
        : await fetchCatalog(activeTab === 'saved' ? 'all' : activeTab);
      if (active) {
        setItems(data);
        setLoading(false);
      }
    }, searchQuery ? 320 : 0);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [activeTab, searchQuery]);

  // Сохранение избранного
  const toggleSave = (id) => {
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      localStorage.setItem('zona_saved', JSON.stringify(next));
      return next;
    });
  };

  // Микроанимация подсветки границ по координатам указателя
  const handleCardMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  // Фильтрация и сортировка каталога
  const visibleItems = useMemo(() => {
    let list = [...items];
    if (activeTab === 'saved') {
      list = list.filter((i) => savedIds.includes(i.id));
    } else if (activeTab !== 'all' && !searchQuery) {
      list = list.filter((i) => i.category === activeTab);
    }

    if (sortBy === 'rating') list.sort((a, b) => b.rating - a.rating);
    else if (sortBy === 'new') list.sort((a, b) => String(b.year).localeCompare(String(a.year)));
    else list.sort((a, b) => b.seeds - a.seeds);

    return list;
  }, [items, activeTab, savedIds, sortBy, searchQuery]);

  const heroItem = items[0] || FALLBACK_CATALOG[0];

  const openDetails = (item) => {
    setSelectedItem(item);
    setSelectedQuality(item.qualities?.[0] || item.quality);
  };

  const addDownload = (item) => {
    setDownloads((prev) => [
      { id: String(Date.now()), name: `${item.title} (${selectedQuality || item.quality})`, progress: 12 },
      ...prev.slice(0, 2)
    ]);
    setSelectedItem(null);
  };

  return (
    <>
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      <main className="app-container">
        {/* ВЕРХНЯЯ BENTO-ЗОНА */}
        {!searchQuery && activeTab === 'all' && (
          <section className="bento-grid">
            <article
              className="bento-card hero-card"
              onMouseMove={handleCardMove}
              onClick={() => openDetails(heroItem)}
            >
              <div
                className="hero-bg"
                style={{
                  backgroundImage: heroItem.poster
                    ? `url(${heroItem.poster})`
                    : heroItem.gradient
                }}
              />
              <div className="hero-scrim" />
              <div className="hero-content">
                <div className="badge-row">
                  <span className="badge badge-solid">
                    <Star size={11} fill="currentColor" /> {heroItem.rating}
                  </span>
                  <span className="badge">{heroItem.quality}</span>
                  <span className="badge">Выбор недели</span>
                </div>
                <h1 className="hero-title">{heroItem.title}</h1>
                <p className="hero-desc">{heroItem.overview}</p>
                <div className="btn-group">
                  <button
                    className="btn btn-primary"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPlayingItem(heroItem);
                    }}
                  >
                    <Play size={15} fill="currentColor" /> Смотреть
                  </button>
                  <button
                    className="btn btn-glass"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSave(heroItem.id);
                    }}
                  >
                    {savedIds.includes(heroItem.id) ? <Check size={15} /> : <Bookmark size={15} />}
                    {savedIds.includes(heroItem.id) ? 'В избранном' : 'Сохранить'}
                  </button>
                </div>
              </div>
            </article>

            {/* Правые Bento-виджеты */}
            <div className="side-stack">
              <div className="bento-card widget-card" onMouseMove={handleCardMove}>
                <div className="widget-header">
                  <span className="widget-label">Поток и загрузки</span>
                  <span className="live-indicator">P2P активен</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {downloads.slice(0, 2).map((dl) => (
                    <div key={dl.id}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                        <span style={{ color: '#FFF', maxWidth: '75%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {dl.name}
                        </span>
                        <span style={{ color: '#9CA3AF' }}>{dl.progress}%</span>
                      </div>
                      <div className="progress-bar">
                        <div style={{ width: `${dl.progress}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bento-card widget-card" onMouseMove={handleCardMove}>
                <div className="widget-header">
                  <span className="widget-label">Продолжить</span>
                  <span style={{ fontSize: 11, color: '#9CA3AF' }}>Автосохранение</span>
                </div>
                <div
                  className="continue-row"
                  onClick={() => setPlayingItem(FALLBACK_CATALOG[1])}
                >
                  <div className="continue-play">
                    <Play size={15} fill="#FFF" />
                  </div>
                  <div className="continue-meta">
                    <h4>{FALLBACK_CATALOG[1].title}</h4>
                    <span>S02 · E07 · Осталось 18 мин</span>
                    <div className="progress-bar">
                      <div style={{ width: '68%' }} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* КАТАЛОГ BENTO GRID */}
        <section>
          <div className="section-head">
            <div>
              <h2>
                {searchQuery ? `Поиск: «${searchQuery}»` : TAB_HEADINGS[activeTab]}
              </h2>
              <p>
                {loading
                  ? 'Обновляем каталог...'
                  : `${visibleItems.length} позиций · высокая контрастность и мгновенный старт`}
              </p>
            </div>

            <div className="filter-row">
              {[
                { id: 'popular', label: 'В тренде' },
                { id: 'rating', label: 'По рейтингу' },
                { id: 'new', label: 'Новинки' }
              ].map((s) => (
                <button
                  key={s.id}
                  className={`chip ${sortBy === s.id ? 'active' : ''}`}
                  onClick={() => setSortBy(s.id)}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="bento-grid">
            {visibleItems.length === 0 ? (
              <div
                className="bento-card"
                style={{ gridColumn: '1 / -1', padding: 48, textAlign: 'center' }}
              >
                <h3 style={{ marginBottom: 8 }}>Список пока пуст</h3>
                <p>Измените фильтр или добавьте фильмы в избранное.</p>
              </div>
            ) : (
              visibleItems.map((item) => (
                <article
                  key={item.id}
                  className={`bento-card media-card ${
                    item.wide && activeTab === 'all' && !searchQuery ? 'wide' : ''
                  }`}
                  onMouseMove={handleCardMove}
                  onClick={() => openDetails(item)}
                >
                  <div
                    className="media-poster"
                    style={{
                      backgroundImage: item.poster ? `url(${item.poster})` : item.gradient
                    }}
                  >
                    <span className="badge">{item.catLabel}</span>
                    <span className="badge badge-solid">
                      <Star size={10} fill="currentColor" /> {item.rating}
                    </span>
                  </div>

                  <div className="media-body">
                    <div>
                      <h3 className="media-title">{item.title}</h3>
                      <div className="media-sub">
                        <span>{item.year}</span>
                        <span>•</span>
                        <span>{item.quality}</span>
                        <span>•</span>
                        <span>{item.size}</span>
                      </div>
                    </div>

                    <div className="media-foot">
                      <span>▲ {item.seeds.toLocaleString('ru-RU')} сидов</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', color: '#FFF', fontWeight: 500 }}>
                        Открыть <ChevronRight size={14} />
                      </span>
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      </main>

      {/* МОДАЛЬНОЕ ОКНО КАРТОЧКИ */}
      {selectedItem && (
        <div className="modal-overlay" onClick={() => setSelectedItem(null)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div
              className="modal-hero"
              style={{
                backgroundImage: selectedItem.poster
                  ? `url(${selectedItem.poster})`
                  : selectedItem.gradient
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  className="icon-pill-btn"
                  onClick={() => setSelectedItem(null)}
                  aria-label="Закрыть"
                >
                  <X size={17} />
                </button>
              </div>
              <div className="badge-row">
                <span className="badge badge-solid">
                  <Star size={11} fill="currentColor" /> {selectedItem.rating}
                </span>
                <span className="badge">{selectedItem.catLabel}</span>
                <span className="badge">{selectedItem.year}</span>
              </div>
            </div>

            <div className="modal-body">
              <h2>{selectedItem.title}</h2>
              <p style={{ fontSize: 14 }}>{selectedItem.overview}</p>

              <div className="option-block">
                <label>Качество потока</label>
                <div className="filter-row">
                  {(selectedItem.qualities || [selectedItem.quality]).map((q) => (
                    <button
                      key={q}
                      className={`chip ${selectedQuality === q ? 'active' : ''}`}
                      onClick={() => setSelectedQuality(q)}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              <div className="option-block">
                <label>Озвучка</label>
                <div className="filter-row">
                  {AUDIO_TRACKS.map((track) => (
                    <button
                      key={track}
                      className={`chip ${selectedAudio === track ? 'active' : ''}`}
                      onClick={() => setSelectedAudio(track)}
                    >
                      {track}
                    </button>
                  ))}
                </div>
              </div>

              <div className="btn-group" style={{ marginTop: 24 }}>
                <button
                  className="btn btn-primary"
                  onClick={() => {
                    setPlayingItem(selectedItem);
                    setSelectedItem(null);
                  }}
                >
                  <Play size={15} fill="currentColor" /> Смотреть
                </button>
                <button
                  className="btn btn-glass"
                  onClick={() => addDownload(selectedItem)}
                >
                  <Download size={15} /> В загрузки
                </button>
                <button
                  className="btn btn-glass"
                  onClick={() => toggleSave(selectedItem.id)}
                >
                  {savedIds.includes(selectedItem.id) ? <Check size={15} /> : <Bookmark size={15} />}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ПОЛНОЭКРАННЫЙ ПЛЕЕР */}
      {playingItem && (
        <VideoPlayer
          item={playingItem}
          quality={selectedQuality}
          onClose={() => setPlayingItem(null)}
        />
      )}
    </>
  );
}

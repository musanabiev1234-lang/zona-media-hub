import React, { useState } from 'react';
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';
import { Search, SlidersHorizontal, X } from 'lucide-react';

const TABS = [
  { id: 'all', label: 'Обзор' },
  { id: 'movie', label: 'Фильмы' },
  { id: 'series', label: 'Сериалы' },
  { id: 'saved', label: 'Моё' }
];

export default function Navbar({
  activeTab,
  onTabChange,
  searchQuery,
  onSearchChange,
  onOpenSettings,
  isTmdbActive
}) {
  const [searchOpen, setSearchOpen] = useState(false);

  const toggleSearch = () => {
    if (searchOpen && searchQuery) {
      onSearchChange('');
    }
    setSearchOpen((prev) => !prev);
  };

  return (
    <header className="nav-shell">
      <div className="nav-row">
        <LayoutGroup id="main-navbar">
          <nav className="glass-capsule" aria-label="Навигация">
            {TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  className={`nav-tab ${active ? 'active' : ''}`}
                  onClick={() => onTabChange(tab.id)}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active-pill"
                      className="nav-tab-indicator"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    />
                  )}
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </LayoutGroup>

        <motion.button
          whileTap={{ scale: 0.92 }}
          className={`glass-icon-btn ${searchOpen ? 'active' : ''}`}
          onClick={toggleSearch}
          aria-label="Поиск"
        >
          {searchOpen ? <X size={18} /> : <Search size={18} />}
        </motion.button>

        <motion.button
          whileTap={{ scale: 0.92 }}
          className="glass-icon-btn"
          onClick={onOpenSettings}
          aria-label="Настройки каталога"
        >
          <SlidersHorizontal size={17} />
          {isTmdbActive && <span className="status-pip" />}
        </motion.button>
      </div>

      <AnimatePresence>
        {searchOpen && (
          <motion.div
            className="search-bar-glass"
            initial={{ opacity: 0, y: -10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 440, damping: 32 }}
          >
            <Search size={17} color="#9CA3AF" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Поиск по каталогу..."
            />
            {searchQuery && (
              <button
                onClick={() => onSearchChange('')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#9CA3AF',
                  cursor: 'pointer',
                  display: 'flex'
                }}
                aria-label="Очистить"
              >
                <X size={16} />
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

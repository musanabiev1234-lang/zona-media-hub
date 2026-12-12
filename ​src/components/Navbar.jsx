import React, { useState } from 'react';
import { Search, X } from 'lucide-react';

const TABS = [
  { id: 'all', label: 'Обзор' },
  { id: 'movie', label: 'Фильмы' },
  { id: 'series', label: 'Сериалы' },
  { id: 'game', label: 'Игры' },
  { id: 'tv', label: 'ТВ' },
  { id: 'saved', label: 'Избранное' }
];

export default function Navbar({ activeTab, onTabChange, searchQuery, onSearchChange }) {
  const [searchOpen, setSearchOpen] = useState(false);

  const toggleSearch = () => {
    if (searchOpen && searchQuery) {
      onSearchChange('');
    }
    setSearchOpen((prev) => !prev);
  };

  return (
    <header className="navbar-wrap">
      <nav className="navbar-capsule" aria-label="Основная навигация">
        <button className="brand" onClick={() => onTabChange('all')}>
          <span className="brand-dot" />
          <span>ZONA</span>
        </button>

        <div className="nav-scroll">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              className={`nav-pill ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => onTabChange(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          className={`icon-pill-btn ${searchOpen ? 'active' : ''}`}
          onClick={toggleSearch}
          aria-label="Поиск"
        >
          {searchOpen ? <X size={16} /> : <Search size={16} />}
        </button>
      </nav>

      {searchOpen && (
        <div className="search-capsule">
          <Search size={16} color="#9CA3AF" />
          <input
            type="text"
            autoFocus
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Название фильма, сериала или канала..."
          />
          {searchQuery && (
            <button
              className="icon-pill-btn"
              style={{ width: 26, height: 26 }}
              onClick={() => onSearchChange('')}
              aria-label="Очистить"
            >
              <X size={13} />
            </button>
          )}
        </div>
      )}
    </header>
  );
}

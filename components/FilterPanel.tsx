'use client';

import { useState, useMemo, useEffect, useRef } from 'react';
import type { TrailCardData } from '@/types/trail';
import { FILTER_GROUPS, filterLabel, filterTrails } from '@/lib/filters';
import TrailCard from './TrailCard';

export default function FilterPanel({ trails }: { trails: TrailCardData[] }) {
  // --- Filter state ---
  const [activeFilters, setActiveFilters] = useState<string[]>([]);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const filterBarRef = useRef<HTMLDivElement>(null);
  const dropdownButtonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (filterBarRef.current && !filterBarRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close dropdown on Escape and restore focus to trigger button
  useEffect(() => {
    if (!openDropdown) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        const label = openDropdown;
        setOpenDropdown(null);
        if (label) dropdownButtonRefs.current.get(label)?.focus();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [openDropdown]);

  function toggleFilter(value: string) {
    setActiveFilters(prev =>
      prev.includes(value) ? prev.filter(f => f !== value) : [...prev, value]
    );
  }

  const displayedTrails = useMemo(() => filterTrails(trails, activeFilters), [trails, activeFilters]);


  return (
    <>
      {/* Filter dropdowns */}
      <div ref={filterBarRef} className="flex flex-wrap justify-center gap-3 mb-4">
        {FILTER_GROUPS.map(group => (
          <div key={group.label} className="relative">
            <button
              ref={el => {
                if (el) dropdownButtonRefs.current.set(group.label, el);
              }}
              aria-expanded={openDropdown === group.label}
              aria-controls={`filter-dropdown-${group.label}`}
              aria-haspopup="listbox"
              className={`px-4 py-2 rounded border-2 border-brand-dark text-sm font-medium transition-colors ${
                openDropdown === group.label
                  ? 'bg-brand-dark text-white'
                  : 'bg-transparent text-brand-dark hover:bg-brand-dark hover:text-white'
              }`}
              onClick={() => setOpenDropdown(o => o === group.label ? null : group.label)}
            >
              {group.label} <span aria-hidden="true" className="ml-1">▾</span>
            </button>
            {openDropdown === group.label && (
              <div
                id={`filter-dropdown-${group.label}`}
                role="listbox"
                aria-label={`${group.label} filter options`}
                className="absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 min-w-[180px]"
              >
                {group.options.map(opt => (
                  <label key={opt.value} className="flex items-center gap-2 px-4 py-2 cursor-pointer hover:bg-brand-pale text-sm">
                    <input
                      type="checkbox"
                      checked={activeFilters.includes(opt.value)}
                      onChange={() => toggleFilter(opt.value)}
                      className="accent-brand-light"
                    />
                    {opt.label}
                  </label>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {activeFilters.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <span className="font-semibold text-sm text-[#2D3748]">Selected filters:</span>
          {activeFilters.map(f => (
            <button
              key={f}
              onClick={() => toggleFilter(f)}
              aria-label={`Remove ${filterLabel(f)} filter`}
              className="flex items-center gap-1 px-3 py-1 rounded-full bg-brand-light text-white text-sm hover:opacity-80"
            >
              {filterLabel(f)} <span aria-hidden="true" className="text-xs">×</span>
            </button>
          ))}
          <button
            onClick={() => setActiveFilters([])}
            className="ml-2 text-sm text-gray-500 underline hover:text-gray-700"
          >
            Clear all
          </button>
        </div>
      )}

      <hr className="border-[#ACACAC] mb-4" />

      {/* Trail count */}
      <p aria-live="polite" aria-atomic="true" className="text-sm text-gray-500 mb-4">
        Showing {displayedTrails.length} of {trails.length} trails
      </p>

      {/* Trail cards */}
      <div>
        {displayedTrails.map(trail => (
          <TrailCard
            key={trail.trailId}
            card={trail}
          />
        ))}
        {displayedTrails.length === 0 && (
          <div className="text-center py-16 flex flex-col items-center gap-4">
            <i className="fas fa-map-signs text-4xl text-gray-300" aria-hidden="true" />
            <p className="text-gray-600 font-medium">No trails match your filters.</p>
            <p className="text-gray-400 text-sm">Try removing a filter or clearing all.</p>
            <button
              onClick={() => setActiveFilters([])}
              className="px-4 py-2 rounded-lg bg-brand-dark text-white text-sm font-medium hover:bg-brand-mid transition-colors"
            >
              Clear all filters
            </button>
          </div>
        )}
      </div>
    </>
  );
}

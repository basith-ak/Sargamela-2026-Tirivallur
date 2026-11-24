'use client';

import { useState, useEffect, useCallback } from 'react';
import Header from '@/components/Header';
import NavBar from '@/components/NavBar';
import Footer from '@/components/Footer';
import LoadingSpinner from '@/components/LoadingSpinner';
import { ChevronRight, ChevronDown } from 'lucide-react';
import { CategoryMatrix, Category } from '@/types';

export default function DetailsPage() {
  const [selectedCat, setSelectedCat] = useState<string>('');
  const [matrix, setMatrix] = useState<CategoryMatrix | null>(null);
  const [loading, setLoading] = useState(true);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);

  const fetchMatrix = useCallback(async (catId?: string) => {
    setLoading(true);
    try {
      const url = catId ? `/api/details?category=${catId}&t=${Date.now()}` : `/api/details?t=${Date.now()}`;
      const res = await fetch(url, { cache: 'no-store' });
      const data = await res.json();
      setMatrix(data.matrix);
      const fetchedCats = data.categories || [];
      setCategories(fetchedCats);
      if (!catId && fetchedCats.length > 0) {
        setSelectedCat(fetchedCats[0].id);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMatrix();
  }, [fetchMatrix]);

  const onSelectCategory = (catId: string) => {
    setSelectedCat(catId);
    setDropdownOpen(false);
    fetchMatrix(catId);
  };

  const currentCategory = categories.find((c) => c.id === selectedCat) || matrix?.category || categories[0];

  // Find max points per column for highlighting
  const columnMaxes: (number | null)[] = [];
  if (matrix && matrix.items) {
    matrix.items.forEach((_, colIdx) => {
      const vals = matrix.rows
        .map((r) => r.cells[colIdx]?.points)
        .filter((v): v is number => v !== null && v !== undefined && v > 0);
      columnMaxes.push(vals.length > 0 ? Math.max(...vals) : null);
    });
  }

  return (
    <div className="min-h-screen bg-bgpage flex flex-col">
      <Header onRefresh={() => fetchMatrix(selectedCat)} />
      <NavBar />

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-6">
        {/* Breadcrumb + Category Selector */}
        <div className="mb-5">
          <div className="flex items-center gap-2 text-xs text-gray-500 mb-1">
            <span className="font-oswald font-black uppercase tracking-widest text-gray-700">Category</span>
            <ChevronRight size={14} className="text-crimson" />
          </div>

          <div className="relative inline-block">
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center gap-2 font-oswald font-black text-2xl sm:text-3xl text-crimson hover:text-crimson-dark transition-colors"
            >
              <span>{currentCategory?.name ?? 'Select Category'}</span>
              <ChevronDown size={22} className={`transition-transform duration-200 ${dropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {/* Gold underline */}
            <div className="h-0.5 w-full bg-gradient-to-r from-gold to-gold-dark rounded mt-1" />

            {/* Dropdown */}
            {dropdownOpen && (
              <div className="absolute top-full left-0 mt-2 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-30 min-w-[200px]">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => onSelectCategory(cat.id)}
                    className={`w-full text-left px-5 py-3 font-oswald font-semibold tracking-wide transition-colors flex items-center justify-between ${
                      (selectedCat || currentCategory?.id) === cat.id
                        ? 'bg-crimson text-white'
                        : 'text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <span>{cat.name}</span>
                    {cat.malayalamName && (
                      <span className={`text-xs ${(selectedCat || currentCategory?.id) === cat.id ? 'text-white/80' : 'text-gray-400'}`}>
                        {cat.malayalamName}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Table */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <LoadingSpinner size={48} />
          </div>
        ) : !matrix || matrix.items.length === 0 ? (
          <div className="bg-white rounded-xl p-10 text-center card-shadow">
            <p className="text-gray-400 font-oswald text-lg">No competition items in this category yet</p>
          </div>
        ) : (
          <div className="bg-white rounded-xl card-shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="results-table w-full text-sm">
                <thead>
                  <tr>
                    {/* Madrasa column header */}
                    <th
                      className="sticky-col bg-maroon text-white px-4 py-3 text-left font-oswald font-bold text-xs tracking-widest uppercase whitespace-nowrap shadow-sm"
                      style={{ minWidth: '120px' }}
                    >
                      <span style={{ fontFamily: 'Noto Sans Malayalam, sans-serif' }}>മദ്റസ</span>
                    </th>

                    {/* Item column headers - vertical text */}
                    {matrix.items.map((item) => (
                      <th
                        key={item.id}
                        className="bg-maroon text-white px-2 py-3"
                        style={{ minWidth: '46px', height: '140px', verticalAlign: 'bottom' }}
                        title={`${item.name} (${item.type})`}
                      >
                        <div className="vertical-text px-1 flex flex-col items-center">
                          <span>{item.malayalamName || item.name}</span>
                        </div>
                      </th>
                    ))}

                    {/* Total column if showTotal is true */}
                    {matrix.category.showTotal && (
                      <th
                        className="px-3 py-3 text-white font-oswald font-bold text-xs tracking-widest uppercase"
                        style={{ background: '#C93044', minWidth: '70px' }}
                      >
                        Total
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {matrix.rows.map((row, rowIdx) => (
                    <tr
                      key={row.zone.id}
                      className={rowIdx % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}
                    >
                      {/* Zone name - sticky */}
                      <td
                        className={`sticky-col px-4 py-3 font-oswald font-bold capitalize text-gray-800 whitespace-nowrap border-r border-gray-200 ${
                          rowIdx % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                        }`}
                      >
                        <div>{row.zone.displayName || row.zone.name}</div>
                        {row.zone.malayalamName && (
                          <div className="text-xs text-gray-400" style={{ fontFamily: 'Noto Sans Malayalam, sans-serif' }}>
                            {row.zone.malayalamName}
                          </div>
                        )}
                      </td>

                      {/* Result cells */}
                      {row.cells.map((cell, colIdx) => {
                        const isTopScore =
                          cell.points !== null &&
                          cell.points > 0 &&
                          columnMaxes[colIdx] !== null &&
                          cell.points === columnMaxes[colIdx];

                        const posSuffix = cell.position === 1 ? 'st' : cell.position === 2 ? 'nd' : cell.position === 3 ? 'rd' : 'th';
                        const tooltipText = cell.position
                          ? `${cell.position}${posSuffix} Place${cell.grade ? ` (Grade ${cell.grade})` : ''} — ${cell.points} pts`
                          : cell.grade
                          ? `Grade ${cell.grade} — ${cell.points} pts`
                          : cell.points !== null
                          ? `${cell.points} pts`
                          : undefined;

                        return (
                          <td
                            key={colIdx}
                            title={tooltipText}
                            className={`text-center px-2 py-2.5 transition-colors ${
                              isTopScore ? 'bg-green-600 text-white font-bold' : 'text-gray-700'
                            }`}
                          >
                            {cell.points !== null ? (
                              <div className="flex flex-col items-center justify-center leading-tight">
                                {/* Position with proper ordinal suffix */}
                                {cell.position ? (
                                  <span className={`font-mono-num font-bold text-sm ${isTopScore ? 'text-white' : 'text-crimson'}`}>
                                    {cell.position}
                                    <sup className={`text-[9px] font-semibold ml-0.5 ${isTopScore ? 'text-white/90' : 'text-crimson'}`}>
                                      {posSuffix}
                                    </sup>
                                  </span>
                                ) : cell.grade ? (
                                  <span className={`font-mono-num font-bold text-sm ${isTopScore ? 'text-white' : 'text-blue-600'}`}>
                                    {cell.grade}
                                  </span>
                                ) : null}

                                {/* Optional grade badge if both position and grade are present */}
                                {cell.position && cell.grade && (
                                  <span className={`text-[9px] font-bold px-1 rounded mt-0.5 ${isTopScore ? 'bg-white/20 text-white' : 'text-blue-600'}`}>
                                    {cell.grade}
                                  </span>
                                )}

                                {/* Points display */}
                                <span className={`text-[9px] font-mono leading-none mt-0.5 ${isTopScore ? 'text-white/80' : 'text-gray-400'}`}>
                                  {cell.points}{cell.points === 1 ? 'pt' : 'pts'}
                                </span>
                              </div>
                            ) : (
                              <span className="text-gray-300 font-mono-num">–</span>
                            )}
                          </td>
                        );
                      })}

                      {/* Total column */}
                      {matrix.category.showTotal && (
                        <td className="text-center px-3 py-3 bg-red-50/70 border-l border-red-100">
                          <span className="font-mono-num font-black text-crimson text-base">
                            {row.total}
                          </span>
                        </td>
                      )}
                    </tr>
                  ))}
                  {matrix.rows.length === 0 && (
                    <tr>
                      <td colSpan={matrix.items.length + (matrix.category.showTotal ? 2 : 1)} className="p-8 text-center text-gray-400">
                        No active madrasas found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Legend */}
            <div className="px-4 py-3 border-t border-gray-100 bg-gray-50 flex flex-wrap items-center gap-4 text-xs text-gray-500">
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 bg-green-600 rounded" />
                <span>Top score in column</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-crimson font-mono-num font-bold">1<sup className="text-[9px]">st</sup></span>
                <span>Position</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-gray-400 font-mono text-[10px]">10pts</span>
                <span>Points earned</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-gray-300 font-mono-num font-bold">–</span>
                <span>No points</span>
              </div>
              {matrix.category.showTotal && (
                <div className="flex items-center gap-1.5 ml-auto text-crimson font-medium">
                  <span>Sorted by Total Points (descending)</span>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

'use client';

import { useState, useEffect, useCallback } from 'react';
import Header from '@/components/Header';
import NavBar from '@/components/NavBar';
import Footer from '@/components/Footer';
import LoadingSpinner from '@/components/LoadingSpinner';
import { ChevronRight, ChevronDown } from 'lucide-react';
import { CategoryMatrix, Category } from '@/types';

const CATEGORY_IDS = [
  { id: 'c01', name: 'Kids' },
  { id: 'c02', name: 'Children' },
  { id: 'c03', name: 'Juniors' },
  { id: 'c04', name: 'Seniors' },
  { id: 'c05', name: 'General' },
];

export default function DetailsPage() {
  const [selectedCat, setSelectedCat] = useState('c01');
  const [matrix, setMatrix] = useState<CategoryMatrix | null>(null);
  const [loading, setLoading] = useState(true);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);

  const fetchMatrix = useCallback(async (catId: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/details?category=${catId}`);
      const data = await res.json();
      setMatrix(data.matrix);
      setCategories(data.categories ?? []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchMatrix(selectedCat); }, [fetchMatrix, selectedCat]);

  const selectedCategory = categories.find(c => c.id === selectedCat) ?? CATEGORY_IDS.find(c => c.id === selectedCat);

  // Find max points per column for highlighting
  const columnMaxes: (number | null)[] = [];
  if (matrix) {
    matrix.items.forEach((_, colIdx) => {
      const vals = matrix.rows.map(r => r.cells[colIdx]?.points).filter(v => v !== null && v !== undefined) as number[];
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
              {(selectedCategory as any)?.name ?? 'Select'}
              <ChevronDown size={22} className={`transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {/* Gold underline */}
            <div className="h-0.5 w-full bg-gradient-to-r from-gold to-gold-dark rounded mt-1" />

            {/* Dropdown */}
            {dropdownOpen && (
              <div className="absolute top-full left-0 mt-2 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-20 min-w-[180px]">
                {CATEGORY_IDS.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => { setSelectedCat(cat.id); setDropdownOpen(false); }}
                    className={`w-full text-left px-5 py-3 font-oswald font-semibold tracking-wide transition-colors ${
                      selectedCat === cat.id
                        ? 'bg-crimson text-white'
                        : 'text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    {cat.name}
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
        ) : !matrix ? (
          <div className="bg-white rounded-xl p-10 text-center card-shadow">
            <p className="text-gray-400 font-oswald text-lg">No data available</p>
          </div>
        ) : (
          <div className="bg-white rounded-xl card-shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="results-table w-full text-sm">
                <thead>
                  <tr>
                    {/* Zone column header */}
                    <th
                      className="sticky-col bg-maroon text-white px-4 py-3 text-left font-oswald font-bold text-xs tracking-widest uppercase whitespace-nowrap"
                      style={{ minWidth: '100px' }}
                    >
                      <span style={{ fontFamily: 'Noto Sans Malayalam, sans-serif' }}>മണ്ഡലം</span>
                    </th>

                    {/* Item column headers - vertical text */}
                    {matrix.items.map((item) => (
                      <th
                        key={item.id}
                        className="bg-maroon text-white px-2 py-3"
                        style={{ minWidth: '44px', height: '130px', verticalAlign: 'bottom' }}
                      >
                        <div className="vertical-text px-1">
                          {item.malayalamName}
                        </div>
                      </th>
                    ))}

                    {/* Total column for Kids/Children */}
                    {matrix.category.showTotal && (
                      <th
                        className="px-3 py-3 text-white font-oswald font-bold text-xs tracking-widest uppercase"
                        style={{ background: '#C93044', minWidth: '64px' }}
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
                        <div>{row.zone.displayName}</div>
                        <div className="text-xs text-gray-400" style={{ fontFamily: 'Noto Sans Malayalam, sans-serif' }}>
                          {row.zone.malayalamName}
                        </div>
                      </td>

                      {/* Result cells */}
                      {row.cells.map((cell, colIdx) => {
                        const isTopScore = cell.points !== null && cell.points > 0 && cell.points === columnMaxes[colIdx];
                        return (
                          <td
                            key={colIdx}
                            className={`text-center px-2 py-3 ${
                              isTopScore
                                ? 'bg-green-500 text-white font-bold'
                                : 'text-gray-700'
                            }`}
                          >
                            {cell.points !== null ? (
                              <span className={`font-mono-num font-semibold text-sm ${isTopScore ? 'text-white' : 'text-crimson'}`}>
                                {cell.points}
                                {cell.position && (
                                  <sup className={`text-[9px] ml-0.5 ${isTopScore ? 'text-white/80' : 'text-gray-400'}`}>
                                    {cell.position === 1 ? 'st' : cell.position === 2 ? 'nd' : 'rd'}
                                  </sup>
                                )}
                              </span>
                            ) : (
                              <span className="text-gray-300 font-mono-num">–</span>
                            )}
                          </td>
                        );
                      })}

                      {/* Total column */}
                      {matrix.category.showTotal && (
                        <td className="text-center px-3 py-3 bg-red-50">
                          <span className="font-mono-num font-black text-crimson text-base">
                            {row.total}
                          </span>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Legend */}
            <div className="px-4 py-3 border-t border-gray-100 bg-gray-50 flex items-center gap-4 text-xs text-gray-500">
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 bg-green-500 rounded" />
                <span>Top score in column</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-crimson font-mono-num font-bold">5</span>
                <span>Points earned</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-gray-300">–</span>
                <span>No result</span>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}


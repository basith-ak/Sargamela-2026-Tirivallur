'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Logo from '@/components/Logo';
import LoadingSpinner from '@/components/LoadingSpinner';
import ScoringSystemPanel from '@/components/ScoringSystemPanel';
import {
  Trophy, Radio, Settings, LogOut, Plus, Trash2,
  Save, CheckCircle, XCircle, AlertTriangle, Menu, X,
  ChevronRight, ChevronDown, ChevronUp, Layers, Grid,
  FileSpreadsheet, Copy, Edit2, Search, Filter,
  ArrowUp, ArrowDown, RefreshCw, Sliders, Eye,
  Users, User, Award, Medal, ExternalLink, FileText, Check,
  Download, Upload, Database, Building2, Globe, Activity,
} from 'lucide-react';
import {
  DB, Zone, Category, Item, Result, News, LatestUpdate,
  ScoringConfig, ScoringPosition, ScoringGrade, AuditLog
} from '@/types';
import type { VisitorSummary } from '@/lib/visitors';
import { DEFAULT_SCORING_CONFIG } from '@/lib/constants';

type TabType = 'overview' | 'zones' | 'categories' | 'items' | 'scoring' | 'results' | 'news' | 'settings';

export default function AdminDashboard() {
  const router = useRouter();
  const [token, setToken] = useState('');
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [db, setDb] = useState<DB | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  // Modals state
  const [deleteModal, setDeleteModal] = useState<{
    open: boolean;
    title: string;
    message: string;
    confirmText?: string;
    onConfirm: () => Promise<void>;
  }>({ open: false, title: '', message: '', onConfirm: async () => {} });

  const [scoringConfirmModal, setScoringConfirmModal] = useState(false);
  const [storageInfo, setStorageInfo] = useState<{ mode: string; persistent: boolean }>({ mode: 'local', persistent: true });
  const [storageModalOpen, setStorageModalOpen] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [visitorStats, setVisitorStats] = useState<VisitorSummary | null>(null);
  const [loadingVisitors, setLoadingVisitors] = useState(false);

  // Zone modal
  const [zoneModal, setZoneModal] = useState<{
    open: boolean;
    zone: Partial<Zone> | null;
    isEdit: boolean;
  }>({ open: false, zone: null, isEdit: false });

  // Category modal
  const [categoryModal, setCategoryModal] = useState<{
    open: boolean;
    category: Partial<Category> | null;
    isEdit: boolean;
  }>({ open: false, category: null, isEdit: false });

  // Item modal
  const [itemModal, setItemModal] = useState<{
    open: boolean;
    item: Partial<Item> | null;
    isEdit: boolean;
  }>({ open: false, item: null, isEdit: false });

  // CSV Import modal
  const [csvModal, setCsvModal] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [csvCategory, setCsvCategory] = useState('');

  // Items table filters
  const [itemCategoryFilter, setItemCategoryFilter] = useState('all');
  const [itemTypeFilter, setItemTypeFilter] = useState('all');
  const [itemSearch, setItemSearch] = useState('');

  // Results Entry state
  const [resultCategory, setResultCategory] = useState('');
  const [resultItem, setResultItem] = useState('');
  const [resultStatus, setResultStatus] = useState<'Pending' | 'Ongoing' | 'Completed'>('Pending');
  const [triggerFlashOnComplete, setTriggerFlashOnComplete] = useState(true);
  const [positionAssignments, setPositionAssignments] = useState<Record<number, string[]>>({});
  const [gradeAssignments, setGradeAssignments] = useState<Record<string, string>>({});

  // Scoring form state (live draft)
  const [scoringForm, setScoringForm] = useState<ScoringConfig>(DEFAULT_SCORING_CONFIG);

  // News form state
  const [newNews, setNewNews] = useState({
    title: '',
    titleMl: '',
    content: '',
    contentMl: '',
    isFlash: false,
    category: 'announcement',
  });

  // Latest updates form state
  const [latestUpdateForm, setLatestUpdateForm] = useState<{ id?: string; text: string; textMl: string }>({
    text: '',
    textMl: '',
  });

  // Settings state
  const [settingsForm, setSettingsForm] = useState({
    name: 'Sargamela 2026-27',
    edition: '2026-27',
    organizer: 'MSM VADAKARA',
    status: 'Upcoming' as 'Upcoming' | 'Live' | 'Completed',
    bannerImage: '',
    contactEmail: 'vadakaramsm@gmail.com',
    contactPhone: '+91 97782 02879',
  });

  // Auth & Token verification
  useEffect(() => {
    const t = sessionStorage.getItem('admin_token');
    if (!t) {
      router.push('/admin');
      return;
    }
    setToken(t);
  }, [router]);

  const showToast = useCallback((type: 'success' | 'error' | 'info', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const headers = useMemo(() => ({
    'Content-Type': 'application/json',
    'x-admin-password': token,
  }), [token]);

  // Fetch full DB
  const fetchDB = useCallback(async () => {
    try {
      const res = await fetch(`/api/data?fresh=1&t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) throw new Error('Failed to fetch data');
      const data = await res.json();
      const currentDB: DB = data.db || data;
      setDb(currentDB);

      if (currentDB.scoringConfig) {
        setScoringForm(JSON.parse(JSON.stringify(currentDB.scoringConfig)));
      }

      if (data.storageInfo) {
        setStorageInfo(data.storageInfo);
      }

      if (currentDB.eventInfo) {
        setSettingsForm({
          name: currentDB.eventInfo.name || 'Sargamela 2026-27',
          edition: currentDB.eventInfo.edition || '2026-27',
          organizer: currentDB.eventInfo.organizer || 'MSM VADAKARA',
          status: currentDB.eventInfo.status || 'Upcoming',
          bannerImage: currentDB.eventInfo.bannerImage || '',
          contactEmail: currentDB.eventInfo.contactEmail || '',
          contactPhone: currentDB.eventInfo.contactPhone || '',
        });
      }
    } catch (e) {
      console.error(e);
      showToast('error', 'Failed to refresh data from server');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  const handleSync = async () => {
    try {
      const res = await fetch('/api/admin/sync', { method: 'POST', headers });
      const data = await res.json();
      if (data.ok) {
        showToast('success', data.message || 'Synced with cloud storage!');
      } else if (data.mode === 'ephemeral') {
        showToast('info', 'Data refreshed. Connect Vercel Blob store to make persistence permanent across deploys.');
      } else {
        showToast('error', data.message || 'Sync failed');
      }
    } catch {
      // fallback
    }
    await fetchDB();
  };

  const handleDownloadBackup = async () => {
    try {
      const res = await fetch('/api/admin/backup', { headers });
      if (!res.ok) throw new Error('Failed to download backup');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sargamela-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      showToast('success', 'Backup JSON downloaded successfully!');
    } catch (err: any) {
      showToast('error', err.message);
    }
  };

  const handleRestoreBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsRestoring(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed.zones || !parsed.categories) {
        showToast('error', 'Invalid backup file format');
        return;
      }
      if (!confirm(`Are you sure you want to restore this backup? It contains ${parsed.zones.length} madrasas and ${parsed.results?.length || 0} results. Current data will be replaced.`)) {
        return;
      }
      const res = await fetch('/api/admin/backup', {
        method: 'POST',
        headers,
        body: text,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to restore backup');
      showToast('success', 'Database restored successfully!');
      await fetchDB();
    } catch (err: any) {
      showToast('error', err.message || 'Failed to restore backup');
    } finally {
      setIsRestoring(false);
      e.target.value = '';
    }
  };

  const fetchVisitors = useCallback(async () => {
    if (!token) return;
    setLoadingVisitors(true);
    try {
      const res = await fetch(`/api/admin/visitors?t=${Date.now()}`, {
        headers: { 'x-admin-password': token },
        cache: 'no-store',
      });
      if (res.ok) {
        const data: VisitorSummary = await res.json();
        setVisitorStats(data);
      }
    } catch {
      // ignore visitor fetch errors
    } finally {
      setLoadingVisitors(false);
    }
  }, [token]);

  const confirmResetVisitors = () => {
    setDeleteModal({
      open: true,
      title: 'Reset Visitor Counter',
      message: 'Reset all website visitor counts and traffic history back to zero?',
      confirmText: 'Reset Stats',
      onConfirm: async () => {
        const res = await fetch('/api/admin/visitors', {
          method: 'DELETE',
          headers,
        });
        if (!res.ok) throw new Error('Failed to reset visitor stats');
        const data = await res.json();
        if (data.summary) setVisitorStats(data.summary);
        showToast('success', 'Visitor counter reset to zero.');
        setDeleteModal({ open: false, title: '', message: '', onConfirm: async () => {} });
      },
    });
  };

  useEffect(() => {
    if (token) {
      fetchDB();
      fetchVisitors();
    }
  }, [token, fetchDB, fetchVisitors]);

  useEffect(() => {
    if (!token || activeTab !== 'overview') return;
    const interval = setInterval(() => {
      fetchVisitors();
    }, 30000);
    return () => clearInterval(interval);
  }, [token, activeTab, fetchVisitors]);

  // Sync Results Entry selections
  useEffect(() => {
    if (!db) return;
    if (db.categories.length > 0 && !resultCategory) {
      setResultCategory(db.categories[0].id);
    }
  }, [db, resultCategory]);

  const categoryItems = useMemo(() => {
    if (!db || !resultCategory) return [];
    return db.items.filter((i) => i.categoryId === resultCategory);
  }, [db, resultCategory]);

  useEffect(() => {
    if (categoryItems.length > 0) {
      if (!categoryItems.some((i) => i.id === resultItem)) {
        setResultItem(categoryItems[0].id);
      }
    } else {
      setResultItem('');
    }
  }, [categoryItems, resultItem]);

  // Load existing results when selected resultItem changes
  useEffect(() => {
    if (!db || !resultItem) {
      setPositionAssignments({});
      setGradeAssignments({});
      return;
    }

    const currentItem = db.items.find((i) => i.id === resultItem);
    if (currentItem) {
      setResultStatus(currentItem.status || 'Pending');
    }

    const itemResults = db.results.filter((r) => r.itemId === resultItem);
    const newPos: Record<number, string[]> = {};
    const newGrades: Record<string, string> = {};

    for (const r of itemResults) {
      if (r.position) {
        if (!newPos[r.position]) newPos[r.position] = [];
        newPos[r.position].push(r.zoneId);
      }
      if (r.grade) {
        newGrades[r.zoneId] = r.grade;
      }
    }

    setPositionAssignments(newPos);
    setGradeAssignments(newGrades);
  }, [db, resultItem]);

  // ---------------- ZONE ACTIONS ----------------
  const handleSaveZone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!zoneModal.zone?.name?.trim()) {
      showToast('error', 'Madrasa name is required');
      return;
    }
    setIsSaving(true);
    try {
      const res = await fetch('/api/admin/zones', {
        method: 'POST',
        headers,
        body: JSON.stringify(zoneModal.zone),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save madrasa');

      showToast('success', zoneModal.isEdit ? 'Madrasa updated!' : 'Madrasa created!');
      setZoneModal({ open: false, zone: null, isEdit: false });
      await fetchDB();
    } catch (err: any) {
      showToast('error', err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleZoneActive = async (zone: Zone) => {
    try {
      const res = await fetch('/api/admin/zones', {
        method: 'POST',
        headers,
        body: JSON.stringify({ action: 'toggle-active', id: zone.id }),
      });
      if (!res.ok) throw new Error('Failed to toggle status');
      showToast('info', `${zone.displayName || zone.name} is now ${!zone.active ? 'Active' : 'Inactive'}`);
      await fetchDB();
    } catch (err: any) {
      showToast('error', err.message);
    }
  };

  const handleMoveZone = async (index: number, direction: 'up' | 'down') => {
    if (!db) return;
    const sorted = [...db.zones].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= sorted.length) return;

    const temp = sorted[index];
    sorted[index] = sorted[targetIndex];
    sorted[targetIndex] = temp;

    const orderedIds = sorted.map((z) => z.id);
    try {
      const res = await fetch('/api/admin/zones', {
        method: 'POST',
        headers,
        body: JSON.stringify({ action: 'reorder', orderedIds }),
      });
      if (!res.ok) throw new Error('Failed to reorder');
      await fetchDB();
    } catch (err: any) {
      showToast('error', err.message);
    }
  };

  const confirmDeleteZone = (zone: Zone) => {
    if (!db) return;
    const resultCount = db.results.filter((r) => r.zoneId === zone.id).length;
    let message = `Are you sure you want to delete "${zone.displayName || zone.name}"?`;
    if (resultCount > 0) {
      message = `⚠️ WARNING: This madrasa currently has ${resultCount} competition result(s) recorded. Deleting this madrasa will PERMANENTLY remove all associated results and recalculate points.`;
    }

    setDeleteModal({
      open: true,
      title: 'Delete Madrasa',
      message,
      confirmText: 'Delete Madrasa & Results',
      onConfirm: async () => {
        const res = await fetch('/api/admin/zones', {
          method: 'DELETE',
          headers,
          body: JSON.stringify({ id: zone.id }),
        });
        if (!res.ok) throw new Error('Failed to delete madrasa');
        showToast('success', `Madrasa "${zone.displayName || zone.name}" deleted.`);
        setDeleteModal({ open: false, title: '', message: '', onConfirm: async () => {} });
        await fetchDB();
      },
    });
  };

  const confirmClearAllZones = () => {
    if (!db) return;
    setDeleteModal({
      open: true,
      title: 'Clear All Madrasas & Results',
      message: `Are you sure you want to delete ALL ${db.zones.length} madrasas? This will also remove ALL competition results from the system. This action is permanent and cannot be undone.`,
      confirmText: 'Clear All Madrasas',
      onConfirm: async () => {
        const res = await fetch('/api/admin/zones', {
          method: 'DELETE',
          headers,
          body: JSON.stringify({ clearAll: true }),
        });
        if (!res.ok) throw new Error('Failed to clear all madrasas');
        showToast('success', 'All madrasas and results cleared successfully.');
        setDeleteModal({ open: false, title: '', message: '', onConfirm: async () => {} });
        await fetchDB();
      },
    });
  };

  // ---------------- CATEGORY ACTIONS ----------------
  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryModal.category?.name?.trim()) {
      showToast('error', 'Category name is required');
      return;
    }
    setIsSaving(true);
    try {
      const res = await fetch('/api/admin/categories', {
        method: 'POST',
        headers,
        body: JSON.stringify(categoryModal.category),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save category');

      showToast('success', categoryModal.isEdit ? 'Category updated!' : 'Category created!');
      setCategoryModal({ open: false, category: null, isEdit: false });
      await fetchDB();
    } catch (err: any) {
      showToast('error', err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleCategoryShowTotal = async (cat: Category) => {
    try {
      const res = await fetch('/api/admin/categories', {
        method: 'POST',
        headers,
        body: JSON.stringify({ action: 'toggle-show-total', id: cat.id }),
      });
      if (!res.ok) throw new Error('Failed to toggle showTotal');
      showToast('info', `Total column for "${cat.name}" is now ${!cat.showTotal ? 'Enabled' : 'Disabled'}`);
      await fetchDB();
    } catch (err: any) {
      showToast('error', err.message);
    }
  };

  const handleMoveCategory = async (index: number, direction: 'up' | 'down') => {
    if (!db) return;
    const sorted = [...db.categories].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= sorted.length) return;

    const temp = sorted[index];
    sorted[index] = sorted[targetIndex];
    sorted[targetIndex] = temp;

    const orderedIds = sorted.map((c) => c.id);
    try {
      const res = await fetch('/api/admin/categories', {
        method: 'POST',
        headers,
        body: JSON.stringify({ action: 'reorder', orderedIds }),
      });
      if (!res.ok) throw new Error('Failed to reorder');
      await fetchDB();
    } catch (err: any) {
      showToast('error', err.message);
    }
  };

  const confirmDeleteCategory = (category: Category) => {
    if (!db) return;
    const items = db.items.filter((i) => i.categoryId === category.id);
    const itemIds = new Set(items.map((i) => i.id));
    const resultCount = db.results.filter((r) => itemIds.has(r.itemId)).length;

    let message = `Are you sure you want to delete category "${category.name}"?`;
    if (items.length > 0 || resultCount > 0) {
      message = `⚠️ WARNING: This category contains ${items.length} competition item(s) and ${resultCount} result(s). Deleting this category will delete all items in it and all their results!`;
    }

    setDeleteModal({
      open: true,
      title: 'Delete Category',
      message,
      confirmText: 'Delete Category & Items',
      onConfirm: async () => {
        const res = await fetch('/api/admin/categories', {
          method: 'DELETE',
          headers,
          body: JSON.stringify({ id: category.id }),
        });
        if (!res.ok) throw new Error('Failed to delete category');
        showToast('success', `Category "${category.name}" deleted.`);
        setDeleteModal({ open: false, title: '', message: '', onConfirm: async () => {} });
        await fetchDB();
      },
    });
  };

  // ---------------- ITEM ACTIONS ----------------
  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemModal.item?.name?.trim()) {
      showToast('error', 'Item name is required');
      return;
    }
    if (!itemModal.item?.categoryId) {
      showToast('error', 'Category selection is required');
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch('/api/admin/items', {
        method: 'POST',
        headers,
        body: JSON.stringify(itemModal.item),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save item');

      showToast('success', itemModal.isEdit ? 'Item updated!' : 'Item created!');
      setItemModal({ open: false, item: null, isEdit: false });
      await fetchDB();
    } catch (err: any) {
      showToast('error', err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDuplicateItem = async (item: Item) => {
    try {
      const res = await fetch('/api/admin/items', {
        method: 'POST',
        headers,
        body: JSON.stringify({ action: 'duplicate', id: item.id }),
      });
      if (!res.ok) throw new Error('Failed to duplicate item');
      showToast('success', `Duplicated "${item.name}"`);
      await fetchDB();
    } catch (err: any) {
      showToast('error', err.message);
    }
  };

  const confirmDeleteItem = (item: Item) => {
    if (!db) return;
    const resultCount = db.results.filter((r) => r.itemId === item.id).length;
    let message = `Are you sure you want to delete "${item.name}"?`;
    if (resultCount > 0) {
      message = `⚠️ WARNING: This item has ${resultCount} result(s) entered. Deleting it will permanently erase these scores.`;
    }

    setDeleteModal({
      open: true,
      title: 'Delete Competition Item',
      message,
      confirmText: 'Delete Item & Scores',
      onConfirm: async () => {
        const res = await fetch('/api/admin/items', {
          method: 'DELETE',
          headers,
          body: JSON.stringify({ id: item.id }),
        });
        if (!res.ok) throw new Error('Failed to delete item');
        showToast('success', `Item "${item.name}" deleted.`);
        setDeleteModal({ open: false, title: '', message: '', onConfirm: async () => {} });
        await fetchDB();
      },
    });
  };

  const handleBulkImportCsv = async () => {
    if (!csvText.trim()) {
      showToast('error', 'Please paste CSV content');
      return;
    }
    setIsSaving(true);
    try {
      const res = await fetch('/api/admin/items', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          action: 'import-csv',
          csvText,
          defaultCategoryId: csvCategory || (db?.categories[0]?.id ?? 'c01'),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to import CSV');

      showToast('success', `Successfully imported ${data.importedCount} items!`);
      setCsvModal(false);
      setCsvText('');
      await fetchDB();
    } catch (err: any) {
      showToast('error', err.message);
    } finally {
      setIsSaving(false);
    }
  };

  // ---------------- SCORING SYSTEM ACTIONS ----------------
  const handleAddPositionRow = () => {
    setScoringForm((prev) => {
      const nextPos = prev.positions.length + 1;
      return {
        ...prev,
        positions: [
          ...prev.positions,
          { position: nextPos, label: `${nextPos}th Place`, groupPoints: 4, individualPoints: 1 },
        ],
      };
    });
  };

  const handleRemovePositionRow = (position: number) => {
    setScoringForm((prev) => ({
      ...prev,
      positions: prev.positions.filter((p) => p.position !== position),
    }));
  };

  const handleAddGradeRow = () => {
    setScoringForm((prev) => {
      const existing = new Set(prev.grades.map((g) => g.grade));
      const nextLetter = ['A', 'B', 'C', 'D', 'E'].find((l) => !existing.has(l)) || 'C';
      return {
        ...prev,
        grades: [
          ...prev.grades,
          { grade: nextLetter, color: '#f59e0b', groupPoints: 1, individualPoints: 1 },
        ],
      };
    });
  };

  const handleRemoveGradeRow = (grade: string) => {
    setScoringForm((prev) => ({
      ...prev,
      grades: prev.grades.filter((g) => g.grade !== grade),
    }));
  };

  const handleSaveScoringSystem = async () => {
    setIsSaving(true);
    try {
      const res = await fetch('/api/admin/scoring', {
        method: 'POST',
        headers,
        body: JSON.stringify(scoringForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save scoring system');

      showToast('success', 'Scoring system saved & all points recalculated!');
      setScoringConfirmModal(false);
      await fetchDB();
    } catch (err: any) {
      showToast('error', err.message);
    } finally {
      setIsSaving(false);
    }
  };

  // ---------------- RESULTS ENTRY ACTIONS ----------------
  const handleSaveResults = async () => {
    if (!resultItem) {
      showToast('error', 'Please select an item');
      return;
    }

    const posArray: { position: number; zoneId: string }[] = [];
    for (const [pos, zIds] of Object.entries(positionAssignments)) {
      for (const zId of zIds) {
        if (zId) posArray.push({ position: Number(pos), zoneId: zId });
      }
    }

    const gradeArray = Object.entries(gradeAssignments)
      .filter(([_, gr]) => Boolean(gr))
      .map(([zId, gr]) => ({ zoneId: zId, grade: gr }));

    setIsSaving(true);
    try {
      const res = await fetch('/api/admin/results', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          action: 'save-item-results',
          itemId: resultItem,
          positionAssignments: posArray,
          gradeAssignments: gradeArray,
          itemStatus: resultStatus,
          triggerFlashNews: resultStatus === 'Completed' && triggerFlashOnComplete,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save results');

      showToast('success', `Saved results for item (${data.savedResultsCount} zone entries)!`);
      await fetchDB();
    } catch (err: any) {
      showToast('error', err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleClearResults = () => {
    if (!resultItem || !db) return;
    const currentItem = db.items.find((i) => i.id === resultItem);

    setDeleteModal({
      open: true,
      title: 'Clear Item Results',
      message: `Are you sure you want to clear all results for "${currentItem?.name || 'this item'}"? This cannot be undone.`,
      confirmText: 'Clear All Scores',
      onConfirm: async () => {
        const res = await fetch('/api/admin/results', {
          method: 'POST',
          headers,
          body: JSON.stringify({ action: 'clear-item-results', itemId: resultItem }),
        });
        if (!res.ok) throw new Error('Failed to clear results');

        setPositionAssignments({});
        setGradeAssignments({});
        showToast('success', 'Results cleared for this item.');
        setDeleteModal({ open: false, title: '', message: '', onConfirm: async () => {} });
        await fetchDB();
      },
    });
  };

  // ---------------- NEWS ACTIONS ----------------
  const handlePostNews = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNews.title.trim()) {
      showToast('error', 'News title is required');
      return;
    }
    setIsSaving(true);
    try {
      const res = await fetch('/api/admin/news', {
        method: 'POST',
        headers,
        body: JSON.stringify(newNews),
      });
      if (!res.ok) throw new Error('Failed to post news');
      showToast('success', 'News published successfully!');
      setNewNews({
        title: '',
        titleMl: '',
        content: '',
        contentMl: '',
        isFlash: false,
        category: 'announcement',
      });
      await fetchDB();
    } catch (err: any) {
      showToast('error', err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const confirmDeleteNews = (item: News) => {
    setDeleteModal({
      open: true,
      title: 'Delete News',
      message: `Delete announcement "${item.title}"?`,
      confirmText: 'Delete News',
      onConfirm: async () => {
        const res = await fetch('/api/admin/news', {
          method: 'DELETE',
          headers,
          body: JSON.stringify({ id: item.id }),
        });
        if (!res.ok) throw new Error('Failed to delete news');
        showToast('success', 'News deleted.');
        setDeleteModal({ open: false, title: '', message: '', onConfirm: async () => {} });
        await fetchDB();
      },
    });
  };

  // ---------------- LATEST UPDATES ACTIONS ----------------
  const saveLatestUpdatesList = async (updatedList: LatestUpdate[], successMessage: string) => {
    const res = await fetch('/api/admin/settings', {
      method: 'POST',
      headers,
      body: JSON.stringify({ latestUpdates: updatedList }),
    });
    if (!res.ok) throw new Error('Failed to save latest updates');
    showToast('success', successMessage);
    await fetchDB();
  };

  const handleSaveLatestUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!db) return;
    if (!latestUpdateForm.text.trim() && !latestUpdateForm.textMl.trim()) {
      showToast('error', 'Enter update text in English or Malayalam');
      return;
    }
    setIsSaving(true);
    try {
      const current = db.latestUpdates || [];
      let updatedList: LatestUpdate[];
      if (latestUpdateForm.id) {
        updatedList = current.map((u) =>
          u.id === latestUpdateForm.id
            ? { ...u, text: latestUpdateForm.text.trim(), textMl: latestUpdateForm.textMl.trim() }
            : u
        );
      } else {
        const newItem: LatestUpdate = {
          id: `u${Date.now()}`,
          text: latestUpdateForm.text.trim(),
          textMl: latestUpdateForm.textMl.trim(),
        };
        updatedList = [newItem, ...current];
      }
      await saveLatestUpdatesList(
        updatedList,
        latestUpdateForm.id ? 'Latest update saved!' : 'Latest update added!'
      );
      setLatestUpdateForm({ text: '', textMl: '' });
    } catch (err: any) {
      showToast('error', err.message || 'Failed to save latest update');
    } finally {
      setIsSaving(false);
    }
  };

  const confirmDeleteLatestUpdate = (item: LatestUpdate) => {
    if (!db) return;
    setDeleteModal({
      open: true,
      title: 'Delete Latest Update',
      message: `Delete update "${item.textMl || item.text}"?`,
      confirmText: 'Delete Update',
      onConfirm: async () => {
        const updatedList = (db.latestUpdates || []).filter((u) => u.id !== item.id);
        await saveLatestUpdatesList(updatedList, 'Latest update deleted.');
        if (latestUpdateForm.id === item.id) {
          setLatestUpdateForm({ text: '', textMl: '' });
        }
        setDeleteModal({ open: false, title: '', message: '', onConfirm: async () => {} });
      },
    });
  };

  // ---------------- SETTINGS ACTIONS ----------------
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers,
        body: JSON.stringify(settingsForm),
      });
      if (!res.ok) throw new Error('Failed to update settings');
      showToast('success', 'Settings updated!');
      await fetchDB();
    } catch (err: any) {
      showToast('error', err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const logout = () => {
    sessionStorage.removeItem('admin_token');
    router.push('/admin');
  };

  // Navigation Items
  const navTabs: { id: TabType; label: string; icon: React.ElementType; count?: number }[] = [
    { id: 'overview', label: 'Dashboard', icon: Trophy },
    { id: 'zones', label: 'Madrasas', icon: Layers, count: db?.zones.length },
    { id: 'categories', label: 'Categories', icon: Grid, count: db?.categories.length },
    { id: 'items', label: 'Competition Items', icon: Award, count: db?.items.length },
    { id: 'scoring', label: 'Scoring System', icon: Sliders },
    { id: 'results', label: 'Enter Results', icon: FileSpreadsheet },
    { id: 'news', label: 'News & Flash', icon: Radio, count: db?.news.length },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  // Filtered items list
  const filteredItems = useMemo(() => {
    if (!db) return [];
    return db.items
      .filter((i) => {
        if (itemCategoryFilter !== 'all' && i.categoryId !== itemCategoryFilter) return false;
        if (itemTypeFilter !== 'all' && i.type !== itemTypeFilter) return false;
        if (itemSearch.trim()) {
          const q = itemSearch.toLowerCase();
          const matchName = i.name.toLowerCase().includes(q);
          const matchMl = i.malayalamName?.toLowerCase().includes(q);
          if (!matchName && !matchMl) return false;
        }
        return true;
      })
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }, [db, itemCategoryFilter, itemTypeFilter, itemSearch]);

  if (loading || !db) {
    return (
      <div className="min-h-screen bg-bgpage flex flex-col items-center justify-center">
        <LoadingSpinner size={48} />
        <p className="mt-4 font-oswald text-gray-500 tracking-wider uppercase text-sm">Loading Admin Console...</p>
      </div>
    );
  }

  const activeZones = db.zones.filter((z) => z.active !== false);
  const currentSelectedCategoryObj = db.categories.find((c) => c.id === resultCategory);
  const currentSelectedItemObj = db.items.find((i) => i.id === resultItem);

  return (
    <div className="min-h-screen bg-bgpage flex flex-col">
      {/* Top 4px gradient line */}
      <div className="gradient-top-bar" />

      {/* Top Bar Header */}
      <header
        className="sticky top-0 z-40 shadow-md text-white"
        style={{ background: 'linear-gradient(90deg, #7A1510 0%, #3A0505 100%)' }}
      >
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-1.5 rounded-lg hover:bg-white/10 text-white"
              aria-label="Toggle Navigation"
            >
              {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
            <div className="bg-white rounded-full p-1 flex items-center justify-center shrink-0">
              <Logo size={32} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-oswald font-black text-lg tracking-wide leading-none">
                  Sargamela Admin
                </h1>
                <span className="text-[10px] bg-gold text-maroon font-bold px-1.5 py-0.5 rounded tracking-wider uppercase">
                  v2.0
                </span>
              </div>
              <p className="text-white/60 text-xs font-inter leading-tight">MSM VADAKARA Management</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {storageInfo.mode === 'ephemeral' ? (
              <button
                onClick={() => setStorageModalOpen(true)}
                className="flex items-center gap-1.5 bg-amber-400/20 hover:bg-amber-400/30 text-amber-300 text-xs font-semibold px-2.5 py-1.5 rounded-lg transition-colors border border-amber-400/30"
                title="Ephemeral serverless storage - click to see how to enable permanent persistence"
              >
                <AlertTriangle size={13} className="text-amber-400" />
                <span className="hidden md:inline">Storage: Ephemeral</span>
              </button>
            ) : (
              <button
                onClick={() => setStorageModalOpen(true)}
                className="flex items-center gap-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-xs font-semibold px-2.5 py-1.5 rounded-lg transition-colors border border-emerald-400/30"
                title="Cloud storage connected and persistent"
              >
                <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full" />
                <span className="hidden md:inline">Cloud Synced ({storageInfo.mode})</span>
              </button>
            )}

            <button
              onClick={handleSync}
              className="hidden sm:flex items-center gap-1 bg-white/10 hover:bg-white/20 text-white text-xs px-2.5 py-1.5 rounded-lg transition-colors"
              title="Sync & persist data to cloud storage"
            >
              <RefreshCw size={13} />
              <span>Sync</span>
            </button>

            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 bg-gold/20 hover:bg-gold/30 text-gold text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors border border-gold/30"
            >
              <ExternalLink size={13} />
              <span className="hidden sm:inline">Live Scoreboard</span>
            </a>

            <button
              onClick={logout}
              className="flex items-center gap-1 text-white/70 hover:text-white hover:bg-white/10 px-2 py-1.5 rounded-lg text-xs font-medium transition-colors"
            >
              <LogOut size={15} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Admin Workspace (Sidebar + Content) */}
      <div className="flex-1 flex overflow-hidden">
        {/* Mobile Backdrop */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/50 z-30 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Sidebar */}
        <aside
          className={`fixed lg:static top-[57px] bottom-0 left-0 w-64 bg-white border-r border-gray-200 z-30 transition-transform duration-200 flex flex-col ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          <div className="p-3 border-b border-gray-100 flex items-center justify-between">
            <span className="font-oswald text-xs uppercase tracking-widest text-gray-400 font-semibold px-2">
              Navigation Menu
            </span>
            <span className="text-[10px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full font-mono">
              Live DB
            </span>
          </div>

          <nav className="flex-1 p-2 space-y-1 overflow-y-auto">
            {navTabs.map(({ id, label, icon: Icon, count }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  onClick={() => {
                    setActiveTab(id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-oswald text-sm tracking-wide font-semibold transition-all text-left ${
                    active
                      ? 'bg-crimson text-white shadow-sm'
                      : 'text-gray-600 hover:bg-gray-100/80 hover:text-gray-900'
                  }`}
                >
                  <Icon size={18} className={active ? 'text-gold' : 'text-gray-400'} />
                  <span className="flex-1">{label}</span>
                  {typeof count === 'number' && (
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-mono font-bold ${
                        active ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Quick status pill at sidebar bottom */}
          <div className="p-3 border-t border-gray-100 bg-gray-50/50">
            <div className="flex items-center justify-between text-xs font-inter text-gray-600">
              <span>Event Status:</span>
              <span className={`font-bold px-2 py-0.5 rounded text-[11px] ${
                db.eventInfo?.status === 'Live' ? 'bg-red-100 text-crimson' : 'bg-yellow-100 text-yellow-800'
              }`}>
                {db.eventInfo?.status || 'Upcoming'}
              </span>
            </div>
          </div>
        </aside>

        {/* Content Area */}
        <main className="flex-1 p-4 sm:p-6 overflow-y-auto max-w-6xl w-full mx-auto">
          {/* TOAST NOTIFICATION */}
          {toast && (
            <div
              className={`fixed top-16 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-xl text-sm font-semibold transition-all border ${
                toast.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : toast.type === 'error'
                  ? 'bg-rose-50 text-rose-800 border-rose-200'
                  : 'bg-blue-50 text-blue-800 border-blue-200'
              }`}
            >
              {toast.type === 'success' && <CheckCircle size={18} className="text-emerald-600" />}
              {toast.type === 'error' && <XCircle size={18} className="text-rose-600" />}
              {toast.type === 'info' && <AlertTriangle size={18} className="text-blue-600" />}
              <span>{toast.message}</span>
            </div>
          )}

          {/* 1. OVERVIEW / DASHBOARD */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-oswald font-black text-2xl sm:text-3xl text-gray-900 tracking-wide">
                    Tournament Dashboard
                  </h2>
                  <p className="text-gray-500 text-xs sm:text-sm">
                    Real-time operational overview of Sargamela 2026-27.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-gray-500 uppercase font-oswald">Change Status:</span>
                  {(['Upcoming', 'Live', 'Completed'] as const).map((st) => (
                    <button
                      key={st}
                      onClick={async () => {
                        await fetch('/api/admin/settings', {
                          method: 'POST',
                          headers,
                          body: JSON.stringify({ status: st }),
                        });
                        showToast('success', `Status switched to ${st}`);
                        await fetchDB();
                      }}
                      className={`px-3 py-1.5 rounded-lg font-oswald font-bold text-xs transition-colors ${
                        db.eventInfo?.status === st
                          ? st === 'Live'
                            ? 'bg-crimson text-white shadow-xs'
                            : st === 'Upcoming'
                            ? 'bg-amber-400 text-amber-950'
                            : 'bg-emerald-600 text-white'
                          : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {/* Cloud Persistence Advisory Banner */}
              {storageInfo.mode === 'ephemeral' && (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-amber-900">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="text-amber-600 flex-shrink-0 mt-0.5" size={20} />
                    <div>
                      <p className="font-oswald font-bold text-sm tracking-wide">
                        Important: Permanent Cloud Storage Not Connected
                      </p>
                      <p className="text-xs text-amber-700 mt-0.5">
                        Your changes are saved in temporary serverless storage. If the server goes idle, changes can reset to defaults. Connect free <strong>Vercel Blob</strong> in your Vercel project to keep all changes permanently.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => setStorageModalOpen(true)}
                      className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-oswald font-bold px-3 py-1.5 rounded-xl transition-colors shadow-xs"
                    >
                      Setup Guide (1 Min) →
                    </button>
                  </div>
                </div>
              )}

              {/* Stat Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    label: 'Active Madrasas',
                    value: activeZones.length,
                    sub: `${db.zones.length} total registered`,
                    color: 'text-crimson',
                    icon: Layers,
                    onClick: () => setActiveTab('zones'),
                  },
                  {
                    label: 'Categories',
                    value: db.categories.length,
                    sub: 'Configured groups',
                    color: 'text-blue-600',
                    icon: Grid,
                    onClick: () => setActiveTab('categories'),
                  },
                  {
                    label: 'Competition Items',
                    value: db.items.length,
                    sub: `${db.items.filter((i) => i.status === 'Completed').length} completed`,
                    color: 'text-purple-600',
                    icon: Award,
                    onClick: () => setActiveTab('items'),
                  },
                  {
                    label: 'Results Entered',
                    value: db.results.length,
                    sub: 'Awarded positions & grades',
                    color: 'text-emerald-600',
                    icon: FileSpreadsheet,
                    onClick: () => setActiveTab('results'),
                  },
                ].map(({ label, value, sub, color, icon: Icon, onClick }) => (
                  <button
                    key={label}
                    onClick={onClick}
                    className="bg-white rounded-2xl p-4 card-shadow text-left border border-gray-100 hover:border-crimson/30 transition-all group"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-oswald font-bold uppercase tracking-wider text-gray-400">
                        {label}
                      </span>
                      <Icon size={18} className="text-gray-400 group-hover:text-crimson transition-colors" />
                    </div>
                    <div className={`font-mono-num font-black text-3xl ${color}`}>{value}</div>
                    <div className="text-gray-400 text-[11px] mt-1">{sub}</div>
                  </button>
                ))}
              </div>

              {/* Website Visitors & Traffic Analytics */}
              <div className="bg-white rounded-2xl card-shadow p-5 border border-gray-100 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-crimson/10 text-crimson flex items-center justify-center">
                      <Globe size={18} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-oswald font-bold text-lg text-gray-800">
                          Website Visitors
                        </h3>
                        <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-oswald font-bold px-2 py-0.5 rounded-full">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          {visitorStats?.activeNow ?? 0} Active Now
                        </span>
                      </div>
                      <p className="text-gray-400 text-xs">
                        Live public visitor tracking across Home, Scores, Details, and News (excludes admin visits).
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={fetchVisitors}
                      disabled={loadingVisitors}
                      className="inline-flex items-center gap-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-oswald font-bold px-3 py-1.5 rounded-xl transition-colors"
                    >
                      <RefreshCw size={13} className={loadingVisitors ? 'animate-spin' : ''} />
                      Refresh
                    </button>
                    <button
                      type="button"
                      onClick={confirmResetVisitors}
                      className="inline-flex items-center gap-1 text-gray-400 hover:text-crimson hover:bg-red-50 text-xs font-oswald font-bold px-2.5 py-1.5 rounded-xl transition-colors"
                      title="Reset visitor statistics"
                    >
                      <Trash2 size={13} />
                      Reset
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="bg-emerald-50/60 border border-emerald-100 rounded-xl p-3.5">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-oswald font-bold uppercase tracking-wider text-emerald-700">
                        Active (Last 10m)
                      </span>
                      <Activity size={15} className="text-emerald-600" />
                    </div>
                    <div className="font-mono-num font-black text-2xl text-emerald-700">
                      {visitorStats?.activeNow ?? 0}
                    </div>
                    <div className="text-[11px] text-emerald-600/80 mt-0.5">Currently browsing</div>
                  </div>

                  <div className="bg-amber-50/70 border border-amber-100 rounded-xl p-3.5">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-oswald font-bold uppercase tracking-wider text-amber-800">
                        Today&apos;s Visitors
                      </span>
                      <User size={15} className="text-amber-600" />
                    </div>
                    <div className="font-mono-num font-black text-2xl text-amber-700">
                      {visitorStats?.todayVisitors ?? 0}
                    </div>
                    <div className="text-[11px] text-amber-700/80 mt-0.5">
                      {visitorStats?.todayVisits ?? 0} visits · {visitorStats?.todayPageViews ?? 0} views
                    </div>
                  </div>

                  <div className="bg-red-50/60 border border-red-100 rounded-xl p-3.5">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-oswald font-bold uppercase tracking-wider text-crimson">
                        Total Unique People
                      </span>
                      <Users size={15} className="text-crimson" />
                    </div>
                    <div className="font-mono-num font-black text-2xl text-crimson">
                      {visitorStats?.totalUniqueVisitors ?? 0}
                    </div>
                    <div className="text-[11px] text-gray-500 mt-0.5">
                      {visitorStats?.totalVisits ?? 0} total sessions
                    </div>
                  </div>

                  <div className="bg-blue-50/60 border border-blue-100 rounded-xl p-3.5">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-oswald font-bold uppercase tracking-wider text-blue-700">
                        Total Page Views
                      </span>
                      <Eye size={15} className="text-blue-600" />
                    </div>
                    <div className="font-mono-num font-black text-2xl text-blue-700">
                      {visitorStats?.totalPageViews ?? 0}
                    </div>
                    <div className="text-[11px] text-blue-600/80 mt-0.5">Across all public tabs</div>
                  </div>
                </div>

                {/* Page Breakdown & Recent Daily History */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
                  <div className="bg-gray-50 rounded-xl p-3.5 border border-gray-100">
                    <h4 className="text-xs font-oswald font-bold uppercase tracking-wider text-gray-500 mb-2.5">
                      Views by Page
                    </h4>
                    <div className="space-y-2">
                      {(visitorStats?.topPages ?? []).map((pg) => {
                        const maxViews = Math.max(1, ...(visitorStats?.topPages.map((p) => p.views) ?? [1]));
                        const pct = Math.round((pg.views / maxViews) * 100);
                        return (
                          <div key={pg.path} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-gray-700">{pg.label}</span>
                              <span className="font-mono-num font-bold text-gray-600">{pg.views}</span>
                            </div>
                            <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-crimson rounded-full transition-all"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="bg-gray-50 rounded-xl p-3.5 border border-gray-100">
                    <h4 className="text-xs font-oswald font-bold uppercase tracking-wider text-gray-500 mb-2.5">
                      Daily Traffic (Last 7 Days)
                    </h4>
                    {!visitorStats || visitorStats.dailyHistory.length === 0 ? (
                      <p className="text-xs text-gray-400 italic py-4 text-center">
                        No public visits recorded yet. Traffic appears automatically as users open the site.
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {visitorStats.dailyHistory.map((day) => (
                          <div
                            key={day.date}
                            className="flex items-center justify-between text-xs bg-white px-3 py-2 rounded-lg border border-gray-100"
                          >
                            <span className="font-mono font-semibold text-gray-700">{day.date}</span>
                            <div className="flex items-center gap-3 text-[11px]">
                              <span className="font-bold text-crimson">{day.uniqueVisitors} people</span>
                              <span className="text-gray-500">{day.visits} visits</span>
                              <span className="text-gray-400">{day.pageViews} views</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Quick Actions & Recent Results */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white rounded-2xl card-shadow p-5 border border-gray-100">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-oswald font-bold text-lg text-gray-800">
                      Top 5 Madrasas in Live Standing
                    </h3>
                    <button
                      onClick={() => setActiveTab('results')}
                      className="text-xs text-crimson font-oswald font-bold hover:underline"
                    >
                      Enter New Score →
                    </button>
                  </div>

                  <div className="space-y-2">
                    {db.zones
                      .filter((z) => z.active !== false)
                      .slice(0, 5)
                      .map((zone, idx) => {
                        const total = db.results
                          .filter((r) => r.zoneId === zone.id)
                          .reduce((sum, r) => {
                            const itm = db.items.find((i) => i.id === r.itemId);
                            if (!itm) return sum;
                            const isGrp = itm.type === 'group';
                            let pts = 0;
                            if (r.position) {
                              const posC = db.scoringConfig.positions.find((p) => p.position === r.position);
                              if (posC) pts += isGrp ? posC.groupPoints : posC.individualPoints;
                            }
                            if (r.grade) {
                              const grdC = db.scoringConfig.grades.find((g) => g.grade === r.grade);
                              if (grdC) pts += isGrp ? grdC.groupPoints : grdC.individualPoints;
                            }
                            return sum + pts;
                          }, 0);

                        return (
                          <div
                            key={zone.id}
                            className="flex items-center justify-between p-3 rounded-xl bg-gray-50 border border-gray-100"
                          >
                            <div className="flex items-center gap-3">
                              <span className="font-oswald font-black text-gray-400 text-sm w-6">#{idx + 1}</span>
                              <div>
                                <span className="font-oswald font-bold text-gray-800 text-sm capitalize">
                                  {zone.displayName || zone.name}
                                </span>
                                {zone.malayalamName && (
                                  <span className="text-xs text-gray-400 ml-2" style={{ fontFamily: 'Anek Malayalam, sans-serif' }}>
                                    {zone.malayalamName}
                                  </span>
                                )}
                              </div>
                            </div>
                            <span className="font-mono-num font-black text-crimson text-base">
                              {total} <span className="text-xs font-oswald text-gray-400 font-normal">pts</span>
                            </span>
                          </div>
                        );
                      })}
                  </div>
                </div>

                {/* Audit & Help */}
                <div className="bg-white rounded-2xl card-shadow p-5 border border-gray-100 flex flex-col justify-between">
                  <div>
                    <h3 className="font-oswald font-bold text-lg text-gray-800 mb-2">
                      Admin Quick Shortcuts
                    </h3>
                    <p className="text-gray-500 text-xs mb-4">
                      Changes made in any section take immediate effect on the public scoreboard within one 60s auto-refresh cycle.
                    </p>

                    <div className="space-y-2">
                      <button
                        onClick={() => {
                          setZoneModal({ open: true, zone: { active: true }, isEdit: false });
                        }}
                        className="w-full flex items-center justify-between p-2.5 rounded-xl bg-gray-50 hover:bg-gray-100 text-xs font-oswald font-bold text-gray-700 transition-colors"
                      >
                        <span className="flex items-center gap-2">
                          <Plus size={15} className="text-crimson" /> Add New Madrasa
                        </span>
                        <ChevronRight size={14} className="text-gray-400" />
                      </button>

                      <button
                        onClick={() => {
                          setItemModal({
                            open: true,
                            item: { categoryId: db.categories[0]?.id, type: 'individual', status: 'Pending', gradeEligible: true },
                            isEdit: false,
                          });
                        }}
                        className="w-full flex items-center justify-between p-2.5 rounded-xl bg-gray-50 hover:bg-gray-100 text-xs font-oswald font-bold text-gray-700 transition-colors"
                      >
                        <span className="flex items-center gap-2">
                          <Plus size={15} className="text-blue-600" /> Add Competition Item
                        </span>
                        <ChevronRight size={14} className="text-gray-400" />
                      </button>

                      <button
                        onClick={() => setCsvModal(true)}
                        className="w-full flex items-center justify-between p-2.5 rounded-xl bg-gray-50 hover:bg-gray-100 text-xs font-oswald font-bold text-gray-700 transition-colors"
                      >
                        <span className="flex items-center gap-2">
                          <FileSpreadsheet size={15} className="text-emerald-600" /> Bulk Import Items CSV
                        </span>
                        <ChevronRight size={14} className="text-gray-400" />
                      </button>
                    </div>
                  </div>

                  <div className="pt-4 mt-4 border-t border-gray-100 text-[11px] text-gray-400 flex items-center justify-between">
                    <span>Admin Session Active</span>
                    <span className="font-mono text-emerald-600 font-bold">● Connected</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. ZONE MANAGEMENT */}
          {activeTab === 'zones' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-oswald font-black text-2xl text-gray-900 tracking-wide">
                    Madrasa Management
                  </h2>
                  <p className="text-gray-500 text-xs">
                    Create, reorder, and toggle active status. Inactive madrasas are hidden from public scoring.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {db.zones.length > 0 && (
                    <button
                      onClick={confirmClearAllZones}
                      className="inline-flex items-center gap-1.5 bg-red-50 hover:bg-red-100 text-crimson font-oswald font-bold px-3 py-2 rounded-xl text-xs transition-colors border border-red-200"
                      title="Clear all madrasas and results"
                    >
                      <Trash2 size={14} /> Clear All Madrasas
                    </button>
                  )}
                  <button
                    onClick={() => setZoneModal({ open: true, zone: { active: true, order: db.zones.length + 1 }, isEdit: false })}
                    className="inline-flex items-center gap-2 bg-crimson hover:bg-crimson-dark text-white font-oswald font-bold px-4 py-2 rounded-xl text-sm transition-colors shadow-xs"
                  >
                    <Plus size={16} /> Add Madrasa
                  </button>
                </div>
              </div>

              {/* Madrasas Table */}
              <div className="bg-white rounded-2xl card-shadow overflow-hidden border border-gray-100">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-gray-50/80 border-b border-gray-200 text-gray-500 font-oswald uppercase text-xs">
                      <tr>
                        <th className="py-3 px-3 text-center w-16">Order</th>
                        <th className="py-3 px-4">Madrasa Name (Slug)</th>
                        <th className="py-3 px-4">Display Name</th>
                        <th className="py-3 px-4">Malayalam Name</th>
                        <th className="py-3 px-3 text-center">Active</th>
                        <th className="py-3 px-4 text-center">Results</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {[...db.zones]
                        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
                        .map((zone, idx, arr) => {
                          const resultCount = db.results.filter((r) => r.zoneId === zone.id).length;
                          return (
                            <tr key={zone.id} className={`hover:bg-gray-50/80 transition-colors ${!zone.active ? 'opacity-60 bg-gray-50/40' : ''}`}>
                              {/* Order & Reorder buttons */}
                              <td className="py-3 px-3 text-center">
                                <div className="flex items-center justify-center gap-1">
                                  <span className="font-mono-num font-bold text-gray-500 text-xs w-4">
                                    {zone.order ?? idx + 1}
                                  </span>
                                  <div className="flex flex-col">
                                    <button
                                      disabled={idx === 0}
                                      onClick={() => handleMoveZone(idx, 'up')}
                                      className="p-0.5 text-gray-400 hover:text-gray-700 disabled:opacity-20"
                                      title="Move up"
                                    >
                                      <ArrowUp size={11} />
                                    </button>
                                    <button
                                      disabled={idx === arr.length - 1}
                                      onClick={() => handleMoveZone(idx, 'down')}
                                      className="p-0.5 text-gray-400 hover:text-gray-700 disabled:opacity-20"
                                      title="Move down"
                                    >
                                      <ArrowDown size={11} />
                                    </button>
                                  </div>
                                </div>
                              </td>

                              {/* Slug */}
                              <td className="py-3 px-4 font-mono text-xs font-semibold text-gray-700">
                                {zone.name}
                              </td>

                              {/* Display Name */}
                              <td className="py-3 px-4 font-oswald font-bold text-gray-900 text-base">
                                {zone.displayName || zone.name}
                              </td>

                              {/* Malayalam */}
                              <td className="py-3 px-4 text-sm text-gray-600" style={{ fontFamily: 'Anek Malayalam, sans-serif' }}>
                                {zone.malayalamName || '—'}
                              </td>

                              {/* Active Toggle */}
                              <td className="py-3 px-3 text-center">
                                <button
                                  onClick={() => handleToggleZoneActive(zone)}
                                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                                    zone.active ? 'bg-emerald-500' : 'bg-gray-300'
                                  }`}
                                  title={zone.active ? 'Active (Click to disable)' : 'Inactive (Click to enable)'}
                                >
                                  <span
                                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                      zone.active ? 'translate-x-6' : 'translate-x-1'
                                    }`}
                                  />
                                </button>
                              </td>

                              {/* Results count */}
                              <td className="py-3 px-4 text-center">
                                <span className="font-mono-num font-bold text-xs bg-gray-100 text-gray-700 px-2.5 py-1 rounded-full">
                                  {resultCount}
                                </span>
                              </td>

                              {/* Actions */}
                              <td className="py-3 px-4 text-right">
                                <div className="flex items-center justify-end gap-1">
                                  <button
                                    onClick={() => setZoneModal({ open: true, zone: { ...zone }, isEdit: true })}
                                    className="p-1.5 text-gray-500 hover:text-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
                                    title="Edit Madrasa"
                                  >
                                    <Edit2 size={16} />
                                  </button>
                                  <button
                                    onClick={() => confirmDeleteZone(zone)}
                                    className="p-1.5 text-gray-500 hover:text-crimson rounded-lg hover:bg-red-50 transition-colors"
                                    title="Delete Madrasa"
                                  >
                                    <Trash2 size={16} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      {db.zones.length === 0 && (
                        <tr>
                          <td colSpan={7} className="py-12 text-center text-gray-400">
                            <Building2 className="mx-auto mb-2 text-gray-300" size={32} />
                            <p className="font-oswald font-bold text-gray-600 text-base">No Madrasas Added Yet</p>
                            <p className="text-xs text-gray-400 mt-1">Click &quot;Add Madrasa&quot; above to register your first madrasa.</p>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 3. CATEGORY MANAGEMENT */}
          {activeTab === 'categories' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-oswald font-black text-2xl text-gray-900 tracking-wide">
                    Category Management
                  </h2>
                  <p className="text-gray-500 text-xs">
                    Define tournament categories (Kids, Children, Juniors, Seniors, General).
                  </p>
                </div>
                <button
                  onClick={() => setCategoryModal({ open: true, category: { showTotal: false, order: db.categories.length + 1 }, isEdit: false })}
                  className="inline-flex items-center gap-2 bg-crimson hover:bg-crimson-dark text-white font-oswald font-bold px-4 py-2 rounded-xl text-sm transition-colors shadow-xs"
                >
                  <Plus size={16} /> Add Category
                </button>
              </div>

              {/* Categories Table */}
              <div className="bg-white rounded-2xl card-shadow overflow-hidden border border-gray-100">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-gray-50/80 border-b border-gray-200 text-gray-500 font-oswald uppercase text-xs">
                      <tr>
                        <th className="py-3 px-3 text-center w-16">Order</th>
                        <th className="py-3 px-4">Category Name</th>
                        <th className="py-3 px-4">Malayalam Name</th>
                        <th className="py-3 px-4">Items Count</th>
                        <th className="py-3 px-4 text-center">Show Total Column</th>
                        <th className="py-3 px-4">Description</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {[...db.categories]
                        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
                        .map((cat, idx, arr) => {
                          const itemsCount = db.items.filter((i) => i.categoryId === cat.id).length;
                          return (
                            <tr key={cat.id} className="hover:bg-gray-50/80 transition-colors">
                              {/* Order & Reorder */}
                              <td className="py-3 px-3 text-center">
                                <div className="flex items-center justify-center gap-1">
                                  <span className="font-mono-num font-bold text-gray-500 text-xs w-4">
                                    {cat.order ?? idx + 1}
                                  </span>
                                  <div className="flex flex-col">
                                    <button
                                      disabled={idx === 0}
                                      onClick={() => handleMoveCategory(idx, 'up')}
                                      className="p-0.5 text-gray-400 hover:text-gray-700 disabled:opacity-20"
                                      title="Move up"
                                    >
                                      <ArrowUp size={11} />
                                    </button>
                                    <button
                                      disabled={idx === arr.length - 1}
                                      onClick={() => handleMoveCategory(idx, 'down')}
                                      className="p-0.5 text-gray-400 hover:text-gray-700 disabled:opacity-20"
                                      title="Move down"
                                    >
                                      <ArrowDown size={11} />
                                    </button>
                                  </div>
                                </div>
                              </td>

                              {/* Category Name */}
                              <td className="py-3 px-4 font-oswald font-bold text-gray-900 text-base">
                                {cat.name}
                              </td>

                              {/* Malayalam Name */}
                              <td className="py-3 px-4 text-sm text-gray-600" style={{ fontFamily: 'Anek Malayalam, sans-serif' }}>
                                {cat.malayalamName || '—'}
                              </td>

                              {/* Items Count */}
                              <td className="py-3 px-4 font-mono-num text-xs font-semibold text-gray-700">
                                {itemsCount} items
                              </td>

                              {/* Show Total Toggle */}
                              <td className="py-3 px-4 text-center">
                                <button
                                  onClick={() => handleToggleCategoryShowTotal(cat)}
                                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                                    cat.showTotal ? 'bg-crimson' : 'bg-gray-300'
                                  }`}
                                  title="Toggle Total column on public Details page"
                                >
                                  <span
                                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                      cat.showTotal ? 'translate-x-6' : 'translate-x-1'
                                    }`}
                                  />
                                </button>
                              </td>

                              {/* Description */}
                              <td className="py-3 px-4 text-xs text-gray-500">
                                {cat.description || cat.ageGroup || '—'}
                              </td>

                              {/* Actions */}
                              <td className="py-3 px-4 text-right">
                                <div className="flex items-center justify-end gap-1">
                                  <button
                                    onClick={() => setCategoryModal({ open: true, category: { ...cat }, isEdit: true })}
                                    className="p-1.5 text-gray-500 hover:text-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
                                    title="Edit Category"
                                  >
                                    <Edit2 size={16} />
                                  </button>
                                  <button
                                    onClick={() => confirmDeleteCategory(cat)}
                                    className="p-1.5 text-gray-500 hover:text-crimson rounded-lg hover:bg-red-50 transition-colors"
                                    title="Delete Category"
                                  >
                                    <Trash2 size={16} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      {db.categories.length === 0 && (
                        <tr>
                          <td colSpan={6} className="py-12 text-center text-gray-400">
                            <Layers className="mx-auto mb-2 text-gray-300" size={32} />
                            <p className="font-oswald font-bold text-gray-600 text-base">No Categories Added Yet</p>
                            <p className="text-xs text-gray-400 mt-1">Click &quot;Add Category&quot; above to create one.</p>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 4. COMPETITION ITEM MANAGEMENT */}
          {activeTab === 'items' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-oswald font-black text-2xl text-gray-900 tracking-wide">
                    Competition Items
                  </h2>
                  <p className="text-gray-500 text-xs">
                    Each item becomes a column in the public Details results matrix.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCsvModal(true)}
                    className="inline-flex items-center gap-1.5 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 font-oswald font-bold px-3.5 py-2 rounded-xl text-sm transition-colors"
                  >
                    <FileSpreadsheet size={16} className="text-emerald-600" />
                    <span>CSV Import</span>
                  </button>
                  <button
                    onClick={() =>
                      setItemModal({
                        open: true,
                        item: {
                          categoryId: itemCategoryFilter !== 'all' ? itemCategoryFilter : db.categories[0]?.id,
                          type: 'individual',
                          status: 'Pending',
                          gradeEligible: true,
                          order: db.items.length + 1,
                        },
                        isEdit: false,
                      })
                    }
                    className="inline-flex items-center gap-1.5 bg-crimson hover:bg-crimson-dark text-white font-oswald font-bold px-4 py-2 rounded-xl text-sm transition-colors shadow-xs"
                  >
                    <Plus size={16} /> Add Item
                  </button>
                </div>
              </div>

              {/* Filters Bar */}
              <div className="bg-white rounded-2xl card-shadow p-3 border border-gray-100 flex flex-wrap items-center gap-3">
                {/* Search */}
                <div className="flex-1 min-w-[200px] relative">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={itemSearch}
                    onChange={(e) => setItemSearch(e.target.value)}
                    placeholder="Search competition items (English or Malayalam)..."
                    className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-crimson"
                  />
                </div>

                {/* Category Filter */}
                <div className="flex items-center gap-2 text-xs font-semibold text-gray-600">
                  <Filter size={14} className="text-gray-400" />
                  <span>Category:</span>
                  <select
                    value={itemCategoryFilter}
                    onChange={(e) => setItemCategoryFilter(e.target.value)}
                    className="border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs font-oswald focus:outline-none focus:border-crimson"
                  >
                    <option value="all">All Categories</option>
                    {db.categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Type Filter */}
                <div className="flex items-center gap-2 text-xs font-semibold text-gray-600">
                  <span>Type:</span>
                  <select
                    value={itemTypeFilter}
                    onChange={(e) => setItemTypeFilter(e.target.value)}
                    className="border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs font-oswald focus:outline-none focus:border-crimson"
                  >
                    <option value="all">All Types</option>
                    <option value="individual">Individual 👤</option>
                    <option value="group">Group 👥</option>
                  </select>
                </div>

                <div className="text-xs text-gray-400 font-mono">
                  Showing {filteredItems.length} of {db.items.length}
                </div>
              </div>

              {/* Items Table */}
              <div className="bg-white rounded-2xl card-shadow overflow-hidden border border-gray-100">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-gray-50/80 border-b border-gray-200 text-gray-500 font-oswald uppercase text-xs">
                      <tr>
                        <th className="py-3 px-3 text-center w-12">#</th>
                        <th className="py-3 px-4">Item Name</th>
                        <th className="py-3 px-4">Malayalam</th>
                        <th className="py-3 px-4">Category</th>
                        <th className="py-3 px-3 text-center">Type</th>
                        <th className="py-3 px-3 text-center">Status</th>
                        <th className="py-3 px-4">Stage / Time</th>
                        <th className="py-3 px-3 text-center">Scores</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filteredItems.map((item, idx) => {
                        const cat = db.categories.find((c) => c.id === item.categoryId);
                        const resultCount = db.results.filter((r) => r.itemId === item.id).length;
                        return (
                          <tr key={item.id} className="hover:bg-gray-50/80 transition-colors">
                            <td className="py-3 px-3 text-center font-mono-num text-xs text-gray-400">
                              {item.order ?? idx + 1}
                            </td>

                            <td className="py-3 px-4 font-oswald font-bold text-gray-900 text-base">
                              {item.name}
                            </td>

                            <td className="py-3 px-4 text-sm text-gray-600" style={{ fontFamily: 'Anek Malayalam, sans-serif' }}>
                              {item.malayalamName || '—'}
                            </td>

                            <td className="py-3 px-4 font-oswald font-semibold text-xs text-crimson">
                              {cat?.name || item.categoryId}
                            </td>

                            <td className="py-3 px-3 text-center">
                              <span
                                className={`inline-flex items-center gap-1 text-[11px] font-oswald font-bold px-2 py-0.5 rounded-full ${
                                  item.type === 'group'
                                    ? 'bg-purple-100 text-purple-800'
                                    : 'bg-blue-100 text-blue-800'
                                }`}
                              >
                                {item.type === 'group' ? '👥 Group' : '👤 Ind'}
                              </span>
                            </td>

                            <td className="py-3 px-3 text-center">
                              <span
                                className={`text-[10px] font-oswald font-bold uppercase px-2 py-0.5 rounded-md ${
                                  item.status === 'Completed'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : item.status === 'Ongoing'
                                    ? 'bg-amber-100 text-amber-800 animate-pulse'
                                    : 'bg-gray-100 text-gray-600'
                                }`}
                              >
                                {item.status || 'Pending'}
                              </span>
                            </td>

                            <td className="py-3 px-4 text-xs text-gray-500">
                              {item.stage || item.scheduledAt ? (
                                <div>
                                  {item.stage && <span>{item.stage}</span>}
                                  {item.stage && item.scheduledAt && <span> • </span>}
                                  {item.scheduledAt && <span className="font-mono">{item.scheduledAt}</span>}
                                </div>
                              ) : (
                                '—'
                              )}
                            </td>

                            <td className="py-3 px-3 text-center">
                              <span
                                className={`font-mono-num font-bold text-xs px-2 py-0.5 rounded-full ${
                                  resultCount > 0 ? 'bg-red-50 text-crimson border border-red-100' : 'text-gray-400'
                                }`}
                              >
                                {resultCount}
                              </span>
                            </td>

                            <td className="py-3 px-4 text-right">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  onClick={() => handleDuplicateItem(item)}
                                  className="p-1.5 text-gray-400 hover:text-purple-600 rounded-lg hover:bg-purple-50 transition-colors"
                                  title="Duplicate Item"
                                >
                                  <Copy size={15} />
                                </button>
                                <button
                                  onClick={() => setItemModal({ open: true, item: { ...item }, isEdit: true })}
                                  className="p-1.5 text-gray-400 hover:text-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
                                  title="Edit Item"
                                >
                                  <Edit2 size={15} />
                                </button>
                                <button
                                  onClick={() => confirmDeleteItem(item)}
                                  className="p-1.5 text-gray-400 hover:text-crimson rounded-lg hover:bg-red-50 transition-colors"
                                  title="Delete Item"
                                >
                                  <Trash2 size={15} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {filteredItems.length === 0 && (
                        <tr>
                          <td colSpan={9} className="py-10 text-center text-gray-400 font-oswald text-sm">
                            No competition items match your current filters.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 5. SCORING SYSTEM SETTINGS & LIVE PREVIEW */}
          {activeTab === 'scoring' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-oswald font-black text-2xl text-gray-900 tracking-wide">
                    Scoring System Configuration
                  </h2>
                  <p className="text-gray-500 text-xs">
                    Edits here immediately mirror to the public Scores page accordion and recalculate all zone rankings.
                  </p>
                </div>
                <button
                  onClick={() => setScoringConfirmModal(true)}
                  className="inline-flex items-center gap-2 bg-crimson hover:bg-crimson-dark text-white font-oswald font-bold px-5 py-2.5 rounded-xl text-sm transition-colors shadow-xs"
                >
                  <Save size={16} /> Save & Recalculate
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Form Editor (7 cols) */}
                <div className="lg:col-span-7 bg-white rounded-2xl card-shadow p-5 border border-gray-100 space-y-6">
                  {/* Position Points */}
                  <div>
                    <div className="flex items-center justify-between mb-3 pb-2 border-b border-gray-100">
                      <div>
                        <h3 className="font-oswald font-bold text-gray-800 text-base">Position Points</h3>
                        <p className="text-gray-400 text-xs">Points given for placement in competition items</p>
                      </div>
                      <button
                        onClick={handleAddPositionRow}
                        className="flex items-center gap-1 text-xs font-oswald font-bold text-crimson hover:text-crimson-dark"
                      >
                        <Plus size={14} /> Add Position Row
                      </button>
                    </div>

                    <div className="space-y-2.5">
                      {scoringForm.positions.map((p, idx) => (
                        <div key={p.position} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-200/80">
                          <span className="font-oswald font-black text-gray-400 text-xs w-4">#{idx + 1}</span>
                          <div className="flex-1 min-w-[120px]">
                            <label className="block text-[10px] text-gray-400 uppercase font-oswald font-semibold">Position Label</label>
                            <input
                              type="text"
                              value={p.label}
                              onChange={(e) => {
                                const val = e.target.value;
                                setScoringForm((prev) => ({
                                  ...prev,
                                  positions: prev.positions.map((item) =>
                                    item.position === p.position ? { ...item, label: val } : item
                                  ),
                                }));
                              }}
                              className="w-full bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs font-oswald font-semibold focus:outline-none focus:border-crimson"
                            />
                          </div>

                          <div className="w-24">
                            <label className="block text-[10px] text-crimson uppercase font-oswald font-semibold">👥 Group pts</label>
                            <input
                              type="number"
                              min={0}
                              value={p.groupPoints}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setScoringForm((prev) => ({
                                  ...prev,
                                  positions: prev.positions.map((item) =>
                                    item.position === p.position ? { ...item, groupPoints: val } : item
                                  ),
                                }));
                              }}
                              className="w-full bg-white border border-gray-200 rounded-lg px-2 py-1.5 text-xs font-mono font-bold text-center focus:outline-none focus:border-crimson"
                            />
                          </div>

                          <div className="w-24">
                            <label className="block text-[10px] text-blue-600 uppercase font-oswald font-semibold">👤 Ind pts</label>
                            <input
                              type="number"
                              min={0}
                              value={p.individualPoints}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setScoringForm((prev) => ({
                                  ...prev,
                                  positions: prev.positions.map((item) =>
                                    item.position === p.position ? { ...item, individualPoints: val } : item
                                  ),
                                }));
                              }}
                              className="w-full bg-white border border-gray-200 rounded-lg px-2 py-1.5 text-xs font-mono font-bold text-center focus:outline-none focus:border-crimson"
                            />
                          </div>

                          {scoringForm.positions.length > 1 && (
                            <button
                              onClick={() => handleRemovePositionRow(p.position)}
                              className="p-1.5 text-gray-400 hover:text-crimson mt-4"
                              title="Delete position row"
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Grade Points */}
                  <div>
                    <div className="flex items-center justify-between mb-3 pb-2 border-b border-gray-100">
                      <div>
                        <h3 className="font-oswald font-bold text-gray-800 text-base">Grade Points</h3>
                        <p className="text-gray-400 text-xs">Points given for achieving qualification grades</p>
                      </div>
                      <button
                        onClick={handleAddGradeRow}
                        className="flex items-center gap-1 text-xs font-oswald font-bold text-crimson hover:text-crimson-dark"
                      >
                        <Plus size={14} /> Add Grade Row
                      </button>
                    </div>

                    <div className="space-y-2.5">
                      {scoringForm.grades.map((g) => (
                        <div key={g.grade} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-200/80">
                          <div className="w-16">
                            <label className="block text-[10px] text-gray-400 uppercase font-oswald font-semibold">Grade</label>
                            <input
                              type="text"
                              maxLength={3}
                              value={g.grade}
                              onChange={(e) => {
                                const val = e.target.value.toUpperCase();
                                setScoringForm((prev) => ({
                                  ...prev,
                                  grades: prev.grades.map((item) =>
                                    item.grade === g.grade ? { ...item, grade: val } : item
                                  ),
                                }));
                              }}
                              className="w-full bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs font-oswald font-bold text-center uppercase focus:outline-none focus:border-crimson"
                            />
                          </div>

                          <div className="w-20">
                            <label className="block text-[10px] text-gray-400 uppercase font-oswald font-semibold">Badge Color</label>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <input
                                type="color"
                                value={g.color}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setScoringForm((prev) => ({
                                    ...prev,
                                    grades: prev.grades.map((item) =>
                                      item.grade === g.grade ? { ...item, color: val } : item
                                    ),
                                  }));
                                }}
                                className="w-8 h-8 rounded border border-gray-200 cursor-pointer p-0.5"
                              />
                              <span className="font-mono text-[10px] text-gray-500">{g.color}</span>
                            </div>
                          </div>

                          <div className="flex-1" />

                          <div className="w-24">
                            <label className="block text-[10px] text-crimson uppercase font-oswald font-semibold">👥 Group pts</label>
                            <input
                              type="number"
                              min={0}
                              value={g.groupPoints}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setScoringForm((prev) => ({
                                  ...prev,
                                  grades: prev.grades.map((item) =>
                                    item.grade === g.grade ? { ...item, groupPoints: val } : item
                                  ),
                                }));
                              }}
                              className="w-full bg-white border border-gray-200 rounded-lg px-2 py-1.5 text-xs font-mono font-bold text-center focus:outline-none focus:border-crimson"
                            />
                          </div>

                          <div className="w-24">
                            <label className="block text-[10px] text-blue-600 uppercase font-oswald font-semibold">👤 Ind pts</label>
                            <input
                              type="number"
                              min={0}
                              value={g.individualPoints}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setScoringForm((prev) => ({
                                  ...prev,
                                  grades: prev.grades.map((item) =>
                                    item.grade === g.grade ? { ...item, individualPoints: val } : item
                                  ),
                                }));
                              }}
                              className="w-full bg-white border border-gray-200 rounded-lg px-2 py-1.5 text-xs font-mono font-bold text-center focus:outline-none focus:border-crimson"
                            />
                          </div>

                          <button
                            onClick={() => handleRemoveGradeRow(g.grade)}
                            className="p-1.5 text-gray-400 hover:text-crimson mt-4"
                            title="Delete grade"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Live Preview Panel (5 cols) */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="bg-white rounded-2xl card-shadow p-5 border border-blue-100">
                    <div className="flex items-center gap-2 mb-3 pb-2 border-b border-gray-100">
                      <Eye size={17} className="text-blue-600" />
                      <h3 className="font-oswald font-bold text-gray-800 text-base">
                        Live Public Scores Accordion Preview
                      </h3>
                    </div>
                    <p className="text-gray-400 text-xs mb-4">
                      This is an exact preview of the Scoring System panel displayed inside the accordion on the public Leaderboard page.
                    </p>

                    <div className="p-4 bg-white rounded-xl border border-gray-200/70 shadow-xs">
                      <ScoringSystemPanel config={scoringForm} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 6. ENTER RESULTS PAGE */}
          {activeTab === 'results' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-oswald font-black text-2xl text-gray-900 tracking-wide">
                    Enter Competition Results
                  </h2>
                  <p className="text-gray-500 text-xs">
                    Assign 1st/2nd/3rd places and grades to participating zones. Points calculate automatically.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleClearResults}
                    className="inline-flex items-center gap-1.5 bg-white border border-gray-200 hover:bg-red-50 text-gray-700 hover:text-crimson font-oswald font-bold px-3.5 py-2 rounded-xl text-sm transition-colors"
                  >
                    <Trash2 size={15} />
                    <span>Clear Item Scores</span>
                  </button>
                  <button
                    onClick={handleSaveResults}
                    disabled={isSaving || !resultItem}
                    className="inline-flex items-center gap-2 bg-crimson hover:bg-crimson-dark text-white font-oswald font-bold px-5 py-2 rounded-xl text-sm transition-colors shadow-xs disabled:opacity-50"
                  >
                    <Save size={16} /> Save Results
                  </button>
                </div>
              </div>

              {/* Selection Bar: Category -> Item */}
              <div className="bg-white rounded-2xl card-shadow p-5 border border-gray-100 grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-oswald font-bold uppercase text-gray-600 mb-1.5">
                    1. Select Category
                  </label>
                  <select
                    value={resultCategory}
                    onChange={(e) => setResultCategory(e.target.value)}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm font-oswald font-semibold focus:outline-none focus:border-crimson"
                  >
                    {db.categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.malayalamName ? `(${c.malayalamName})` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-oswald font-bold uppercase text-gray-600 mb-1.5">
                    2. Select Competition Item
                  </label>
                  <select
                    value={resultItem}
                    onChange={(e) => setResultItem(e.target.value)}
                    disabled={categoryItems.length === 0}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm font-oswald font-semibold focus:outline-none focus:border-crimson"
                  >
                    {categoryItems.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.name} {i.malayalamName ? `(${i.malayalamName})` : ''} — {i.type === 'group' ? 'Group 👥' : 'Ind 👤'}
                      </option>
                    ))}
                    {categoryItems.length === 0 && <option value="">No items in this category</option>}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-oswald font-bold uppercase text-gray-600 mb-1.5">
                    3. Competition Status
                  </label>
                  <select
                    value={resultStatus}
                    onChange={(e) => setResultStatus(e.target.value as any)}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm font-oswald font-semibold focus:outline-none focus:border-crimson"
                  >
                    <option value="Pending">Pending (Not Started)</option>
                    <option value="Ongoing">Ongoing (In Progress)</option>
                    <option value="Completed">Completed (Announce Results)</option>
                  </select>
                </div>
              </div>

              {/* Item Info Banner */}
              {currentSelectedItemObj && (
                <div
                  className="rounded-2xl p-4 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm"
                  style={{ background: 'linear-gradient(135deg, #7A1510 0%, #3A0505 100%)' }}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center font-bold text-gold text-lg">
                      {currentSelectedItemObj.type === 'group' ? '👥' : '👤'}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-oswald font-black text-xl tracking-wide">
                          {currentSelectedItemObj.name}
                        </span>
                        <span className="bg-gold text-maroon text-[11px] font-oswald font-bold px-2 py-0.5 rounded-full uppercase">
                          {currentSelectedItemObj.type} Competition
                        </span>
                      </div>
                      {currentSelectedItemObj.malayalamName && (
                        <p className="text-white/80 text-xs" style={{ fontFamily: 'Anek Malayalam, sans-serif' }}>
                          {currentSelectedItemObj.malayalamName}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Flash News trigger checkbox */}
                  <label className="flex items-center gap-2 cursor-pointer bg-white/10 hover:bg-white/15 px-3 py-2 rounded-xl text-xs font-oswald transition-colors">
                    <input
                      type="checkbox"
                      checked={triggerFlashOnComplete}
                      onChange={(e) => setTriggerFlashOnComplete(e.target.checked)}
                      className="w-4 h-4 accent-crimson rounded"
                    />
                    <span>📢 Trigger Flash News when Marked Completed</span>
                  </label>
                </div>
              )}

              {/* Position and Grade Entry Workspace */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Position Winners (1st, 2nd, 3rd, etc.) (6 cols) */}
                <div className="lg:col-span-6 bg-white rounded-2xl card-shadow p-5 border border-gray-100 space-y-4">
                  <div className="border-b border-gray-100 pb-2">
                    <h3 className="font-oswald font-bold text-gray-800 text-base">
                      🥇 Position Winners
                    </h3>
                    <p className="text-gray-400 text-xs">
                      Select which active zone won each position placement.
                    </p>
                  </div>

                  <div className="space-y-3">
                    {db.scoringConfig.positions.map((p) => {
                      const pts = currentSelectedItemObj?.type === 'group' ? p.groupPoints : p.individualPoints;
                      const selectedZones = positionAssignments[p.position]?.length
                        ? positionAssignments[p.position]
                        : [''];
                      return (
                        <div
                          key={p.position}
                          className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl border border-gray-200/70"
                        >
                          <div className="w-10 text-center flex-shrink-0 pt-1">
                            <span className="text-2xl">
                              {p.position === 1 ? '🥇' : p.position === 2 ? '🥈' : p.position === 3 ? '🥉' : '🎖️'}
                            </span>
                          </div>
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="font-oswald font-bold text-xs uppercase text-gray-700">
                                  {p.label}
                                </span>
                                <span className="font-mono-num font-bold text-xs text-crimson">
                                  +{pts} pts
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setPositionAssignments((prev) => {
                                    const current = prev[p.position]?.length ? prev[p.position] : [''];
                                    return {
                                      ...prev,
                                      [p.position]: [...current, ''],
                                    };
                                  });
                                }}
                                className="inline-flex items-center gap-1 text-[11px] font-oswald font-bold uppercase text-crimson hover:text-crimson-dark bg-white hover:bg-red-50 border border-crimson/20 px-2 py-0.5 rounded-lg transition-colors"
                                title={`Add another ${p.label} winner (tie)`}
                              >
                                <Plus size={12} /> Add Tie
                              </button>
                            </div>

                            {selectedZones.map((zoneVal, idx) => (
                              <div key={idx} className="flex items-center gap-1.5">
                                <select
                                  value={zoneVal}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setPositionAssignments((prev) => {
                                      const current = [...(prev[p.position]?.length ? prev[p.position] : [''])];
                                      current[idx] = val;
                                      return {
                                        ...prev,
                                        [p.position]: current,
                                      };
                                    });
                                  }}
                                  className="w-full border border-gray-200 bg-white rounded-lg px-2.5 py-1.5 text-xs font-oswald font-semibold focus:outline-none focus:border-crimson"
                                >
                                  <option value="">{activeZones.length === 0 ? '— No active madrasas available —' : '— Select Winning Madrasa —'}</option>
                                  {activeZones.map((z) => (
                                    <option key={z.id} value={z.id}>
                                      {z.displayName || z.name} {z.malayalamName ? `(${z.malayalamName})` : ''}
                                    </option>
                                  ))}
                                </select>
                                {selectedZones.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setPositionAssignments((prev) => {
                                        const current = [...(prev[p.position] || [])];
                                        current.splice(idx, 1);
                                        return {
                                          ...prev,
                                          [p.position]: current,
                                        };
                                      });
                                    }}
                                    className="p-1.5 text-gray-400 hover:text-crimson rounded-lg hover:bg-red-50 transition-colors shrink-0"
                                    title="Remove this winner slot"
                                  >
                                    <X size={14} />
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Grade Assignments (6 cols) */}
                <div className="lg:col-span-6 bg-white rounded-2xl card-shadow p-5 border border-gray-100 space-y-4">
                  <div className="border-b border-gray-100 pb-2 flex items-center justify-between">
                    <div>
                      <h3 className="font-oswald font-bold text-gray-800 text-base">
                        🏷️ Grade Awards (Optional)
                      </h3>
                      <p className="text-gray-400 text-xs">
                        Assign grades (A, B, etc.) to any participating madrasa.
                      </p>
                    </div>
                    <span className="text-xs text-gray-400 font-mono">
                      {activeZones.length} Madrasas
                    </span>
                  </div>

                  <div className="max-h-[380px] overflow-y-auto divide-y divide-gray-100 pr-1">
                    {activeZones.length === 0 && (
                      <div className="py-8 text-center text-gray-400">
                        <p className="font-oswald text-sm">No active madrasas available</p>
                        <p className="text-xs text-gray-400 mt-1">Add madrasas in the Madrasas tab before assigning grades.</p>
                      </div>
                    )}
                    {activeZones.map((zone) => {
                      const currentGrade = gradeAssignments[zone.id] || '';
                      return (
                        <div key={zone.id} className="py-2.5 flex items-center justify-between gap-3">
                          <div>
                            <span className="font-oswald font-bold text-sm text-gray-800 capitalize">
                              {zone.displayName || zone.name}
                            </span>
                            {zone.malayalamName && (
                              <span className="text-xs text-gray-400 ml-2" style={{ fontFamily: 'Anek Malayalam, sans-serif' }}>
                                {zone.malayalamName}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setGradeAssignments((prev) => {
                                  const copy = { ...prev };
                                  delete copy[zone.id];
                                  return copy;
                                });
                              }}
                              className={`px-2 py-1 rounded text-xs font-oswald font-bold transition-colors ${
                                !currentGrade ? 'bg-gray-200 text-gray-700' : 'bg-gray-50 text-gray-400 hover:bg-gray-100'
                              }`}
                            >
                              None
                            </button>
                            {db.scoringConfig.grades.map((g) => {
                              const isSelected = currentGrade === g.grade;
                              return (
                                <button
                                  key={g.grade}
                                  type="button"
                                  onClick={() => {
                                    setGradeAssignments((prev) => ({
                                      ...prev,
                                      [zone.id]: isSelected ? '' : g.grade,
                                    }));
                                  }}
                                  className={`px-2.5 py-1 rounded text-xs font-oswald font-bold transition-all ${
                                    isSelected
                                      ? 'text-white shadow-xs'
                                      : 'bg-gray-50 text-gray-600 hover:bg-gray-100 border border-gray-200'
                                  }`}
                                  style={isSelected ? { backgroundColor: g.color || '#16a34a' } : {}}
                                >
                                  {g.grade}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 7. NEWS & FLASH */}
          {activeTab === 'news' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-oswald font-black text-2xl text-gray-900 tracking-wide">
                    News & Announcements
                  </h2>
                  <p className="text-gray-500 text-xs">
                    Post bilingual updates and flash news alerts that scroll on the big screen ticker.
                  </p>
                </div>
              </div>

              {/* Latest Updates Management (Home Page Box) */}
              <div className="bg-white rounded-2xl card-shadow p-5 border border-gray-100 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-oswald font-bold text-lg text-gray-900 tracking-wide">
                      Latest Updates (Home Page)
                    </h3>
                    <p className="text-gray-500 text-xs">
                      Add, edit, or delete the bullet-point updates shown in the &quot;Latest Updates&quot; box on the home page.
                    </p>
                  </div>
                  <span className="text-xs font-mono bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full font-semibold">
                    {(db.latestUpdates || []).length} items
                  </span>
                </div>

                <form onSubmit={handleSaveLatestUpdate} className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-xs font-oswald font-bold uppercase text-gray-600 mb-1">
                      Update Text (Malayalam)
                    </label>
                    <input
                      type="text"
                      value={latestUpdateForm.textMl}
                      onChange={(e) => setLatestUpdateForm({ ...latestUpdateForm, textMl: e.target.value })}
                      placeholder="ഉദാ: സ്റ്റേജ് 2 മത്സരം ആരംഭിച്ചു..."
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-crimson"
                      style={{ fontFamily: 'Anek Malayalam, sans-serif' }}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-oswald font-bold uppercase text-gray-600 mb-1">
                      Update Text (English)
                    </label>
                    <input
                      type="text"
                      value={latestUpdateForm.text}
                      onChange={(e) => setLatestUpdateForm({ ...latestUpdateForm, text: e.target.value })}
                      placeholder="e.g. Stage 2 competition started..."
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-crimson"
                    />
                  </div>
                  <div className="md:col-span-2 flex items-center justify-end gap-2">
                    {latestUpdateForm.id && (
                      <button
                        type="button"
                        onClick={() => setLatestUpdateForm({ text: '', textMl: '' })}
                        className="px-4 py-2 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 font-oswald font-bold text-xs uppercase"
                      >
                        Cancel Edit
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="inline-flex items-center gap-2 bg-crimson hover:bg-crimson-dark text-white font-oswald font-bold px-5 py-2 rounded-xl text-sm transition-colors shadow-xs"
                    >
                      {latestUpdateForm.id ? <Save size={16} /> : <Plus size={16} />}
                      {latestUpdateForm.id ? 'Update Item' : 'Add Latest Update'}
                    </button>
                  </div>
                </form>

                {(db.latestUpdates || []).length === 0 ? (
                  <p className="text-xs text-gray-400 italic py-2">No latest updates added yet.</p>
                ) : (
                  <div className="divide-y divide-gray-100 border border-gray-100 rounded-xl overflow-hidden">
                    {(db.latestUpdates || []).map((u) => (
                      <div key={u.id} className="flex items-start justify-between gap-3 p-3 bg-amber-50/30 hover:bg-amber-50/60 transition-colors">
                        <div className="space-y-0.5 flex-1">
                          {u.textMl && (
                            <p className="text-sm font-semibold text-gray-800" style={{ fontFamily: 'Anek Malayalam, sans-serif' }}>
                              {u.textMl}
                            </p>
                          )}
                          {u.text && <p className="text-xs text-gray-500">{u.text}</p>}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => setLatestUpdateForm({ id: u.id, text: u.text || '', textMl: u.textMl || '' })}
                            className="p-1.5 text-gray-400 hover:text-crimson rounded-lg hover:bg-red-50 transition-colors"
                            title="Edit Update"
                          >
                            <Edit2 size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => confirmDeleteLatestUpdate(u)}
                            className="p-1.5 text-gray-400 hover:text-crimson rounded-lg hover:bg-red-50 transition-colors"
                            title="Delete Update"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Compose Card */}
              <form onSubmit={handlePostNews} className="bg-white rounded-2xl card-shadow p-5 border border-gray-100 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-oswald font-bold uppercase text-gray-600 mb-1">
                      Title (English) *
                    </label>
                    <input
                      type="text"
                      value={newNews.title}
                      onChange={(e) => setNewNews({ ...newNews, title: e.target.value })}
                      placeholder="e.g. Stage Change for Mappilappattu"
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-crimson"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-oswald font-bold uppercase text-gray-600 mb-1">
                      Title (Malayalam)
                    </label>
                    <input
                      type="text"
                      value={newNews.titleMl}
                      onChange={(e) => setNewNews({ ...newNews, titleMl: e.target.value })}
                      placeholder="e.g. മാപ്പിളപ്പാട്ട് വേദി മാറ്റം"
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-crimson"
                      style={{ fontFamily: 'Anek Malayalam, sans-serif' }}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-oswald font-bold uppercase text-gray-600 mb-1">
                      Content (English)
                    </label>
                    <textarea
                      rows={3}
                      value={newNews.content}
                      onChange={(e) => setNewNews({ ...newNews, content: e.target.value })}
                      placeholder="Details of the announcement..."
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-crimson"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-oswald font-bold uppercase text-gray-600 mb-1">
                      Content (Malayalam)
                    </label>
                    <textarea
                      rows={3}
                      value={newNews.contentMl}
                      onChange={(e) => setNewNews({ ...newNews, contentMl: e.target.value })}
                      placeholder="വിശദവിവരങ്ങൾ ഇവിടെ എഴുതുക..."
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-crimson"
                      style={{ fontFamily: 'Anek Malayalam, sans-serif' }}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div className="flex items-center gap-4">
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-oswald font-bold text-crimson">
                      <input
                        type="checkbox"
                        checked={newNews.isFlash}
                        onChange={(e) => setNewNews({ ...newNews, isFlash: e.target.checked })}
                        className="w-4 h-4 accent-crimson rounded"
                      />
                      <span>📢 Mark as FLASH NEWS (Ticker Highlight)</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={isSaving}
                    className="inline-flex items-center gap-2 bg-crimson hover:bg-crimson-dark text-white font-oswald font-bold px-5 py-2 rounded-xl text-sm transition-colors shadow-xs"
                  >
                    <Plus size={16} /> Publish News
                  </button>
                </div>
              </form>

              {/* News List */}
              <div className="space-y-3">
                {db.news.map((item) => (
                  <div
                    key={item.id}
                    className={`bg-white rounded-2xl card-shadow p-4 border transition-all ${
                      item.isFlash ? 'border-crimson/40 bg-red-50/20' : 'border-gray-100'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1 flex-1">
                        <div className="flex items-center gap-2">
                          {item.isFlash && (
                            <span className="bg-crimson text-white text-[10px] font-oswald font-bold px-2 py-0.5 rounded-full uppercase tracking-wider animate-pulse">
                              Flash News
                            </span>
                          )}
                          <span className="text-xs text-gray-400 font-mono">
                            {new Date(item.createdAt).toLocaleString()}
                          </span>
                        </div>

                        <h3 className="font-oswald font-bold text-gray-900 text-base">
                          {item.title}
                        </h3>

                        {item.titleMl && (
                          <h4 className="text-gray-700 text-sm font-semibold" style={{ fontFamily: 'Anek Malayalam, sans-serif' }}>
                            {item.titleMl}
                          </h4>
                        )}

                        {item.content && <p className="text-gray-600 text-xs mt-1">{item.content}</p>}
                        {item.contentMl && (
                          <p className="text-gray-600 text-xs" style={{ fontFamily: 'Anek Malayalam, sans-serif' }}>
                            {item.contentMl}
                          </p>
                        )}
                      </div>

                      <button
                        onClick={() => confirmDeleteNews(item)}
                        className="p-1.5 text-gray-400 hover:text-crimson rounded-lg hover:bg-red-50 transition-colors"
                        title="Delete News"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 8. SETTINGS & AUDIT LOG */}
          {activeTab === 'settings' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-oswald font-black text-2xl text-gray-900 tracking-wide">
                    General Settings & Audit
                  </h2>
                  <p className="text-gray-500 text-xs">
                    Configure tournament titles, live event status, and inspect changes.
                  </p>
                </div>
              </div>

              {/* Form */}
              <form onSubmit={handleSaveSettings} className="bg-white rounded-2xl card-shadow p-5 border border-gray-100 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-oswald font-bold uppercase text-gray-600 mb-1">
                      Event Title
                    </label>
                    <input
                      type="text"
                      value={settingsForm.name}
                      onChange={(e) => setSettingsForm({ ...settingsForm, name: e.target.value })}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-crimson"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-oswald font-bold uppercase text-gray-600 mb-1">
                      Edition / Year
                    </label>
                    <input
                      type="text"
                      value={settingsForm.edition}
                      onChange={(e) => setSettingsForm({ ...settingsForm, edition: e.target.value })}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-crimson"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-oswald font-bold uppercase text-gray-600 mb-1">
                      Organizing Body
                    </label>
                    <input
                      type="text"
                      value={settingsForm.organizer}
                      onChange={(e) => setSettingsForm({ ...settingsForm, organizer: e.target.value })}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-crimson"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-oswald font-bold uppercase text-gray-600 mb-1">
                      Live Event Status
                    </label>
                    <select
                      value={settingsForm.status}
                      onChange={(e) => setSettingsForm({ ...settingsForm, status: e.target.value as any })}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm font-oswald font-semibold focus:outline-none focus:border-crimson"
                    >
                      <option value="Upcoming">Upcoming (Yellow Badge)</option>
                      <option value="Live">Live (Blinking Red Badge)</option>
                      <option value="Completed">Completed (Green Badge)</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-oswald font-bold uppercase text-gray-600 mb-1">
                      Banner Image URL (Hero Poster)
                    </label>
                    <input
                      type="text"
                      value={settingsForm.bannerImage}
                      onChange={(e) => setSettingsForm({ ...settingsForm, bannerImage: e.target.value })}
                      placeholder="https://example.com/festival-banner.jpg"
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-crimson"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="inline-flex items-center gap-2 bg-crimson hover:bg-crimson-dark text-white font-oswald font-bold px-6 py-2.5 rounded-xl text-sm transition-colors shadow-xs"
                  >
                    <Save size={16} /> Save Settings
                  </button>
                </div>
              </form>

              {/* Database Persistence & Backup */}
              <div className="bg-white rounded-2xl card-shadow p-5 border border-gray-100 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-3">
                  <div>
                    <h3 className="font-oswald font-bold text-gray-800 text-base flex items-center gap-2">
                      <Database size={18} className="text-crimson" />
                      Database Storage & Backup
                    </h3>
                    <p className="text-gray-400 text-xs">
                      Manage database persistence, export backups, or restore previous versions.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-500 font-medium">Status:</span>
                    {storageInfo.persistent ? (
                      <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1.5">
                        <span className="w-2 h-2 bg-emerald-500 rounded-full" />
                        Persistent ({storageInfo.mode})
                      </span>
                    ) : (
                      <span className="bg-amber-100 text-amber-800 text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1.5">
                        <span className="w-2 h-2 bg-amber-500 rounded-full animate-ping" />
                        Ephemeral Serverless
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Backup Card */}
                  <div className="border border-gray-100 rounded-xl p-4 bg-gray-50 flex flex-col justify-between">
                    <div>
                      <h4 className="font-oswald font-bold text-sm text-gray-800 flex items-center gap-2 mb-1">
                        <Download size={16} className="text-crimson" />
                        Download Full Database Backup
                      </h4>
                      <p className="text-xs text-gray-500">
                        Exports all current madrasas, items, categories, scoring rules, and results as a JSON file.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleDownloadBackup}
                      className="mt-4 inline-flex items-center justify-center gap-2 bg-white hover:bg-gray-100 text-gray-800 border border-gray-200 font-oswald font-bold px-4 py-2 rounded-xl text-xs transition-colors shadow-xs"
                    >
                      <Download size={14} /> Download Backup (.json)
                    </button>
                  </div>

                  {/* Restore Card */}
                  <div className="border border-gray-100 rounded-xl p-4 bg-gray-50 flex flex-col justify-between">
                    <div>
                      <h4 className="font-oswald font-bold text-sm text-gray-800 flex items-center gap-2 mb-1">
                        <Upload size={16} className="text-blue-600" />
                        Restore Database from Backup
                      </h4>
                      <p className="text-xs text-gray-500">
                        Upload a previously downloaded JSON backup to restore all data immediately.
                      </p>
                    </div>
                    <label className="mt-4 inline-flex items-center justify-center gap-2 bg-white hover:bg-gray-100 text-gray-800 border border-gray-200 font-oswald font-bold px-4 py-2 rounded-xl text-xs transition-colors shadow-xs cursor-pointer">
                      <Upload size={14} /> {isRestoring ? 'Restoring...' : 'Upload & Restore (.json)'}
                      <input
                        type="file"
                        accept=".json"
                        disabled={isRestoring}
                        onChange={handleRestoreBackup}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                {storageInfo.mode === 'ephemeral' && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
                    <AlertTriangle size={16} className="text-amber-600 flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <span className="font-bold">Permanent Cloud Storage not configured yet:</span> Serverless functions reset memory when idle. To make all edits, additions, and deletions stay saved forever on Vercel without downloading backups, connect <strong>Vercel Blob</strong> in your Vercel Dashboard (takes 1 minute).
                      <button
                        type="button"
                        onClick={() => setStorageModalOpen(true)}
                        className="ml-2 font-bold underline hover:text-amber-950"
                      >
                        View Setup Instructions →
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Audit Log Table */}
              <div className="bg-white rounded-2xl card-shadow overflow-hidden border border-gray-100">
                <div className="p-4 border-b border-gray-100 flex items-center justify-between">
                  <div>
                    <h3 className="font-oswald font-bold text-gray-800 text-base">
                      Audit Trail
                    </h3>
                    <p className="text-gray-400 text-xs">Recent administrative actions and data modifications</p>
                  </div>
                  <span className="font-mono text-xs text-gray-400">
                    {db.auditLogs?.length || 0} Records
                  </span>
                </div>

                <div className="max-h-72 overflow-y-auto divide-y divide-gray-100">
                  {db.auditLogs && db.auditLogs.length > 0 ? (
                    db.auditLogs.map((log) => (
                      <div key={log.id} className="p-3 text-xs flex items-start justify-between gap-4">
                        <div>
                          <span className="font-mono font-bold text-crimson uppercase">{log.action}</span>
                          <p className="text-gray-600 mt-0.5">{log.details}</p>
                        </div>
                        <span className="font-mono text-[11px] text-gray-400 whitespace-nowrap">
                          {new Date(log.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="p-6 text-center text-gray-400 text-xs font-oswald">No audit logs recorded yet</div>
                  )}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ================= MODALS ================= */}

      {/* 1. Zone Add/Edit Modal */}
      {zoneModal.open && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden animate-fadeInDown">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50">
              <h3 className="font-oswald font-bold text-lg text-gray-800">
                {zoneModal.isEdit ? 'Edit Madrasa' : 'Add New Madrasa'}
              </h3>
              <button onClick={() => setZoneModal({ open: false, zone: null, isEdit: false })} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveZone} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-oswald font-bold uppercase text-gray-600 mb-1">
                  Madrasa Slug (Unique identifier) *
                </label>
                <input
                  type="text"
                  required
                  value={zoneModal.zone?.name || ''}
                  onChange={(e) =>
                    setZoneModal((prev) => ({
                      ...prev,
                      zone: { ...prev.zone, name: e.target.value.toLowerCase().replace(/\s+/g, '-') },
                    }))
                  }
                  placeholder="e.g. feroke"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm font-mono focus:outline-none focus:border-crimson"
                />
              </div>

              <div>
                <label className="block text-xs font-oswald font-bold uppercase text-gray-600 mb-1">
                  Display Name (English) *
                </label>
                <input
                  type="text"
                  required
                  value={zoneModal.zone?.displayName || ''}
                  onChange={(e) =>
                    setZoneModal((prev) => ({
                      ...prev,
                      zone: { ...prev.zone, displayName: e.target.value },
                    }))
                  }
                  placeholder="e.g. Feroke"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-crimson"
                />
              </div>

              <div>
                <label className="block text-xs font-oswald font-bold uppercase text-gray-600 mb-1">
                  Malayalam Name
                </label>
                <input
                  type="text"
                  value={zoneModal.zone?.malayalamName || ''}
                  onChange={(e) =>
                    setZoneModal((prev) => ({
                      ...prev,
                      zone: { ...prev.zone, malayalamName: e.target.value },
                    }))
                  }
                  placeholder="e.g. ഫറോക്ക്"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-crimson"
                  style={{ fontFamily: 'Anek Malayalam, sans-serif' }}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-oswald font-bold uppercase text-gray-600 mb-1">
                    Display Order
                  </label>
                  <input
                    type="number"
                    value={zoneModal.zone?.order ?? 1}
                    onChange={(e) =>
                      setZoneModal((prev) => ({
                        ...prev,
                        zone: { ...prev.zone, order: Number(e.target.value) },
                      }))
                    }
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm font-mono focus:outline-none focus:border-crimson"
                  />
                </div>

                <div className="flex flex-col justify-end">
                  <label className="flex items-center gap-2 cursor-pointer pb-2 text-xs font-oswald font-bold text-gray-700">
                    <input
                      type="checkbox"
                      checked={zoneModal.zone?.active !== false}
                      onChange={(e) =>
                        setZoneModal((prev) => ({
                          ...prev,
                          zone: { ...prev.zone, active: e.target.checked },
                        }))
                      }
                      className="w-4 h-4 accent-crimson rounded"
                    />
                    <span>Active Status</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setZoneModal({ open: false, zone: null, isEdit: false })}
                  className="px-4 py-2 rounded-xl text-xs font-oswald font-bold text-gray-600 hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 rounded-xl text-xs font-oswald font-bold bg-crimson hover:bg-crimson-dark text-white shadow-xs"
                >
                  {zoneModal.isEdit ? 'Update Madrasa' : 'Create Madrasa'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Category Add/Edit Modal */}
      {categoryModal.open && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden animate-fadeInDown">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50">
              <h3 className="font-oswald font-bold text-lg text-gray-800">
                {categoryModal.isEdit ? 'Edit Category' : 'Add New Category'}
              </h3>
              <button onClick={() => setCategoryModal({ open: false, category: null, isEdit: false })} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-oswald font-bold uppercase text-gray-600 mb-1">
                  Category Name *
                </label>
                <input
                  type="text"
                  required
                  value={categoryModal.category?.name || ''}
                  onChange={(e) =>
                    setCategoryModal((prev) => ({
                      ...prev,
                      category: { ...prev.category, name: e.target.value },
                    }))
                  }
                  placeholder="e.g. Juniors"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-crimson"
                />
              </div>

              <div>
                <label className="block text-xs font-oswald font-bold uppercase text-gray-600 mb-1">
                  Malayalam Name
                </label>
                <input
                  type="text"
                  value={categoryModal.category?.malayalamName || ''}
                  onChange={(e) =>
                    setCategoryModal((prev) => ({
                      ...prev,
                      category: { ...prev.category, malayalamName: e.target.value },
                    }))
                  }
                  placeholder="e.g. ജൂനിയർ"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-crimson"
                  style={{ fontFamily: 'Anek Malayalam, sans-serif' }}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-oswald font-bold uppercase text-gray-600 mb-1">
                    Display Order
                  </label>
                  <input
                    type="number"
                    value={categoryModal.category?.order ?? 1}
                    onChange={(e) =>
                      setCategoryModal((prev) => ({
                        ...prev,
                        category: { ...prev.category, order: Number(e.target.value) },
                      }))
                    }
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm font-mono focus:outline-none focus:border-crimson"
                  />
                </div>

                <div>
                  <label className="block text-xs font-oswald font-bold uppercase text-gray-600 mb-1">
                    Description / Age Group
                  </label>
                  <input
                    type="text"
                    value={categoryModal.category?.description || ''}
                    onChange={(e) =>
                      setCategoryModal((prev) => ({
                        ...prev,
                        category: { ...prev.category, description: e.target.value },
                      }))
                    }
                    placeholder="e.g. 12-14 years"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-crimson"
                  />
                </div>
              </div>

              <div className="p-3 bg-red-50/60 rounded-xl border border-red-100">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-oswald font-bold text-crimson">
                  <input
                    type="checkbox"
                    checked={!!categoryModal.category?.showTotal}
                    onChange={(e) =>
                      setCategoryModal((prev) => ({
                        ...prev,
                        category: { ...prev.category, showTotal: e.target.checked },
                      }))
                    }
                    className="w-4 h-4 accent-crimson rounded"
                  />
                  <span>Show Highlighted Total Column in Details Matrix</span>
                </label>
                <p className="text-[11px] text-gray-500 mt-1 pl-6">
                  When enabled, rows on the public Details page are sorted by Total Points descending.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setCategoryModal({ open: false, category: null, isEdit: false })}
                  className="px-4 py-2 rounded-xl text-xs font-oswald font-bold text-gray-600 hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 rounded-xl text-xs font-oswald font-bold bg-crimson hover:bg-crimson-dark text-white shadow-xs"
                >
                  {categoryModal.isEdit ? 'Update Category' : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. Item Add/Edit Modal */}
      {itemModal.open && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden animate-fadeInDown">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50">
              <h3 className="font-oswald font-bold text-lg text-gray-800">
                {itemModal.isEdit ? 'Edit Competition Item' : 'Add New Competition Item'}
              </h3>
              <button onClick={() => setItemModal({ open: false, item: null, isEdit: false })} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-oswald font-bold uppercase text-gray-600 mb-1">
                    Item Name (English) *
                  </label>
                  <input
                    type="text"
                    required
                    value={itemModal.item?.name || ''}
                    onChange={(e) =>
                      setItemModal((prev) => ({
                        ...prev,
                        item: { ...prev.item, name: e.target.value },
                      }))
                    }
                    placeholder="e.g. Mappilappattu"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-crimson"
                  />
                </div>

                <div>
                  <label className="block text-xs font-oswald font-bold uppercase text-gray-600 mb-1">
                    Malayalam Name (Vertical Header) *
                  </label>
                  <input
                    type="text"
                    required
                    value={itemModal.item?.malayalamName || ''}
                    onChange={(e) =>
                      setItemModal((prev) => ({
                        ...prev,
                        item: { ...prev.item, malayalamName: e.target.value },
                      }))
                    }
                    placeholder="e.g. മാപ്പിളപ്പാട്ട്"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-crimson"
                    style={{ fontFamily: 'Anek Malayalam, sans-serif' }}
                  />
                </div>

                <div>
                  <label className="block text-xs font-oswald font-bold uppercase text-gray-600 mb-1">
                    Category *
                  </label>
                  <select
                    required
                    value={itemModal.item?.categoryId || ''}
                    onChange={(e) =>
                      setItemModal((prev) => ({
                        ...prev,
                        item: { ...prev.item, categoryId: e.target.value },
                      }))
                    }
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm font-oswald font-semibold focus:outline-none focus:border-crimson"
                  >
                    {db.categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-oswald font-bold uppercase text-gray-600 mb-1">
                    Competition Type *
                  </label>
                  <div className="flex gap-4 pt-1.5">
                    <label className="flex items-center gap-1.5 cursor-pointer text-xs font-oswald font-bold text-gray-700">
                      <input
                        type="radio"
                        name="itemType"
                        value="individual"
                        checked={itemModal.item?.type !== 'group'}
                        onChange={() =>
                          setItemModal((prev) => ({
                            ...prev,
                            item: { ...prev.item, type: 'individual' },
                          }))
                        }
                        className="accent-crimson"
                      />
                      <span>👤 Individual</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer text-xs font-oswald font-bold text-gray-700">
                      <input
                        type="radio"
                        name="itemType"
                        value="group"
                        checked={itemModal.item?.type === 'group'}
                        onChange={() =>
                          setItemModal((prev) => ({
                            ...prev,
                            item: { ...prev.item, type: 'group' },
                          }))
                        }
                        className="accent-crimson"
                      />
                      <span>👥 Group</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-oswald font-bold uppercase text-gray-600 mb-1">
                    Stage / Venue (Optional)
                  </label>
                  <input
                    type="text"
                    value={itemModal.item?.stage || ''}
                    onChange={(e) =>
                      setItemModal((prev) => ({
                        ...prev,
                        item: { ...prev.item, stage: e.target.value },
                      }))
                    }
                    placeholder="e.g. Stage 1"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-crimson"
                  />
                </div>

                <div>
                  <label className="block text-xs font-oswald font-bold uppercase text-gray-600 mb-1">
                    Scheduled Time (Optional)
                  </label>
                  <input
                    type="text"
                    value={itemModal.item?.scheduledAt || ''}
                    onChange={(e) =>
                      setItemModal((prev) => ({
                        ...prev,
                        item: { ...prev.item, scheduledAt: e.target.value },
                      }))
                    }
                    placeholder="e.g. 10:30 AM"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-crimson"
                  />
                </div>

                <div>
                  <label className="block text-xs font-oswald font-bold uppercase text-gray-600 mb-1">
                    Display Order
                  </label>
                  <input
                    type="number"
                    value={itemModal.item?.order ?? 1}
                    onChange={(e) =>
                      setItemModal((prev) => ({
                        ...prev,
                        item: { ...prev.item, order: Number(e.target.value) },
                      }))
                    }
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm font-mono focus:outline-none focus:border-crimson"
                  />
                </div>

                <div>
                  <label className="block text-xs font-oswald font-bold uppercase text-gray-600 mb-1">
                    Current Status
                  </label>
                  <select
                    value={itemModal.item?.status || 'Pending'}
                    onChange={(e) =>
                      setItemModal((prev) => ({
                        ...prev,
                        item: { ...prev.item, status: e.target.value as any },
                      }))
                    }
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm font-oswald font-semibold focus:outline-none focus:border-crimson"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Ongoing">Ongoing</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setItemModal({ open: false, item: null, isEdit: false })}
                  className="px-4 py-2 rounded-xl text-xs font-oswald font-bold text-gray-600 hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 rounded-xl text-xs font-oswald font-bold bg-crimson hover:bg-crimson-dark text-white shadow-xs"
                >
                  {itemModal.isEdit ? 'Update Item' : 'Create Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. Bulk CSV Import Modal */}
      {csvModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden animate-fadeInDown">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50">
              <div className="flex items-center gap-2">
                <FileSpreadsheet size={18} className="text-emerald-600" />
                <h3 className="font-oswald font-bold text-lg text-gray-800">
                  Bulk Import Competition Items (CSV)
                </h3>
              </div>
              <button onClick={() => setCsvModal(false)} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-oswald font-bold uppercase text-gray-600 mb-1">
                  Default Category (Fallback)
                </label>
                <select
                  value={csvCategory}
                  onChange={(e) => setCsvCategory(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm font-oswald font-semibold focus:outline-none focus:border-crimson"
                >
                  {db.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-oswald font-bold uppercase text-gray-600 mb-1">
                  CSV Data (comma-separated)
                </label>
                <p className="text-[11px] text-gray-400 mb-1.5 font-mono">
                  Format: name, malayalamName, category, type (group/individual), stage, time
                </p>
                <textarea
                  rows={6}
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  placeholder={`Quran Recitation,ഖുർആൻ പാരായണം,Kids,individual,Stage 1,10:00 AM\nGroup Song,ഗ്രൂപ്പ് ഗാനം,Kids,group,Stage 2,11:30 AM\nSpeech,പ്രസംഗം,Children,individual,Hall A,02:00 PM`}
                  className="w-full border border-gray-200 rounded-xl p-3 text-xs font-mono focus:outline-none focus:border-crimson"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setCsvModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-oswald font-bold text-gray-600 hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleBulkImportCsv}
                  disabled={isSaving}
                  className="px-5 py-2 rounded-xl text-xs font-oswald font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
                >
                  Import Items
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. Delete Confirmation Modal with Cascade Warning */}
      {deleteModal.open && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden animate-fadeInDown border-2 border-red-500">
            <div className="p-4 bg-red-50 border-b border-red-100 flex items-center gap-2.5 text-crimson">
              <AlertTriangle size={20} className="flex-shrink-0" />
              <h3 className="font-oswald font-bold text-lg text-gray-900">
                {deleteModal.title || 'Confirm Deletion'}
              </h3>
            </div>

            <div className="p-5 space-y-3">
              <p className="text-gray-700 text-sm leading-relaxed">
                {deleteModal.message}
              </p>
              <p className="text-xs text-gray-400 font-medium">
                This action is permanent and cannot be undone.
              </p>

              <div className="flex justify-end gap-2 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setDeleteModal({ open: false, title: '', message: '', onConfirm: async () => {} })}
                  className="px-4 py-2 rounded-xl text-xs font-oswald font-bold text-gray-600 hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={deleteModal.onConfirm}
                  className="px-5 py-2 rounded-xl text-xs font-oswald font-bold bg-crimson hover:bg-crimson-dark text-white shadow-xs"
                >
                  {deleteModal.confirmText || 'Delete'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. Scoring System Recalculate Warning Modal */}
      {scoringConfirmModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden animate-fadeInDown border-2 border-amber-400">
            <div className="p-4 bg-amber-50 border-b border-amber-100 flex items-center gap-2.5 text-amber-800">
              <AlertTriangle size={20} className="flex-shrink-0" />
              <h3 className="font-oswald font-bold text-lg text-gray-900">
                Recalculate All Scores?
              </h3>
            </div>

            <div className="p-5 space-y-3">
              <p className="text-gray-700 text-sm leading-relaxed">
                This will save the new scoring rules and <strong>recalculate points and rankings for all existing results</strong> across all madrasas immediately.
              </p>
              <p className="text-xs text-gray-500">
                Are you sure you want to apply these new points?
              </p>

              <div className="flex justify-end gap-2 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setScoringConfirmModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-oswald font-bold text-gray-600 hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleSaveScoringSystem}
                  className="px-5 py-2 rounded-xl text-xs font-oswald font-bold bg-crimson hover:bg-crimson-dark text-white shadow-xs"
                >
                  Confirm & Recalculate
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. Storage Setup Instructions Modal */}
      {storageModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden animate-fadeInDown">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-gray-50">
              <div className="flex items-center gap-2">
                <Database className="text-crimson" size={20} />
                <h3 className="font-oswald font-bold text-lg text-gray-900">
                  Enable Permanent Cloud Storage
                </h3>
              </div>
              <button
                onClick={() => setStorageModalOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-4 text-sm text-gray-700">
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-xs leading-relaxed">
                <strong>Why did deleted data reappear?</strong> Vercel uses serverless functions. When your site goes idle, the temporary server shuts down. When you visit again, a new server starts up with the original template data unless a persistent cloud database is connected.
              </div>

              <h4 className="font-oswald font-bold text-sm text-gray-900 uppercase tracking-wide">
                1-Minute Setup in Vercel Dashboard (100% Free):
              </h4>

              <ol className="space-y-3 pl-1">
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-crimson text-white font-oswald font-bold text-xs flex items-center justify-center flex-shrink-0">
                    1
                  </span>
                  <div>
                    <p className="font-semibold text-gray-800">Open your Vercel Dashboard</p>
                    <p className="text-xs text-gray-500">Go to <a href="https://vercel.com/dashboard" target="_blank" rel="noreferrer" className="text-crimson underline font-medium">vercel.com/dashboard</a> and open project <strong>sargamela-2026</strong>.</p>
                  </div>
                </li>

                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-crimson text-white font-oswald font-bold text-xs flex items-center justify-center flex-shrink-0">
                    2
                  </span>
                  <div>
                    <p className="font-semibold text-gray-800">Go to Storage Tab &amp; Create Blob</p>
                    <p className="text-xs text-gray-500">Click <strong>Storage</strong> in the top menu &rarr; Click <strong>Create Database</strong> &rarr; Select <strong>Blob</strong> &rarr; Click <strong>Continue</strong>.</p>
                  </div>
                </li>

                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-crimson text-white font-oswald font-bold text-xs flex items-center justify-center flex-shrink-0">
                    3
                  </span>
                  <div>
                    <p className="font-semibold text-gray-800">Connect to Project</p>
                    <p className="text-xs text-gray-500">Click <strong>Connect to Project</strong> and select <code>sargamela-2026</code>. Vercel automatically creates <code>BLOB_READ_WRITE_TOKEN</code>.</p>
                  </div>
                </li>
              </ol>

              <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-emerald-900 text-xs">
                ✓ Once connected, our app automatically detects Vercel Blob. All future changes, deletions, and live scores will stay saved permanently in the cloud forever!
              </div>

              <div className="flex justify-between items-center pt-2 border-t border-gray-100">
                <span className="text-xs text-gray-400">Alternative: Use Backup JSON anytime</span>
                <button
                  type="button"
                  onClick={() => setStorageModalOpen(false)}
                  className="bg-gray-800 hover:bg-black text-white font-oswald font-bold px-5 py-2 rounded-xl text-xs transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Plus,
  Trash2,
  Clock,
  ListChecks,
  FileDown,
  Printer,
  Lock,
  X,
  Paperclip,
  Loader2,
  Search,
  AlertCircle,
  CheckCircle2,
  MessageSquare,
} from 'lucide-react';

const COLORS = {
  paper: '#F5F6F1',
  ink: '#20302E',
  inkSoft: '#4B5A57',
  harbor: '#1F4B4A',
  harborDark: '#153635',
  moss: '#5C7A5E',
  claywine: '#7A3B49',
  ochre: '#A9822E',
  slate: '#8A8F94',
  border: '#DDE0D6',
  card: '#FFFFFF',
  pale: '#EEF1EA',
};

const FONT_DISPLAY = { fontFamily: "'Source Serif 4', Georgia, serif" };
const FONT_BODY = { fontFamily: "'IBM Plex Sans', system-ui, sans-serif" };
const FONT_MONO = { fontFamily: "'IBM Plex Mono', 'Courier New', monospace" };

const CATEGORIES = [
  { id: 'communication', label: 'Communication', color: COLORS.harbor },
  { id: 'parenting', label: 'Parenting', color: '#315F8C' },
  { id: 'property', label: 'Property', color: '#6E5A8A' },
  { id: 'financial', label: 'Financial', color: COLORS.moss },
  { id: 'legal', label: 'Legal document', color: COLORS.ochre },
  { id: 'incident', label: 'Incident', color: COLORS.claywine },
  { id: 'other', label: 'Other', color: COLORS.slate },
];

const ISSUE_TYPES = [
  { id: 'parenting-time', label: 'Parenting time / arrangements' },
  { id: 'children-school', label: 'Children — school / activities' },
  { id: 'children-health', label: 'Children — health / welfare' },
  { id: 'property-settlement', label: 'Property settlement' },
  { id: 'mortgage-home', label: 'Mortgage / family home' },
  { id: 'personal-property', label: 'Personal property / collection' },
  { id: 'financial-disclosure', label: 'Financial disclosure' },
  { id: 'child-support', label: 'Child support / expenses' },
  { id: 'legal-fvro', label: 'FVRO / undertakings / legal' },
  { id: 'lawyer-correspondence', label: 'Lawyer correspondence' },
  { id: 'other', label: 'Other' },
];

const PLATFORMS = [
  'OurFamilyWizard',
  'SMS / text',
  'Email',
  'Phone call',
  'In person',
  'Lawyer correspondence',
  'Court / filing',
  'Other',
];

const DIRECTIONS = [
  { id: 'sent', label: 'Sent / requested by me' },
  { id: 'received', label: 'Received from other party' },
  { id: 'event', label: 'Event / observation' },
  { id: 'legal', label: 'Legal / administrative event' },
];

const RESPONSE_OUTCOMES = [
  { id: 'na', label: 'Not applicable' },
  { id: 'answered', label: 'Answered' },
  { id: 'partial', label: 'Partially answered' },
  { id: 'avoided', label: 'Question avoided / not answered' },
  { id: 'ack-only', label: 'Acknowledged only' },
  { id: 'no-response', label: 'No response' },
];

const STATUS_OPTIONS = [
  { id: 'outstanding', label: 'Outstanding' },
  { id: 'resolved', label: 'Resolved' },
  { id: 'ongoing', label: 'Ongoing' },
  { id: 'record-only', label: 'Record only' },
];

const CHECKLIST_GROUPS = [
  {
    id: 'core',
    label: 'Core case documents',
    items: [
      'Marriage certificate and separation-date evidence',
      'Current parenting plan, parenting orders or written parenting agreements',
      'FVRO, undertakings, interim orders or related court documents, if relevant',
      'Chronology of significant events',
      'Key correspondence between the parties',
      'Key correspondence between solicitors',
      'Court applications, affidavits, orders and filed documents',
    ],
  },
  {
    id: 'parenting',
    label: 'Parenting evidence',
    items: [
      'OurFamilyWizard export or relevant message extracts',
      'SMS, email and other communication records relevant to parenting',
      'Records of requests for additional parenting time or changes to arrangements',
      'Records showing responses, delays, non-responses and follow-up attempts',
      'School attendance, reports and relevant school communications',
      'Medical or health records relevant to the children, where appropriate',
      'Calendar or roster records relevant to care arrangements',
      'Notes identifying the original source of each screenshot or extract',
    ],
  },
  {
    id: 'property',
    label: 'Property & financial',
    items: [
      'Mortgage statements and payment history',
      'Bank statements for relevant accounts',
      'Property valuation or appraisal material',
      'Rates, insurance and household expense records',
      'Loan and debt statements',
      'Superannuation statements',
      'Tax returns, notices of assessment and payslips',
      'Financial disclosure provided by each party',
      'Asset and liability schedule',
      'Records of post-separation payments and contributions',
      'Evidence of rent or alternative accommodation costs',
      'Records concerning proposed sale, refinance or interim mortgage arrangements',
    ],
  },
  {
    id: 'evidence',
    label: 'Evidence integrity',
    items: [
      'Original screenshots / images retained in their original location',
      'Original emails retained in the mailbox',
      'Original text / app threads retained on the device or export',
      'Dates and times checked against the original source',
      'Each timeline item linked to its source or evidence reference',
      'Edited or cropped copies clearly distinguished from originals',
      'Material intended for a solicitor or court reviewed for relevance and context',
    ],
  },
];


const DB_NAME = 'wa-family-law-case-record';
const DB_VERSION = 1;
const DB_STORE = 'key-value';

function openLocalDb() {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(DB_STORE)) db.createObjectStore(DB_STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Could not open local database.'));
  });
}

async function idbGet(key) {
  const db = await openLocalDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DB_STORE, 'readonly');
    const request = tx.objectStore(DB_STORE).get(key);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    tx.oncomplete = () => db.close();
  });
}

async function idbSet(key, value) {
  const db = await openLocalDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DB_STORE, 'readwrite');
    tx.objectStore(DB_STORE).put(value, key);
    tx.oncomplete = () => { db.close(); resolve(true); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  });
}

async function idbDelete(key) {
  const db = await openLocalDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DB_STORE, 'readwrite');
    tx.objectStore(DB_STORE).delete(key);
    tx.oncomplete = () => { db.close(); resolve(true); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  });
}

const storageApi = {
  async get(key) {
    if (window.storage?.get) return window.storage.get(key, false);
    const value = await idbGet(key);
    if (value !== undefined) return { value };

    // One-way migration from the earlier localStorage fallback, if present.
    const legacy = window.localStorage.getItem(key);
    if (legacy !== null) {
      await idbSet(key, legacy);
      return { value: legacy };
    }
    return null;
  },
  async set(key, value) {
    if (window.storage?.set) return window.storage.set(key, value, false);
    return idbSet(key, value);
  },
  async delete(key) {
    if (window.storage?.delete) return window.storage.delete(key, false);
    window.localStorage.removeItem(key);
    return idbDelete(key);
  },
};

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function categoryMeta(id) {
  return CATEGORIES.find((c) => c.id === id) || CATEGORIES[CATEGORIES.length - 1];
}

function issueLabel(id) {
  return ISSUE_TYPES.find((x) => x.id === id)?.label || '';
}

function statusLabel(id) {
  return STATUS_OPTIONS.find((x) => x.id === id)?.label || id || '';
}

function outcomeLabel(id) {
  return RESPONSE_OUTCOMES.find((x) => x.id === id)?.label || '';
}

function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-AU', { year: 'numeric', month: 'short', day: 'numeric' });
}

function formatDateTime(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString('en-AU', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function entryStartDateTime(entry) {
  if (entry.sentAt) return entry.sentAt;
  if (entry.date) return `${entry.date}T${entry.time || '00:00'}`;
  return '';
}

function elapsedMs(startValue, endValue) {
  if (!startValue || !endValue) return null;
  const start = new Date(startValue);
  const end = new Date(endValue);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;
  const diff = end.getTime() - start.getTime();
  return diff >= 0 ? diff : null;
}

function formatElapsed(ms) {
  if (ms === null || ms === undefined) return '';
  const minutes = Math.round(ms / 60000);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  if (hours < 24) return remainingMinutes ? `${hours} hr ${remainingMinutes} min` : `${hours} hr`;
  const days = Math.floor(hours / 24);
  const remainingHours = hours % 24;
  return remainingHours ? `${days} d ${remainingHours} hr` : `${days} d`;
}

function responseDelay(entry) {
  return formatElapsed(elapsedMs(entryStartDateTime(entry), entry.respondedAt));
}

function viewedDelay(entry) {
  return formatElapsed(elapsedMs(entryStartDateTime(entry), entry.viewedAt));
}

function normaliseEntry(entry, index = 0) {
  return {
    id: entry.id || uid(),
    entryNo: entry.entryNo || index + 1,
    date: entry.date || '',
    time: entry.time || '',
    category: entry.category || 'communication',
    issue: entry.issue || 'other',
    platform: entry.platform || '',
    direction: entry.direction || 'event',
    title: entry.title || '',
    description: entry.description || '',
    people: entry.people || '',
    exactQuote: entry.exactQuote || '',
    viewedAt: entry.viewedAt || '',
    respondedAt: entry.respondedAt || '',
    followUpCount: Number(entry.followUpCount || 0),
    responseOutcome: entry.responseOutcome || 'na',
    status: entry.status || 'record-only',
    significance: entry.significance || '',
    legalRef: entry.legalRef || '',
    location: entry.location || '',
    attachments: Array.isArray(entry.attachments) ? entry.attachments : [],
  };
}

function emptyForm() {
  return {
    date: '',
    time: '',
    category: 'communication',
    issue: 'parenting-time',
    platform: 'OurFamilyWizard',
    direction: 'sent',
    title: '',
    description: '',
    people: '',
    exactQuote: '',
    viewedAt: '',
    respondedAt: '',
    followUpCount: 0,
    responseOutcome: 'na',
    status: 'outstanding',
    significance: '',
    legalRef: '',
    location: '',
  };
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function loadImage(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not read image'));
    img.src = dataUrl;
  });
}

async function compressImage(file) {
  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawDataUrl);
  const attempts = [
    { maxDim: 1800, quality: 0.85 },
    { maxDim: 1400, quality: 0.7 },
    { maxDim: 1000, quality: 0.6 },
  ];

  for (const { maxDim, quality } of attempts) {
    let { width, height } = img;
    if (width > maxDim || height > maxDim) {
      const scale = maxDim / Math.max(width, height);
      width = Math.round(width * scale);
      height = Math.round(height * scale);
    }
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d').drawImage(img, 0, 0, width, height);
    const out = canvas.toDataURL('image/jpeg', quality);
    if (out.length * 0.75 < 4.5 * 1024 * 1024) return out;
  }

  throw new Error('Image too large to attach, even after compression.');
}

export default function App() {
  const [ready, setReady] = useState(false);
  const [entries, setEntries] = useState([]);
  const [checklistState, setChecklistState] = useState({});
  const [activeTab, setActiveTab] = useState('timeline');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm());
  const [pendingAttachments, setPendingAttachments] = useState([]);
  const [attaching, setAttaching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [attachmentData, setAttachmentData] = useState({});
  const [lightboxSrc, setLightboxSrc] = useState(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const e = await storageApi.get('case-timeline-entries');
        if (e?.value) {
          const parsed = JSON.parse(e.value);
          setEntries(parsed.map(normaliseEntry));
        }
      } catch (err) {
        // Nothing saved yet.
      }

      try {
        const c = await storageApi.get('case-checklist-state-wa');
        if (c?.value) setChecklistState(JSON.parse(c.value));
      } catch (err) {
        // Nothing saved yet.
      }

      setReady(true);
    })();
  }, []);

  useEffect(() => {
    const ids = new Set();
    entries.forEach((e) => (e.attachments || []).forEach((a) => ids.add(a.id)));
    const missing = [...ids].filter((id) => !(id in attachmentData));
    if (missing.length === 0) return;

    (async () => {
      const updates = {};
      for (const id of missing) {
        try {
          const res = await storageApi.get(`attachment:${id}`);
          if (res?.value) updates[id] = res.value;
        } catch (err) {
          // Missing attachment.
        }
      }
      if (Object.keys(updates).length) {
        setAttachmentData((prev) => ({ ...prev, ...updates }));
      }
    })();
  }, [entries, attachmentData]);

  const flashNotice = useCallback((msg) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(''), 3500);
  }, []);

  const persistEntries = useCallback(async (next) => {
    setEntries(next);
    try {
      const res = await storageApi.set('case-timeline-entries', JSON.stringify(next));
      if (!res) flashNotice('Could not save that change.');
    } catch (err) {
      flashNotice('Could not save that change.');
    }
  }, [flashNotice]);

  const persistChecklist = useCallback(async (next) => {
    setChecklistState(next);
    try {
      const res = await storageApi.set('case-checklist-state-wa', JSON.stringify(next));
      if (!res) flashNotice('Could not save that checklist change.');
    } catch (err) {
      flashNotice('Could not save that checklist change.');
    }
  }, [flashNotice]);

  async function handleFilesSelected(fileList) {
    const files = Array.from(fileList).slice(0, 8);
    if (!files.length) return;
    setAttaching(true);
    const next = [...pendingAttachments];
    const failures = [];

    for (const file of files) {
      if (!file.type.startsWith('image/')) {
        failures.push(file.name);
        continue;
      }
      try {
        const dataUrl = await compressImage(file);
        next.push({ id: uid(), name: file.name, dataUrl });
      } catch (err) {
        failures.push(file.name);
      }
    }

    setPendingAttachments(next);
    setAttaching(false);
    if (failures.length) flashNotice(`Couldn't attach: ${failures.join(', ')}`);
  }

  function removePendingAttachment(id) {
    setPendingAttachments((prev) => prev.filter((a) => a.id !== id));
  }

  function closeForm() {
    setShowForm(false);
    setPendingAttachments([]);
    setForm(emptyForm());
  }

  async function addEntry() {
    if (!form.date || !form.title.trim()) return;
    setSaving(true);
    const attachmentMeta = [];
    const cacheUpdates = {};

    for (const a of pendingAttachments) {
      try {
        const res = await storageApi.set(`attachment:${a.id}`, a.dataUrl);
        if (res) {
          attachmentMeta.push({ id: a.id, name: a.name });
          cacheUpdates[a.id] = a.dataUrl;
        }
      } catch (err) {
        // Skip failed attachment.
      }
    }

    if (attachmentMeta.length < pendingAttachments.length) {
      flashNotice('One or more photos could not be saved.');
    }

    if (Object.keys(cacheUpdates).length) {
      setAttachmentData((prev) => ({ ...prev, ...cacheUpdates }));
    }

    const nextNo = entries.reduce((max, e) => Math.max(max, Number(e.entryNo) || 0), 0) + 1;
    const newEntry = normaliseEntry({ ...form, id: uid(), entryNo: nextNo, attachments: attachmentMeta });
    await persistEntries([...entries, newEntry]);
    setSaving(false);
    closeForm();
  }

  async function deleteEntry(id) {
    const entry = entries.find((e) => e.id === id);
    if (!window.confirm('Delete this timeline entry?')) return;
    await persistEntries(entries.filter((e) => e.id !== id));
    if (entry?.attachments) {
      for (const a of entry.attachments) {
        try {
          await storageApi.delete(`attachment:${a.id}`);
        } catch (err) {
          // Best effort.
        }
      }
    }
  }

  async function removeAttachment(entryId, attachmentId) {
    const next = entries.map((e) =>
      e.id === entryId
        ? { ...e, attachments: (e.attachments || []).filter((a) => a.id !== attachmentId) }
        : e,
    );
    await persistEntries(next);
    try {
      await storageApi.delete(`attachment:${attachmentId}`);
    } catch (err) {
      // Best effort.
    }
  }

  function toggleItem(groupId, idx) {
    const current = checklistState[groupId] || {};
    const next = {
      ...checklistState,
      [groupId]: { ...current, [idx]: !current[idx] },
    };
    persistChecklist(next);
  }

  async function createBackup() {
    try {
      const attachments = {};
      for (const entry of entries) {
        for (const attachment of entry.attachments || []) {
          const res = await storageApi.get(`attachment:${attachment.id}`);
          if (res?.value) attachments[attachment.id] = res.value;
        }
      }

      const backup = {
        format: 'wa-family-law-case-record',
        version: 1,
        exportedAt: new Date().toISOString(),
        entries,
        checklistState,
        attachments,
      };

      const blob = new Blob([JSON.stringify(backup)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const stamp = new Date().toISOString().slice(0, 10);
      link.href = url;
      link.download = `WA-Case-Record-Backup-${stamp}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      flashNotice('Backup created. Store it somewhere secure.');
    } catch (err) {
      flashNotice('Could not create the backup.');
    }
  }

  async function restoreBackupFile(file) {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (parsed?.format !== 'wa-family-law-case-record' || !Array.isArray(parsed.entries)) {
        throw new Error('Not a Case Record backup.');
      }
      if (!window.confirm('Restore this backup? Current app data on this device will be replaced.')) return;

      for (const entry of entries) {
        for (const attachment of entry.attachments || []) {
          await storageApi.delete(`attachment:${attachment.id}`);
        }
      }

      const nextEntries = parsed.entries.map(normaliseEntry);
      const nextChecklist = parsed.checklistState && typeof parsed.checklistState === 'object' ? parsed.checklistState : {};
      const nextAttachments = parsed.attachments && typeof parsed.attachments === 'object' ? parsed.attachments : {};

      for (const [id, dataUrl] of Object.entries(nextAttachments)) {
        if (typeof dataUrl === 'string') await storageApi.set(`attachment:${id}`, dataUrl);
      }
      await storageApi.set('case-timeline-entries', JSON.stringify(nextEntries));
      await storageApi.set('case-checklist-state-wa', JSON.stringify(nextChecklist));

      setEntries(nextEntries);
      setChecklistState(nextChecklist);
      setAttachmentData(nextAttachments);
      flashNotice('Backup restored successfully.');
    } catch (err) {
      flashNotice('That file could not be restored as a Case Record backup.');
    }
  }

  async function resetAll() {
    if (!window.confirm('Clear every saved timeline entry, attachment and checklist mark? This cannot be undone.')) return;
    for (const entry of entries) {
      for (const attachment of entry.attachments || []) {
        try {
          await storageApi.delete(`attachment:${attachment.id}`);
        } catch (err) {
          // Best effort.
        }
      }
    }
    setAttachmentData({});
    await persistEntries([]);
    await persistChecklist({});
  }

  const sortedEntries = useMemo(() => {
    return [...entries].sort((a, b) => {
      const aKey = entryStartDateTime(a) || '';
      const bKey = entryStartDateTime(b) || '';
      if (aKey < bKey) return 1;
      if (aKey > bKey) return -1;
      return (Number(b.entryNo) || 0) - (Number(a.entryNo) || 0);
    });
  }, [entries]);

  const visibleEntries = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return sortedEntries.filter((e) => {
      if (filterCategory !== 'all' && e.category !== filterCategory) return false;
      if (filterStatus !== 'all' && e.status !== filterStatus) return false;
      if (!needle) return true;
      const haystack = [
        e.title,
        e.description,
        e.people,
        e.exactQuote,
        e.platform,
        e.legalRef,
        e.location,
        issueLabel(e.issue),
      ].join(' ').toLowerCase();
      return haystack.includes(needle);
    });
  }, [sortedEntries, filterCategory, filterStatus, search]);

  const stats = useMemo(() => {
    const communications = entries.filter((e) => e.category === 'communication');
    const withResponse = communications.filter((e) => e.respondedAt && elapsedMs(entryStartDateTime(e), e.respondedAt) !== null);
    const avgMs = withResponse.length
      ? withResponse.reduce((sum, e) => sum + elapsedMs(entryStartDateTime(e), e.respondedAt), 0) / withResponse.length
      : null;
    return {
      total: entries.length,
      communications: communications.length,
      outstanding: entries.filter((e) => e.status === 'outstanding').length,
      avoidedOrNoResponse: communications.filter((e) => ['avoided', 'no-response'].includes(e.responseOutcome)).length,
      followUps: entries.reduce((sum, e) => sum + Number(e.followUpCount || 0), 0),
      avgResponse: formatElapsed(avgMs),
    };
  }, [entries]);

  const TABS = [
    { id: 'timeline', label: 'Timeline', icon: Clock },
    { id: 'checklist', label: 'Checklist', icon: ListChecks },
    { id: 'export', label: 'Export', icon: FileDown },
  ];

  return (
    <div style={{ ...FONT_BODY, background: COLORS.paper, color: COLORS.ink, minHeight: '100vh' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Source+Serif+4:opsz,wght@8..60,500;8..60,600;8..60,700&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap');
        @media print {
          .no-print { display: none !important; }
          body { background: #fff !important; }
          .print-break-inside-avoid { break-inside: avoid; }
        }
        input[type="date"]::-webkit-calendar-picker-indicator { opacity: 0.6; }
        .hidden-input { position: absolute; width: 1px; height: 1px; opacity: 0; overflow: hidden; }
      `}</style>

      <header className="no-print" style={{ background: COLORS.harbor, borderBottom: `1px solid ${COLORS.harborDark}` }}>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 pb-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 style={{ ...FONT_DISPLAY, color: '#fff', fontSize: '1.55rem', fontWeight: 600 }}>
                WA Family Law Case Record
              </h1>
              <p style={{ color: '#CBD9D6', fontSize: '0.8rem', marginTop: '2px' }}>
                Chronology, communications, evidence references and document preparation
              </p>
            </div>
            <div className="flex items-center gap-1 text-xs" style={{ color: '#CBD9D6' }}>
              <Lock size={13} />
              <span>Private record</span>
            </div>
          </div>

          <nav className="flex gap-1 mt-5" role="tablist">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  role="tab"
                  aria-selected={active}
                  className="flex items-center gap-1.5 px-3 py-2 text-sm rounded-t-md transition-colors"
                  style={{
                    background: active ? COLORS.paper : 'transparent',
                    color: active ? COLORS.harbor : '#DCE7E5',
                    fontWeight: active ? 600 : 500,
                  }}
                >
                  <Icon size={15} />
                  {t.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
        {notice && (
          <div className="no-print mb-4 px-3 py-2 rounded-md text-sm" style={{ background: '#FBEAE8', color: COLORS.claywine, border: `1px solid ${COLORS.claywine}` }}>
            {notice}
          </div>
        )}

        {!ready && <p style={{ color: COLORS.inkSoft }}>Loading your record…</p>}

        {ready && activeTab === 'timeline' && (
          <TimelineTab
            entries={visibleEntries}
            allEntries={entries}
            stats={stats}
            filterCategory={filterCategory}
            setFilterCategory={setFilterCategory}
            filterStatus={filterStatus}
            setFilterStatus={setFilterStatus}
            search={search}
            setSearch={setSearch}
            showForm={showForm}
            setShowForm={setShowForm}
            closeForm={closeForm}
            form={form}
            setForm={setForm}
            addEntry={addEntry}
            deleteEntry={deleteEntry}
            pendingAttachments={pendingAttachments}
            onFilesSelected={handleFilesSelected}
            onRemovePending={removePendingAttachment}
            attaching={attaching}
            saving={saving}
            attachmentData={attachmentData}
            onOpenLightbox={setLightboxSrc}
            onRemoveAttachment={removeAttachment}
          />
        )}

        {ready && activeTab === 'checklist' && (
          <ChecklistTab checklistState={checklistState} toggleItem={toggleItem} />
        )}

        {ready && activeTab === 'export' && (
          <ExportTab
            entries={sortedEntries}
            stats={stats}
            checklistState={checklistState}
            attachmentData={attachmentData}
            onBackup={createBackup}
            onRestore={restoreBackupFile}
          />
        )}
      </main>

      <footer className="no-print max-w-5xl mx-auto px-4 sm:px-6 pb-10 pt-2">
        <div className="flex items-center justify-between flex-wrap gap-3" style={{ borderTop: `1px solid ${COLORS.border}`, paddingTop: '14px' }}>
          <p style={{ fontSize: '0.75rem', color: COLORS.slate, maxWidth: '44rem' }}>
            Record facts accurately, retain originals, and avoid altering source material. This tool organises information; it is not legal advice. If anyone is in immediate danger in Australia, call 000.
          </p>
          <button onClick={resetAll} className="text-xs underline" style={{ color: COLORS.slate }}>
            Reset all data
          </button>
        </div>
      </footer>

      {lightboxSrc && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(15,20,19,0.88)' }}
          onClick={() => setLightboxSrc(null)}
        >
          <img
            src={lightboxSrc}
            alt="Attachment"
            className="max-w-full max-h-full rounded-md"
            style={{ boxShadow: '0 10px 40px rgba(0,0,0,0.4)' }}
            onClick={(e) => e.stopPropagation()}
          />
          <button onClick={() => setLightboxSrc(null)} className="absolute top-4 right-4 text-white" aria-label="Close">
            <X size={24} />
          </button>
        </div>
      )}
    </div>
  );
}

function TimelineTab({
  entries,
  allEntries,
  stats,
  filterCategory,
  setFilterCategory,
  filterStatus,
  setFilterStatus,
  search,
  setSearch,
  showForm,
  setShowForm,
  closeForm,
  form,
  setForm,
  addEntry,
  deleteEntry,
  pendingAttachments,
  onFilesSelected,
  onRemovePending,
  attaching,
  saving,
  attachmentData,
  onOpenLightbox,
  onRemoveAttachment,
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-4 gap-3">
        <div>
          <h2 style={{ ...FONT_DISPLAY, fontSize: '1.2rem', fontWeight: 600 }}>Evidence chronology</h2>
          <p className="text-xs mt-0.5" style={{ color: COLORS.slate }}>
            Record each event separately and link it back to the original evidence.
          </p>
        </div>
        <button
          onClick={() => (showForm ? closeForm() : setShowForm(true))}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm text-white shrink-0"
          style={{ background: COLORS.harbor }}
        >
          {showForm ? <X size={15} /> : <Plus size={15} />}
          {showForm ? 'Close' : 'Add entry'}
        </button>
      </div>

      <StatsGrid stats={stats} />

      {showForm && (
        <EntryForm
          form={form}
          setForm={setForm}
          addEntry={addEntry}
          pendingAttachments={pendingAttachments}
          onFilesSelected={onFilesSelected}
          onRemovePending={onRemovePending}
          attaching={attaching}
          saving={saving}
        />
      )}

      <div className="no-print mb-5 p-3 rounded-lg grid grid-cols-1 md:grid-cols-[1fr_auto_auto] gap-2" style={{ background: COLORS.card, border: `1px solid ${COLORS.border}` }}>
        <label className="relative block">
          <Search size={15} className="absolute left-2.5 top-2.5" color={COLORS.slate} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, details, people, quote or evidence reference"
            className="w-full pl-8 pr-2 py-2 rounded-md text-sm"
            style={{ border: `1px solid ${COLORS.border}` }}
          />
        </label>
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="px-2 py-2 rounded-md text-sm"
          style={{ border: `1px solid ${COLORS.border}` }}
        >
          <option value="all">All categories</option>
          {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-2 py-2 rounded-md text-sm"
          style={{ border: `1px solid ${COLORS.border}` }}
        >
          <option value="all">All statuses</option>
          {STATUS_OPTIONS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
      </div>

      {allEntries.length === 0 ? (
        <EmptyState text="No entries yet. Add the first event, communication or document reference." />
      ) : entries.length === 0 ? (
        <EmptyState text="No entries match the current filters." />
      ) : (
        <div className="relative pl-6">
          <div className="absolute top-1 bottom-1 left-[7px] w-px" style={{ background: COLORS.border }} />
          <div className="space-y-4">
            {entries.map((e) => (
              <TimelineEntry
                key={e.id}
                entry={e}
                attachmentData={attachmentData}
                onOpenLightbox={onOpenLightbox}
                onRemoveAttachment={onRemoveAttachment}
                onDelete={deleteEntry}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function StatsGrid({ stats }) {
  const cards = [
    ['Total entries', stats.total],
    ['Communications', stats.communications],
    ['Outstanding', stats.outstanding],
    ['Avoided / no response', stats.avoidedOrNoResponse],
    ['Follow-ups', stats.followUps],
    ['Avg response time', stats.avgResponse || '—'],
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2 mb-5">
      {cards.map(([label, value]) => (
        <div key={label} className="p-3 rounded-lg" style={{ background: COLORS.card, border: `1px solid ${COLORS.border}` }}>
          <div style={{ ...FONT_MONO, fontSize: '1rem', fontWeight: 600 }}>{value}</div>
          <div className="text-xs mt-0.5" style={{ color: COLORS.slate }}>{label}</div>
        </div>
      ))}
    </div>
  );
}

function EntryForm({
  form,
  setForm,
  addEntry,
  pendingAttachments,
  onFilesSelected,
  onRemovePending,
  attaching,
  saving,
}) {
  const isCommunication = form.category === 'communication' || form.direction === 'sent' || form.direction === 'received';

  return (
    <div className="mb-5 p-4 rounded-lg" style={{ background: COLORS.card, border: `1px solid ${COLORS.border}` }}>
      <h3 className="text-sm font-semibold mb-3">New chronology entry</h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Field label="Date">
          <input
            type="date"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
            className="input-base"
            style={inputStyle()}
          />
        </Field>
        <Field label="Time">
          <input
            type="time"
            value={form.time}
            onChange={(e) => setForm({ ...form, time: e.target.value })}
            className="input-base"
            style={inputStyle()}
          />
        </Field>
        <Field label="Category">
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} style={inputStyle()}>
            {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </Field>
        <Field label="Issue">
          <select value={form.issue} onChange={(e) => setForm({ ...form, issue: e.target.value })} style={inputStyle()}>
            {ISSUE_TYPES.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
          </select>
        </Field>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
        <Field label="Communication / evidence source">
          <select value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value })} style={inputStyle()}>
            <option value="">Not specified</option>
            {PLATFORMS.map((x) => <option key={x} value={x}>{x}</option>)}
          </select>
        </Field>
        <Field label="Direction / type">
          <select value={form.direction} onChange={(e) => setForm({ ...form, direction: e.target.value })} style={inputStyle()}>
            {DIRECTIONS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
          </select>
        </Field>
        <Field label="Status">
          <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} style={inputStyle()}>
            {STATUS_OPTIONS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
          </select>
        </Field>
      </div>

      <Field label="What happened" className="mt-3">
        <input
          type="text"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          placeholder="Short factual title, e.g. Request for mortgage response sent"
          style={inputStyle()}
        />
      </Field>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
        <Field label="People involved">
          <input
            type="text"
            value={form.people}
            onChange={(e) => setForm({ ...form, people: e.target.value })}
            placeholder="Names or roles"
            style={inputStyle()}
          />
        </Field>
        <Field label="Lawyer / document reference">
          <input
            type="text"
            value={form.legalRef}
            onChange={(e) => setForm({ ...form, legalRef: e.target.value })}
            placeholder="e.g. Letter dated 29 Jul 2026 / annexure A3"
            style={inputStyle()}
          />
        </Field>
      </div>

      <Field label="Details" className="mt-3">
        <textarea
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          rows={4}
          placeholder="Record what occurred factually, including what was requested and what happened next."
          style={inputStyle()}
        />
      </Field>

      <Field label="Exact quotation / message extract (optional)" className="mt-3">
        <textarea
          value={form.exactQuote}
          onChange={(e) => setForm({ ...form, exactQuote: e.target.value })}
          rows={3}
          placeholder="Paste the exact relevant wording. Keep the original source separately."
          style={{ ...inputStyle(), ...FONT_MONO, fontSize: '0.78rem' }}
        />
      </Field>

      {isCommunication && (
        <div className="mt-4 p-3 rounded-md" style={{ background: COLORS.pale, border: `1px solid ${COLORS.border}` }}>
          <div className="flex items-center gap-1.5 mb-2">
            <MessageSquare size={15} color={COLORS.harbor} />
            <span className="text-sm font-semibold">Communication response tracking</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <Field label="Viewed / read at">
              <input type="datetime-local" value={form.viewedAt} onChange={(e) => setForm({ ...form, viewedAt: e.target.value })} style={inputStyle()} />
            </Field>
            <Field label="Responded at">
              <input type="datetime-local" value={form.respondedAt} onChange={(e) => setForm({ ...form, respondedAt: e.target.value })} style={inputStyle()} />
            </Field>
            <Field label="Follow-up attempts">
              <input
                type="number"
                min="0"
                max="99"
                value={form.followUpCount}
                onChange={(e) => setForm({ ...form, followUpCount: Number(e.target.value) })}
                style={inputStyle()}
              />
            </Field>
            <Field label="Question / request outcome">
              <select value={form.responseOutcome} onChange={(e) => setForm({ ...form, responseOutcome: e.target.value })} style={inputStyle()}>
                {RESPONSE_OUTCOMES.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
              </select>
            </Field>
          </div>
          <p className="text-xs mt-2" style={{ color: COLORS.slate }}>
            Response delay is calculated automatically from the entry date/time to the recorded response time.
          </p>
        </div>
      )}

      <Field label="Why this may be relevant / significance (optional)" className="mt-3">
        <textarea
          value={form.significance}
          onChange={(e) => setForm({ ...form, significance: e.target.value })}
          rows={2}
          placeholder="e.g. Shows repeated follow-up was required before a direct answer was provided. Keep this factual and concise."
          style={inputStyle()}
        />
      </Field>

      <div className="mt-3">
        <span className="text-sm" style={{ color: COLORS.inkSoft }}>Screenshots or photos</span>
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          <label
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm cursor-pointer"
            style={{ border: `1px solid ${COLORS.harbor}`, color: COLORS.harbor }}
          >
            {attaching ? <Loader2 size={15} className="animate-spin" /> : <Paperclip size={15} />}
            {attaching ? 'Attaching…' : 'Attach screenshots'}
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden-input"
              onChange={(e) => {
                onFilesSelected(e.target.files);
                e.target.value = '';
              }}
            />
          </label>
          {pendingAttachments.map((a) => (
            <div key={a.id} className="relative">
              <img src={a.dataUrl} alt={a.name} className="w-14 h-14 object-cover rounded-md" style={{ border: `1px solid ${COLORS.border}` }} />
              <button
                onClick={() => onRemovePending(a.id)}
                className="absolute -top-1.5 -right-1.5 rounded-full text-white flex items-center justify-center"
                style={{ background: COLORS.claywine, width: 18, height: 18 }}
                aria-label="Remove"
              >
                <X size={11} />
              </button>
            </div>
          ))}
        </div>
      </div>

      <Field label="Where the original evidence is kept" className="mt-3">
        <input
          type="text"
          value={form.location}
          onChange={(e) => setForm({ ...form, location: e.target.value })}
          placeholder="e.g. OFW conversation export / Gmail thread / original screenshot on phone"
          style={inputStyle()}
        />
      </Field>

      <div className="flex items-start gap-2 mt-3 p-2.5 rounded-md" style={{ background: '#FFF8E7', border: `1px solid #E6D29A` }}>
        <AlertCircle size={15} style={{ marginTop: 2, flex: '0 0 auto' }} color={COLORS.ochre} />
        <p className="text-xs" style={{ color: COLORS.inkSoft }}>
          Keep unedited originals. A chronology should identify the source of important material rather than replacing the original evidence.
        </p>
      </div>

      <button
        onClick={addEntry}
        disabled={!form.date || !form.title.trim() || saving}
        className="mt-3 px-4 py-2 rounded-md text-sm text-white disabled:opacity-40"
        style={{ background: COLORS.harbor }}
      >
        {saving ? 'Saving…' : 'Add to record'}
      </button>
    </div>
  );
}

function TimelineEntry({ entry: e, attachmentData, onOpenLightbox, onRemoveAttachment, onDelete }) {
  const meta = categoryMeta(e.category);
  const respDelay = responseDelay(e);
  const readDelay = viewedDelay(e);
  const attention = e.status === 'outstanding' || ['avoided', 'no-response'].includes(e.responseOutcome);

  return (
    <div className="relative">
      <div className="absolute -left-6 top-1.5 w-3 h-3 rounded-full" style={{ background: meta.color, border: `2px solid ${COLORS.paper}` }} />
      <div className="p-3 rounded-lg" style={{ background: COLORS.card, border: `1px solid ${COLORS.border}` }}>
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span style={{ ...FONT_MONO, fontSize: '0.7rem', color: COLORS.slate }}>No. {String(e.entryNo).padStart(3, '0')}</span>
              <span style={{ ...FONT_MONO, fontSize: '0.7rem', color: COLORS.inkSoft }}>
                {formatDate(e.date)}{e.time ? ` ${e.time}` : ''}
              </span>
              <Badge text={meta.label} color={meta.color} />
              {e.issue && <Badge text={issueLabel(e.issue)} color={COLORS.slate} />}
              {e.status && <Badge text={statusLabel(e.status)} color={attention ? COLORS.claywine : COLORS.moss} />}
            </div>

            <p className="mt-1.5 font-medium text-sm">{e.title}</p>
            {e.description && <p className="mt-0.5 text-sm whitespace-pre-wrap" style={{ color: COLORS.inkSoft }}>{e.description}</p>}

            <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-1 text-xs" style={{ color: COLORS.slate }}>
              {e.platform && <p><strong style={{ color: COLORS.inkSoft }}>Source:</strong> {e.platform}</p>}
              {e.people && <p><strong style={{ color: COLORS.inkSoft }}>People:</strong> {e.people}</p>}
              {e.viewedAt && <p><strong style={{ color: COLORS.inkSoft }}>Viewed:</strong> {formatDateTime(e.viewedAt)}{readDelay ? ` (${readDelay} after sent)` : ''}</p>}
              {e.respondedAt && <p><strong style={{ color: COLORS.inkSoft }}>Response:</strong> {formatDateTime(e.respondedAt)}{respDelay ? ` (${respDelay})` : ''}</p>}
              {Number(e.followUpCount) > 0 && <p><strong style={{ color: COLORS.inkSoft }}>Follow-ups:</strong> {e.followUpCount}</p>}
              {e.responseOutcome && e.responseOutcome !== 'na' && <p><strong style={{ color: COLORS.inkSoft }}>Outcome:</strong> {outcomeLabel(e.responseOutcome)}</p>}
              {e.legalRef && <p><strong style={{ color: COLORS.inkSoft }}>Reference:</strong> {e.legalRef}</p>}
              {e.location && <p><strong style={{ color: COLORS.inkSoft }}>Original kept:</strong> {e.location}</p>}
            </div>

            {e.exactQuote && (
              <div className="mt-2 p-2 rounded-md text-xs whitespace-pre-wrap" style={{ background: COLORS.pale, borderLeft: `3px solid ${meta.color}`, ...FONT_MONO }}>
                {e.exactQuote}
              </div>
            )}

            {e.significance && (
              <p className="mt-2 text-xs" style={{ color: COLORS.inkSoft }}>
                <strong>Relevance:</strong> {e.significance}
              </p>
            )}

            {e.attachments?.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {e.attachments.map((a) => (
                  <div key={a.id} className="relative">
                    {attachmentData[a.id] ? (
                      <img
                        src={attachmentData[a.id]}
                        alt={a.name}
                        onClick={() => onOpenLightbox(attachmentData[a.id])}
                        className="w-16 h-16 object-cover rounded-md cursor-zoom-in"
                        style={{ border: `1px solid ${COLORS.border}` }}
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-md flex items-center justify-center" style={{ background: COLORS.paper, border: `1px solid ${COLORS.border}` }}>
                        <Loader2 size={14} className="animate-spin" color={COLORS.slate} />
                      </div>
                    )}
                    <button
                      onClick={() => onRemoveAttachment(e.id, a.id)}
                      className="no-print absolute -top-1.5 -right-1.5 rounded-full text-white flex items-center justify-center"
                      style={{ background: COLORS.claywine, width: 18, height: 18 }}
                      aria-label="Remove attachment"
                    >
                      <X size={11} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button onClick={() => onDelete(e.id)} className="no-print p-1 rounded hover:opacity-70" aria-label="Delete entry">
            <Trash2 size={14} color={COLORS.slate} />
          </button>
        </div>
      </div>
    </div>
  );
}

function ChecklistTab({ checklistState, toggleItem }) {
  const totalItems = CHECKLIST_GROUPS.reduce((sum, group) => sum + group.items.length, 0);
  const checkedCount = CHECKLIST_GROUPS.reduce((sum, group) => {
    const checked = checklistState[group.id] || {};
    return sum + group.items.filter((_, idx) => checked[idx]).length;
  }, 0);
  const pct = totalItems ? Math.round((checkedCount / totalItems) * 100) : 0;

  return (
    <div>
      <h2 style={{ ...FONT_DISPLAY, fontSize: '1.2rem', fontWeight: 600 }}>WA family-law document checklist</h2>
      <p className="text-xs mt-1 mb-4" style={{ color: COLORS.slate }}>
        A practical preparation list for organising material. Confirm the documents actually required for your matter with your solicitor or the relevant court.
      </p>

      <div className="flex items-center gap-3 mb-5">
        <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: COLORS.border }}>
          <div className="h-full rounded-full" style={{ width: `${pct}%`, background: COLORS.moss }} />
        </div>
        <span style={{ ...FONT_MONO, fontSize: '0.75rem', color: COLORS.inkSoft }}>{checkedCount} / {totalItems}</span>
      </div>

      <div className="space-y-5">
        {CHECKLIST_GROUPS.map((group) => {
          const checked = checklistState[group.id] || {};
          return (
            <section key={group.id}>
              <h3 className="text-sm font-semibold mb-2" style={{ color: COLORS.harbor }}>{group.label}</h3>
              <div className="rounded-lg overflow-hidden" style={{ border: `1px solid ${COLORS.border}` }}>
                {group.items.map((item, i) => (
                  <label
                    key={item}
                    className="flex items-start gap-2.5 px-3 py-2.5 text-sm cursor-pointer"
                    style={{ background: COLORS.card, borderTop: i === 0 ? 'none' : `1px solid ${COLORS.border}` }}
                  >
                    <input
                      type="checkbox"
                      checked={!!checked[i]}
                      onChange={() => toggleItem(group.id, i)}
                      className="mt-0.5"
                      style={{ accentColor: COLORS.moss }}
                    />
                    <span style={{ color: checked[i] ? COLORS.slate : COLORS.ink, textDecoration: checked[i] ? 'line-through' : 'none' }}>
                      {item}
                    </span>
                  </label>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function ExportTab({ entries, stats, checklistState, attachmentData, onBackup, onRestore }) {
  const today = new Date().toLocaleDateString('en-AU', { year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <div>
      <div className="no-print flex items-start justify-between gap-3 mb-4 flex-wrap">
        <div>
          <h2 style={{ ...FONT_DISPLAY, fontSize: '1.2rem', fontWeight: 600 }}>Export / solicitor review</h2>
          <p className="text-xs mt-0.5" style={{ color: COLORS.slate }}>Print the chronology, or create a complete local backup including attachments.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button onClick={onBackup} className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm" style={{ color: COLORS.harbor, border: `1px solid ${COLORS.harbor}`, background: COLORS.card }}>
            <FileDown size={15} />
            Backup data
          </button>
          <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm cursor-pointer" style={{ color: COLORS.harbor, border: `1px solid ${COLORS.harbor}`, background: COLORS.card }}>
            Restore backup
            <input
              type="file"
              accept="application/json,.json"
              className="hidden-input"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) await onRestore(file);
              }}
            />
          </label>
          <button onClick={() => window.print()} className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm text-white" style={{ background: COLORS.harbor }}>
            <Printer size={15} />
            Print / Save as PDF
          </button>
        </div>
      </div>

      <div className="no-print mb-4 p-3 rounded-lg text-xs" style={{ background: COLORS.pale, border: `1px solid ${COLORS.border}`, color: COLORS.inkSoft }}>
        <strong style={{ color: COLORS.ink }}>Local data:</strong> In the installed PWA, records and screenshots are stored in this browser/app profile using IndexedDB. They are not automatically synced elsewhere. Back up regularly and keep the JSON backup in a secure location. The backup file itself is not encrypted.
      </div>

      <div className="p-5 sm:p-6 rounded-lg" style={{ background: COLORS.card, border: `1px solid ${COLORS.border}` }}>
        <h3 style={{ ...FONT_DISPLAY, fontSize: '1.45rem', fontWeight: 700 }}>WA Family Law Case Record</h3>
        <p style={{ ...FONT_MONO, fontSize: '0.75rem', color: COLORS.slate }}>Generated {today}</p>

        <section className="mt-5 print-break-inside-avoid">
          <h4 className="mb-2 text-sm font-semibold" style={{ color: COLORS.harbor }}>Chronology summary</h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-sm">
            <SummaryCell label="Total entries" value={stats.total} />
            <SummaryCell label="Communications" value={stats.communications} />
            <SummaryCell label="Outstanding" value={stats.outstanding} />
            <SummaryCell label="Avoided / no response" value={stats.avoidedOrNoResponse} />
            <SummaryCell label="Follow-up attempts" value={stats.followUps} />
            <SummaryCell label="Average response" value={stats.avgResponse || 'Not enough data'} />
          </div>
        </section>

        <section className="mt-5">
          <h4 className="mb-2 text-sm font-semibold" style={{ color: COLORS.harbor }}>Document checklist</h4>
          <div className="space-y-3">
            {CHECKLIST_GROUPS.map((group) => {
              const checked = checklistState[group.id] || {};
              return (
                <div key={group.id} className="print-break-inside-avoid">
                  <p className="text-sm font-medium">{group.label}</p>
                  <ul className="text-xs mt-1 space-y-0.5">
                    {group.items.map((item, i) => (
                      <li key={item} style={{ color: checked[i] ? COLORS.ink : COLORS.slate }}>
                        {checked[i] ? '✓' : '☐'} {item}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>

        <section className="mt-6">
          <h4 className="mb-2 text-sm font-semibold" style={{ color: COLORS.harbor }}>
            Detailed chronology ({entries.length} {entries.length === 1 ? 'entry' : 'entries'})
          </h4>
          {entries.length === 0 ? (
            <p className="text-sm" style={{ color: COLORS.slate }}>No entries recorded yet.</p>
          ) : (
            <div className="space-y-4">
              {entries.map((e) => {
                const meta = categoryMeta(e.category);
                const respDelay = responseDelay(e);
                return (
                  <div key={e.id} className="text-sm print-break-inside-avoid" style={{ borderLeft: `2px solid ${meta.color}`, paddingLeft: '10px' }}>
                    <p style={{ ...FONT_MONO, fontSize: '0.7rem', color: COLORS.slate }}>
                      No. {String(e.entryNo).padStart(3, '0')} — {formatDate(e.date)}{e.time ? ` ${e.time}` : ''} — {meta.label}
                    </p>
                    <p className="font-medium">{e.title}</p>
                    <p className="text-xs" style={{ color: COLORS.slate }}>
                      {[issueLabel(e.issue), e.platform, statusLabel(e.status)].filter(Boolean).join(' · ')}
                    </p>
                    {e.description && <p className="mt-1 whitespace-pre-wrap" style={{ color: COLORS.inkSoft }}>{e.description}</p>}
                    {e.people && <p className="text-xs mt-1"><strong>People:</strong> {e.people}</p>}
                    {e.viewedAt && <p className="text-xs"><strong>Viewed:</strong> {formatDateTime(e.viewedAt)}{viewedDelay(e) ? ` (${viewedDelay(e)} after sent)` : ''}</p>}
                    {e.respondedAt && <p className="text-xs"><strong>Responded:</strong> {formatDateTime(e.respondedAt)}{respDelay ? ` (${respDelay})` : ''}</p>}
                    {Number(e.followUpCount) > 0 && <p className="text-xs"><strong>Follow-ups:</strong> {e.followUpCount}</p>}
                    {e.responseOutcome && e.responseOutcome !== 'na' && <p className="text-xs"><strong>Outcome:</strong> {outcomeLabel(e.responseOutcome)}</p>}
                    {e.exactQuote && <div className="mt-1.5 p-2 text-xs whitespace-pre-wrap" style={{ background: COLORS.pale, ...FONT_MONO }}>{e.exactQuote}</div>}
                    {e.significance && <p className="text-xs mt-1"><strong>Relevance:</strong> {e.significance}</p>}
                    {e.legalRef && <p className="text-xs"><strong>Reference:</strong> {e.legalRef}</p>}
                    {e.location && <p className="text-xs"><strong>Original kept:</strong> {e.location}</p>}
                    {e.attachments?.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {e.attachments.map((a) => attachmentData[a.id] ? (
                          <img key={a.id} src={attachmentData[a.id]} alt={a.name} style={{ maxWidth: '155px', maxHeight: '155px', objectFit: 'contain', borderRadius: '4px', border: `1px solid ${COLORS.border}` }} />
                        ) : null)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <p className="mt-6 text-xs" style={{ color: COLORS.slate }}>
          This generated chronology is an organisational aid. Verify dates, times, extracts and source references against the original material before relying on it.
        </p>
      </div>
    </div>
  );
}

function SummaryCell({ label, value }) {
  return (
    <div className="p-2 rounded-md" style={{ background: COLORS.pale, border: `1px solid ${COLORS.border}` }}>
      <div className="font-medium">{value}</div>
      <div className="text-xs" style={{ color: COLORS.slate }}>{label}</div>
    </div>
  );
}

function Field({ label, className = '', children }) {
  return (
    <label className={`text-sm block ${className}`}>
      <span style={{ color: COLORS.inkSoft }}>{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}

function Badge({ text, color }) {
  return (
    <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: `${color}1A`, color, fontWeight: 600 }}>
      {text}
    </span>
  );
}

function EmptyState({ text }) {
  return (
    <div className="text-center py-10 rounded-lg" style={{ border: `1px dashed ${COLORS.border}`, color: COLORS.slate }}>
      <CheckCircle2 size={24} className="mx-auto mb-2" />
      <p className="text-sm">{text}</p>
    </div>
  );
}

function inputStyle() {
  return {
    width: '100%',
    border: `1px solid ${COLORS.border}`,
    borderRadius: '0.375rem',
    padding: '0.45rem 0.55rem',
    fontSize: '0.875rem',
    background: '#fff',
    color: COLORS.ink,
  };
}

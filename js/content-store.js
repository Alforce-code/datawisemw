/* ==========================================================================
   DataWise MW Content Store
   Manages published writings and videos displayed across the site.
   Admin-only publishing is managed inside studio.html (gated by admin-auth.js).
   ========================================================================== */

(function (window) {
  'use strict';

  const STORAGE_KEY = 'datawisemw_posts_v1';
  const DB_NAME = 'datawisemw_media_db';
  const STORE_NAME = 'media_blobs';

  // Published starter posts (generalized, factual, real photography)
  const SEED_POSTS = [
    {
      id: 'standardizing-messy-records',
      type: 'article',
      title: 'How to Standardize Messy Records Without Losing History',
      category: 'Data Cleaning',
      kicker: 'DATA CLEANING',
      excerpt: 'A practical guide to turning inconsistent entries, mixed formats, and scattered files into structured, reliable data using repeatable rules.',
      author: 'DataWise MW Team',
      updatedAt: '2026-12-20',
      readTime: '6 min read',
      cover: 'assets/article-cleaning.jpg',
      videoUrl: '',
      featured: true,
      builtIn: true,
      body: `## Why messy records happen in the real world

Records rarely start out clean. Across businesses, clinics, schools, and organizations, information often begins in notebooks, separate spreadsheets, exported files, and digital tools maintained by different teams.

That creates predictable issues:
- Identifiers, labels, and text values entered in inconsistent formats
- Dates mixed across different regional styles and text shorthand
- Categories spelled in multiple ways across files
- Numeric fields mixed with symbols, spaces, or missing values

## The golden rule: never delete silently

Instead of deleting irregular rows in place, keep the original file untouched and write every rule to a separate validation output. Any record that fails a rule should land in a **rejected-record review list** with a clear reason code.

### A simple Python cleaning pattern

\`\`\`python
def standardize_label(raw, allowed_map):
    key = str(raw or "").strip().lower()
    if key in allowed_map:
        return allowed_map[key]
    return None  # Send to review list instead of guessing
\`\`\`

## Build a quality report every time

Every cleaning run should finish with a short summary showing total rows read, rows standardized cleanly, duplicates flagged, and rows sent for human review. That way decision makers know what they can rely on — and what still needs checking.`
    },
    {
      id: 'validation-rules-walkthrough',
      type: 'video',
      title: 'Walkthrough: Catching Data Errors Before They Reach Your Reports',
      category: 'Data Validation',
      kicker: 'VIDEO WALKTHROUGH',
      excerpt: 'See how repeatable validation checks flag duplicates, missing entries, and irregular values before they distort monthly reporting.',
      author: 'DataWise MW Team',
      updatedAt: '2026-12-18',
      readTime: 'Walkthrough',
      cover: 'assets/video-cover-code.jpg',
      videoUrl: '',
      featured: true,
      builtIn: true,
      body: `## What this walkthrough covers

- Reviewing raw files and exports safely without altering originals
- Defining validation rules that flag duplicates and irregular values
- Separating clean records from exceptions in a clear review list
- Producing an honest quality summary before analysis begins

## Tools featured
- Excel and Google Sheets for quick checks
- Python (\`pandas\`) for repeatable processing workflows
- SQLite and PostgreSQL for structured long-term storage`
    },
    {
      id: 'choosing-the-right-dashboard-tool',
      type: 'article',
      title: 'Power BI, Looker Studio, Excel, or Python Charts: Which Should You Use?',
      category: 'Dashboards',
      kicker: 'DASHBOARDS',
      excerpt: 'Match your reporting tool to your team skills, update rhythm, and environment so dashboards actually get read and maintained.',
      author: 'DataWise MW Team',
      updatedAt: '2026-12-12',
      readTime: '5 min read',
      cover: 'assets/article-dashboard.jpg',
      videoUrl: '',
      featured: true,
      builtIn: true,
      body: `## Start with who reads the report

The best dashboard is not the flashiest tool — it is the one your team opens regularly and trusts.

### Excel and Google Sheets
Ideal when your team already works inside spreadsheets, needs offline access, or wants clear pivot tables and formulas they can update directly.

### Power BI
Strong choice for structured operational and business reporting when data refreshes regularly from files or databases.

### Looker Studio
Lightweight and easy to share via link for teams already storing clean tables in spreadsheets or cloud databases.

### Python (matplotlib and plotly)
Best for repeatable reports, statistical visuals, program indicators, and automated packs built straight from validated notebooks.`
    },
    {
      id: 'safe-data-migration-checklist',
      type: 'article',
      title: 'Safe Data Migration: Mapping, Dry Runs, Reconciliation, and Rollback',
      category: 'System Integration',
      kicker: 'MIGRATION',
      excerpt: 'A calm four-step checklist for moving records between spreadsheets, apps, and databases without losing history or disrupting daily work.',
      author: 'DataWise MW Team',
      updatedAt: '2026-12-08',
      readTime: '4 min read',
      cover: 'assets/promo-card.jpg',
      videoUrl: '',
      featured: true,
      builtIn: true,
      body: `## Four steps before switching systems

- **Mapping:** Document every source column, its target field, and how categories or identifiers translate.
- **Dry run:** Run the full migration on a copy first and inspect every warning, duplicate, and mismatch.
- **Reconciliation:** Compare row counts, key totals, and date ranges between the old system and the new one.
- **Rollback plan:** Keep verified backups and a clear fallback path until everyone confirms the new data works smoothly.

## Why record matching matters during migration

When combining records from two different tools, exact identifiers are not always shared. Record matching pairs likely duplicates and puts uncertain matches in a review list so a person decides.`
    }
  ];

  // IndexedDB helpers for media storage
  function openMediaDB() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error('IndexedDB is not supported in this browser.'));
        return;
      }
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = function (e) {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function saveMediaBlob(key, file) {
    const db = await openMediaDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(file, key);
      tx.oncomplete = () => resolve(key);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function getMediaBlob(key) {
    const db = await openMediaDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async function deleteMediaBlob(key) {
    const db = await openMediaDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  // Posts CRUD
  function getUserPosts() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveUserPosts(posts) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
  }

  function getAllPosts() {
    const userPosts = getUserPosts();
    const userIds = new Set(userPosts.map(p => p.id));
    const merged = [...userPosts, ...SEED_POSTS.filter(p => !userIds.has(p.id))];
    return merged.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  }

  function getPostById(id) {
    return getAllPosts().find(p => p.id === id) || null;
  }

  function upsertPost(post) {
    const list = getUserPosts();
    const idx = list.findIndex(p => p.id === post.id);
    if (idx >= 0) {
      list[idx] = { ...list[idx], ...post };
    } else {
      list.unshift(post);
    }
    saveUserPosts(list);
    return post;
  }

  async function removePost(id) {
    const list = getUserPosts();
    const target = list.find(p => p.id === id);
    if (target) {
      if (target.localVideoKey) {
        try { await deleteMediaBlob(target.localVideoKey); } catch (e) {}
      }
      if (target.localCoverKey) {
        try { await deleteMediaBlob(target.localCoverKey); } catch (e) {}
      }
    }
    saveUserPosts(list.filter(p => p.id !== id));
  }

  function slugify(text) {
    return String(text || 'post')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 64) || 'post-' + Date.now();
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Safe lightweight Markdown renderer
  function renderMarkdown(md) {
    const lines = String(md || '').replace(/\r\n/g, '\n').split('\n');
    let html = '';
    let inList = false;
    let inCode = false;
    let codeBuf = [];
    const toc = [];

    function closeList() {
      if (inList) {
        html += '</ul>\n';
        inList = false;
      }
    }

    function inlineFormat(s) {
      let out = escapeHtml(s);
      out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|mailto:[^\s)]+|\/[^\s)]+|[a-zA-Z0-9._-]+\.html[^\s)]*)\)/g, '<a href="$2" rel="noopener">$1</a>');
      out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
      out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
      return out;
    }

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      if (line.trim().startsWith('```')) {
        closeList();
        if (!inCode) {
          inCode = true;
          codeBuf = [];
        } else {
          inCode = false;
          html += `<pre><code>${escapeHtml(codeBuf.join('\n'))}</code></pre>\n`;
        }
        continue;
      }

      if (inCode) {
        codeBuf.push(line);
        continue;
      }

      if (/^##\s+/.test(line)) {
        closeList();
        const text = line.replace(/^##\s+/, '').trim();
        const id = slugify(text);
        toc.push({ id, text, level: 2 });
        html += `<h2 id="${id}">${inlineFormat(text)}</h2>\n`;
      } else if (/^###\s+/.test(line)) {
        closeList();
        const text = line.replace(/^###\s+/, '').trim();
        const id = slugify(text);
        html += `<h3 id="${id}">${inlineFormat(text)}</h3>\n`;
      } else if (/^[-*]\s+/.test(line.trim())) {
        if (!inList) {
          html += '<ul>\n';
          inList = true;
        }
        html += `<li>${inlineFormat(line.trim().slice(2))}</li>\n`;
      } else if (/^>\s+/.test(line)) {
        closeList();
        html += `<blockquote class="editorial-quote">${inlineFormat(line.replace(/^>\s+/, ''))}</blockquote>\n`;
      } else if (line.trim() === '') {
        closeList();
      } else {
        closeList();
        html += `<p>${inlineFormat(line)}</p>\n`;
      }
    }

    closeList();
    if (inCode) {
      html += `<pre><code>${escapeHtml(codeBuf.join('\n'))}</code></pre>\n`;
    }

    return { html, toc };
  }

  function toEmbedUrl(url) {
    if (!url) return '';
    try {
      const u = new URL(url);
      if (u.hostname.includes('youtube.com')) {
        const v = u.searchParams.get('v');
        if (v) return `https://www.youtube-nocookie.com/embed/${v}`;
        if (u.pathname.startsWith('/embed/')) return `https://www.youtube-nocookie.com${u.pathname}`;
      }
      if (u.hostname.includes('youtu.be')) {
        const id = u.pathname.replace('/', '').trim();
        if (id) return `https://www.youtube-nocookie.com/embed/${id}`;
      }
      if (u.hostname.includes('vimeo.com')) {
        const id = u.pathname.replace(/[^0-9]/g, '');
        if (id) return `https://player.vimeo.com/video/${id}`;
      }
    } catch (e) {
      return '';
    }
    return '';
  }

  function exportJson() {
    const data = {
      exportedAt: new Date().toISOString(),
      source: 'DataWise MW',
      posts: getAllPosts()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'datawisemw-content.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function importJsonText(jsonText) {
    const parsed = JSON.parse(jsonText);
    const incoming = Array.isArray(parsed) ? parsed : (parsed.posts || []);
    if (!Array.isArray(incoming)) throw new Error('Invalid JSON structure. Expected a list of posts.');
    const clean = incoming.filter(p => p && p.id && p.title);
    const existing = getUserPosts();
    const map = new Map(existing.map(p => [p.id, p]));
    clean.forEach(p => {
      if (!p.builtIn) map.set(p.id, p);
    });
    saveUserPosts(Array.from(map.values()));
    return clean.length;
  }

  async function loadRemoteFeedIfPresent() {
    if (window.location.protocol === 'file:') return;
    try {
      const res = await fetch('data/content.json', { cache: 'no-store' });
      if (!res.ok) return;
      const json = await res.json();
      const remotePosts = Array.isArray(json) ? json : (json.posts || []);
      if (remotePosts.length) {
        remotePosts.forEach(rp => {
          if (rp && rp.id && !SEED_POSTS.some(s => s.id === rp.id)) {
            SEED_POSTS.unshift(rp);
          }
        });
      }
    } catch (e) {}
  }

  window.DWStore = {
    SEED_POSTS,
    getAllPosts,
    getUserPosts,
    getPostById,
    upsertPost,
    removePost,
    saveMediaBlob,
    getMediaBlob,
    deleteMediaBlob,
    slugify,
    escapeHtml,
    renderMarkdown,
    toEmbedUrl,
    exportJson,
    importJsonText,
    loadRemoteFeedIfPresent
  };
})(window);

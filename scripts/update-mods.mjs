// Refreshes data/mods.json with current numbers from CurseForge.
// Runs on a schedule (see .github/workflows/update-mods.yml). No keys or logins needed.
//
// For every CurseForge entry already in data/mods.json it asks cfwidget.com (a public
// CurseForge data service) for the latest downloads, version and file, and writes them back.
// If a lookup fails, that entry keeps its previous numbers. Unity entries are left alone;
// edit those by hand in data/mods.json.
//
// To add a new mod: copy an existing entry in data/mods.json, change "key", "kind", "path",
// "title" and "url". Everything else fills in on the next run.

import { readFile, writeFile } from 'node:fs/promises';

const FILE = new URL('../data/mods.json', import.meta.url);
const LOADERS = ['NeoForge', 'Forge', 'Fabric', 'Quilt'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function lookup(item) {
  // Try the project's page path first, then its numeric id.
  for (const ref of [item.path, item.id]) {
    if (!ref) continue;
    for (let attempt = 0; attempt < 3; attempt++) {
      const res = await fetch(`https://api.cfwidget.com/${ref}`, {
        headers: { 'User-Agent': 'cloudsofsteelstudios.com mods page' },
      });
      if (res.status === 200) return res.json();
      if (res.status === 202) { await sleep(8000); continue; } // cfwidget is still loading it
      break;
    }
  }
  return null;
}

const data = JSON.parse(await readFile(FILE, 'utf8'));
let changed = 0, failed = 0;

for (const item of data.items) {
  if (item.source !== 'curseforge') continue;
  let cf = null;
  try { cf = await lookup(item); } catch { /* keep old values */ }
  await sleep(1500);
  if (!cf || !cf.title) { failed++; console.log(`kept old data: ${item.title}`); continue; }

  const latest = cf.download || {};
  const tags = latest.versions || [];
  const next = {
    id: cf.id ?? item.id,
    title: cf.title,
    summary: (cf.summary || item.summary || '').trim(),
    thumb: cf.thumbnail || item.thumb,
    downloads: cf.downloads?.total ?? item.downloads,
    version: latest.version || item.version,
    loader: LOADERS.find((l) => tags.includes(l)) || item.loader || '',
    file: latest.name || item.file,
    updated: latest.uploaded_at || item.updated,
    created: cf.created_at || item.created,
  };
  for (const [k, v] of Object.entries(next)) {
    if (v !== undefined && JSON.stringify(item[k]) !== JSON.stringify(v)) { item[k] = v; changed++; }
  }
}

if (changed) {
  data.refreshed = new Date().toISOString();
  await writeFile(FILE, JSON.stringify(data, null, 2) + '\n');
}
console.log(`done: ${changed} values changed, ${failed} lookups failed`);

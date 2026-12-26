#!/usr/bin/env node
/**
 * GitHub API から公開許可されたリポジトリだけを取得し、
 * data/overrides.json の手動設定とマージして src/data/apps.json を生成します。
 *
 * 【安全設計（オプトイン方式）】
 * - portal.config.json の requiredTopic（既定: "portal-app"）が付いている公開リポジトリのみ取得
 * - プライベートリポジトリ、フォーク、アーカイブ済みリポジトリは除外
 * - data/overrides.json で hidden: true を指定したリポジトリは除外
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const configPath = path.join(rootDir, 'portal.config.json');
const overridesPath = path.join(rootDir, 'data', 'overrides.json');
const outputPath = path.join(rootDir, 'src', 'data', 'apps.json');

async function readJson(filePath, fallback = {}) {
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    if (err.code === 'ENOENT') return fallback;
    throw err;
  }
}

async function fetchAllUserRepos(username, token) {
  const repos = [];
  let page = 1;

  while (true) {
    const url = `https://api.github.com/users/${encodeURIComponent(username)}/repos?type=owner&sort=updated&per_page=100&page=${page}`;
    const headers = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'github-pages-app-portal',
      'X-GitHub-Api-Version': '2022-11-28',
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch(url, { headers });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`GitHub API error (${res.status}): ${body}`);
    }

    const batch = await res.json();
    if (!Array.isArray(batch) || batch.length === 0) break;

    repos.push(...batch);
    if (batch.length < 100) break;
    page += 1;
  }

  return repos;
}

function buildDefaultDemoUrl(username, repo) {
  if (repo.homepage && repo.homepage.trim()) {
    const trimmed = repo.homepage.trim();
    return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  }
  if (repo.has_pages) {
    return `https://${username.toLowerCase()}.github.io/${repo.name}/`;
  }
  return '';
}

async function main() {
  const config = await readJson(configPath);
  const overrides = await readJson(overridesPath, { repos: {}, manualApps: [] });

  const {
    githubUsername,
    requiredTopic = 'portal-app',
    excludeArchived = true,
    excludeForks = true,
  } = config;

  if (!githubUsername) {
    throw new Error('portal.config.json に githubUsername を設定してください。');
  }

  const normalizedRequiredTopic = requiredTopic.toLowerCase().trim();
  const portalRepoName = `${githubUsername.toLowerCase()}.github.io`;
  const token = process.env.GITHUB_TOKEN || '';

  console.log(`[sync] Fetching public repos for "${githubUsername}" (required topic: "${requiredTopic}")...`);
  const allRepos = await fetchAllUserRepos(githubUsername, token);

  const repoOverrides = overrides.repos || {};

  const filtered = allRepos.filter((repo) => {
    if (repo.private) return false;
    if (excludeArchived && repo.archived) return false;
    if (excludeForks && repo.fork) return false;
    if (repo.name.toLowerCase() === portalRepoName) return false;

    const topics = Array.isArray(repo.topics) ? repo.topics.map((t) => t.toLowerCase()) : [];
    if (!topics.includes(normalizedRequiredTopic)) return false;

    const custom = repoOverrides[repo.name];
    if (custom?.hidden === true) return false;

    return true;
  });

  const syncedApps = filtered.map((repo) => {
    const custom = repoOverrides[repo.name] || {};
    const repoTopics = (repo.topics || []).filter(
      (t) => t.toLowerCase() !== normalizedRequiredTopic
    );

    const tags = Array.isArray(custom.tags) ? custom.tags : repoTopics;

    return {
      id: repo.name,
      title: custom.title || repo.name,
      description: custom.description || repo.description || '説明はまだ設定されていません。',
      category: custom.category || (repo.language ? repo.language : 'Web App'),
      tags,
      language: repo.language || '',
      demoUrl: custom.demoUrl !== undefined ? custom.demoUrl : buildDefaultDemoUrl(githubUsername, repo),
      repoUrl: repo.html_url,
      thumbnail: custom.thumbnail || '',
      featured: Boolean(custom.featured),
      order: typeof custom.order === 'number' ? custom.order : 999,
      updatedAt: repo.pushed_at || repo.updated_at,
      source: 'github',
    };
  });

  const manualApps = (overrides.manualApps || [])
    .filter((app) => app && app.hidden !== true)
    .map((app, index) => ({
      id: app.id || `manual-${index + 1}`,
      title: app.title || 'Untitled App',
      description: app.description || '',
      category: app.category || 'Web App',
      tags: Array.isArray(app.tags) ? app.tags : [],
      language: app.language || '',
      demoUrl: app.demoUrl || '',
      repoUrl: app.repoUrl || '',
      thumbnail: app.thumbnail || '',
      featured: Boolean(app.featured),
      order: typeof app.order === 'number' ? app.order : 999,
      updatedAt: app.updatedAt || new Date().toISOString(),
      source: 'manual',
    }));

  const apps = [...syncedApps, ...manualApps].sort((a, b) => {
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    if (a.order !== b.order) return a.order - b.order;
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });

  const payload = {
    syncedAt: new Date().toISOString(),
    isSample: false,
    apps,
  };

  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf-8');

  console.log(
    `[sync] Done! ${allRepos.length} public repos scanned -> ${syncedApps.length} matched topic "${requiredTopic}" + ${manualApps.length} manual apps.`
  );
}

main().catch((err) => {
  console.error('[sync] Failed:', err.message);
  process.exit(1);
});

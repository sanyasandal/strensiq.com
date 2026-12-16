// Pack storage, one current pack per environment (live | preview | local). The pack is
// content- and code-derived data: it must NEVER be committed to the EDS code repo (that would
// trigger code sync) and is never written to DA.
//   file           wtt/.out/packs/<env>.json (+ <env>-<hash12>.json), gitignored
//   cloudflare-kv  Workers KV via the Cloudflare REST API (CF_ACCOUNT_ID, CF_API_TOKEN, CF_KV_NAMESPACE_ID):
//                  keys "pack:<env>:current" and "pack:<env>:<packVersion>"
// The versioned copy is written first and the "current" pointer last, so the service never
// sees a half-written pack.

import { existsSync } from 'node:fs';
import { readFile, writeFile, mkdir, rename } from 'node:fs/promises';
import path from 'node:path';

function fileStore(projectDir, config, env) {
  const dir = path.resolve(projectDir, config.pack.dir || 'wtt/.out/packs');
  const current = path.join(dir, `${env}.json`);
  return {
    name: 'file',
    location: current,
    async getCurrent() {
      return existsSync(current) ? JSON.parse(await readFile(current, 'utf8')) : null;
    },
    async put(pack) {
      await mkdir(dir, { recursive: true });
      const body = `${JSON.stringify(pack)}\n`;
      const versioned = path.join(dir, `${env}-${pack.packVersion.slice(7, 19)}.json`);
      await writeFile(versioned, body);
      const tmp = `${current}.tmp`;
      await writeFile(tmp, body);
      await rename(tmp, current);
      return { current, versioned };
    },
  };
}

function cloudflareKvStore(env) {
  const { CF_ACCOUNT_ID: acct, CF_API_TOKEN: token, CF_KV_NAMESPACE_ID: ns } = process.env;
  if (!acct || !token || !ns) throw new Error('cloudflare-kv store needs CF_ACCOUNT_ID, CF_API_TOKEN, CF_KV_NAMESPACE_ID');
  const base = `https://api.cloudflare.com/client/v4/accounts/${acct}/storage/kv/namespaces/${ns}/values`;
  const headers = { authorization: `Bearer ${token}` };
  const currentKey = `pack:${env}:current`;
  return {
    name: 'cloudflare-kv',
    location: `kv:${ns}/${currentKey}`,
    async getCurrent() {
      const res = await fetch(`${base}/${encodeURIComponent(currentKey)}`, { headers });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`KV get ${res.status}`);
      return res.json();
    },
    async put(pack) {
      const body = JSON.stringify(pack);
      for (const key of [`pack:${env}:${pack.packVersion}`, currentKey]) {
        // eslint-disable-next-line no-await-in-loop
        const res = await fetch(`${base}/${encodeURIComponent(key)}`, { method: 'PUT', headers: { ...headers, 'content-type': 'application/json' }, body });
        if (!res.ok) throw new Error(`KV put ${key} ${res.status}`);
      }
      return { current: currentKey, versioned: `pack:${env}:${pack.packVersion}` };
    },
  };
}

export function createStore(projectDir, config, env = config.pack.env || 'live') {
  switch (config.pack.store) {
    case 'cloudflare-kv': return cloudflareKvStore(env);
    case 'file': return fileStore(projectDir, config, env);
    default: throw new Error(`unknown pack store "${config.pack.store}" (file | cloudflare-kv)`);
  }
}

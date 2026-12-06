import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { config } from '../config.js';
const locks = new Map();
export async function readCollection(name) {
  try { return JSON.parse(await readFile(join(config.dataDir, `${name}.json`), 'utf8')); }
  catch (error) { if (error.code === 'ENOENT') return []; throw error; }
}
export async function updateCollection(name, updater) {
  const previous = locks.get(name) || Promise.resolve();
  const work = previous.catch(() => {}).then(async () => {
    await mkdir(config.dataDir, { recursive: true });
    const data = await readCollection(name);
    const result = await updater(data);
    const tmp = join(config.dataDir, `${name}.${randomUUID()}.tmp`);
    await writeFile(tmp, JSON.stringify(data, null, 2));
    await rename(tmp, join(config.dataDir, `${name}.json`));
    return result;
  });
  locks.set(name, work);
  try { return await work; } finally { if (locks.get(name) === work) locks.delete(name); }
}

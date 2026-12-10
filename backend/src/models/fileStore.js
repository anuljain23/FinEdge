import { mkdir, readFile, writeFile, rename, unlink } from 'node:fs/promises';
import { setTimeout as sleep } from 'node:timers/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { config } from '../config.js';
const locks = new Map();

async function renameWithRetry(source, destination) {
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      await rename(source, destination);
      return;
    } catch (error) {
      if (!['EPERM', 'EACCES', 'EBUSY'].includes(error.code) || attempt === 4) throw error;
      await sleep(50 * (attempt + 1));
    }
  }
}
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
    try {
      await writeFile(tmp, JSON.stringify(data, null, 2));
      await renameWithRetry(tmp, join(config.dataDir, `${name}.json`));
    } catch (error) {
      await unlink(tmp).catch(cleanupError => {
        if (cleanupError.code !== 'ENOENT') console.error('Failed to clean temporary file:', cleanupError);
      });
      throw error;
    }
    return result;
  });
  locks.set(name, work);
  try { return await work; } finally { if (locks.get(name) === work) locks.delete(name); }
}

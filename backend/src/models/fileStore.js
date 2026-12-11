import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { config } from '../config.js';

// Keep writes to each collection in order so concurrent requests cannot overwrite data.
const locks = new Map();

async function renameWithRetry(source, destination) {
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      await rename(source, destination);
      return;
    } catch (error) {
      const canRetry = ['EPERM', 'EACCES', 'EBUSY'].includes(error.code);

      if (!canRetry || attempt === 4) {
        throw error;
      }

      await sleep(50 * (attempt + 1));
    }
  }
}

export async function readCollection(name) {
  const filePath = join(config.dataDir, `${name}.json`);

  try {
    const content = await readFile(filePath, 'utf8');
    return JSON.parse(content);
  } catch (error) {
    // A missing collection starts as an empty list.
    if (error.code === 'ENOENT') {
      return [];
    }

    throw error;
  }
}

export async function updateCollection(name, updater) {
  const previous = locks.get(name) || Promise.resolve();

  // Wait for the previous write, even if it failed, before starting another.
  const work = previous.catch(() => {}).then(async () => {
    await mkdir(config.dataDir, { recursive: true });

    const data = await readCollection(name);
    const result = await updater(data);

    const temporaryFile = join(config.dataDir, `${name}.${randomUUID()}.tmp`);
    const destination = join(config.dataDir, `${name}.json`);

    try {
      // Save to a temporary file before replacing the collection atomically.
      await writeFile(temporaryFile, JSON.stringify(data, null, 2));
      await renameWithRetry(temporaryFile, destination);
    } catch (error) {
      await unlink(temporaryFile).catch(cleanupError => {
        if (cleanupError.code !== 'ENOENT') {
          console.error('Failed to clean temporary file:', cleanupError);
        }
      });

      throw error;
    }

    return result;
  });

  locks.set(name, work);

  try {
    return await work;
  } finally {
    if (locks.get(name) === work) {
      locks.delete(name);
    }
  }
}

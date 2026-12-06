import { readCollection, updateCollection } from './fileStore.js';
export const userModel = { list: () => readCollection('users'), update: (fn) => updateCollection('users', fn) };

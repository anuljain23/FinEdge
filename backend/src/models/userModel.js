import { readCollection, updateCollection } from './fileStore.js';

// users are stored in data/users.json
export const userModel = {
  list: () => readCollection('users'),
  update: (fn) => updateCollection('users', fn)
};

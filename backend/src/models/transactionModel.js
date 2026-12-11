import { readCollection, updateCollection } from './fileStore.js';

// Transactions share the JSON persistence helpers with the rest of the backend.
export const transactionModel = {
  list: () => readCollection('transactions'),
  update: updater => updateCollection('transactions', updater)
};

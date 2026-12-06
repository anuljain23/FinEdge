import { readCollection, updateCollection } from './fileStore.js';
export const transactionModel = { list: () => readCollection('transactions'), update: (fn) => updateCollection('transactions', fn) };

import { readCollection, updateCollection } from './fileStore.js';

// Budgets are stored separately from transactions and users.
export const budgetModel = {
  list: () => readCollection('budgets'),
  update: (updater) => updateCollection('budgets', updater)
};

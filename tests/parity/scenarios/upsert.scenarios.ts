import type { DocumentWithId } from '../../../src/types.js';
import type { ParityScenario } from './types.js';

interface StockDoc extends DocumentWithId {
  sku: string;
  qty?: number;
  note?: string;
}

// The filter carries an explicit _id so the generated ObjectId (random per backend)
// doesn't make the two result sets differ.
export const upsertScenarios: ParityScenario<StockDoc>[] = [
  {
    description: 'upsert with $inc copies the filter equality fields in, then increments',
    seedDocs: [{ _id: 'a', sku: 'other', qty: 1 }],
    operation: {
      kind: 'updateOne',
      filter: { _id: 'u1', sku: 'x' },
      update: { $inc: { qty: 3 } },
      upsert: true,
    },
  },
  {
    description: 'upsert with $set copies the filter equality fields in',
    seedDocs: [],
    operation: {
      kind: 'updateOne',
      filter: { _id: 'u2', sku: 'y' },
      update: { $set: { qty: 3 } },
      upsert: true,
    },
  },
  {
    description: 'upsert applies $setOnInsert on insert',
    seedDocs: [],
    operation: {
      kind: 'updateOne',
      filter: { _id: 'u3', sku: 'z' },
      update: { $set: { qty: 1 }, $setOnInsert: { note: 'new' } },
      upsert: true,
    },
  },
  {
    description: 'upsert ignores non-equality filter operators',
    seedDocs: [],
    operation: {
      kind: 'updateOne',
      filter: { _id: 'u4', sku: 'w', qty: { $gt: 5 } },
      update: { $set: { note: 'n' } },
      upsert: true,
    },
  },
  {
    description: 'upsert that matches an existing document updates it and leaves $setOnInsert out',
    seedDocs: [{ _id: 'a', sku: 'x', qty: 1 }],
    operation: {
      kind: 'updateOne',
      filter: { sku: 'x' },
      update: { $inc: { qty: 2 }, $setOnInsert: { note: 'new' } },
      upsert: true,
    },
  },
];

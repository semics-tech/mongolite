import { DurableObject } from 'cloudflare:workers';
import { MongoLite, CloudflareDurableObjectAdapter } from '@semics-tech/mongolite/cloudflare';

interface Env {
  NOTES: DurableObjectNamespace<NotesDO>;
}

type Note = {
  _id?: string;
  title: string;
  tag: string;
};

/** One Durable Object = one private SQLite database. */
export class NotesDO extends DurableObject<Env> {
  private client: MongoLite;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    // Passing ctx.storage as well makes transactions run inside transactionSync.
    // The cast is only for the type checker: recent @cloudflare/workers-types declare
    // SqlStorage.exec more strictly than the adapter's minimal SqlStorage interface.
    const sql = ctx.storage.sql as unknown as ConstructorParameters<
      typeof CloudflareDurableObjectAdapter
    >[0];
    this.client = new MongoLite(new CloudflareDurableObjectAdapter(sql, ctx.storage));
    // Create the table before the first request is handled.
    ctx.blockConcurrencyWhile(async () => {
      await this.client.connect();
      await this.client.collection('notes').ensureTable();
    });
  }

  async fetch(request: Request): Promise<Response> {
    const notes = this.client.collection<Note>('notes');
    const url = new URL(request.url);

    // POST /notes  {"title": "...", "tag": "..."}
    if (request.method === 'POST' && url.pathname === '/notes') {
      const note = (await request.json()) as Note;
      const result = await notes.insertOne(note);
      return Response.json({ insertedId: result.insertedId }, { status: 201 });
    }

    // GET /notes?tag=work
    if (request.method === 'GET' && url.pathname === '/notes') {
      const tag = url.searchParams.get('tag');
      return Response.json(await notes.find(tag ? { tag } : {}).toArray());
    }

    // GET /stats  -> notes per tag
    if (request.method === 'GET' && url.pathname === '/stats') {
      const stats = await notes
        .aggregate([{ $group: { _id: '$tag', count: { $sum: 1 } } }, { $sort: { _id: 1 } }])
        .toArray();
      return Response.json(stats);
    }

    // Note: $regex is not supported on this adapter and throws.
    return new Response('Not found', { status: 404 });
  }
}

// The Worker forwards every request to a single named Durable Object.
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const stub = env.NOTES.get(env.NOTES.idFromName('default'));
    return stub.fetch(request);
  },
};

import { DurableObject } from 'cloudflare:workers';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const card = /^(challenges|knowledge)\/[a-z0-9-]{1,80}\.html$/;

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    if (origin !== env.SITE_ORIGIN) return new Response('Origin not allowed', { status: 403 });

    const headers = {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-PathOmics-Voter',
      'Cache-Control': 'no-store',
      Vary: 'Origin',
    };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });

    const result = await env.VOTES.getByName('public-board').fetch(request);
    for (const [name, value] of result.headers) headers[name] = value;
    return new Response(result.body, { status: result.status, headers });
  },
};

export class VoteBoard extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS likes (card TEXT, voter TEXT, PRIMARY KEY (card, voter)) WITHOUT ROWID');
    this.sql.exec('CREATE INDEX IF NOT EXISTS likes_by_voter ON likes (voter)');
  }

  async fetch(request) {
    const url = new URL(request.url);
    const voter = request.headers.get('X-PathOmics-Voter') || '';
    if (url.pathname !== '/votes') return new Response(null, { status: 404 });
    if (!uuid.test(voter)) return new Response(null, { status: 400 });

    if (request.method === 'PUT') {
      const body = await request.json().catch(() => null);
      if (!body || typeof body.card !== 'string' || !card.test(body.card) || typeof body.liked !== 'boolean') {
        return new Response(null, { status: 400 });
      }
      if (body.liked) this.sql.exec('INSERT OR IGNORE INTO likes VALUES (?, ?)', body.card, voter);
      else this.sql.exec('DELETE FROM likes WHERE card = ? AND voter = ?', body.card, voter);
    } else if (request.method !== 'GET') {
      return new Response(null, { status: 405 });
    }

    const counts = this.sql.exec('SELECT card, COUNT(*) AS count FROM likes GROUP BY card').toArray();
    const liked = this.sql.exec('SELECT card FROM likes WHERE voter = ?', voter).toArray();
    return Response.json({
      counts: Object.fromEntries(counts.map(({ card, count }) => [card, count])),
      liked: liked.map(({ card }) => card),
    });
  }
}

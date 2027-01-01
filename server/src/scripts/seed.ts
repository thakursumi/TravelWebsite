import 'dotenv/config';
import { closeDatabase } from '../database/db';
import { runIdempotentSeed } from '../database/seed';

const report = runIdempotentSeed();
console.log(JSON.stringify({ event: 'db_seed_complete', ...report }, null, 2));
closeDatabase();

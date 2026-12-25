import { Command } from 'commander';
import { fetchTweets, fetchReplies, fetchBookmarks } from './api';
import { writeCsv } from './export';
import { AuthCookies, DataType } from './types';
import * as fs from 'fs';
import * as path from 'path';

const program = new Command();

program
  .name('mytweets')
  .description('Export your Twitter/X tweets, replies, and bookmarks to CSV')
  .option('-u, --username <username>', 'Twitter username (without @)')
  .option('--tweets', 'Export tweets')
  .option('--replies', 'Export replies')
  .option('--bookmarks', 'Export bookmarks')
  .option('-c, --count <number>', 'Number of items to fetch', '100')
  .option('--from <date>', 'Start date (YYYY-MM-DD)')
  .option('--to <date>', 'End date (YYYY-MM-DD)')
  .option('--cookies <file>', 'Path to cookies.json (with auth_token and ct0)')
  .option('--output <file>', 'Output CSV file')
  .parse(process.argv);

const options = program.opts();

function parseDate(dateStr?: string, isTo?: boolean): Date | undefined {
  if (!dateStr) return undefined;
  // Parse as UTC midnight at start of day
  const d = new Date(dateStr + 'T00:00:00.000Z');
  if (isNaN(d.getTime())) throw new Error(`Invalid date: ${dateStr}`);
  if (isTo) {
    // Make --to inclusive: set to end of day (23:59:59.999 UTC)
    d.setUTCHours(23, 59, 59, 999);
  }
  return d;
}

async function main() {
  if (!options.username && !options.bookmarks) {
    console.error('You must specify --username or --bookmarks');
    process.exit(1);
  }

  if (!options.tweets && !options.replies && !options.bookmarks) {
    console.error('You must specify at least one of --tweets, --replies, or --bookmarks');
    process.exit(1);
  }

  if (!options.cookies) {
    console.error('You must provide --cookies <file>');
    process.exit(1);
  }

  const cookiesPath = path.resolve(process.cwd(), options.cookies);
  if (!fs.existsSync(cookiesPath)) {
    console.error(`Cookies file not found: ${cookiesPath}`);
    process.exit(1);
  }
  const cookies: AuthCookies = JSON.parse(fs.readFileSync(cookiesPath, 'utf8'));

  const count = parseInt(options.count, 10);
  if (isNaN(count) || count <= 0) {
    console.error('Invalid --count');
    process.exit(1);
  }

  const fromDate = parseDate(options.from);
  const toDate = parseDate(options.to, true); // true = inclusive end of day

  let dataType: DataType | undefined;
  if (options.tweets) dataType = 'tweets';
  if (options.replies) dataType = 'replies';
  if (options.bookmarks) dataType = 'bookmarks';

  let items = [];
  if (options.tweets) {
    items = items.concat(await fetchTweets({ cookies, count, username: options.username, fromDate, toDate }));
  }
  if (options.replies) {
    items = items.concat(await fetchReplies({ cookies, count, username: options.username, fromDate, toDate }));
  }
  if (options.bookmarks) {
    items = items.concat(await fetchBookmarks({ cookies, count, username: options.username, fromDate, toDate }));
  }

  const outputFile = options.output || 'tweets.csv';
  await writeCsv(items, outputFile);
  console.log(`Exported ${items.length} items to ${outputFile}`);
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});

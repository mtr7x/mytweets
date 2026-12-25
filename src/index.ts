#!/usr/bin/env node

import { Command } from 'commander';
import * as fs from 'fs';
import * as path from 'path';
import { getAuthCookies } from './auth';
import { fetchTweets, fetchReplies, fetchBookmarks } from './api';
import { exportToCSV } from './export';
import { CLIOptions, TweetData } from './types';

const program = new Command();

program
  .name('mytweets')
  .description('Export your Twitter/X tweets, replies, and bookmarks to CSV')
  .version('1.0.0');

// Tweets command
program
  .command('tweets')
  .description('Export your tweets')
  .option('-c, --count <number>', 'Number of tweets to export', '100')
  .option('-u, --username <username>', 'Your Twitter username (required)')
  .option('--from <date>', 'Start date filter (YYYY-MM-DD)')
  .option('--to <date>', 'End date filter (YYYY-MM-DD)')
  .option('-o, --output <path>', 'Output CSV file path', 'tweets.csv')
  .option('--login', 'Force re-login even if cached auth exists', false)
  .action(async (options) => {
    await runExport('tweets', options);
  });

// Replies command
program
  .command('replies')
  .description('Export your tweets and replies')
  .option('-c, --count <number>', 'Number of items to export', '100')
  .option('-u, --username <username>', 'Your Twitter username (required)')
  .option('--from <date>', 'Start date filter (YYYY-MM-DD)')
  .option('--to <date>', 'End date filter (YYYY-MM-DD)')
  .option('-o, --output <path>', 'Output CSV file path', 'replies.csv')
  .option('--login', 'Force re-login even if cached auth exists', false)
  .action(async (options) => {
    await runExport('replies', options);
  });

// Bookmarks command
program
  .command('bookmarks')
  .description('Export your bookmarks')
  .option('-c, --count <number>', 'Number of bookmarks to export', '100')
  .option('-u, --username <username>', 'Your Twitter username (optional, for reference)')
  .option('--from <date>', 'Start date filter (YYYY-MM-DD)')
  .option('--to <date>', 'End date filter (YYYY-MM-DD)')
  .option('-o, --output <path>', 'Output CSV file path', 'bookmarks.csv')
  .option('--login', 'Force re-login even if cached auth exists', false)
  .action(async (options) => {
    // Bookmarks use authenticated user, username is optional
    if (!options.username) options.username = 'me';
    await runExport('bookmarks', options);
  });

// All command - exports tweets, replies, and bookmarks
program
  .command('all')
  .description('Export tweets, replies, and bookmarks')
  .option('-c, --count <number>', 'Number of each type to export', '100')
  .option('-u, --username <username>', 'Your Twitter username (required)')
  .option('--from <date>', 'Start date filter (YYYY-MM-DD)')
  .option('--to <date>', 'End date filter (YYYY-MM-DD)')
  .option('-o, --output <path>', 'Output directory', './exports')
  .option('--login', 'Force re-login even if cached auth exists', false)
  .action(async (options) => {
    await runExportAll(options);
  });

// Update query IDs command
program
  .command('update-ids')
  .description('Fetch latest GraphQL query IDs from twitter-api-client')
  .action(async () => {
    await updateQueryIds();
  });

async function runExport(
  type: 'tweets' | 'replies' | 'bookmarks',
  opts: any
): Promise<void> {
  const options: CLIOptions = {
    count: parseInt(opts.count, 10),
    username: opts.username,
    from: opts.from,
    to: opts.to,
    output: opts.output,
    login: opts.login
  };

  console.log(`\nMyTweets - Twitter ${type.charAt(0).toUpperCase() + type.slice(1)} Exporter\n`);

  // Validate options
  if (isNaN(options.count) || options.count < 1) {
    console.error('Error: Count must be a positive number');
    process.exit(1);
  }

  if (type !== 'bookmarks' && !options.username) {
    console.error('Error: Username is required. Use -u or --username flag.');
    process.exit(1);
  }

  let fromDate: Date | undefined;
  let toDate: Date | undefined;

  if (options.from) {
    fromDate = parseDate(options.from);
    if (!fromDate) {
      console.error('Error: Invalid from date. Use YYYY-MM-DD format.');
      process.exit(1);
    }
  }

  if (options.to) {
    toDate = parseDate(options.to);
    if (!toDate) {
      console.error('Error: Invalid to date. Use YYYY-MM-DD format.');
      process.exit(1);
    }
  }

  try {
    // Step 1: Get authentication
    console.log('Step 1: Authentication');
    const cookies = await getAuthCookies(options.login);
    console.log('Authenticated\n');

    // Step 2: Fetch data
    console.log(`Step 2: Fetching ${type}`);
    let data: TweetData[];

    if (type === 'tweets') {
      data = await fetchTweets({
        cookies,
        count: options.count,
        username: options.username!,
        fromDate,
        toDate
      });
    } else if (type === 'replies') {
      data = await fetchReplies({
        cookies,
        count: options.count,
        username: options.username!,
        fromDate,
        toDate
      });
    } else {
      data = await fetchBookmarks({
        cookies,
        count: options.count,
        username: 'me',
        fromDate,
        toDate
      });
    }

    console.log(`Fetched ${data.length} ${type}\n`);

    // Step 3: Export to CSV
    console.log('Step 3: Exporting to CSV');
    await exportToCSV(data, options.output, type);
    console.log('Export complete\n');

    console.log('Done!');

  } catch (error) {
    console.error('\nError:', error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

async function runExportAll(opts: any): Promise<void> {
  const options: CLIOptions = {
    count: parseInt(opts.count, 10),
    username: opts.username,
    from: opts.from,
    to: opts.to,
    output: opts.output,
    login: opts.login
  };

  console.log('\nMyTweets - Full Export\n');

  // Validate options
  if (isNaN(options.count) || options.count < 1) {
    console.error('Error: Count must be a positive number');
    process.exit(1);
  }

  if (!options.username) {
    console.error('Error: Username is required. Use -u or --username flag.');
    process.exit(1);
  }

  let fromDate: Date | undefined;
  let toDate: Date | undefined;

  if (options.from) {
    fromDate = parseDate(options.from);
    if (!fromDate) {
      console.error('Error: Invalid from date. Use YYYY-MM-DD format.');
      process.exit(1);
    }
  }

  if (options.to) {
    toDate = parseDate(options.to);
    if (!toDate) {
      console.error('Error: Invalid to date. Use YYYY-MM-DD format.');
      process.exit(1);
    }
  }

  // Create output directory
  const outputDir = options.output;
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  try {
    // Step 1: Get authentication
    console.log('Step 1: Authentication');
    const cookies = await getAuthCookies(options.login);
    console.log('Authenticated\n');

    // Step 2: Fetch tweets
    console.log('Step 2: Fetching tweets');
    const tweets = await fetchTweets({
      cookies,
      count: options.count,
      username: options.username!,
      fromDate,
      toDate
    });
    console.log(`Fetched ${tweets.length} tweets\n`);

    // Step 3: Fetch replies
    console.log('Step 3: Fetching replies');
    const replies = await fetchReplies({
      cookies,
      count: options.count,
      username: options.username!,
      fromDate,
      toDate
    });
    console.log(`Fetched ${replies.length} replies\n`);

    // Step 4: Fetch bookmarks
    console.log('Step 4: Fetching bookmarks');
    const bookmarks = await fetchBookmarks({
      cookies,
      count: options.count,
      username: 'me',
      fromDate,
      toDate
    });
    console.log(`Fetched ${bookmarks.length} bookmarks\n`);

    // Step 5: Export all to CSV
    console.log('Step 5: Exporting to CSV');
    await exportToCSV(tweets, path.join(outputDir, 'tweets.csv'), 'tweets');
    await exportToCSV(replies, path.join(outputDir, 'replies.csv'), 'replies');
    await exportToCSV(bookmarks, path.join(outputDir, 'bookmarks.csv'), 'bookmarks');
    console.log('Export complete\n');

    console.log('Done!');
    console.log(`Files saved to: ${outputDir}/`);

  } catch (error) {
    console.error('\nError:', error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

function parseDate(dateStr: string): Date | undefined {
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) {
    return undefined;
  }

  const date = new Date(dateStr);
  if (isNaN(date.getTime())) {
    return undefined;
  }

  // If this is used for the --to filter, make it inclusive of the whole day
  // by setting the time to the end of the day (23:59:59.999)
  // We detect this by checking if the original string matches YYYY-MM-DD exactly
  if (dateStr.length === 10) {
    date.setUTCHours(23, 59, 59, 999);
  }

  return date;
}

async function updateQueryIds(): Promise<void> {
  console.log('\nFetching latest query IDs from twitter-api-client...\n');

  try {
    const response = await fetch(
      'https://raw.githubusercontent.com/trevorhobenshield/twitter-api-client/main/twitter/constants.py'
    );

    if (!response.ok) {
      throw new Error(`Failed to fetch: ${response.status}`);
    }

    const content = await response.text();

    // Extract query IDs using regex
    // Format: UserTweets = {'userId': int}, 'HuTx74BxAnezK1gWvYY7zg', 'UserTweets'
    // Format: Bookmarks = 'tmd4ifV8RHltzn8ymGg1aw', 'Bookmarks'
    const userTweetsMatch = content.match(/UserTweets\s*=.*?'([\w-]+)',\s*'UserTweets'/);
    const userTweetsAndRepliesMatch = content.match(/UserTweetsAndReplies\s*=.*?'([\w-]+)',\s*'UserTweetsAndReplies'/);
    const bookmarksMatch = content.match(/^\s*Bookmarks\s*=\s*'([\w-]+)',\s*'Bookmarks'/m);

    if (!userTweetsMatch || !userTweetsAndRepliesMatch || !bookmarksMatch) {
      throw new Error('Could not parse query IDs from source');
    }

    const newIds = {
      UserTweets: userTweetsMatch[1],
      UserTweetsAndReplies: userTweetsAndRepliesMatch[1],
      Bookmarks: bookmarksMatch[1]
    };

    console.log('Latest Query IDs:');
    console.log(`  UserTweets: ${newIds.UserTweets}`);
    console.log(`  UserTweetsAndReplies: ${newIds.UserTweetsAndReplies}`);
    console.log(`  Bookmarks: ${newIds.Bookmarks}`);

    // Update api.ts file
    const apiPath = path.join(__dirname, 'api.js');
    const apiTsPath = path.join(__dirname, '..', 'src', 'api.ts');

    // Try to update the source file if it exists
    if (fs.existsSync(apiTsPath)) {
      let apiContent = fs.readFileSync(apiTsPath, 'utf-8');
      apiContent = apiContent.replace(
        /UserTweets: '[^']+'/,
        `UserTweets: '${newIds.UserTweets}'`
      );
      apiContent = apiContent.replace(
        /UserTweetsAndReplies: '[^']+'/,
        `UserTweetsAndReplies: '${newIds.UserTweetsAndReplies}'`
      );
      apiContent = apiContent.replace(
        /Bookmarks: '[^']+'/,
        `Bookmarks: '${newIds.Bookmarks}'`
      );
      fs.writeFileSync(apiTsPath, apiContent);
      console.log('\nUpdated src/api.ts');
      console.log('Run "npm run build" to rebuild with new IDs');
    } else {
      console.log('\nSource file not found. Manual update required.');
      console.log('Update QUERY_IDS in src/api.ts with the above values.');
    }

  } catch (error) {
    console.error('Error:', error instanceof Error ? error.message : error);
    console.log('\nManual update: Check https://github.com/trevorhobenshield/twitter-api-client/blob/main/twitter/constants.py');
    process.exit(1);
  }
}

program.parse();

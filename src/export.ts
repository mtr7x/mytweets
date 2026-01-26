import { createObjectCsvWriter } from 'csv-writer';
import { TweetData } from './types';

export async function exportToCSV(tweets: TweetData[], outputPath: string, dataType: string): Promise<void> {
  if (tweets.length === 0) {
    console.log(`No ${dataType} to export.`);
    return;
  }

  const csvWriter = createObjectCsvWriter({
    path: outputPath,
    header: [
      { id: 'tweet_url', title: 'Tweet URL' },
      { id: 'tweet_text', title: 'Tweet Text' },
      { id: 'author_username', title: 'Author Username' },
      { id: 'author_name', title: 'Author Name' },
      { id: 'tweet_date', title: 'Tweet Date' },
      { id: 'retweet_count', title: 'Retweets' },
      { id: 'like_count', title: 'Likes' },
      { id: 'reply_count', title: 'Replies' },
      { id: 'is_reply', title: 'Is Reply' },
      { id: 'is_retweet', title: 'Is Retweet' }
    ]
  });

  await csvWriter.writeRecords(tweets);

  console.log(`\nExported ${tweets.length} ${dataType} to ${outputPath}`);
}

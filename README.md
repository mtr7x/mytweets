# MyTweets - Twitter/X Export Tool

Export your Twitter/X tweets, replies, and bookmarks to CSV format.

## Installation

```bash
npm install
```

## Usage

### Build the project
```bash
npm run build
```

### Run the CLI

#### Export all (tweets, replies, and bookmarks)
```bash
npm start -- all -u YOUR_USERNAME -c 1000
```

#### Export tweets only
```bash
npm start -- tweets -u YOUR_USERNAME -c 1000
```

#### Export replies only
```bash
npm start -- replies -u YOUR_USERNAME -c 1000
```

#### Export bookmarks only
```bash
npm start -- bookmarks -c 1000
```

### Command Options

- `-u, --username <username>` - Your Twitter username (required for tweets/replies)
- `-c, --count <number>` - Number of items to export (default: 100)
- `--from <date>` - Start date filter (YYYY-MM-DD format)
- `--to <date>` - End date filter (YYYY-MM-DD format)
- `-o, --output <path>` - Output file path (default: tweets.csv for single exports, ./exports for all)
- `--login` - Force re-login even if cached auth exists

## Development

```bash
npm run dev
```

## Output

Exported files are saved as CSV with the following columns:
- Tweet/Bookmark ID
- Text content
- Author/Creator
- Created date
- Like count
- Retweet count
- Reply count
- URL

## Recent Export Results

Last export on January 12, 2025:
- **User**: @mtrajan
- **Tweets**: 810 (rate-limited before reaching 1000)
- **Replies**: 0
- **Bookmarks**: 1,000 ✓
- **Output directory**: `./exports/`

Files saved:
- `exports/tweets.csv` (194 KB)
- `exports/bookmarks.csv` (347 KB)

## Notes

- Twitter API has rate limits. If you hit the limit, wait before retrying.
- Authentication is cached in `.mytweets-auth.json` for subsequent runs.
- Use `--login` flag to force re-authentication if needed.
- For large exports (1000+), be prepared for rate limiting on tweets/replies endpoints.

## Requirements

- Node.js >= 18.0.0
- Active Twitter/X account credentials

## License

MIT

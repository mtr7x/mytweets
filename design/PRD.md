# Product Requirements Document: MyTweets

**Version**: 1.0
**Last Updated**: January 26, 2026
**Owner**: @mtr7x
**Status**: Active Development

---

## Executive Summary

MyTweets is a command-line tool that enables Twitter/X users to export their tweets, replies, and bookmarks to CSV format. It addresses the need for personal data portability and content archival by providing a simple, reliable way to extract Twitter data without relying on official API access.

**Problem**: Twitter's official API is restrictive, expensive, and limits what users can export from their own accounts. Users need a way to archive their content for:
- Personal backup and data ownership
- Content analysis and insights
- Portfolio building for writers/creators
- Migration to other platforms

**Solution**: A TypeScript-based CLI tool that uses Twitter's internal GraphQL API via authenticated cookies, allowing users to export up to 1,000 items per export with rate-limiting and error handling.

---

## Success Metrics

### Primary Metrics
- **Export Success Rate**: >95% successful exports without errors
- **Data Accuracy**: 100% match between Twitter UI and exported data
- **Export Speed**: 1,000 items in <5 minutes (rate limits permitting)

### Secondary Metrics
- **Auth Cache Hit Rate**: >80% of runs use cached authentication
- **User Satisfaction**: No critical bugs reported for 30 days

---

## User Personas

### Primary: Content Creator (@mtrajan)
- **Goal**: Archive tweets and bookmarks for content repurposing
- **Pain Point**: Twitter's export is slow and limited
- **Usage Pattern**: Weekly exports of 1,000 items
- **Tech Savvy**: High (comfortable with CLI tools)

### Secondary: Data Analyst
- **Goal**: Analyze tweet performance and engagement patterns
- **Pain Point**: No structured data access from Twitter
- **Usage Pattern**: Monthly exports with date filters
- **Tech Savvy**: Medium (needs clear documentation)

---

## Core Features

### 1. Authentication System

**Status**: ✅ Implemented

**Description**: Manual cookie-based authentication with local caching.

**Requirements**:
- Extract `auth_token` and `ct0` cookies from browser DevTools
- Cache cookies locally in `.mytweets-auth.json`
- Validate cookies before export
- Auto-refresh `ct0` token for each export session
- Cache expiry: 7 days
- Force re-login flag: `--login`

**Technical Details**:
- Cookie validation via `verify_credentials.json` endpoint
- ct0 refresh from `https://x.com/home` headers
- Cached auth stored as JSON with ISO timestamp

**Edge Cases**:
- Expired cookies → Prompt for re-authentication
- Invalid cookies → Error with clear instructions
- Missing cookies → Show extraction instructions

---

### 2. Tweet Export

**Status**: ✅ Implemented

**Description**: Export a user's original tweets (excluding replies and retweets).

**Requirements**:
- Required: Username (`-u @username`)
- Optional: Count (`-c 1000`), date filters (`--from`, `--to`)
- Output: `tweets.csv` (default) or custom path
- GraphQL endpoint: `UserTweets` query
- Rate limiting: 1-2 second delay between batches
- Pagination: Cursor-based, 20 items per batch

**Data Fields**:
- Tweet URL
- Tweet text (full text, not truncated)
- Author username
- Author display name
- Tweet date (ISO 8601)
- Retweet count
- Like count
- Reply count
- Is reply (boolean)
- Is retweet (boolean)

**Technical Implementation**:
- Username → User ID resolution via profile page HTML scraping
- GraphQL query with comprehensive feature flags
- Cursor-based pagination with error retry (3 max)
- Date filtering applied client-side after fetch

---

### 3. Reply Export

**Status**: ✅ Implemented
**Note**: Uses `UserTweets` endpoint (not `UserTweetsAndReplies` which returns 404)

**Description**: Export a user's tweets AND replies.

**Requirements**:
- Same as Tweet Export
- Output: `replies.csv` (default)
- Filter: All tweets including `in_reply_to_status_id_str` present

**Known Limitation**:
- Twitter's dedicated `UserTweetsAndReplies` endpoint is unreliable
- Currently using `UserTweets` which may not include all replies
- Consider alternative approach if reply coverage is inadequate

---

### 4. Bookmark Export

**Status**: ✅ Implemented

**Description**: Export authenticated user's bookmarks.

**Requirements**:
- No username required (uses authenticated user)
- Optional: Count (`-c 1000`), date filters
- Output: `bookmarks.csv` (default)
- GraphQL endpoint: `Bookmarks` query
- Rate limiting: Same as tweets

**Special Considerations**:
- Bookmarks are private to authenticated user only
- Can include tweets from any user
- Author field reflects original tweet author, not bookmark owner

---

### 5. Batch Export (All)

**Status**: ✅ Implemented

**Description**: Export tweets, replies, AND bookmarks in a single run.

**Requirements**:
- Required: Username
- Output directory: `./exports/` (default)
- Creates 3 files: `tweets.csv`, `replies.csv`, `bookmarks.csv`
- Sequential execution (not parallel to avoid rate limits)

**Use Case**:
- Complete account backup
- One-time export before account deletion
- Weekly/monthly archival jobs

---

### 6. Date Filtering

**Status**: ✅ Implemented

**Description**: Filter exports by date range.

**Requirements**:
- `--from YYYY-MM-DD`: Start date (inclusive)
- `--to YYYY-MM-DD`: End date (inclusive)
- Applied client-side after fetching
- Stops fetching when `--from` date is reached (optimization)

**Edge Cases**:
- Invalid date format → Error with clear message
- Future dates → No results returned
- Very old dates → May hit Twitter's archive limits

---

### 7. GraphQL Query ID Management

**Status**: ✅ Implemented

**Description**: Twitter rotates GraphQL query IDs every 2-4 weeks. Tool includes updater.

**Requirements**:
- Manual update command: `mytweets update-ids`
- Fetches latest IDs from `twitter-api-client` library
- Updates `src/api.ts` automatically
- Requires rebuild: `npm run build`

**Current Query IDs** (January 2026):
- UserTweets: `I6PFaKFd-hDvE20C91AhAg`
- UserTweetsAndReplies: `RIWc55YCNyUJ-U3HHGYkdg`
- Bookmarks: `-LGfdImKeQz0xS_jjUwzlA`

**Maintenance**:
- Monitor for 404 errors (sign of rotated IDs)
- Update quarterly or when errors occur
- Test all endpoints after ID updates

---

## Technical Architecture

### Stack
- **Language**: TypeScript 5.3+
- **Runtime**: Node.js 18+
- **CLI Framework**: Commander.js
- **CSV Export**: csv-writer
- **Build**: tsc (TypeScript compiler)

### Project Structure
```
mytweets/
├── src/
│   ├── index.ts          # CLI entry point, command definitions
│   ├── api.ts            # Twitter GraphQL API client
│   ├── auth.ts           # Cookie authentication & caching
│   ├── export.ts         # CSV export logic
│   └── types.ts          # TypeScript interfaces
├── dist/                 # Compiled JavaScript
├── design/               # This PRD and other docs
├── tests/                # (Future) Test files
├── docs/                 # (Future) User documentation
├── schemas/              # (Future) Data schemas
└── .mytweets-auth.json   # (gitignored) Cached auth
```

### Data Flow
```
1. CLI Input → Command Parser (index.ts)
2. Auth Check → Load/Prompt Cookies (auth.ts)
3. Session Init → Refresh ct0 + Resolve User ID (api.ts)
4. Data Fetch → GraphQL API with pagination (api.ts)
5. Date Filter → Client-side filtering (api.ts)
6. CSV Export → Write to file (export.ts)
```

### API Integration

**Twitter Internal GraphQL API**:
- Base URL: `https://x.com/i/api/graphql/`
- Auth: Bearer token + cookies (`auth_token`, `ct0`)
- Request Format: GET with JSON-encoded query params
- Response Format: Nested JSON with timeline instructions

**Required Headers**:
- `authorization`: Twitter's public bearer token
- `cookie`: User's auth cookies
- `x-csrf-token`: ct0 value
- `x-twitter-auth-type`: OAuth2Session
- `User-Agent`: Chrome browser

**Feature Flags**: 80+ feature flags required for GraphQL queries (see src/api.ts:25-84)

### Rate Limiting Strategy
- Batch size: 20 items per request
- Inter-request delay: 1-2 seconds (random jitter)
- Error backoff: 2s, 4s, 6s (exponential)
- Max consecutive errors: 3
- Total export time: ~5 minutes for 1,000 items

---

## Non-Functional Requirements

### Performance
- Export 1,000 items in <5 minutes
- Memory usage: <100MB for typical exports
- CPU: Minimal (network-bound)

### Reliability
- Handle Twitter API errors gracefully
- Retry failed requests (up to 3x)
- Preserve partial exports if interrupted
- Validate auth before starting export

### Security
- Never log or expose auth cookies
- Store cached auth with file permissions (user-only)
- No data sent to third parties
- Clear instructions on cookie safety

### Maintainability
- TypeScript for type safety
- Modular architecture (auth, api, export, cli)
- Comment complex API parsing logic
- Update query IDs via single command

---

## Known Limitations

1. **Twitter API Changes**: GraphQL IDs rotate every 2-4 weeks, requiring updates
2. **Rate Limits**: Can't export >1,000 items in one run (Twitter throttles)
3. **Reply Coverage**: `UserTweetsAndReplies` endpoint unreliable (404s)
4. **No OAuth**: Uses manual cookies, not official OAuth flow
5. **Browser Dependency**: Requires manual cookie extraction from DevTools
6. **No Real-Time**: Static export, not live sync
7. **CSV Only**: No JSON/Parquet/SQL export options

---

## Future Enhancements

### Phase 2: Automation
- Browser automation for cookie extraction (Playwright/Puppeteer)
- OAuth 2.0 PKCE flow (if Twitter allows)
- Scheduled exports (cron job wrapper)

### Phase 3: Analytics
- Export to SQLite for querying
- Engagement metrics dashboard
- Sentiment analysis on tweets
- Top tweets report

### Phase 4: Multi-Platform
- Web UI for non-technical users
- Docker container for easy deployment
- GitHub Action for automated backups

### Phase 5: Advanced Filters
- Regex content filtering
- Engagement thresholds (min likes, retweets)
- Thread export (full conversation trees)
- Media download (images, videos)

---

## Testing Strategy

### Current State
- ❌ No automated tests
- ✅ Manual testing on @mtrajan account
- ✅ Validated 1,000+ bookmark export
- ✅ Validated 810 tweet export (rate-limited)

### Recommended Tests
1. **Unit Tests**:
   - Date parsing logic
   - Tweet parsing from GraphQL response
   - Cookie validation
   - CSV formatting

2. **Integration Tests**:
   - Full export flow (tweets, replies, bookmarks)
   - Error handling (invalid cookies, network errors)
   - Date filtering accuracy
   - Cursor pagination

3. **E2E Tests**:
   - CLI commands execute without errors
   - Output files match expected format
   - Auth caching works across runs

### Test Data
- Mock GraphQL responses for unit tests
- Test account with known tweet counts
- Fixture CSVs for comparison

---

## Success Criteria (v1.0)

- ✅ Export tweets, replies, bookmarks to CSV
- ✅ Cookie-based authentication with caching
- ✅ Date filtering
- ✅ Rate limiting and error handling
- ✅ GraphQL query ID updater
- ✅ Comprehensive documentation (README)
- ❌ Automated tests (Phase 2)
- ❌ npm package publication (Phase 2)

---

## Open Questions

1. **Replies Endpoint**: Should we investigate alternative methods for reliable reply export?
2. **OAuth Support**: Is Twitter's OAuth2 viable for this use case, or will it get blocked?
3. **Export Limits**: What's the actual rate limit threshold? (Currently conservative at 1,000)
4. **Media Export**: Is downloading attached images/videos in scope for v1.1?
5. **npm Publication**: Should this be published as `@mtr7x/mytweets` or kept private?

---

## Dependencies & Risks

### Technical Dependencies
- Twitter's GraphQL API stability
- Node.js 18+ runtime
- Browser DevTools for cookie extraction

### Risks
| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Twitter blocks GraphQL access | Medium | Critical | Monitor community scraper projects, have backup auth methods |
| Query ID rotation mid-export | Low | Medium | Include error messages with update instructions |
| Cookie expiry during long export | Low | Low | Refresh ct0 at start of each export |
| Rate limit changes | Medium | Medium | Implement adaptive rate limiting |

---

## Appendix

### Related Projects
- [twitter-api-client](https://github.com/trevorhobenshield/twitter-api-client) - Python scraper (source of query IDs)
- [twscrape](https://github.com/vladkens/twscrape) - Another Twitter scraper

### User Research Notes
**@mtrajan Export Results (Jan 12, 2025)**:
- Tweets: 810 (rate-limited before 1,000)
- Replies: 0 (endpoint issue)
- Bookmarks: 1,000 ✓ (full success)
- Files: 194KB tweets, 347KB bookmarks

**Key Takeaway**: Bookmark export is most reliable. Tweet export hits rate limits. Reply export needs investigation.

---

## Changelog

### v1.0.0 (Current)
- Initial implementation
- Tweet, reply, bookmark export
- Cookie authentication
- Date filtering
- Query ID updater
- CLI with Commander.js

---

## Approval

**Product Owner**: @mtr7x
**Last Review**: January 26, 2026
**Next Review**: February 26, 2026 (or after Phase 2 planning)

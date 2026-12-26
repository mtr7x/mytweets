import { AuthCookies, TweetData, TimelineResponse, TweetResult, DataType } from './types';

// Twitter's public bearer token
const BEARER_TOKEN = 'AAAAAAAAAAAAAAAAAAAAANRILgAAAAAAnNwIzUejRCOuH5E6I8xnZz4puTs%3D1Zv7ttfk8LF81IUq16cHjhLTvJu4FA33AGWWjCpTnA';

// GraphQL query IDs (Twitter rotates these every 2-4 weeks)
// Updated: January 2026 from twscrape
// To find current IDs: Open Twitter in browser, go to Network tab, filter by "graphql",
// then navigate to your profile/bookmarks to see the actual query IDs
const QUERY_IDS = {
  UserTweets: 'I6PFaKFd-hDvE20C91AhAg',
  UserTweetsAndReplies: 'RIWc55YCNyUJ-U3HHGYkdg',
  Bookmarks: '-LGfdImKeQz0xS_jjUwzlA'
};

interface FetchOptions {
  cookies: AuthCookies;
  count: number;
  username: string;
  fromDate?: Date;
  toDate?: Date;
}

// Required features for GraphQL endpoints (comprehensive list)
const FEATURES = {
  c9s_tweet_anatomy_moderator_badge_enabled: true,
  responsive_web_home_pinned_timelines_enabled: true,
  blue_business_profile_image_shape_enabled: true,
  creator_subscriptions_tweet_preview_api_enabled: true,
  freedom_of_speech_not_reach_fetch_enabled: true,
  graphql_is_translatable_rweb_tweet_is_translatable_enabled: true,
  graphql_timeline_v2_bookmark_timeline: true,
  hidden_profile_likes_enabled: true,
  highlights_tweets_tab_ui_enabled: true,
  interactive_text_enabled: true,
  longform_notetweets_consumption_enabled: true,
  longform_notetweets_inline_media_enabled: true,
  longform_notetweets_rich_text_read_enabled: true,
  longform_notetweets_richtext_consumption_enabled: true,
  profile_foundations_tweet_stats_enabled: true,
  profile_foundations_tweet_stats_tweet_frequency: true,
  responsive_web_birdwatch_note_limit_enabled: true,
  responsive_web_edit_tweet_api_enabled: true,
  responsive_web_enhance_cards_enabled: false,
  responsive_web_graphql_exclude_directive_enabled: true,
  responsive_web_graphql_skip_user_profile_image_extensions_enabled: false,
  responsive_web_graphql_timeline_navigation_enabled: true,
  responsive_web_media_download_video_enabled: false,
  responsive_web_text_conversations_enabled: false,
  responsive_web_twitter_article_data_v2_enabled: true,
  responsive_web_twitter_article_tweet_consumption_enabled: false,
  responsive_web_twitter_blue_verified_badge_is_enabled: true,
  rweb_lists_timeline_redesign_enabled: true,
  spaces_2022_h2_clipping: true,
  spaces_2022_h2_spaces_communities: true,
  standardized_nudges_misinfo: true,
  subscriptions_verification_info_verified_since_enabled: true,
  tweet_awards_web_tipping_enabled: false,
  tweet_with_visibility_results_prefer_gql_limited_actions_policy_enabled: true,
  tweetypie_unmention_optimization_enabled: true,
  verified_phone_label_enabled: false,
  vibe_api_enabled: true,
  view_counts_everywhere_api_enabled: true,
  // Additional required features
  responsive_web_grok_analysis_button_from_backend: false,
  post_ctas_fetch_enabled: false,
  rweb_tipjar_consumption_enabled: true,
  responsive_web_grok_imagine_annotation_enabled: false,
  profile_label_improvements_pcf_label_in_post_enabled: false,
  responsive_web_grok_analyze_button_fetch_trends_enabled: false,
  premium_content_api_read_enabled: false,
  responsive_web_profile_redirect_enabled: false,
  rweb_video_screen_enabled: true,
  communities_web_enable_tweet_community_results_fetch: true,
  responsive_web_grok_annotations_enabled: false,
  responsive_web_grok_show_grok_translated_post: false,
  responsive_web_grok_analyze_post_followups_enabled: false,
  responsive_web_grok_community_note_auto_translation_is_enabled: false,
  creator_subscriptions_quote_tweet_preview_enabled: false,
  responsive_web_grok_share_attachment_enabled: false,
  articles_preview_enabled: false,
  responsive_web_jetfuel_frame: false,
  responsive_web_grok_image_annotation_enabled: false
};

export async function fetchTweets(options: FetchOptions): Promise<TweetData[]> {
  return fetchData('tweets', options);
}

export async function fetchReplies(options: FetchOptions): Promise<TweetData[]> {
  return fetchData('replies', options);
}

export async function fetchBookmarks(options: FetchOptions): Promise<TweetData[]> {
  return fetchData('bookmarks', options);
}

async function fetchData(dataType: DataType, options: FetchOptions): Promise<TweetData[]> {
  const { cookies, count, username, fromDate, toDate } = options;
  const items: TweetData[] = [];
  let cursor: string | undefined;
  let consecutiveErrors = 0;
  const maxErrors = 3;

  // Step 1: Get fresh ct0 cookie
  console.log('Refreshing session...');
  const freshCt0 = await getFreshCt0(cookies);
  const activeCookies = { ...cookies, ct0: freshCt0 };

  // Step 2: Get user ID (not needed for bookmarks)
  let userId: string | null = null;

  if (dataType !== 'bookmarks') {
    userId = await getUserIdFromProfile(activeCookies, username);

    if (!userId) {
      throw new Error(`Could not get user ID for @${username}. Please check the username.`);
    }
    console.log(`Resolved @${username} to user ID: ${userId}`);
  }

  console.log(`\nFetching ${dataType}...`);
  console.log(`Target count: ${count}`);
  if (fromDate) console.log(`From: ${fromDate.toISOString().split('T')[0]}`);
  if (toDate) console.log(`To: ${toDate.toISOString().split('T')[0]}`);
  console.log('');

  // If toDate is set, make it inclusive by setting to the end of the day (UTC)
  let inclusiveToDate: Date | undefined = undefined;
  if (toDate) {
    inclusiveToDate = new Date(toDate);
    inclusiveToDate.setUTCHours(23, 59, 59, 999);
  }

  while (items.length < count) {
    try {
      const result = await fetchBatch(dataType, activeCookies, userId, cursor);

      if (!result.tweets.length && !result.nextCursor) {
        console.log(`No more ${dataType} to fetch.`);
        break;
      }

      for (const tweet of result.tweets) {
        const tweetDate = new Date(tweet.tweet_date);

        if (fromDate && tweetDate < fromDate) {
          console.log(`Reached items older than ${fromDate.toISOString().split('T')[0]}, stopping.`);
          return items;
        }

        if (inclusiveToDate && tweetDate > inclusiveToDate) {
          continue;
        }

        items.push(tweet);

        if (items.length >= count) {
          break;
        }
      }

      console.log(`Fetched ${items.length}/${count} ${dataType}...`);

      cursor = result.nextCursor;
      consecutiveErrors = 0;

      if (!cursor) {
        console.log('No more pages available.');
        break;
      }

      // Rate limiting with random jitter (1-2 seconds)
      await sleep(1000 + Math.random() * 1000);

    } catch (error) {
      consecutiveErrors++;
      console.error(`Error fetching ${dataType} (attempt ${consecutiveErrors}/${maxErrors}):`, error);

      if (consecutiveErrors >= maxErrors) {
        console.error('Too many consecutive errors, stopping.');
        break;
      }

      // Exponential backoff
      await sleep(2000 * consecutiveErrors);
    }
  }

  return items;
}

async function getFreshCt0(cookies: AuthCookies): Promise<string> {
  try {
    const response = await fetch('https://x.com/home', {
      headers: {
        'cookie': `auth_token=${cookies.auth_token}; ct0=${cookies.ct0}`,
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    });

    const setCookies = response.headers.getSetCookie ? response.headers.getSetCookie() : [];
    for (const c of setCookies) {
      if (c.startsWith('ct0=')) {
        const newCt0 = c.split('=')[1].split(';')[0];
        console.log('Got fresh ct0 token');
        return newCt0;
      }
    }
  } catch (e) {
    console.log('Could not refresh ct0, using existing');
  }
  return cookies.ct0;
}

async function getUserIdFromProfile(cookies: AuthCookies, username: string): Promise<string | null> {
  // Remove @ if present
  const cleanUsername = username.replace(/^@/, '');

  try {
    const response = await fetch(`https://x.com/${cleanUsername}`, {
      headers: {
        'cookie': `auth_token=${cookies.auth_token}; ct0=${cookies.ct0}`,
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'
      }
    });

    if (response.ok) {
      const html = await response.text();
      // Look for user ID in embedded JSON
      const match = html.match(/"id_str":"(\d+)"/);
      if (match) {
        return match[1];
      }
      // Try rest_id pattern
      const match2 = html.match(/"rest_id":"(\d+)"/);
      if (match2) {
        return match2[1];
      }
    }
  } catch (e) {
    console.error(`Failed to get user ID from profile @${cleanUsername}`);
  }
  return null;
}

interface BatchResult {
  tweets: TweetData[];
  nextCursor?: string;
}

async function fetchBatch(
  dataType: DataType,
  cookies: AuthCookies,
  userId: string | null,
  cursor?: string
): Promise<BatchResult> {
  let queryId: string;
  let operationName: string;
  let variables: Record<string, unknown>;

  if (dataType === 'bookmarks') {
    queryId = QUERY_IDS.Bookmarks;
    operationName = 'Bookmarks';
    variables = {
      count: 20,
      includePromotedContent: false
    };
  } else if (dataType === 'replies') {
    // Use UserTweets endpoint - it includes replies in the timeline
    // The dedicated UserTweetsAndReplies endpoint frequently returns 404
    queryId = QUERY_IDS.UserTweets;
    operationName = 'UserTweets';
    variables = {
      userId,
      count: 20,
      includePromotedContent: true,
      withQuickPromoteEligibilityTweetFields: true,
      withVoice: true
    };
  } else {
    queryId = QUERY_IDS.UserTweets;
    operationName = 'UserTweets';
    variables = {
      userId,
      count: 20,
      includePromotedContent: true,
      withQuickPromoteEligibilityTweetFields: true,
      withVoice: true
    };
  }

  if (cursor) {
    variables.cursor = cursor;
  }

  const url = new URL(`https://x.com/i/api/graphql/${queryId}/${operationName}`);
  url.searchParams.set('variables', JSON.stringify(variables));
  url.searchParams.set('features', JSON.stringify(FEATURES));
  url.searchParams.set('fieldToggles', JSON.stringify({ withArticlePlainText: false }));

  console.log(`DEBUG URL: ${url.toString().substring(0, 150)}...`);

  const response = await fetch(url.toString(), {
    headers: getHeaders(cookies)
  });

  if (!response.ok) {
    const text = await response.text();
    console.log(`DEBUG Response: ${text.substring(0, 500)}`);
    throw new Error(`API error ${response.status}: ${text.substring(0, 200)}`);
  }

  const data = await response.json() as TimelineResponse;
  console.log('DEBUG Response keys:', JSON.stringify(Object.keys(data)));
  console.log('DEBUG Data.data keys:', data.data ? JSON.stringify(Object.keys(data.data)) : 'no data');
  const user = (data as any).data?.user;
  console.log('DEBUG user.result keys:', user?.result ? JSON.stringify(Object.keys(user.result)) : 'no result');
  const timeline = user?.result?.timeline_v2 || user?.result?.timeline;
  console.log('DEBUG timeline keys:', timeline ? JSON.stringify(Object.keys(timeline)) : 'no timeline');
  return parseResponse(data, dataType);
}

function parseResponse(data: TimelineResponse, dataType: DataType): BatchResult {
  const tweets: TweetData[] = [];
  let nextCursor: string | undefined;

  // Handle both user timeline and bookmarks timeline structures
  let timeline;
  if (dataType === 'bookmarks') {
    timeline = (data as any).data?.bookmark_timeline_v2?.timeline;
  } else {
    // Try both timeline and timeline_v2 paths
    const userResult = (data as any).data?.user?.result;
    timeline = userResult?.timeline_v2?.timeline || userResult?.timeline?.timeline;
  }

  const instructions = timeline?.instructions || [];

  for (const instruction of instructions) {
    // Handle different instruction types
    if ((instruction.type === 'TimelineAddEntries' || instruction.type === 'TimelineAddToModule') && instruction.entries) {
      for (const entry of instruction.entries) {
        // Handle cursor entries
        if (entry.entryId?.includes('cursor-bottom')) {
          nextCursor = entry.content?.value || (entry.content as any)?.itemContent?.value;
          continue;
        }

        // Handle tweet entries
        let tweetResult = entry.content?.itemContent?.tweet_results?.result;

        // Also check for module items (used in some timeline types)
        if (!tweetResult && (entry.content as any)?.items) {
          for (const item of (entry.content as any).items) {
            const itemResult = item.item?.itemContent?.tweet_results?.result;
            if (itemResult) {
              const parsed = parseTweet(itemResult);
              if (parsed) {
                tweets.push(parsed);
              }
            }
          }
          continue;
        }

        if (tweetResult) {
          const parsed = parseTweet(tweetResult);
          if (parsed) {
            tweets.push(parsed);
          }
        }
      }
    }
  }

  return { tweets, nextCursor };
}

function parseTweet(result: TweetResult): TweetData | null {
  try {
    let tweetData = result;
    if (result.__typename === 'TweetWithVisibilityResults' && (result as any).tweet) {
      tweetData = (result as any).tweet;
    }

    const legacy = tweetData.legacy;
    const userResult = tweetData.core?.user_results?.result;
    const userLegacy = userResult?.legacy;

    if (!legacy) {
      return null;
    }

    const tweetId = tweetData.rest_id || legacy.id_str;
    const username = userLegacy?.screen_name || 'unknown';
    const authorName = userLegacy?.name || username;

    const isReply = !!legacy.in_reply_to_status_id_str;
    const isRetweet = !!legacy.retweeted_status_result;

    return {
      tweet_url: `https://x.com/${username}/status/${tweetId}`,
      tweet_text: legacy.full_text || '',
      author_username: username,
      author_name: authorName,
      tweet_date: formatDate(legacy.created_at),
      retweet_count: legacy.retweet_count || 0,
      like_count: legacy.favorite_count || 0,
      reply_count: legacy.reply_count || 0,
      is_reply: isReply,
      is_retweet: isRetweet
    };
  } catch (e) {
    return null;
  }
}

function getHeaders(cookies: AuthCookies): Record<string, string> {
  return {
    'authorization': `Bearer ${BEARER_TOKEN}`,
    'cookie': `auth_token=${cookies.auth_token}; ct0=${cookies.ct0}`,
    'x-csrf-token': cookies.ct0,
    'x-twitter-active-user': 'yes',
    'x-twitter-auth-type': 'OAuth2Session',
    'x-twitter-client-language': 'en',
    'content-type': 'application/json',
    'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': '*/*',
    'Origin': 'https://x.com',
    'Referer': 'https://x.com/'
  };
}

function formatDate(twitterDate: string): string {
  try {
    const date = new Date(twitterDate);
    return date.toISOString();
  } catch {
    return twitterDate;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

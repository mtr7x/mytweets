// Auth types
export interface AuthCookies {
  auth_token: string;
  ct0: string;
  twid?: string;
}

export interface SavedAuth {
  cookies: AuthCookies;
  savedAt: string;
}

// CLI options
export interface CLIOptions {
  count: number;
  username?: string;
  from?: string;
  to?: string;
  output: string;
  login: boolean;
}

// Data type enum
export type DataType = 'tweets' | 'replies' | 'bookmarks';

// Tweet data structure
export interface TweetData {
  tweet_url: string;
  tweet_text: string;
  author_username: string;
  author_name: string;
  tweet_date: string;
  retweet_count: number;
  like_count: number;
  reply_count: number;
  is_reply: boolean;
  is_retweet: boolean;
}

// Twitter GraphQL response types
export interface TwitterUser {
  id_str: string;
  name: string;
  screen_name: string;
}

export interface TweetLegacy {
  id_str: string;
  full_text: string;
  created_at: string;
  retweet_count: number;
  favorite_count: number;
  reply_count: number;
  user_id_str: string;
  in_reply_to_status_id_str?: string;
  retweeted_status_result?: any;
}

export interface TweetResult {
  __typename: string;
  rest_id: string;
  core?: {
    user_results?: {
      result?: {
        legacy?: TwitterUser;
      };
    };
  };
  legacy?: TweetLegacy;
}

export interface TimelineEntry {
  entryId: string;
  sortIndex: string;
  content: {
    entryType: string;
    itemContent?: {
      tweet_results?: {
        result?: TweetResult;
      };
    };
    value?: string;
    cursorType?: string;
  };
}

export interface TimelineResponse {
  data?: {
    user?: {
      result?: {
        timeline_v2?: {
          timeline?: {
            instructions?: Array<{
              type: string;
              entries?: TimelineEntry[];
            }>;
          };
        };
      };
    };
    bookmark_timeline_v2?: {
      timeline?: {
        instructions?: Array<{
          type: string;
          entries?: TimelineEntry[];
        }>;
      };
    };
  };
}

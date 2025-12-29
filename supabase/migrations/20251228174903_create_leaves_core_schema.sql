/*
  # Leaves Social Media Platform - Core Database Schema
  
  ## Overview
  This migration creates the foundational database structure for the Leaves social media platform,
  including user profiles, posts, social interactions, and content management.
  
  ## New Tables
  
  ### 1. `profiles`
  Extended user profile information linked to Supabase auth.users
  - `id` (uuid, primary key) - Links to auth.users
  - `username` (text, unique) - Unique username for the platform
  - `full_name` (text) - User's display name
  - `bio` (text) - User biography (max 500 chars)
  - `avatar_url` (text) - Profile picture URL
  - `website` (text) - Optional website link
  - `is_private` (boolean) - Private account flag
  - `is_verified` (boolean) - Verification badge
  - `followers_count` (integer) - Cached follower count
  - `following_count` (integer) - Cached following count
  - `posts_count` (integer) - Cached posts count
  - `created_at` (timestamptz) - Account creation timestamp
  - `updated_at` (timestamptz) - Last profile update
  
  ### 2. `posts`
  Main content posts (images and videos)
  - `id` (uuid, primary key)
  - `user_id` (uuid) - Author reference
  - `caption` (text) - Post caption
  - `media_url` (text) - Primary media URL
  - `media_type` (text) - 'image' or 'video'
  - `thumbnail_url` (text) - Video thumbnail
  - `aspect_ratio` (numeric) - Media aspect ratio
  - `location` (text) - Optional location tag
  - `likes_count` (integer) - Cached like count
  - `comments_count` (integer) - Cached comment count
  - `is_reel` (boolean) - Marks as Reels content
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)
  
  ### 3. `likes`
  Post and comment likes
  - `id` (uuid, primary key)
  - `user_id` (uuid) - User who liked
  - `post_id` (uuid) - Liked post
  - `created_at` (timestamptz)
  - Unique constraint on (user_id, post_id)
  
  ### 4. `comments`
  Post comments with threading support
  - `id` (uuid, primary key)
  - `user_id` (uuid) - Comment author
  - `post_id` (uuid) - Parent post
  - `parent_comment_id` (uuid, nullable) - For nested replies
  - `content` (text) - Comment text
  - `likes_count` (integer) - Cached like count
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)
  
  ### 5. `follows`
  User follow relationships
  - `id` (uuid, primary key)
  - `follower_id` (uuid) - User who follows
  - `following_id` (uuid) - User being followed
  - `created_at` (timestamptz)
  - Unique constraint on (follower_id, following_id)
  
  ### 6. `bookmarks`
  Saved/bookmarked posts
  - `id` (uuid, primary key)
  - `user_id` (uuid) - User who saved
  - `post_id` (uuid) - Saved post
  - `created_at` (timestamptz)
  - Unique constraint on (user_id, post_id)
  
  ### 7. `stories`
  24-hour ephemeral content
  - `id` (uuid, primary key)
  - `user_id` (uuid) - Story author
  - `media_url` (text) - Story media
  - `media_type` (text) - 'image' or 'video'
  - `thumbnail_url` (text) - Video thumbnail
  - `views_count` (integer) - View count
  - `expires_at` (timestamptz) - Auto-delete timestamp
  - `created_at` (timestamptz)
  
  ### 8. `story_views`
  Story view tracking
  - `id` (uuid, primary key)
  - `story_id` (uuid) - Viewed story
  - `viewer_id` (uuid) - User who viewed
  - `created_at` (timestamptz)
  - Unique constraint on (story_id, viewer_id)
  
  ## Security
  - Row Level Security (RLS) enabled on all tables
  - Policies ensure users can only access permitted content
  - Private account logic enforced at database level
  - Profile updates restricted to account owners
  
  ## Indexes
  - Optimized for feed queries, profile lookups, and social interactions
  - Composite indexes for efficient relationship queries
*/

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- PROFILES TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE NOT NULL,
  full_name text DEFAULT '',
  bio text DEFAULT '',
  avatar_url text DEFAULT '',
  website text DEFAULT '',
  is_private boolean DEFAULT false,
  is_verified boolean DEFAULT false,
  followers_count integer DEFAULT 0,
  following_count integer DEFAULT 0,
  posts_count integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT username_length CHECK (char_length(username) >= 3 AND char_length(username) <= 30),
  CONSTRAINT username_format CHECK (username ~ '^[a-zA-Z0-9._]+$'),
  CONSTRAINT bio_length CHECK (char_length(bio) <= 500)
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public profiles are viewable by everyone"
  ON profiles FOR SELECT
  USING (true);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- =====================================================
-- POSTS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS posts (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  caption text DEFAULT '',
  media_url text NOT NULL,
  media_type text NOT NULL CHECK (media_type IN ('image', 'video')),
  thumbnail_url text DEFAULT '',
  aspect_ratio numeric DEFAULT 1.0,
  location text DEFAULT '',
  likes_count integer DEFAULT 0,
  comments_count integer DEFAULT 0,
  is_reel boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT caption_length CHECK (char_length(caption) <= 2200)
);

ALTER TABLE posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Posts are viewable by everyone"
  ON posts FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = posts.user_id
      AND (profiles.is_private = false OR profiles.id = auth.uid())
    )
  );

CREATE POLICY "Users can create own posts"
  ON posts FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own posts"
  ON posts FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own posts"
  ON posts FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- =====================================================
-- LIKES TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS likes (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, post_id)
);

ALTER TABLE likes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Likes are viewable by everyone"
  ON likes FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can create likes"
  ON likes FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own likes"
  ON likes FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- =====================================================
-- COMMENTS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS comments (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  parent_comment_id uuid REFERENCES comments(id) ON DELETE CASCADE,
  content text NOT NULL,
  likes_count integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT content_length CHECK (char_length(content) >= 1 AND char_length(content) <= 500)
);

ALTER TABLE comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Comments are viewable by everyone"
  ON comments FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can create comments"
  ON comments FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own comments"
  ON comments FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own comments"
  ON comments FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- =====================================================
-- FOLLOWS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS follows (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  follower_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  following_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(follower_id, following_id),
  CONSTRAINT no_self_follow CHECK (follower_id != following_id)
);

ALTER TABLE follows ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Follows are viewable by everyone"
  ON follows FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can create follows"
  ON follows FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = follower_id);

CREATE POLICY "Users can delete own follows"
  ON follows FOR DELETE
  TO authenticated
  USING (auth.uid() = follower_id);

-- =====================================================
-- BOOKMARKS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS bookmarks (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, post_id)
);

ALTER TABLE bookmarks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own bookmarks"
  ON bookmarks FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own bookmarks"
  ON bookmarks FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own bookmarks"
  ON bookmarks FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- =====================================================
-- STORIES TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS stories (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  media_url text NOT NULL,
  media_type text NOT NULL CHECK (media_type IN ('image', 'video')),
  thumbnail_url text DEFAULT '',
  views_count integer DEFAULT 0,
  expires_at timestamptz DEFAULT (now() + interval '24 hours'),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE stories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Non-expired stories viewable by followers and author"
  ON stories FOR SELECT
  USING (
    expires_at > now() AND (
      user_id = auth.uid() OR
      EXISTS (
        SELECT 1 FROM follows
        WHERE follows.following_id = stories.user_id
        AND follows.follower_id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can create own stories"
  ON stories FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own stories"
  ON stories FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- =====================================================
-- STORY VIEWS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS story_views (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  story_id uuid NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  viewer_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(story_id, viewer_id)
);

ALTER TABLE story_views ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Story authors can view their story views"
  ON story_views FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM stories
      WHERE stories.id = story_views.story_id
      AND stories.user_id = auth.uid()
    )
  );

CREATE POLICY "Authenticated users can create story views"
  ON story_views FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = viewer_id);

-- =====================================================
-- INDEXES FOR PERFORMANCE
-- =====================================================

-- Profile lookups
CREATE INDEX IF NOT EXISTS idx_profiles_username ON profiles(username);

-- Post queries
CREATE INDEX IF NOT EXISTS idx_posts_user_id ON posts(user_id);
CREATE INDEX IF NOT EXISTS idx_posts_created_at ON posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_is_reel ON posts(is_reel);

-- Social interactions
CREATE INDEX IF NOT EXISTS idx_likes_post_id ON likes(post_id);
CREATE INDEX IF NOT EXISTS idx_likes_user_id ON likes(user_id);
CREATE INDEX IF NOT EXISTS idx_comments_post_id ON comments(post_id);
CREATE INDEX IF NOT EXISTS idx_comments_user_id ON comments(user_id);
CREATE INDEX IF NOT EXISTS idx_follows_follower_id ON follows(follower_id);
CREATE INDEX IF NOT EXISTS idx_follows_following_id ON follows(following_id);
CREATE INDEX IF NOT EXISTS idx_bookmarks_user_id ON bookmarks(user_id);

-- Stories
CREATE INDEX IF NOT EXISTS idx_stories_user_id ON stories(user_id);
CREATE INDEX IF NOT EXISTS idx_stories_expires_at ON stories(expires_at);
CREATE INDEX IF NOT EXISTS idx_story_views_story_id ON story_views(story_id);

-- =====================================================
-- FUNCTIONS & TRIGGERS
-- =====================================================

-- Update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply to relevant tables
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_profiles_updated_at') THEN
    CREATE TRIGGER update_profiles_updated_at
      BEFORE UPDATE ON profiles
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_posts_updated_at') THEN
    CREATE TRIGGER update_posts_updated_at
      BEFORE UPDATE ON posts
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_comments_updated_at') THEN
    CREATE TRIGGER update_comments_updated_at
      BEFORE UPDATE ON comments
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;

-- Increment/decrement counters
CREATE OR REPLACE FUNCTION increment_post_likes_count()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE posts SET likes_count = likes_count + 1 WHERE id = NEW.post_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION decrement_post_likes_count()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE posts SET likes_count = likes_count - 1 WHERE id = OLD.post_id;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'increment_likes_trigger') THEN
    CREATE TRIGGER increment_likes_trigger
      AFTER INSERT ON likes
      FOR EACH ROW
      EXECUTE FUNCTION increment_post_likes_count();
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'decrement_likes_trigger') THEN
    CREATE TRIGGER decrement_likes_trigger
      AFTER DELETE ON likes
      FOR EACH ROW
      EXECUTE FUNCTION decrement_post_likes_count();
  END IF;
END $$;

-- Comments count
CREATE OR REPLACE FUNCTION increment_post_comments_count()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE posts SET comments_count = comments_count + 1 WHERE id = NEW.post_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION decrement_post_comments_count()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE posts SET comments_count = comments_count - 1 WHERE id = OLD.post_id;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'increment_comments_trigger') THEN
    CREATE TRIGGER increment_comments_trigger
      AFTER INSERT ON comments
      FOR EACH ROW
      EXECUTE FUNCTION increment_post_comments_count();
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'decrement_comments_trigger') THEN
    CREATE TRIGGER decrement_comments_trigger
      AFTER DELETE ON comments
      FOR EACH ROW
      EXECUTE FUNCTION decrement_post_comments_count();
  END IF;
END $$;

-- Follow counts
CREATE OR REPLACE FUNCTION increment_follow_counts()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE profiles SET following_count = following_count + 1 WHERE id = NEW.follower_id;
  UPDATE profiles SET followers_count = followers_count + 1 WHERE id = NEW.following_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION decrement_follow_counts()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE profiles SET following_count = following_count - 1 WHERE id = OLD.follower_id;
  UPDATE profiles SET followers_count = followers_count - 1 WHERE id = OLD.following_id;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'increment_follows_trigger') THEN
    CREATE TRIGGER increment_follows_trigger
      AFTER INSERT ON follows
      FOR EACH ROW
      EXECUTE FUNCTION increment_follow_counts();
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'decrement_follows_trigger') THEN
    CREATE TRIGGER decrement_follows_trigger
      AFTER DELETE ON follows
      FOR EACH ROW
      EXECUTE FUNCTION decrement_follow_counts();
  END IF;
END $$;

-- Story views count
CREATE OR REPLACE FUNCTION increment_story_views_count()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE stories SET views_count = views_count + 1 WHERE id = NEW.story_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'increment_story_views_trigger') THEN
    CREATE TRIGGER increment_story_views_trigger
      AFTER INSERT ON story_views
      FOR EACH ROW
      EXECUTE FUNCTION increment_story_views_count();
  END IF;
END $$;
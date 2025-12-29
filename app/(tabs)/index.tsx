import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Platform,
  Dimensions,
} from 'react-native';
import { Heart, MessageCircle, Send, Bookmark, MoreVertical } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';

const { width } = Dimensions.get('window');
const isWeb = Platform.OS === 'web';
const isLargeScreen = width > 768;

interface Post {
  id: string;
  user_id: string;
  caption: string;
  media_url: string;
  media_type: string;
  likes_count: number;
  comments_count: number;
  created_at: string;
  profiles: {
    username: string;
    avatar_url: string;
  };
  is_liked?: boolean;
  is_bookmarked?: boolean;
}

export default function FeedScreen() {
  const { user } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadPosts = async () => {
    try {
      const { data, error } = await supabase
        .from('posts')
        .select(
          `
          *,
          profiles:user_id (username, avatar_url)
        `
        )
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;

      if (data && user) {
        const postsWithLikes = await Promise.all(
          data.map(async (post) => {
            const { data: likeData } = await supabase
              .from('likes')
              .select('id')
              .eq('post_id', post.id)
              .eq('user_id', user.id)
              .maybeSingle();

            const { data: bookmarkData } = await supabase
              .from('bookmarks')
              .select('id')
              .eq('post_id', post.id)
              .eq('user_id', user.id)
              .maybeSingle();

            return {
              ...post,
              is_liked: !!likeData,
              is_bookmarked: !!bookmarkData,
            };
          })
        );

        setPosts(postsWithLikes);
      } else if (data) {
        setPosts(data);
      }
    } catch (error) {
      console.error('Error loading posts:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadPosts();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    loadPosts();
  };

  const handleLike = async (postId: string) => {
    if (!user) return;

    const post = posts.find((p) => p.id === postId);
    if (!post) return;

    const wasLiked = post.is_liked;

    setPosts((prevPosts) =>
      prevPosts.map((p) =>
        p.id === postId
          ? {
              ...p,
              is_liked: !wasLiked,
              likes_count: wasLiked ? p.likes_count - 1 : p.likes_count + 1,
            }
          : p
      )
    );

    if (wasLiked) {
      await supabase
        .from('likes')
        .delete()
        .eq('post_id', postId)
        .eq('user_id', user.id);
    } else {
      await supabase.from('likes').insert({
        post_id: postId,
        user_id: user.id,
      });
    }
  };

  const handleBookmark = async (postId: string) => {
    if (!user) return;

    const post = posts.find((p) => p.id === postId);
    if (!post) return;

    const wasBookmarked = post.is_bookmarked;

    setPosts((prevPosts) =>
      prevPosts.map((p) =>
        p.id === postId ? { ...p, is_bookmarked: !wasBookmarked } : p
      )
    );

    if (wasBookmarked) {
      await supabase
        .from('bookmarks')
        .delete()
        .eq('post_id', postId)
        .eq('user_id', user.id);
    } else {
      await supabase.from('bookmarks').insert({
        post_id: postId,
        user_id: user.id,
      });
    }
  };

  const renderPost = ({ item }: { item: Post }) => (
    <View style={[styles.postContainer, isWeb && isLargeScreen && styles.postContainerWeb]}>
      <View style={styles.postHeader}>
        <View style={styles.postUser}>
          <Image
            source={{
              uri: item.profiles.avatar_url || 'https://via.placeholder.com/40',
            }}
            style={styles.avatar}
          />
          <Text style={styles.username}>{item.profiles.username}</Text>
        </View>
        <TouchableOpacity>
          <MoreVertical size={20} color="#1f2937" />
        </TouchableOpacity>
      </View>

      <Image source={{ uri: item.media_url }} style={[styles.postImage, isWeb && isLargeScreen && styles.postImageWeb]} />

      <View style={styles.postActions}>
        <View style={styles.actionsLeft}>
          <TouchableOpacity onPress={() => handleLike(item.id)}>
            <Heart
              size={24}
              color={item.is_liked ? '#dc2626' : '#1f2937'}
              fill={item.is_liked ? '#dc2626' : 'transparent'}
            />
          </TouchableOpacity>
          <TouchableOpacity>
            <MessageCircle size={24} color="#1f2937" />
          </TouchableOpacity>
          <TouchableOpacity>
            <Send size={24} color="#1f2937" />
          </TouchableOpacity>
        </View>
        <TouchableOpacity onPress={() => handleBookmark(item.id)}>
          <Bookmark
            size={24}
            color="#1f2937"
            fill={item.is_bookmarked ? '#1f2937' : 'transparent'}
          />
        </TouchableOpacity>
      </View>

      <View style={styles.postInfo}>
        <Text style={styles.likes}>{item.likes_count} likes</Text>
        {item.caption ? (
          <Text style={styles.caption}>
            <Text style={styles.captionUsername}>{item.profiles.username}</Text>{' '}
            {item.caption}
          </Text>
        ) : null}
        {item.comments_count > 0 && (
          <Text style={styles.viewComments}>
            View all {item.comments_count} comments
          </Text>
        )}
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#10b981" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={[styles.header, isWeb && isLargeScreen && styles.headerWeb]}>
        <Text style={[styles.headerTitle, isWeb && isLargeScreen && styles.headerTitleWeb]}>Leaves</Text>
      </View>

      <View style={isWeb && isLargeScreen && styles.contentWeb}>
        <FlatList
          data={posts}
          renderItem={renderPost}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor="#10b981"
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No posts yet</Text>
              <Text style={styles.emptySubtext}>
                Follow people to see their posts
              </Text>
            </View>
          }
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#10b981',
  },
  postContainer: {
    marginBottom: 16,
  },
  postHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  postUser: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f3f4f6',
  },
  username: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
  },
  postImage: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: '#f3f4f6',
  },
  postActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  actionsLeft: {
    flexDirection: 'row',
    gap: 16,
  },
  postInfo: {
    paddingHorizontal: 16,
    gap: 4,
  },
  likes: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
  },
  caption: {
    fontSize: 14,
    color: '#1f2937',
    lineHeight: 18,
  },
  captionUsername: {
    fontWeight: '600',
  },
  viewComments: {
    fontSize: 14,
    color: '#9ca3af',
    marginTop: 4,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#9ca3af',
    marginTop: 8,
  },
  postContainerWeb: {
    maxWidth: 600,
    alignSelf: 'center',
    width: '100%',
    marginBottom: 24,
  },
  postImageWeb: {
    maxHeight: 600,
    width: '100%',
  },
  headerWeb: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  headerTitleWeb: {
    fontSize: 36,
  },
  contentWeb: {
    maxWidth: 800,
    alignSelf: 'center',
    width: '100%',
    flex: 1,
  },
});

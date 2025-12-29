import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  Dimensions,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import { Heart, MessageCircle, Send, MoreVertical } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';

interface Reel {
  id: string;
  user_id: string;
  caption: string;
  media_url: string;
  likes_count: number;
  comments_count: number;
  profiles: {
    username: string;
    avatar_url: string;
  };
  is_liked?: boolean;
}

const { height: SCREEN_HEIGHT, width: SCREEN_WIDTH } = Dimensions.get('window');

export default function ReelsScreen() {
  const { user } = useAuth();
  const [reels, setReels] = useState<Reel[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadReels();
  }, []);

  const loadReels = async () => {
    try {
      const { data, error } = await supabase
        .from('posts')
        .select(
          `
          *,
          profiles:user_id (username, avatar_url)
        `
        )
        .eq('is_reel', true)
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;

      if (data && user) {
        const reelsWithLikes = await Promise.all(
          data.map(async (reel) => {
            const { data: likeData } = await supabase
              .from('likes')
              .select('id')
              .eq('post_id', reel.id)
              .eq('user_id', user.id)
              .maybeSingle();

            return {
              ...reel,
              is_liked: !!likeData,
            };
          })
        );

        setReels(reelsWithLikes);
      } else if (data) {
        setReels(data);
      }
    } catch (error) {
      console.error('Error loading reels:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLike = async (reelId: string) => {
    if (!user) return;

    const reel = reels.find((r) => r.id === reelId);
    if (!reel) return;

    const wasLiked = reel.is_liked;

    setReels((prevReels) =>
      prevReels.map((r) =>
        r.id === reelId
          ? {
              ...r,
              is_liked: !wasLiked,
              likes_count: wasLiked ? r.likes_count - 1 : r.likes_count + 1,
            }
          : r
      )
    );

    if (wasLiked) {
      await supabase
        .from('likes')
        .delete()
        .eq('post_id', reelId)
        .eq('user_id', user.id);
    } else {
      await supabase.from('likes').insert({
        post_id: reelId,
        user_id: user.id,
      });
    }
  };

  const renderReel = ({ item }: { item: Reel }) => (
    <View style={styles.reelContainer}>
      <Image source={{ uri: item.media_url }} style={styles.video} />

      <View style={styles.overlay}>
        <View style={styles.sideActions}>
          <View style={styles.actionContainer}>
            <TouchableOpacity onPress={() => handleLike(item.id)}>
              <Heart
                size={32}
                color="#ffffff"
                fill={item.is_liked ? '#dc2626' : 'transparent'}
              />
            </TouchableOpacity>
            <Text style={styles.actionText}>{item.likes_count}</Text>
          </View>

          <View style={styles.actionContainer}>
            <TouchableOpacity>
              <MessageCircle size={32} color="#ffffff" />
            </TouchableOpacity>
            <Text style={styles.actionText}>{item.comments_count}</Text>
          </View>

          <TouchableOpacity>
            <Send size={32} color="#ffffff" />
          </TouchableOpacity>

          <TouchableOpacity>
            <MoreVertical size={32} color="#ffffff" />
          </TouchableOpacity>
        </View>

        <View style={styles.bottomInfo}>
          <View style={styles.userInfo}>
            <Image
              source={{
                uri: item.profiles.avatar_url || 'https://via.placeholder.com/32',
              }}
              style={styles.avatar}
            />
            <Text style={styles.username}>{item.profiles.username}</Text>
          </View>
          {item.caption ? (
            <Text style={styles.caption} numberOfLines={2}>
              {item.caption}
            </Text>
          ) : null}
        </View>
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
      <FlatList
        data={reels}
        renderItem={renderReel}
        keyExtractor={(item) => item.id}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        snapToInterval={SCREEN_HEIGHT}
        snapToAlignment="start"
        decelerationRate="fast"
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No reels yet</Text>
            <Text style={styles.emptySubtext}>
              Create your first reel to get started
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000000',
  },
  reelContainer: {
    height: SCREEN_HEIGHT,
    width: SCREEN_WIDTH,
    position: 'relative',
  },
  video: {
    width: '100%',
    height: '100%',
    backgroundColor: '#1f2937',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  sideActions: {
    position: 'absolute',
    right: 16,
    bottom: 120,
    gap: 24,
  },
  actionContainer: {
    alignItems: 'center',
    gap: 4,
  },
  actionText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  bottomInfo: {
    position: 'absolute',
    bottom: 40,
    left: 16,
    right: 80,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  username: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
  },
  caption: {
    fontSize: 14,
    color: '#ffffff',
    lineHeight: 18,
  },
  emptyContainer: {
    height: SCREEN_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#9ca3af',
    marginTop: 8,
  },
});

import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { X, Image as ImageIcon, Video } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';

export default function CreateScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [mediaUri, setMediaUri] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  const [caption, setCaption] = useState('');
  const [location, setLocation] = useState('');
  const [isReel, setIsReel] = useState(false);
  const [loading, setLoading] = useState(false);

  const pickMedia = async (type: 'image' | 'video') => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (status !== 'granted') {
      Alert.alert(
        'Permission needed',
        'Permission to access media library is required'
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: type === 'image' ? 'images' : 'videos',
      allowsEditing: true,
      aspect: type === 'image' ? [1, 1] : [9, 16],
      quality: 0.8,
    });

    if (!result.canceled) {
      setMediaUri(result.assets[0].uri);
      setMediaType(type);
    }
  };

  const handlePost = async () => {
    if (!mediaUri || !user) return;

    setLoading(true);

    try {
      const fileExt = mediaUri.split('.').pop();
      const fileName = `${Date.now()}.${fileExt}`;
      const filePath = `${mediaType}s/${user.id}/${fileName}`;

      const response = await fetch(mediaUri);
      const blob = await response.blob();
      const arrayBuffer = await blob.arrayBuffer();

      const { error: uploadError } = await supabase.storage
        .from('posts')
        .upload(filePath, arrayBuffer, {
          contentType: blob.type,
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from('posts')
        .getPublicUrl(filePath);

      const { error: insertError } = await supabase.from('posts').insert({
        user_id: user.id,
        caption: caption.trim(),
        media_url: urlData.publicUrl,
        media_type: mediaType,
        location: location.trim(),
        is_reel: isReel,
      });

      if (insertError) throw insertError;

      Alert.alert('Success', 'Post created successfully');
      setMediaUri(null);
      setCaption('');
      setLocation('');
      setIsReel(false);
      router.push('/(tabs)');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to create post');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Create Post</Text>
        {mediaUri && (
          <TouchableOpacity onPress={() => setMediaUri(null)}>
            <X size={24} color="#1f2937" />
          </TouchableOpacity>
        )}
      </View>

      {!mediaUri ? (
        <View style={styles.mediaPickerContainer}>
          <Text style={styles.mediaPickerTitle}>Select Media</Text>

          <TouchableOpacity
            style={styles.mediaButton}
            onPress={() => pickMedia('image')}
          >
            <ImageIcon size={32} color="#10b981" />
            <Text style={styles.mediaButtonText}>Choose Photo</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.mediaButton}
            onPress={() => pickMedia('video')}
          >
            <Video size={32} color="#10b981" />
            <Text style={styles.mediaButtonText}>Choose Video</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.postContainer}>
          <Image source={{ uri: mediaUri }} style={styles.mediaPreview} />

          <View style={styles.form}>
            <TextInput
              style={styles.captionInput}
              placeholder="Write a caption..."
              value={caption}
              onChangeText={setCaption}
              multiline
              maxLength={2200}
            />

            <TextInput
              style={styles.input}
              placeholder="Add location"
              value={location}
              onChangeText={setLocation}
            />

            {mediaType === 'video' && (
              <TouchableOpacity
                style={styles.reelToggle}
                onPress={() => setIsReel(!isReel)}
              >
                <View
                  style={[
                    styles.checkbox,
                    isReel && styles.checkboxActive,
                  ]}
                />
                <Text style={styles.reelToggleText}>Post as Reel</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[styles.postButton, loading && styles.postButtonDisabled]}
              onPress={handlePost}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.postButtonText}>Share</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1f2937',
  },
  mediaPickerContainer: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 48,
  },
  mediaPickerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 32,
  },
  mediaButton: {
    width: 200,
    height: 120,
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  mediaButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#10b981',
    marginTop: 8,
  },
  postContainer: {
    padding: 16,
  },
  mediaPreview: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 8,
    backgroundColor: '#f3f4f6',
    marginBottom: 16,
  },
  form: {
    gap: 16,
  },
  captionInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
  },
  reelToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderWidth: 2,
    borderColor: '#d1d5db',
    borderRadius: 4,
  },
  checkboxActive: {
    backgroundColor: '#10b981',
    borderColor: '#10b981',
  },
  reelToggleText: {
    fontSize: 16,
    color: '#1f2937',
  },
  postButton: {
    backgroundColor: '#10b981',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  postButtonDisabled: {
    opacity: 0.6,
  },
  postButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});

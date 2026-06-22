import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { View, StyleSheet } from 'react-native';
import { Spinner } from '../../components/Spinner';
import { supabase } from '../../lib/supabase';
import { consumePendingInvite } from '../../lib/consumePendingInvite';
import { routeAfterAuth } from '../../lib/routeAfterAuth';

// This screen handles the deep link redirect after Google OAuth
// Deep link: syncfit://auth/callback?access_token=...&refresh_token=...
export default function AuthCallbackScreen() {
  const router = useRouter();

  useEffect(() => {
    const handleCallback = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.replace('/(auth)/log-in');
        return;
      }

      const userId = session.user.id;

      // Consume any pending invite code saved before Google auth
      await consumePendingInvite(userId);

      await routeAfterAuth(userId, router);
    };

    handleCallback();
  }, []);

  return (
    <View style={styles.container}>
      <Spinner size={40} color="#F97316" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0f',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

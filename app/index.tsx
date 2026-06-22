import { useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Spinner } from '../components/Spinner';
import { useRouter } from 'expo-router';
import { supabase } from '../lib/supabase';
import { routeAfterAuth } from '../lib/routeAfterAuth';

export default function Index() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        router.replace('/onboarding' as any);
        setChecking(false);
        return;
      }
      routeAfterAuth(session.user.id, router).finally(() => setChecking(false));
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_OUT' || !session) {
          router.replace('/onboarding' as any);
          return;
        }
        if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
          await routeAfterAuth(session.user.id, router);
        }
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  if (checking) {
    return (
      <View style={styles.container}>
        <Spinner size={40} color="#F97316" />
      </View>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0f',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

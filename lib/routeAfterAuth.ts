import { supabase } from './supabase';
import { Router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Central routing logic after any auth event.
 * Call this after login, signup, OAuth callback, or app launch.
 *
 * Priority order:
 * 1. Paired + goals + no relationship_type → relationship-setup
 * 2. Paired + goals + relationship_type    → dashboard
 * 3. Paired + no goals                     → metric-selection
 * 4. No pair + active invite               → waiting-for-partner
 * 5. No pair + goals                       → generate-invite
 * 6. No pair + no goals                    → metric-selection
 */
export async function routeAfterAuth(userId: string, router: Router) {
  // Check for active pair
  const { data: pair } = await supabase
    .from('pairs')
    .select('id, relationship_type, user1_id')
    .or(`user1_id.eq.${userId},user2_id.eq.${userId}`)
    .eq('status', 'active')
    .maybeSingle();

  // Check for goals
  const { data: goals } = await supabase
    .from('user_goals')
    .select('user_id')
    .eq('user_id', userId)
    .maybeSingle();

  if (pair) {
    if (!goals) {
      router.replace('/(setup)/metric-selection' as any);
      return;
    }
    // Only User 1 (pair creator) needs to answer the relationship question
    if (!pair.relationship_type && pair.user1_id === userId) {
      router.replace({ pathname: '/(setup)/relationship-setup', params: { pairId: pair.id } } as any);
      return;
    }
    // User 2 — show connected celebration once (e.g. if they had no goals and went through metrics first)
    if (pair.user1_id !== userId) {
      const celebrationKey = `syncfit_connected_seen_${userId}`;
      const seen = await AsyncStorage.getItem(celebrationKey);
      if (!seen) {
        await AsyncStorage.setItem(celebrationKey, '1');
        router.replace('/(setup)/connected' as any);
        return;
      }
    }
    router.replace('/(app)/dashboard' as any);
    return;
  }

  // No pair — check for active invite (User 1 waiting)
  const { data: invite } = await supabase
    .from('invite_codes')
    .select('id')
    .eq('created_by', userId)
    .is('used_at', null)
    .eq('is_revoked', false)
    .gt('expires_at', new Date().toISOString())
    .maybeSingle();

  if (invite) {
    router.replace('/(setup)/waiting-for-partner' as any);
    return;
  }

  if (goals) {
    router.replace('/(setup)/generate-invite' as any);
  } else {
    router.replace('/(setup)/metric-selection' as any);
  }
}

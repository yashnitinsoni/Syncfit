import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';

export const PENDING_INVITE_KEY = 'syncfit_pending_invite_code';

export type ConsumeInviteResult = 'paired' | 'none' | 'expired' | 'invalid' | 'error';

/**
 * After a user authenticates, call this to check if they had a pending invite code.
 * Returns:
 *   'paired'  — successfully paired
 *   'none'    — no pending code in storage
 *   'expired' — code existed but has expired (show message to user)
 *   'invalid' — code used, revoked, or own code
 *   'error'   — unexpected failure
 */
export async function consumePendingInvite(userId: string): Promise<ConsumeInviteResult> {
  try {
    const code = await AsyncStorage.getItem(PENDING_INVITE_KEY);
    if (!code) return 'none';

    // Look up the invite
    const { data: invite } = await supabase
      .from('invite_codes')
      .select('id, created_by, relationship_type, expires_at, used_at, is_revoked')
      .eq('code', code)
      .maybeSingle();

    if (!invite) {
      await AsyncStorage.removeItem(PENDING_INVITE_KEY);
      return 'invalid';
    }
    if (new Date(invite.expires_at) < new Date()) {
      await AsyncStorage.removeItem(PENDING_INVITE_KEY);
      return 'expired';
    }
    if (invite.used_at || invite.is_revoked || invite.created_by === userId) {
      await AsyncStorage.removeItem(PENDING_INVITE_KEY);
      return 'invalid';
    }

    // Check if already paired
    const { data: existingPair } = await supabase
      .from('pairs')
      .select('id')
      .or(`user1_id.eq.${userId},user2_id.eq.${userId}`)
      .eq('status', 'active')
      .maybeSingle();

    if (existingPair) {
      await AsyncStorage.removeItem(PENDING_INVITE_KEY);
      return 'invalid';
    }

    // Create the pair
    const { error: pairError } = await supabase.from('pairs').insert({
      user1_id: invite.created_by,
      user2_id: userId,
      relationship_type: invite.relationship_type,
      status: 'active',
    });

    if (pairError) {
      await AsyncStorage.removeItem(PENDING_INVITE_KEY);
      return 'error';
    }

    // Mark invite as used
    await supabase.from('invite_codes').update({
      used_at: new Date().toISOString(),
      used_by: userId,
    }).eq('id', invite.id);

    await AsyncStorage.removeItem(PENDING_INVITE_KEY);
    return 'paired';
  } catch {
    return 'error';
  }
}

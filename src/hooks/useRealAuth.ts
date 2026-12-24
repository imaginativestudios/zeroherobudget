import { useState, useEffect } from 'react';
import { User, Session, AuthError } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { clearDemoData, isDemoDataLoaded } from '@/lib/demoDataLoader';
import { clearAllUserData } from '@/lib/dataClear';
import { applyPendingOnboarding } from '@/lib/onboardingHandoff';
import { referralMetadata, type ReferralAnswer } from '@/lib/referralSource';
import { safeLocalStorage } from '@/lib/safeStorage';
import { invokeApi } from "@/lib/apiInvoke";

// Ask the server to send the one-time welcome email. The server decides whether
// anything is sent, so repeat calls are harmless; failures are never shown.
const welcomeRequested = new Set<string>();
const requestSignupWelcome = (user: User) => {
  if (!user.email_confirmed_at || welcomeRequested.has(user.id)) return;
  const doneKey = `zh_welcome_checked_${user.id}`;
  if (safeLocalStorage.getItem(doneKey)) return;
  welcomeRequested.add(user.id);
  // Deferred: Supabase calls must not run inside the auth state callback.
  setTimeout(() => {
    invokeApi('send-signup-welcome')
      .then(({ error }) => {
        if (error) welcomeRequested.delete(user.id);
        else safeLocalStorage.setItem(doneKey, '1');
      })
      .catch(() => { welcomeRequested.delete(user.id); });
  }, 0);
};

export interface AuthState {
  user: User | null;
  session: Session | null;
  loading: boolean;
}

export const useRealAuth = () => {
  const [state, setState] = useState<AuthState>({
    user: null,
    session: null,
    loading: true,
  });

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        // Clear demo data when user signs in to ensure fresh start
        if (event === 'SIGNED_IN' && session?.user) {
          if (isDemoDataLoaded()) {
            clearDemoData();
          }
        }
        
        if (session?.user) {
          try { applyPendingOnboarding(session.user.id); } catch (error) { console.error('Unable to restore onboarding', error); }
          requestSignupWelcome(session.user);
        }
        setState({
          user: session?.user ?? null,
          session,
          loading: false,
        });
      }
    );

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        try { applyPendingOnboarding(session.user.id); } catch (error) { console.error('Unable to restore onboarding', error); }
        requestSignupWelcome(session.user);
      }
      setState({
        user: session?.user ?? null,
        session,
        loading: false,
      });
    });

    return () => subscription.unsubscribe();
  }, []);

  const signUp = async (email: string, password: string, firstName?: string, lastName?: string, referral?: ReferralAnswer) => {
    const redirectUrl = `${window.location.origin}/dashboard`;
    
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: {
          first_name: firstName,
          last_name: lastName,
          ...referralMetadata(referral),
        },
      },
    });

    if (error) {
      return { error };
    }

    // Supabase obfuscates duplicate signups (privacy): when an email is already
    // registered, it returns a user with an empty `identities` array and no session.
    const identities = (data.user as any)?.identities;
    if (data.user && !data.session && Array.isArray(identities) && identities.length === 0) {
      return {
        error: null,
        alreadyRegistered: true as const,
      };
    }

    // Genuine new signup awaiting email confirmation
    if (data.user && !data.session) {
      return {
        error: {
          message: 'Please check your email to confirm your account before signing in.'
        } as AuthError,
        createdUserId: data.user.id,
      };
    }

    return { error: null, createdUserId: data.user?.id };
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    return { error };
  };

  const signOut = async () => {
    // Do NOT clear user-prefixed localStorage here: budgets, debts,
    // subscriptions and settings currently live only in this browser, so
    // wiping them on sign-out would permanently destroy unsynced data.
    // Keys are scoped by user ID, so other accounts never read them.


    const { error } = await supabase.auth.signOut();
    
    
    if (!error) {
      toast({
        title: "Signed out",
        description: "You have been successfully signed out.",
      });
    }
    
    return { error };
  };

  const resetPassword = async (email: string) => {
    const redirectUrl = `${window.location.origin}/reset-password`;
    
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: redirectUrl,
    });
    
    return { error };
  };

  const resendConfirmation = async (email: string) => {
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
    });
    return { error };
  };

  return {
    ...state,
    signUp,
    signIn,
    signOut,
    resetPassword,
    resendConfirmation,
  };
};

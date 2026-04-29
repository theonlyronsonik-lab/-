import React, { useEffect, useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { useAuthStore } from '../../lib/store';
import { usersApi } from '../../lib/api';
import MessageThread from '../../components/MessageThread';

interface UserProfile {
  id: string;
  codeName: string;
  avatarUrl?: string;
  isOnline: boolean;
  bio?: string;
}

export default function DMPage() {
  const router = useRouter();
  const { id } = router.query;
  const { isAuthenticated } = useAuthStore();
  const [recipient, setRecipient] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) {
      void router.replace('/');
      return;
    }
    if (!id || typeof id !== 'string') return;

    usersApi.get(id)
      .then((res) => setRecipient(res.data as UserProfile))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id, isAuthenticated, router]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-8 h-8 border-2 rounded-full animate-spin"
             style={{ borderColor: 'var(--color-primary)', borderTopColor: 'transparent' }} />
      </div>
    );
  }

  if (!recipient) {
    return (
      <div className="flex items-center justify-center h-full">
        <p style={{ color: 'var(--color-text-muted)' }}>User not found</p>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>{recipient.codeName} — Messages — Zoe</title>
      </Head>
      <div className="h-full">
        <MessageThread
          recipientId={recipient.id}
          recipientName={recipient.codeName}
          isOnline={recipient.isOnline}
        />
      </div>
    </>
  );
}

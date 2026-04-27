import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAuthStore, Message } from '../lib/store';
import { messagesApi } from '../lib/api';
import { getSocket, socketEvents } from '../lib/socket';

interface MessageThreadProps {
  recipientId?: string;
  communityId?: string;
  recipientName?: string;
  isOnline?: boolean;
}

export default function MessageThread({
  recipientId,
  communityId,
  recipientName = 'Unknown',
  isOnline = false,
}: MessageThreadProps) {
  const { user } = useAuthStore();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load message history
  useEffect(() => {
    if (!recipientId && !communityId) return;

    setLoading(true);
    const fetch = recipientId
      ? messagesApi.getDM(recipientId)
      : messagesApi.getCommunity(communityId!);

    fetch
      .then((res) => setMessages(res.data as Message[]))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [recipientId, communityId]);

  // Socket listeners
  useEffect(() => {
    const socket = getSocket();

    const handleNewMessage = (msg: Message) => {
      const isRelevant =
        (recipientId && (msg.senderId === recipientId || msg.recipientId === recipientId)) ||
        (communityId && msg.communityId === communityId);

      if (isRelevant) {
        setMessages((prev) => {
          // Replace temp message if exists
          if (msg.tempId) {
            return prev.map((m) => (m.tempId === msg.tempId ? msg : m));
          }
          // Avoid duplicates
          if (prev.some((m) => m.id === msg.id)) return prev;
          return [...prev, msg];
        });
      }
    };

    const handleTypingStart = (data: { userId: string; codeName: string }) => {
      if (data.userId !== user?.id) {
        setTypingUsers((prev) =>
          prev.includes(data.codeName) ? prev : [...prev, data.codeName]
        );
      }
    };

    const handleTypingStop = (data: { userId: string }) => {
      setTypingUsers((prev) => prev.filter((_, i) => i !== prev.indexOf(data.userId)));
    };

    socket.on('message:new', handleNewMessage);
    socket.on('typing:start', handleTypingStart);
    socket.on('typing:stop', handleTypingStop);

    return () => {
      socket.off('message:new', handleNewMessage);
      socket.off('typing:start', handleTypingStart);
      socket.off('typing:stop', handleTypingStop);
    };
  }, [recipientId, communityId, user?.id]);

  // Auto-scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleTyping = useCallback(() => {
    if (!isTyping) {
      setIsTyping(true);
      socketEvents.startTyping({ recipientId, communityId });
    }
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      setIsTyping(false);
      socketEvents.stopTyping({ recipientId, communityId });
    }, 2000);
  }, [isTyping, recipientId, communityId]);

  const sendMessage = useCallback(() => {
    if (!input.trim() || !user) return;

    const tempId = `temp-${Date.now()}`;
    const optimistic: Message = {
      id: tempId,
      senderId: user.id,
      senderCodeName: user.codeName,
      recipientId,
      communityId,
      content: input.trim(),
      timestamp: new Date().toISOString(),
      tempId,
    };

    setMessages((prev) => [...prev, optimistic]);
    setInput('');

    socketEvents.sendMessage({
      recipientId,
      communityId,
      content: input.trim(),
      tempId,
    });

    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    setIsTyping(false);
  }, [input, user, recipientId, communityId]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b"
           style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
        <div className="relative">
          <div className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm"
               style={{ background: 'var(--color-primary)', color: '#1E1E1E' }}>
            {recipientName[0]?.toUpperCase()}
          </div>
          {isOnline && <span className="online-dot absolute -bottom-0.5 -right-0.5" />}
        </div>
        <div>
          <p className="font-semibold text-sm" style={{ color: 'var(--color-text)' }}>
            {recipientName}
          </p>
          <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
            {isOnline ? '🟢 Online' : '⚫ Offline'}
          </p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        {loading ? (
          <div className="flex justify-center py-8">
            <div className="w-6 h-6 border-2 rounded-full animate-spin"
                 style={{ borderColor: 'var(--color-primary)', borderTopColor: 'transparent' }} />
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-12" style={{ color: 'var(--color-text-muted)' }}>
            <p className="text-4xl mb-3">💬</p>
            <p className="text-sm">No messages yet. Say hello!</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMine = msg.senderId === user?.id;
            return (
              <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'} animate-fade-in`}>
                <div className="flex items-end gap-2 max-w-[75%]">
                  {!isMine && (
                    <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                         style={{ background: 'var(--color-surface-2)', color: 'var(--color-text)' }}>
                      {msg.senderCodeName[0]?.toUpperCase()}
                    </div>
                  )}
                  <div>
                    {!isMine && (
                      <p className="text-xs mb-1 ml-1" style={{ color: 'var(--color-text-muted)' }}>
                        {msg.senderCodeName}
                      </p>
                    )}
                    <div className={isMine ? 'message-bubble-sent' : 'message-bubble-received'}>
                      {msg.mediaUrl && (
                        <img src={msg.mediaUrl} alt="media" className="rounded-lg max-w-full mb-2" />
                      )}
                      {msg.content && <p className="text-sm leading-relaxed">{msg.content}</p>}
                    </div>
                    <p className={`text-xs mt-1 ${isMine ? 'text-right' : 'text-left'}`}
                       style={{ color: 'var(--color-text-muted)' }}>
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              </div>
            );
          })
        )}

        {/* Typing indicator */}
        {typingUsers.length > 0 && (
          <div className="flex items-center gap-2 animate-fade-in">
            <div className="message-bubble-received flex items-center gap-1 py-2">
              <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                {typingUsers.join(', ')} {typingUsers.length === 1 ? 'is' : 'are'} typing
              </span>
              <span className="flex gap-0.5">
                {[0, 1, 2].map((i) => (
                  <span key={i} className="w-1.5 h-1.5 rounded-full animate-bounce"
                        style={{ background: 'var(--color-text-muted)', animationDelay: `${i * 0.15}s` }} />
                ))}
              </span>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="px-4 py-3 border-t" style={{ borderColor: 'var(--color-border)' }}>
        <div className="flex items-end gap-2">
          <textarea
            value={input}
            onChange={(e) => { setInput(e.target.value); handleTyping(); }}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            rows={1}
            className="input flex-1 resize-none"
            style={{ minHeight: '42px', maxHeight: '120px' }}
          />
          <button
            onClick={sendMessage}
            disabled={!input.trim()}
            className="btn-primary px-4 py-2.5 flex-shrink-0"
          >
            ➤
          </button>
        </div>
      </div>
    </div>
  );
}

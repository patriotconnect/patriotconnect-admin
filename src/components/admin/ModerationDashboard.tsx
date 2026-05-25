'use client';

import { useState, useEffect, useCallback } from 'react';
import { Trash2, Eye, UserX, UserCheck, AlertTriangle } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { de } from 'date-fns/locale';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

// ─── Types ────────────────────────────────────────────────────────────────────

interface ChatMessage {
  messageId: string;
  channelId: string;
  channelName?: string;
  authorUsrId: string;
  authorName?: string;
  content: string;
  createdAt: string;
}

interface BlockedUser {
  usrId: string;
  displayName?: string;
  channelId: string;
  channelName?: string;
  blockedAt: string;
  reason?: string;
}

interface ChannelModSettings {
  channelId: string;
  channelName: string;
  workspaceName?: string;
  slowModeSeconds: number;
  isTempLocked: boolean;
  quietHoursEnabled: boolean;
  quietHoursStart?: string;
  quietHoursEnd?: string;
}

// ─── Tabs ─────────────────────────────────────────────────────────────────────

type TabId = 'messages' | 'users' | 'channels';

const TABS: { id: TabId; label: string }[] = [
  { id: 'messages', label: 'Nachrichten' },
  { id: 'users', label: 'Gesperrte Nutzer' },
  { id: 'channels', label: 'Kanal-Einstellungen' },
];

// ─── Messages Tab ─────────────────────────────────────────────────────────────

function MessagesTab({ accessToken }: { accessToken: string }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterChannel, setFilterChannel] = useState('');
  const [filterAuthor, setFilterAuthor] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchMessages = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: '1', limit: '50', sortBy: 'createdAt', order: 'desc' });
      if (filterChannel) params.set('channelId', filterChannel);
      if (filterAuthor) params.set('authorUsrId', filterAuthor);

      const res = await fetch(`${API_URL}/api/v1/chat/messages?${params}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) throw new Error(`Fehler ${res.status}: ${res.statusText}`);
      const data = await res.json();
      setMessages(Array.isArray(data) ? data : (data.items ?? data.data ?? []));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unbekannter Fehler');
    } finally {
      setLoading(false);
    }
  }, [accessToken, filterChannel, filterAuthor]);

  useEffect(() => { fetchMessages(); }, [fetchMessages]);

  const deleteMessage = async (messageId: string) => {
    if (!confirm('Nachricht wirklich löschen?')) return;
    setDeletingId(messageId);
    try {
      const res = await fetch(`${API_URL}/api/v1/chat/messages/${messageId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) throw new Error(`Fehler ${res.status}`);
      setMessages((prev) => prev.filter((m) => m.messageId !== messageId));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Löschen fehlgeschlagen');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex gap-3">
        <input
          type="text"
          placeholder="Kanal-ID filtern"
          value={filterChannel}
          onChange={(e) => setFilterChannel(e.target.value)}
          className="rounded-md border border-border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
        />
        <input
          type="text"
          placeholder="Autor-UsrId filtern"
          value={filterAuthor}
          onChange={(e) => setFilterAuthor(e.target.value)}
          className="rounded-md border border-border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
        />
        <button
          onClick={fetchMessages}
          className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Aktualisieren
        </button>
      </div>

      {/* Table */}
      {loading ? (
        <LoadingSpinner />
      ) : error ? (
        <ErrorBanner message={error} onRetry={fetchMessages} />
      ) : messages.length === 0 ? (
        <EmptyState message="Keine Nachrichten gefunden." />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Autor</th>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Kanal</th>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Nachricht</th>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Zeitpunkt</th>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Aktionen</th>
              </tr>
            </thead>
            <tbody>
              {messages.map((msg) => (
                <tr key={msg.messageId} className="border-t border-border hover:bg-muted/30">
                  <td className="px-4 py-2 font-mono text-xs">{msg.authorName ?? msg.authorUsrId}</td>
                  <td className="px-4 py-2 text-xs text-muted-foreground">{msg.channelName ?? msg.channelId}</td>
                  <td className="max-w-xs px-4 py-2">
                    <span className="line-clamp-2">{msg.content}</span>
                  </td>
                  <td className="px-4 py-2 text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(msg.createdAt), { addSuffix: true, locale: de })}
                  </td>
                  <td className="px-4 py-2">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => deleteMessage(msg.messageId)}
                        disabled={deletingId === msg.messageId}
                        title="Nachricht löschen"
                        className="rounded p-1 text-destructive hover:bg-destructive/10 disabled:opacity-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <a
                        href={`/dashboard/workspaces?channelId=${msg.channelId}`}
                        title="Kanal anzeigen"
                        className="rounded p-1 text-muted-foreground hover:bg-muted"
                      >
                        <Eye className="h-4 w-4" />
                      </a>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ─── Blocked Users Tab ────────────────────────────────────────────────────────

function BlockedUsersTab({ accessToken }: { accessToken: string }) {
  const [blockedUsers, setBlockedUsers] = useState<BlockedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [unblockingId, setUnblockingId] = useState<string | null>(null);

  // Manual block form
  const [blockUsrId, setBlockUsrId] = useState('');
  const [blockChannelId, setBlockChannelId] = useState('');
  const [blockReason, setBlockReason] = useState('');
  const [blocking, setBlocking] = useState(false);

  const fetchBlockedUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/api/v1/chat/moderation/users`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) throw new Error(`Fehler ${res.status}: ${res.statusText}`);
      const data = await res.json();
      setBlockedUsers(Array.isArray(data) ? data : (data.items ?? data.data ?? []));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unbekannter Fehler');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => { fetchBlockedUsers(); }, [fetchBlockedUsers]);

  const blockUser = async () => {
    if (!blockUsrId || !blockChannelId) {
      alert('UsrId und Kanal-ID sind Pflichtfelder.');
      return;
    }
    setBlocking(true);
    try {
      const res = await fetch(
        `${API_URL}/api/v1/chat/channels/${blockChannelId}/moderation/block-user`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ usrId: blockUsrId, reason: blockReason || undefined }),
        }
      );
      if (!res.ok) throw new Error(`Fehler ${res.status}`);
      setBlockUsrId('');
      setBlockChannelId('');
      setBlockReason('');
      await fetchBlockedUsers();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Sperren fehlgeschlagen');
    } finally {
      setBlocking(false);
    }
  };

  const unblockUser = async (usrId: string, channelId: string) => {
    if (!confirm(`Nutzer ${usrId} wirklich entsperren?`)) return;
    setUnblockingId(usrId);
    try {
      const res = await fetch(
        `${API_URL}/api/v1/chat/channels/${channelId}/moderation/unblock-user`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ usrId }),
        }
      );
      if (!res.ok) throw new Error(`Fehler ${res.status}`);
      setBlockedUsers((prev) => prev.filter((u) => !(u.usrId === usrId && u.channelId === channelId)));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Entsperren fehlgeschlagen');
    } finally {
      setUnblockingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Block user form */}
      <div className="rounded-lg border border-border p-4">
        <h3 className="mb-3 font-medium">Nutzer manuell sperren</h3>
        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            placeholder="UsrId"
            value={blockUsrId}
            onChange={(e) => setBlockUsrId(e.target.value)}
            className="rounded-md border border-border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
          <input
            type="text"
            placeholder="Kanal-ID"
            value={blockChannelId}
            onChange={(e) => setBlockChannelId(e.target.value)}
            className="rounded-md border border-border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
          <input
            type="text"
            placeholder="Grund (optional)"
            value={blockReason}
            onChange={(e) => setBlockReason(e.target.value)}
            className="rounded-md border border-border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
          <button
            onClick={blockUser}
            disabled={blocking}
            className="flex items-center gap-1 rounded-md bg-destructive px-3 py-1.5 text-sm font-medium text-destructive-foreground hover:bg-destructive/90 disabled:opacity-50"
          >
            <UserX className="h-4 w-4" />
            {blocking ? 'Sperren…' : 'Sperren'}
          </button>
        </div>
      </div>

      {/* Blocked users list */}
      {loading ? (
        <LoadingSpinner />
      ) : error ? (
        <ErrorBanner message={error} onRetry={fetchBlockedUsers} />
      ) : blockedUsers.length === 0 ? (
        <EmptyState message="Keine gesperrten Nutzer." />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">UsrId</th>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Name</th>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Kanal</th>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Grund</th>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Gesperrt seit</th>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Aktion</th>
              </tr>
            </thead>
            <tbody>
              {blockedUsers.map((u) => (
                <tr key={`${u.usrId}-${u.channelId}`} className="border-t border-border hover:bg-muted/30">
                  <td className="px-4 py-2 font-mono text-xs">{u.usrId}</td>
                  <td className="px-4 py-2 text-xs">{u.displayName ?? '—'}</td>
                  <td className="px-4 py-2 text-xs text-muted-foreground">{u.channelName ?? u.channelId}</td>
                  <td className="px-4 py-2 text-xs text-muted-foreground">{u.reason ?? '—'}</td>
                  <td className="px-4 py-2 text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(u.blockedAt), { addSuffix: true, locale: de })}
                  </td>
                  <td className="px-4 py-2">
                    <button
                      onClick={() => unblockUser(u.usrId, u.channelId)}
                      disabled={unblockingId === u.usrId}
                      title="Entsperren"
                      className="flex items-center gap-1 rounded p-1 text-xs text-muted-foreground hover:bg-muted disabled:opacity-50"
                    >
                      <UserCheck className="h-4 w-4" />
                      Entsperren
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ─── Channels Tab ─────────────────────────────────────────────────────────────

function ChannelsTab({ accessToken }: { accessToken: string }) {
  const [channels, setChannels] = useState<ChannelModSettings[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [workspaceId, setWorkspaceId] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);

  const fetchChannels = useCallback(async () => {
    if (!workspaceId.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `${API_URL}/api/v1/chat/channels?workspaceId=${workspaceId}`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (!res.ok) throw new Error(`Fehler ${res.status}: ${res.statusText}`);
      const data = await res.json();
      const items = Array.isArray(data) ? data : (data.items ?? data.data ?? []);
      setChannels(
        items.map((ch: Record<string, unknown>) => ({
          channelId: ch['channelId'] as string,
          channelName: (ch['name'] as string) ?? ch['channelId'],
          workspaceName: ch['workspaceName'] as string | undefined,
          slowModeSeconds: (ch['slowModeSeconds'] as number) ?? 0,
          isTempLocked: (ch['isTempLocked'] as boolean) ?? false,
          quietHoursEnabled: (ch['quietHoursEnabled'] as boolean) ?? false,
          quietHoursStart: ch['quietHoursStart'] as string | undefined,
          quietHoursEnd: ch['quietHoursEnd'] as string | undefined,
        }))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unbekannter Fehler');
    } finally {
      setLoading(false);
    }
  }, [accessToken, workspaceId]);

  const updateModeration = async (channelId: string, patch: Partial<ChannelModSettings>) => {
    setSavingId(channelId);
    try {
      const res = await fetch(`${API_URL}/api/v1/chat/channels/${channelId}/moderation`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error(`Fehler ${res.status}`);
      setChannels((prev) =>
        prev.map((ch) => (ch.channelId === channelId ? { ...ch, ...patch } : ch))
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Speichern fehlgeschlagen');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-3">
        <input
          type="text"
          placeholder="Workspace-ID eingeben"
          value={workspaceId}
          onChange={(e) => setWorkspaceId(e.target.value)}
          className="rounded-md border border-border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
        />
        <button
          onClick={fetchChannels}
          className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Kanäle laden
        </button>
      </div>

      {!workspaceId ? (
        <p className="text-sm text-muted-foreground">Bitte Workspace-ID eingeben und auf &quot;Kanäle laden&quot; klicken.</p>
      ) : loading ? (
        <LoadingSpinner />
      ) : error ? (
        <ErrorBanner message={error} onRetry={fetchChannels} />
      ) : channels.length === 0 ? (
        <EmptyState message="Keine Kanäle in diesem Workspace." />
      ) : (
        <div className="space-y-3">
          {channels.map((ch) => (
            <div key={ch.channelId} className="rounded-lg border border-border p-4">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <p className="font-medium">{ch.channelName}</p>
                  <p className="text-xs text-muted-foreground font-mono">{ch.channelId}</p>
                </div>
                {savingId === ch.channelId && (
                  <span className="text-xs text-muted-foreground">Speichern…</span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-4 text-sm">
                {/* Slow Mode */}
                <label className="flex items-center gap-2">
                  <span className="text-muted-foreground">Slow Mode (s):</span>
                  <input
                    type="number"
                    min={0}
                    max={3600}
                    value={ch.slowModeSeconds}
                    onChange={(e) => {
                      const v = parseInt(e.target.value, 10);
                      setChannels((prev) =>
                        prev.map((c) => c.channelId === ch.channelId ? { ...c, slowModeSeconds: v } : c)
                      );
                    }}
                    onBlur={() => updateModeration(ch.channelId, { slowModeSeconds: ch.slowModeSeconds })}
                    className="w-20 rounded-md border border-border bg-background px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </label>

                {/* Temp Lock */}
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={ch.isTempLocked}
                    onChange={(e) => updateModeration(ch.channelId, { isTempLocked: e.target.checked })}
                    className="h-4 w-4"
                  />
                  <span>Temporär gesperrt</span>
                </label>

                {/* Quiet Hours */}
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={ch.quietHoursEnabled}
                    onChange={(e) => updateModeration(ch.channelId, { quietHoursEnabled: e.target.checked })}
                    className="h-4 w-4"
                  />
                  <span>Quiet Hours aktiv</span>
                </label>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Shared UI Components ─────────────────────────────────────────────────────

function LoadingSpinner() {
  return (
    <div className="flex items-center justify-center py-12">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-muted border-t-primary" />
    </div>
  );
}

function ErrorBanner({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4">
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
      <div className="flex-1">
        <p className="text-sm font-medium text-destructive">Fehler beim Laden</p>
        <p className="mt-0.5 text-sm text-muted-foreground">{message}</p>
      </div>
      <button
        onClick={onRetry}
        className="rounded-md border border-border px-3 py-1 text-xs hover:bg-muted"
      >
        Wiederholen
      </button>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-lg border border-border py-12 text-center">
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function ModerationDashboard({ accessToken }: { accessToken: string }) {
  const [activeTab, setActiveTab] = useState<TabId>('messages');

  return (
    <div>
      {/* Tab bar */}
      <div className="mb-6 flex border-b border-border">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'border-b-2 border-primary text-primary'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === 'messages' && <MessagesTab accessToken={accessToken} />}
      {activeTab === 'users' && <BlockedUsersTab accessToken={accessToken} />}
      {activeTab === 'channels' && <ChannelsTab accessToken={accessToken} />}
    </div>
  );
}

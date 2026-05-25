'use client';

import { useState, useEffect, useCallback } from 'react';
import { Plus, Edit2, Archive, Settings, X, AlertTriangle } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { de } from 'date-fns/locale';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

// ─── Types ────────────────────────────────────────────────────────────────────

type WorkspaceType = 'organization' | 'team' | 'project' | string;
type WorkspaceStatus = 'active' | 'inactive' | 'archived' | string;

interface Workspace {
  workspaceId: string;
  name: string;
  type: WorkspaceType;
  orgId?: string;
  status: WorkspaceStatus;
  memberCount?: number;
  createdAt: string;
}

interface Channel {
  channelId: string;
  name: string;
  type: string;
  memberCount?: number;
  messageCount?: number;
  createdAt: string;
  workspaceId: string;
}

// ─── New Workspace Modal ───────────────────────────────────────────────────────

interface NewWorkspaceModalProps {
  accessToken: string;
  onClose: () => void;
  onCreated: (ws: Workspace) => void;
}

function NewWorkspaceModal({ accessToken, onClose, onCreated }: NewWorkspaceModalProps) {
  const [name, setName] = useState('');
  const [type, setType] = useState<WorkspaceType>('team');
  const [orgId, setOrgId] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async () => {
    if (!name.trim()) { setError('Name ist ein Pflichtfeld.'); return; }
    setCreating(true);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/api/v1/chat/workspaces`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name, type, orgId: orgId || undefined }),
      });
      if (!res.ok) throw new Error(`Fehler ${res.status}: ${res.statusText}`);
      const created: Workspace = await res.json();
      onCreated(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erstellen fehlgeschlagen');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-full max-w-md rounded-lg border border-border bg-background p-6 shadow-lg">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Neuer Workspace</h2>
          <button onClick={onClose} className="rounded p-1 text-muted-foreground hover:bg-muted">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium">Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Workspace-Name"
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Typ</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="organization">Organisation</option>
              <option value="team">Team</option>
              <option value="project">Projekt</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Org-ID (optional)</label>
            <input
              type="text"
              value={orgId}
              onChange={(e) => setOrgId(e.target.value)}
              placeholder="org_..."
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>

        {error && (
          <p className="mt-3 text-sm text-destructive">{error}</p>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="rounded-md border border-border px-4 py-2 text-sm hover:bg-muted"
          >
            Abbrechen
          </button>
          <button
            onClick={handleCreate}
            disabled={creating}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {creating ? 'Erstellen…' : 'Erstellen'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Workspaces Tab ───────────────────────────────────────────────────────────

function WorkspacesTab({ accessToken, onSelectWorkspace }: { accessToken: string; onSelectWorkspace: (ws: Workspace) => void }) {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showNewModal, setShowNewModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  const fetchWorkspaces = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/api/v1/chat/workspaces`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) throw new Error(`Fehler ${res.status}: ${res.statusText}`);
      const data = await res.json();
      setWorkspaces(Array.isArray(data) ? data : (data.items ?? data.data ?? []));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unbekannter Fehler');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => { fetchWorkspaces(); }, [fetchWorkspaces]);

  const saveEdit = async (workspaceId: string) => {
    try {
      const res = await fetch(`${API_URL}/api/v1/chat/workspaces/${workspaceId}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: editName }),
      });
      if (!res.ok) throw new Error(`Fehler ${res.status}`);
      setWorkspaces((prev) =>
        prev.map((w) => (w.workspaceId === workspaceId ? { ...w, name: editName } : w))
      );
      setEditingId(null);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Speichern fehlgeschlagen');
    }
  };

  const deactivateWorkspace = async (workspaceId: string, currentStatus: WorkspaceStatus) => {
    const action = currentStatus === 'active' ? 'Deaktivieren' : 'Aktivieren';
    if (!confirm(`Workspace wirklich ${action.toLowerCase()}?`)) return;
    try {
      const newStatus = currentStatus === 'active' ? 'inactive' : 'active';
      const res = await fetch(`${API_URL}/api/v1/chat/workspaces/${workspaceId}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error(`Fehler ${res.status}`);
      setWorkspaces((prev) =>
        prev.map((w) => (w.workspaceId === workspaceId ? { ...w, status: newStatus } : w))
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Statusänderung fehlgeschlagen');
    }
  };

  const WORKSPACE_TYPE_LABELS: Record<string, string> = {
    organization: 'Organisation',
    team: 'Team',
    project: 'Projekt',
  };

  const STATUS_COLORS: Record<string, string> = {
    active: 'text-green-600',
    inactive: 'text-yellow-600',
    archived: 'text-gray-500',
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <button
          onClick={fetchWorkspaces}
          className="rounded-md border border-border px-3 py-1.5 text-sm hover:bg-muted"
        >
          Aktualisieren
        </button>
        <button
          onClick={() => setShowNewModal(true)}
          className="flex items-center gap-1 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" />
          Neuer Workspace
        </button>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : error ? (
        <ErrorBanner message={error} onRetry={fetchWorkspaces} />
      ) : workspaces.length === 0 ? (
        <EmptyState message="Keine Workspaces gefunden." />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Name</th>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Typ</th>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Org-ID</th>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Status</th>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Mitglieder</th>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Aktionen</th>
              </tr>
            </thead>
            <tbody>
              {workspaces.map((ws) => (
                <tr key={ws.workspaceId} className="border-t border-border hover:bg-muted/30">
                  <td className="px-4 py-2">
                    {editingId === ws.workspaceId ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="rounded-md border border-border bg-background px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') saveEdit(ws.workspaceId);
                            if (e.key === 'Escape') setEditingId(null);
                          }}
                          autoFocus
                        />
                        <button
                          onClick={() => saveEdit(ws.workspaceId)}
                          className="text-xs text-primary hover:underline"
                        >
                          Speichern
                        </button>
                        <button
                          onClick={() => setEditingId(null)}
                          className="text-xs text-muted-foreground hover:underline"
                        >
                          Abbrechen
                        </button>
                      </div>
                    ) : (
                      <div>
                        <p className="font-medium">{ws.name}</p>
                        <p className="font-mono text-xs text-muted-foreground">{ws.workspaceId}</p>
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-2 text-sm">
                    {WORKSPACE_TYPE_LABELS[ws.type] ?? ws.type}
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-muted-foreground">
                    {ws.orgId ?? '—'}
                  </td>
                  <td className="px-4 py-2">
                    <span className={`text-sm font-medium ${STATUS_COLORS[ws.status] ?? ''}`}>
                      {ws.status}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-sm">{ws.memberCount ?? '—'}</td>
                  <td className="px-4 py-2">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => onSelectWorkspace(ws)}
                        title="Channels anzeigen"
                        className="rounded p-1 text-primary hover:bg-primary/10"
                      >
                        <Settings className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => { setEditingId(ws.workspaceId); setEditName(ws.name); }}
                        title="Bearbeiten"
                        className="rounded p-1 text-muted-foreground hover:bg-muted"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => deactivateWorkspace(ws.workspaceId, ws.status)}
                        title={ws.status === 'active' ? 'Deaktivieren' : 'Aktivieren'}
                        className="rounded p-1 text-muted-foreground hover:bg-muted"
                      >
                        <Archive className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showNewModal && (
        <NewWorkspaceModal
          accessToken={accessToken}
          onClose={() => setShowNewModal(false)}
          onCreated={(ws) => {
            setWorkspaces((prev) => [ws, ...prev]);
            setShowNewModal(false);
          }}
        />
      )}
    </div>
  );
}

// ─── Channels Tab ─────────────────────────────────────────────────────────────

function ChannelsTab({ accessToken, preselectedWorkspace }: { accessToken: string; preselectedWorkspace: Workspace | null }) {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string>(preselectedWorkspace?.workspaceId ?? '');
  const [channels, setChannels] = useState<Channel[]>([]);
  const [loadingWorkspaces, setLoadingWorkspaces] = useState(true);
  const [loadingChannels, setLoadingChannels] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<{ name: string; description?: string }>({ name: '' });

  // Fetch workspace list for the select
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API_URL}/api/v1/chat/workspaces`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (!res.ok) return;
        const data = await res.json();
        setWorkspaces(Array.isArray(data) ? data : (data.items ?? data.data ?? []));
      } finally {
        setLoadingWorkspaces(false);
      }
    })();
  }, [accessToken]);

  const fetchChannels = useCallback(async (wsId: string) => {
    if (!wsId) return;
    setLoadingChannels(true);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/api/v1/chat/workspaces/${wsId}/channels`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) throw new Error(`Fehler ${res.status}: ${res.statusText}`);
      const data = await res.json();
      setChannels(Array.isArray(data) ? data : (data.items ?? data.data ?? []));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unbekannter Fehler');
    } finally {
      setLoadingChannels(false);
    }
  }, [accessToken]);

  useEffect(() => {
    if (selectedWorkspaceId) fetchChannels(selectedWorkspaceId);
  }, [selectedWorkspaceId, fetchChannels]);

  const saveChannelEdit = async (channelId: string) => {
    try {
      const res = await fetch(`${API_URL}/api/v1/chat/channels/${channelId}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(editValues),
      });
      if (!res.ok) throw new Error(`Fehler ${res.status}`);
      setChannels((prev) =>
        prev.map((ch) => (ch.channelId === channelId ? { ...ch, ...editValues } : ch))
      );
      setEditingId(null);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Speichern fehlgeschlagen');
    }
  };

  const archiveChannel = async (channelId: string) => {
    if (!confirm('Channel wirklich archivieren?')) return;
    try {
      const res = await fetch(`${API_URL}/api/v1/chat/channels/${channelId}/archive`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) throw new Error(`Fehler ${res.status}`);
      setChannels((prev) => prev.filter((ch) => ch.channelId !== channelId));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Archivieren fehlgeschlagen');
    }
  };

  return (
    <div className="space-y-4">
      {/* Workspace selector */}
      <div className="flex items-center gap-3">
        <label className="text-sm font-medium">Workspace:</label>
        {loadingWorkspaces ? (
          <span className="text-sm text-muted-foreground">Lade Workspaces…</span>
        ) : (
          <select
            value={selectedWorkspaceId}
            onChange={(e) => setSelectedWorkspaceId(e.target.value)}
            className="rounded-md border border-border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="">Bitte auswählen</option>
            {workspaces.map((ws) => (
              <option key={ws.workspaceId} value={ws.workspaceId}>
                {ws.name}
              </option>
            ))}
          </select>
        )}
        {selectedWorkspaceId && (
          <button
            onClick={() => fetchChannels(selectedWorkspaceId)}
            className="rounded-md border border-border px-3 py-1.5 text-sm hover:bg-muted"
          >
            Aktualisieren
          </button>
        )}
      </div>

      {!selectedWorkspaceId ? (
        <p className="text-sm text-muted-foreground">Bitte einen Workspace auswählen.</p>
      ) : loadingChannels ? (
        <LoadingSpinner />
      ) : error ? (
        <ErrorBanner message={error} onRetry={() => fetchChannels(selectedWorkspaceId)} />
      ) : channels.length === 0 ? (
        <EmptyState message="Keine Channels in diesem Workspace." />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Name</th>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Typ</th>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Mitglieder</th>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Nachrichten</th>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Erstellt</th>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Aktionen</th>
              </tr>
            </thead>
            <tbody>
              {channels.map((ch) => (
                <tr key={ch.channelId} className="border-t border-border hover:bg-muted/30">
                  <td className="px-4 py-2">
                    {editingId === ch.channelId ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={editValues.name}
                          onChange={(e) => setEditValues((v) => ({ ...v, name: e.target.value }))}
                          className="rounded-md border border-border bg-background px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') saveChannelEdit(ch.channelId);
                            if (e.key === 'Escape') setEditingId(null);
                          }}
                          autoFocus
                        />
                        <button
                          onClick={() => saveChannelEdit(ch.channelId)}
                          className="text-xs text-primary hover:underline"
                        >
                          Speichern
                        </button>
                        <button
                          onClick={() => setEditingId(null)}
                          className="text-xs text-muted-foreground hover:underline"
                        >
                          Abbrechen
                        </button>
                      </div>
                    ) : (
                      <div>
                        <p className="font-medium">{ch.name}</p>
                        <p className="font-mono text-xs text-muted-foreground">{ch.channelId}</p>
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-2 text-xs text-muted-foreground">{ch.type}</td>
                  <td className="px-4 py-2 text-sm">{ch.memberCount ?? '—'}</td>
                  <td className="px-4 py-2 text-sm">{ch.messageCount ?? '—'}</td>
                  <td className="px-4 py-2 text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(ch.createdAt), { addSuffix: true, locale: de })}
                  </td>
                  <td className="px-4 py-2">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => { setEditingId(ch.channelId); setEditValues({ name: ch.name }); }}
                        title="Bearbeiten"
                        className="rounded p-1 text-muted-foreground hover:bg-muted"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => archiveChannel(ch.channelId)}
                        title="Archivieren"
                        className="rounded p-1 text-muted-foreground hover:bg-muted"
                      >
                        <Archive className="h-4 w-4" />
                      </button>
                      <a
                        href={`/dashboard/moderation?channelId=${ch.channelId}`}
                        title="Moderationseinstellungen"
                        className="rounded p-1 text-primary hover:bg-primary/10"
                      >
                        <Settings className="h-4 w-4" />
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

type TabId = 'workspaces' | 'channels';

const TABS: { id: TabId; label: string }[] = [
  { id: 'workspaces', label: 'Workspaces' },
  { id: 'channels', label: 'Channels' },
];

export function WorkspaceManagement({ accessToken }: { accessToken: string }) {
  const [activeTab, setActiveTab] = useState<TabId>('workspaces');
  const [selectedWorkspace, setSelectedWorkspace] = useState<Workspace | null>(null);

  const handleSelectWorkspace = (ws: Workspace) => {
    setSelectedWorkspace(ws);
    setActiveTab('channels');
  };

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
            {tab.id === 'channels' && selectedWorkspace && (
              <span className="ml-1 text-xs text-muted-foreground">({selectedWorkspace.name})</span>
            )}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === 'workspaces' && (
        <WorkspacesTab accessToken={accessToken} onSelectWorkspace={handleSelectWorkspace} />
      )}
      {activeTab === 'channels' && (
        <ChannelsTab accessToken={accessToken} preselectedWorkspace={selectedWorkspace} />
      )}
    </div>
  );
}

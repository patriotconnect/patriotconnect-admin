'use client';

import { useState, useEffect, useCallback } from 'react';
import { CheckCircle2, XCircle, Unlock, AlertTriangle } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { de } from 'date-fns/locale';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

// ─── Types ────────────────────────────────────────────────────────────────────

type ContactStatus = 'pending' | 'accepted' | 'blocked' | string;

interface ContactRequest {
  contactId: string;
  fromUsrId: string;
  fromName?: string;
  toUsrId: string;
  toName?: string;
  status: ContactStatus;
  createdAt: string;
}

interface SpamReport {
  reportId: string;
  reporterUsrId: string;
  reporterName?: string;
  reportedUsrId: string;
  reportedName?: string;
  reason: string;
  status: 'open' | 'resolved' | 'dismissed' | string;
  createdAt: string;
}

interface BlockedContact {
  contactId: string;
  userAUsrId: string;
  userAName?: string;
  userBUsrId: string;
  userBName?: string;
  blockedAt: string;
}

// ─── Tabs ─────────────────────────────────────────────────────────────────────

type TabId = 'requests' | 'spam' | 'blocked';

const TABS: { id: TabId; label: string }[] = [
  { id: 'requests', label: 'Kontaktanfragen' },
  { id: 'spam', label: 'Spam-Reports' },
  { id: 'blocked', label: 'Gesperrte Kontakte' },
];

const STATUS_LABELS: Record<string, string> = {
  pending: 'Ausstehend',
  accepted: 'Angenommen',
  blocked: 'Gesperrt',
  open: 'Offen',
  resolved: 'Bestätigt',
  dismissed: 'Abgelehnt',
};

// ─── Contact Requests Tab ─────────────────────────────────────────────────────

function ContactRequestsTab({ accessToken }: { accessToken: string }) {
  const [requests, setRequests] = useState<ContactRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState('');

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (filterStatus) params.set('status', filterStatus);
      const res = await fetch(`${API_URL}/api/v1/chat/contacts?${params}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) throw new Error(`Fehler ${res.status}: ${res.statusText}`);
      const data = await res.json();
      setRequests(Array.isArray(data) ? data : (data.items ?? data.data ?? []));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unbekannter Fehler');
    } finally {
      setLoading(false);
    }
  }, [accessToken, filterStatus]);

  useEffect(() => { fetchRequests(); }, [fetchRequests]);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="rounded-md border border-border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="">Alle Status</option>
          <option value="pending">Ausstehend</option>
          <option value="accepted">Angenommen</option>
          <option value="blocked">Gesperrt</option>
        </select>
        <button
          onClick={fetchRequests}
          className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Aktualisieren
        </button>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : error ? (
        <ErrorBanner message={error} onRetry={fetchRequests} />
      ) : requests.length === 0 ? (
        <EmptyState message="Keine Kontaktanfragen gefunden." />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Von</th>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">An</th>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Status</th>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Zeitpunkt</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((req) => (
                <tr key={req.contactId} className="border-t border-border hover:bg-muted/30">
                  <td className="px-4 py-2">
                    <div>
                      <p className="text-sm">{req.fromName ?? '—'}</p>
                      <p className="font-mono text-xs text-muted-foreground">{req.fromUsrId}</p>
                    </div>
                  </td>
                  <td className="px-4 py-2">
                    <div>
                      <p className="text-sm">{req.toName ?? '—'}</p>
                      <p className="font-mono text-xs text-muted-foreground">{req.toUsrId}</p>
                    </div>
                  </td>
                  <td className="px-4 py-2">
                    <StatusBadge status={req.status} />
                  </td>
                  <td className="px-4 py-2 text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(req.createdAt), { addSuffix: true, locale: de })}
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

// ─── Spam Reports Tab ─────────────────────────────────────────────────────────

function SpamReportsTab({ accessToken }: { accessToken: string }) {
  const [reports, setReports] = useState<SpamReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/api/v1/chat/contacts/reports`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) throw new Error(`Fehler ${res.status}: ${res.statusText}`);
      const data = await res.json();
      setReports(Array.isArray(data) ? data : (data.items ?? data.data ?? []));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unbekannter Fehler');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => { fetchReports(); }, [fetchReports]);

  const handleReport = async (reportId: string, action: 'resolve' | 'dismiss') => {
    setProcessingId(reportId);
    try {
      const res = await fetch(`${API_URL}/api/v1/chat/contacts/reports/${reportId}/${action}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) throw new Error(`Fehler ${res.status}`);
      setReports((prev) =>
        prev.map((r) =>
          r.reportId === reportId
            ? { ...r, status: action === 'resolve' ? 'resolved' : 'dismissed' }
            : r
        )
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Fehler beim Verarbeiten');
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          onClick={fetchReports}
          className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Aktualisieren
        </button>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : error ? (
        <ErrorBanner message={error} onRetry={fetchReports} />
      ) : reports.length === 0 ? (
        <EmptyState message="Keine Spam-Reports vorhanden." />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Reporter</th>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Gemeldeter</th>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Grund</th>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Status</th>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Zeitpunkt</th>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Aktionen</th>
              </tr>
            </thead>
            <tbody>
              {reports.map((report) => (
                <tr key={report.reportId} className="border-t border-border hover:bg-muted/30">
                  <td className="px-4 py-2">
                    <div>
                      <p className="text-sm">{report.reporterName ?? '—'}</p>
                      <p className="font-mono text-xs text-muted-foreground">{report.reporterUsrId}</p>
                    </div>
                  </td>
                  <td className="px-4 py-2">
                    <div>
                      <p className="text-sm">{report.reportedName ?? '—'}</p>
                      <p className="font-mono text-xs text-muted-foreground">{report.reportedUsrId}</p>
                    </div>
                  </td>
                  <td className="px-4 py-2 max-w-xs">
                    <span className="line-clamp-2 text-sm">{report.reason}</span>
                  </td>
                  <td className="px-4 py-2">
                    <StatusBadge status={report.status} />
                  </td>
                  <td className="px-4 py-2 text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(report.createdAt), { addSuffix: true, locale: de })}
                  </td>
                  <td className="px-4 py-2">
                    {report.status === 'open' && (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleReport(report.reportId, 'resolve')}
                          disabled={processingId === report.reportId}
                          title="Bestätigen (Nutzer sperren)"
                          className="rounded p-1 text-green-600 hover:bg-green-50 disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleReport(report.reportId, 'dismiss')}
                          disabled={processingId === report.reportId}
                          title="Ablehnen"
                          className="rounded p-1 text-muted-foreground hover:bg-muted disabled:opacity-50"
                        >
                          <XCircle className="h-4 w-4" />
                        </button>
                      </div>
                    )}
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

// ─── Blocked Contacts Tab ─────────────────────────────────────────────────────

function BlockedContactsTab({ accessToken }: { accessToken: string }) {
  const [contacts, setContacts] = useState<BlockedContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [unblockingId, setUnblockingId] = useState<string | null>(null);

  const fetchBlockedContacts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/api/v1/chat/contacts?blocked=true`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) throw new Error(`Fehler ${res.status}: ${res.statusText}`);
      const data = await res.json();
      setContacts(Array.isArray(data) ? data : (data.items ?? data.data ?? []));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unbekannter Fehler');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => { fetchBlockedContacts(); }, [fetchBlockedContacts]);

  const unblockContact = async (contactId: string) => {
    if (!confirm('Kontakt wirklich entsperren?')) return;
    setUnblockingId(contactId);
    try {
      const res = await fetch(`${API_URL}/api/v1/chat/contacts/${contactId}/unblock`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) throw new Error(`Fehler ${res.status}`);
      setContacts((prev) => prev.filter((c) => c.contactId !== contactId));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Entsperren fehlgeschlagen');
    } finally {
      setUnblockingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          onClick={fetchBlockedContacts}
          className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Aktualisieren
        </button>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : error ? (
        <ErrorBanner message={error} onRetry={fetchBlockedContacts} />
      ) : contacts.length === 0 ? (
        <EmptyState message="Keine gesperrten Kontakte." />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Nutzer A</th>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Nutzer B</th>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Gesperrt seit</th>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Aktion</th>
              </tr>
            </thead>
            <tbody>
              {contacts.map((c) => (
                <tr key={c.contactId} className="border-t border-border hover:bg-muted/30">
                  <td className="px-4 py-2">
                    <div>
                      <p className="text-sm">{c.userAName ?? '—'}</p>
                      <p className="font-mono text-xs text-muted-foreground">{c.userAUsrId}</p>
                    </div>
                  </td>
                  <td className="px-4 py-2">
                    <div>
                      <p className="text-sm">{c.userBName ?? '—'}</p>
                      <p className="font-mono text-xs text-muted-foreground">{c.userBUsrId}</p>
                    </div>
                  </td>
                  <td className="px-4 py-2 text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(c.blockedAt), { addSuffix: true, locale: de })}
                  </td>
                  <td className="px-4 py-2">
                    <button
                      onClick={() => unblockContact(c.contactId)}
                      disabled={unblockingId === c.contactId}
                      title="Entsperren"
                      className="flex items-center gap-1 rounded p-1 text-xs text-muted-foreground hover:bg-muted disabled:opacity-50"
                    >
                      <Unlock className="h-4 w-4" />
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

// ─── Shared UI Components ─────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const colorMap: Record<string, string> = {
    pending: 'bg-yellow-50 text-yellow-700 border-yellow-200',
    accepted: 'bg-green-50 text-green-700 border-green-200',
    blocked: 'bg-red-50 text-red-700 border-red-200',
    open: 'bg-blue-50 text-blue-700 border-blue-200',
    resolved: 'bg-green-50 text-green-700 border-green-200',
    dismissed: 'bg-gray-50 text-gray-600 border-gray-200',
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${colorMap[status] ?? 'bg-muted text-muted-foreground border-border'}`}
    >
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}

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

export function ContactsManagement({ accessToken }: { accessToken: string }) {
  const [activeTab, setActiveTab] = useState<TabId>('requests');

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
      {activeTab === 'requests' && <ContactRequestsTab accessToken={accessToken} />}
      {activeTab === 'spam' && <SpamReportsTab accessToken={accessToken} />}
      {activeTab === 'blocked' && <BlockedContactsTab accessToken={accessToken} />}
    </div>
  );
}

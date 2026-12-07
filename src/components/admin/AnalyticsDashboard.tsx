import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { Activity, BarChart3, CheckCircle2, Clock, XCircle } from 'lucide-react';
import type { Certificate } from '@/lib/blockchain';
import type { VerificationLogEntry } from '@/lib/verificationLog';

interface AnalyticsDashboardProps {
  certificates: (Certificate & { hash: string })[];
  verificationLogs: VerificationLogEntry[];
  pendingAppealsCount: number;
}

const TYPE_COLORS = ['#005ea2', '#6d28d9', '#ea580c'];

export default function AnalyticsDashboard({
  certificates,
  verificationLogs,
  pendingAppealsCount
}: AnalyticsDashboardProps) {
  const byType = [
    { name: 'Academic', count: certificates.filter((c) => c.certType === 'ACADEMIC').length },
    { name: 'Caste', count: certificates.filter((c) => c.certType === 'CASTE').length },
    { name: 'BPL', count: certificates.filter((c) => c.certType === 'BPL').length }
  ];

  const byStatus = [
    { name: 'Active', count: certificates.filter((c) => c.status === 'ACTIVE').length },
    { name: 'Expired', count: certificates.filter((c) => c.status === 'EXPIRED').length },
    { name: 'Revoked', count: certificates.filter((c) => c.status === 'REVOKED').length }
  ];

  const pieData = byType.filter((d) => d.count > 0);
  const validVerifications = verificationLogs.filter((l) => l.outcome === 'VALID').length;
  const flaggedVerifications = verificationLogs.filter((l) => l.outcome !== 'VALID').length;

  return (
    <div className="space-y-6">
      {/* Verification & Appeal KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="glass-card border-l-4 border-l-[#005ea2]">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Total Verifications</p>
            <p className="mt-1 text-2xl font-bold text-[#112e51]">{verificationLogs.length}</p>
          </CardContent>
        </Card>
        <Card className="glass-card border-l-4 border-l-[#00703c]">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Authentic Checks</p>
            <p className="mt-1 text-2xl font-bold text-[#00703c]">{validVerifications}</p>
          </CardContent>
        </Card>
        <Card className="glass-card border-l-4 border-l-[#d4351c]">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Flagged / Invalid Checks</p>
            <p className="mt-1 text-2xl font-bold text-[#d4351c]">{flaggedVerifications}</p>
          </CardContent>
        </Card>
        <Card className="glass-card border-l-4 border-l-amber-500">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Pending Appeals</p>
            <p className="mt-1 text-2xl font-bold text-amber-700">{pendingAppealsCount}</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2 text-[#112e51]">
              <BarChart3 className="h-4 w-4 text-[#005ea2]" />
              Certificates by Status
            </CardTitle>
            <CardDescription>Active, Expired (BPL), and Revoked on-chain records</CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byStatus}>
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#005ea2" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2 text-[#112e51]">
              <BarChart3 className="h-4 w-4 text-[#005ea2]" />
              Distribution by Certificate Type
            </CardTitle>
            <CardDescription>Academic Degrees vs. Caste vs. BPL Certificates</CardDescription>
          </CardHeader>
          <CardContent className="h-64 flex items-center justify-center">
            {pieData.length === 0 ? (
              <p className="text-sm text-muted-foreground">No certificates issued yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label={({ name, count }) => `${name}: ${count}`}
                  >
                    {pieData.map((_, idx) => (
                      <Cell key={idx} fill={TYPE_COLORS[idx % TYPE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Verification Activity */}
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2 text-[#112e51]">
            <Activity className="h-4 w-4 text-[#005ea2]" />
            Recent Verification Activity
          </CardTitle>
          <CardDescription>Live log of public and institutional verification lookups</CardDescription>
        </CardHeader>
        <CardContent>
          {verificationLogs.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">
              No verification activity recorded yet. Verify a certificate on the Verify page to see activity here.
            </p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {verificationLogs.slice(0, 12).map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between gap-3 rounded border bg-[#f8fafc] px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {log.outcome === 'VALID' ? (
                      <CheckCircle2 className="h-4 w-4 text-[#00703c] flex-shrink-0" />
                    ) : log.outcome === 'EXPIRED' ? (
                      <Clock className="h-4 w-4 text-amber-600 flex-shrink-0" />
                    ) : (
                      <XCircle className="h-4 w-4 text-[#d4351c] flex-shrink-0" />
                    )}
                    <span className="font-mono font-semibold truncate">{log.certificateNumber}</span>
                    <Badge variant="outline" className="text-[10px]">{log.certType}</Badge>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <Badge
                      className={
                        log.outcome === 'VALID'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                          : log.outcome === 'EXPIRED'
                          ? 'bg-amber-50 text-amber-800 border-amber-300'
                          : 'bg-red-50 text-red-800 border-red-300'
                      }
                    >
                      {log.outcome}
                    </Badge>
                    <span className="text-muted-foreground">
                      {new Date(log.timestamp).toLocaleTimeString('en-IN', {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

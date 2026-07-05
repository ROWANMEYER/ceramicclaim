'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { claims, claimLineItems } from '@/db/schema';
// claimLineItems used for type inference only
import { 
  Search, 
  Filter, 
  Plus, 
  ArrowUpRight,
  ArrowLeft,
  ChevronRight,
  FileText,
  CheckCircle2,
  Clock,
  AlertCircle,
  CreditCard,
  Printer,
  Download
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

type Claim = typeof claims.$inferSelect & {
  lineItems: (typeof claimLineItems.$inferSelect)[];
};

function getStatusInfo(status: string) {
  switch (status) {
    case 'submitted':
      return { color: 'bg-blue-500/10 text-blue-500 border-blue-500/20', icon: FileText };
    case 'under_review':
      return { color: 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20', icon: Clock };
    case 'approved':
      return { color: 'bg-green-500/10 text-green-500 border-green-500/20', icon: CheckCircle2 };
    case 'rejected':
      return { color: 'bg-red-500/10 text-red-500 border-red-500/20', icon: AlertCircle };
    case 'paid':
      return { color: 'bg-purple-500/10 text-purple-500 border-purple-500/20', icon: CreditCard };
    default:
      return { color: 'bg-gray-500/10 text-gray-500 border-gray-500/20', icon: FileText };
  }
}

function formatStatus(status: string) {
  return status.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function ClaimsPage() {
  return (
    <Suspense>
      <ClaimsPageInner />
    </Suspense>
  );
}

function ClaimsPageInner() {
  const searchParams = useSearchParams();
  const [claimsList, setClaimsList] = useState<Claim[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [liabilityFilter, setLiabilityFilter] = useState<string>('');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);

  // Initialise filters from URL on first render
  useEffect(() => {
    setTypeFilter(searchParams.get('type') || '');
    setLiabilityFilter(searchParams.get('liability') || '');
    setDateFrom(searchParams.get('from') || '');
    setDateTo(searchParams.get('to') || '');
    setStatusFilter(searchParams.get('status') || '');
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    async function fetchClaims() {
      setIsLoading(true);
      try {
        const res = await fetch('/api/claims');
        const data = await res.json();
        setClaimsList(data);
      } catch (error) {
        console.error("Failed to fetch claims:", error);
      } finally {
        setIsLoading(false);
      }
    }
    fetchClaims();
  }, []);

  const filteredClaims = claimsList.filter((claim) => {
    const matchesStatus = statusFilter === 'pending'
      ? claim.status === 'submitted' || claim.status === 'under_review'
      : statusFilter
      ? claim.status === statusFilter
      : true;
    const matchesType = typeFilter ? claim.claimType === typeFilter : true;
    const matchesDateFrom = dateFrom ? claim.dateLogged >= dateFrom : true;
    const matchesDateTo = dateTo ? claim.dateLogged <= dateTo : true;
    const matchesSearch = searchQuery 
      ? claim.claimNumber.toLowerCase().includes(searchQuery.toLowerCase()) || 
        claim.shipmentRef?.toLowerCase().includes(searchQuery.toLowerCase())
      : true;
    const matchesLiability = liabilityFilter === 'driver'
      ? claim.lineItems.some(item => (item.driverLiableAmount ?? 0) > 0)
      : liabilityFilter === 'company'
      ? claim.lineItems.some(item => item.inclVat - (item.driverLiableAmount ?? 0) > 0)
      : true;

    return matchesStatus && matchesType && matchesDateFrom && matchesDateTo && matchesSearch && matchesLiability;
  });

  const stats = [
    { label: 'Total Claims', value: claimsList.length, icon: FileText, color: 'text-blue-500', filterValue: '' },
    { label: 'Approved', value: claimsList.filter(c => c.status === 'approved').length, icon: CheckCircle2, color: 'text-green-500', filterValue: 'approved' },
    { label: 'Pending', value: claimsList.filter(c => c.status === 'under_review' || c.status === 'submitted').length, icon: Clock, color: 'text-yellow-500', filterValue: 'pending' },
    { label: 'Paid', value: claimsList.filter(c => c.status === 'paid').length, icon: CreditCard, color: 'text-purple-500', filterValue: 'paid' },
  ];

  // Derive a back-to-report breadcrumb when from/to span exactly a calendar month.
  // Read straight from searchParams (the original URL), not the mutable filter state.
  const reportBreadcrumb = (() => {
    const from = searchParams.get('from');
    const to = searchParams.get('to');
    if (!from || !to) return null;
    const fromDate = new Date(from + 'T00:00:00');
    const toDate = new Date(to + 'T00:00:00');
    // Must be the 1st of a month
    if (fromDate.getDate() !== 1) return null;
    // Must be the last day of that same month/year
    const lastDay = new Date(fromDate.getFullYear(), fromDate.getMonth() + 1, 0).getDate();
    if (toDate.getMonth() !== fromDate.getMonth() || toDate.getFullYear() !== fromDate.getFullYear() || toDate.getDate() !== lastDay) return null;
    const monthParam = `${fromDate.getFullYear()}-${String(fromDate.getMonth() + 1).padStart(2, '0')}`;
    const label = fromDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    return { href: `/reports/monthly?month=${monthParam}`, label };
  })();

  // Build a human-readable filter summary for export headers
  const filterSummaryParts: string[] = [];
  if (statusFilter) filterSummaryParts.push(statusFilter === 'pending' ? 'Pending' : formatStatus(statusFilter));
  if (typeFilter) filterSummaryParts.push(typeFilter.charAt(0).toUpperCase() + typeFilter.slice(1));
  if (liabilityFilter) filterSummaryParts.push(liabilityFilter === 'driver' ? 'Driver-caused' : 'Company-caused');
  if (dateFrom) filterSummaryParts.push(`From ${dateFrom}`);
  if (dateTo) filterSummaryParts.push(`To ${dateTo}`);
  const filterSummary = filterSummaryParts.length ? filterSummaryParts.join(' · ') : 'All claims';

  function handleExportCSV() {
    const headers = ['Claim #', 'Date', 'Shipment Ref', 'Type', 'Status', 'Amount (R)'];
    const escape = (v: string) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = filteredClaims.map((claim) => {
      const total = claim.lineItems.reduce((sum, item) => sum + item.inclVat, 0);
      return [
        escape(claim.claimNumber),
        escape(claim.dateLogged),
        escape(claim.shipmentRef || ''),
        escape(claim.claimType),
        escape(formatStatus(claim.status)),
        total.toFixed(2),
      ].join(',');
    });
    const grandTotal = filteredClaims.reduce(
      (sum, claim) => sum + claim.lineItems.reduce((s, item) => s + item.inclVat, 0), 0
    );
    rows.push(['', '', '', '', 'TOTAL', grandTotal.toFixed(2)].join(','));
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `claims-export-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleExportPDF() {
    const grandTotal = filteredClaims.reduce(
      (sum, claim) => sum + claim.lineItems.reduce((s, item) => s + item.inclVat, 0), 0
    );
    const rows = filteredClaims.map((claim) => {
      const claimTotal = claim.lineItems.reduce((s, item) => s + item.inclVat, 0);
      return `
        <tr>
          <td>${claim.claimNumber}</td>
          <td>${claim.dateLogged}</td>
          <td>${claim.shipmentRef || '—'}</td>
          <td style="text-transform:capitalize">${claim.claimType}</td>
          <td>${formatStatus(claim.status)}</td>
          <td style="text-align:right">R ${claimTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
        </tr>`;
    }).join('');
    const printWindow = window.open('', '_blank', 'width=900,height=700');
    if (!printWindow) return;
    printWindow.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Claims Export</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: system-ui, sans-serif; font-size: 13px; color: #111; padding: 32px; }
    h1 { font-size: 20px; font-weight: 700; margin-bottom: 4px; }
    .subtitle { font-size: 12px; color: #666; margin-bottom: 24px; }
    table { width: 100%; border-collapse: collapse; }
    th { text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em;
         color: #666; border-bottom: 2px solid #e5e7eb; padding: 8px 10px; }
    td { padding: 9px 10px; border-bottom: 1px solid #f0f0f0; vertical-align: top; }
    tr:last-child td { border-bottom: none; }
    .total-row td { font-weight: 700; border-top: 2px solid #e5e7eb; padding-top: 12px; }
    @media print { body { padding: 16px; } }
  </style>
</head>
<body>
  <h1>Claims Overview</h1>
  <p class="subtitle">${filterSummary} &nbsp;·&nbsp; Exported ${new Date().toLocaleDateString()}</p>
  <table>
    <thead>
      <tr>
        <th>Claim #</th><th>Date</th><th>Shipment Ref</th>
        <th>Type</th><th>Status</th><th style="text-align:right">Amount</th>
      </tr>
    </thead>
    <tbody>
      ${rows}
      <tr class="total-row">
        <td colspan="5">Total (${filteredClaims.length} claim${filteredClaims.length !== 1 ? 's' : ''})</td>
        <td style="text-align:right">R ${grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
      </tr>
    </tbody>
  </table>
</body>
</html>`);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => { printWindow.print(); }, 300);
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="flex justify-between items-end">
        <div>
          {reportBreadcrumb && (
            <Link
              href={reportBreadcrumb.href}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors mb-3"
            >
              <ArrowLeft size={13} />
              Back to {reportBreadcrumb.label} report
            </Link>
          )}
          <h1 className="text-3xl font-bold tracking-tight mb-2">Claims Overview</h1>
          <p className="text-muted-foreground">Manage and track your ceramic tile claims efficiently.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-4 py-2.5 bg-secondary text-foreground font-semibold rounded-xl hover:bg-secondary/80 transition-all text-sm"
          >
            <Download size={16} />
            CSV
          </button>
          <button
            onClick={handleExportPDF}
            className="flex items-center gap-2 px-4 py-2.5 bg-secondary text-foreground font-semibold rounded-xl hover:bg-secondary/80 transition-all text-sm"
          >
            <Printer size={16} />
            PDF
          </button>
          <Link 
            href="/claims/new" 
            className="bg-primary text-primary-foreground px-5 py-2.5 rounded-xl font-semibold flex items-center gap-2 shadow-lg shadow-primary/20 hover:shadow-primary/40 transition-all hover:-translate-y-0.5 active:translate-y-0"
          >
            <Plus size={20} />
            New Claim
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => {
          const isActive = statusFilter === stat.filterValue;
          return (
            <motion.button
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{
                opacity: 1,
                y: 0,
                scale: isActive ? 1.02 : 1,
                boxShadow: isActive
                  ? '0 0 0 1.5px hsl(var(--primary) / 0.35), 0 4px 16px hsl(var(--primary) / 0.12)'
                  : '0 1px 3px hsl(0 0% 0% / 0.06)',
              }}
              whileHover={{ scale: isActive ? 1.02 : 1.015 }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 320, damping: 24, delay: i * 0.07 }}
              onClick={() => setStatusFilter(isActive ? '' : stat.filterValue)}
              className={cn(
                "p-6 rounded-2xl bg-card border text-left w-full group cursor-pointer",
                isActive ? "border-primary/30 bg-primary/5" : "border-border/50"
              )}
            >
              <div className="flex justify-between items-start mb-4">
                <motion.div
                  animate={{ scale: isActive ? 1.1 : 1 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 20 }}
                  className={cn("p-2.5 rounded-xl bg-background border border-border", stat.color)}
                >
                  <stat.icon size={20} />
                </motion.div>
                <motion.div
                  animate={{ x: isActive ? 2 : 0, opacity: isActive ? 1 : 0.35 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                >
                  <ChevronRight size={15} className={cn("mt-1", isActive ? "text-primary" : "text-muted-foreground")} />
                </motion.div>
              </div>
              <p className="text-sm font-medium text-muted-foreground">{stat.label}</p>
              <motion.p
                animate={{ color: isActive ? 'hsl(var(--primary))' : 'hsl(var(--foreground))' }}
                transition={{ duration: 0.2 }}
                className="text-2xl font-bold mt-1"
              >
                {stat.value}
              </motion.p>
            </motion.button>
          );
        })}
      </div>

      {/* Filters & Search */}
      <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm space-y-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
            <input
              type="text"
              placeholder="Search by Claim # or Shipment Ref..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary/20 transition-all outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-3">
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="pl-10 pr-8 py-2.5 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary/20 transition-all outline-none appearance-none font-medium text-sm"
              >
                <option value="">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="submitted">Submitted</option>
                <option value="under_review">Under Review</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="paid">Paid</option>
              </select>
            </div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-2.5 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary/20 transition-all outline-none appearance-none font-medium text-sm"
            >
              <option value="">All Types</option>
              <option value="damage">Damage</option>
              <option value="shortage">Shortage</option>
              <option value="both">Both</option>
            </select>
            <select
              value={liabilityFilter}
              onChange={(e) => setLiabilityFilter(e.target.value)}
              className="px-3 py-2.5 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary/20 transition-all outline-none appearance-none font-medium text-sm"
            >
              <option value="">All Liability</option>
              <option value="driver">Driver-caused</option>
              <option value="company">Company-caused</option>
            </select>
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="px-3 py-2.5 bg-background border border-border rounded-xl text-sm outline-none"
              />
              <span className="text-muted-foreground">to</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="px-3 py-2.5 bg-background border border-border rounded-xl text-sm outline-none"
              />
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-hidden rounded-xl border border-border bg-background">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-secondary/50 border-b border-border">
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Claim Details</th>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Shipment Ref</th>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Type</th>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Status</th>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground text-right">Amount</th>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              <AnimatePresence mode="popLayout">
                {filteredClaims.map((claim) => {
                  const total = claim.lineItems.reduce((sum, item) => sum + item.inclVat, 0);
                  const status = getStatusInfo(claim.status);
                  const StatusIcon = status.icon;

                  return (
                    <motion.tr 
                      layout
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      key={claim.id} 
                      className="group hover:bg-secondary/30 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="font-semibold text-sm">{claim.claimNumber}</span>
                          <span className="text-xs text-muted-foreground">{new Date(claim.dateLogged).toLocaleDateString()}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm font-medium">{claim.shipmentRef || 'N/A'}</td>
                      <td className="px-6 py-4 text-sm text-muted-foreground">{claim.claimType}</td>
                      <td className="px-6 py-4">
                        <span className={cn(
                          "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border uppercase tracking-wider",
                          status.color
                        )}>
                          <StatusIcon size={12} />
                          {formatStatus(claim.status)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="font-bold text-sm">R {total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                      </td>
                      <td className="px-6 py-4">
                        <Link 
                          href={`/claims/${claim.id}`} 
                          className="p-2 rounded-lg hover:bg-secondary transition-colors inline-block text-muted-foreground hover:text-foreground"
                        >
                          <ArrowUpRight size={18} />
                        </Link>
                      </td>
                    </motion.tr>
                  );
                })}
              </AnimatePresence>
            </tbody>
          </table>
          {filteredClaims.length === 0 && !isLoading && (
            <div className="p-12 text-center">
              <div className="inline-flex p-4 rounded-2xl bg-secondary mb-4">
                <Search size={32} className="text-muted-foreground" />
              </div>
              <h3 className="text-lg font-bold">No claims found</h3>
              <p className="text-muted-foreground">Try adjusting your filters or search query.</p>
            </div>
          )}
          {isLoading && (
             <div className="p-12 text-center">
                <div className="animate-spin inline-block w-8 h-8 border-4 border-primary border-t-transparent rounded-full mb-4"></div>
                <p className="text-muted-foreground font-medium">Loading claims...</p>
             </div>
          )}
        </div>
      </div>
    </div>
  );
}

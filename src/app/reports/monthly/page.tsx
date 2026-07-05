'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { 
  Printer, 
  Calendar, 
  TrendingUp, 
  Activity, 
  AlertTriangle, 
  Box,
  ChevronRight,
  Download
} from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface ReportData {
  totalClaims: number;
  totalValue: number;
  damageCount: number;
  shortageCount: number;
  driverLiableTotal: number;
  companyLiableTotal: number;
  statusBreakdown: Record<string, number>;
  outstandingClaims: any[];
}

export default function MonthlyReportPage() {
  const today = new Date();
  const defaultMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  const [month, setMonth] = useState(defaultMonth);
  const [report, setReport] = useState<ReportData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchReport() {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/reports/monthly?month=${month}`);
        const data = await res.json();
        setReport(data);
      } catch (error) {
        console.error("Failed to fetch report:", error);
      } finally {
        setIsLoading(false);
      }
    }
    fetchReport();
  }, [month]);

  function formatStatus(status: string) {
    return status.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  }

  function handlePrint() {
    window.print();
  }

  // Compute month start/end for drill-down links
  const [yearStr, monthStr] = month.split('-');
  const monthStart = `${month}-01`;
  const lastDay = new Date(parseInt(yearStr), parseInt(monthStr), 0).getDate();
  const monthEnd = `${month}-${String(lastDay).padStart(2, '0')}`;
  const baseParams = `from=${monthStart}&to=${monthEnd}`;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">Monthly Performance</h1>
          <div className="flex items-center gap-2 text-muted-foreground">
            <Calendar size={16} />
            <span className="text-sm font-medium">Reporting for {new Date(month + '-01').toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
          </div>
        </div>
        <div className="flex gap-3 no-print">
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="px-4 py-2 bg-card border border-border rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-primary/20 transition-all"
          />
          <button
            onClick={handlePrint}
            className="bg-primary text-primary-foreground px-5 py-2 rounded-xl font-semibold flex items-center gap-2 shadow-lg shadow-primary/20 hover:shadow-primary/40 transition-all active:scale-95"
          >
            <Printer size={18} />
            Export / Print
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="h-64 flex items-center justify-center">
          <div className="animate-spin w-10 h-10 border-4 border-primary border-t-transparent rounded-full"></div>
        </div>
      ) : report ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
             <ReportCard label="Total Claims" value={report.totalClaims} icon={Activity} color="text-blue-500" href={`/claims?${baseParams}`} />
             <ReportCard label="Total Value" value={`R${report.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}`} icon={TrendingUp} color="text-green-500" href={`/claims?${baseParams}`} />
             <ReportCard label="Damage Claims" value={report.damageCount} icon={AlertTriangle} color="text-orange-500" href={`/claims?${baseParams}&type=damage`} />
             <ReportCard label="Shortage Claims" value={report.shortageCount} icon={Box} color="text-purple-500" href={`/claims?${baseParams}&type=shortage`} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
             <ReportCard label="Driver-caused" value={`R${report.driverLiableTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}`} icon={AlertTriangle} color="text-red-500" href={`/claims?${baseParams}&liability=driver`} />
             <ReportCard label="Company-caused" value={`R${report.companyLiableTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}`} icon={TrendingUp} color="text-slate-500" href={`/claims?${baseParams}&liability=company`} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 bg-card border border-border/50 rounded-2xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold">Outstanding Claims</h2>
                <span className="text-xs font-semibold text-muted-foreground bg-secondary px-2 py-1 rounded-md uppercase tracking-wider">Requires Action</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Claim #</th>
                      <th className="py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Date</th>
                      <th className="py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground text-center">Days Open</th>
                      <th className="py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground text-right">Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {report.outstandingClaims.map((claim) => (
                      <tr key={claim.id} className="hover:bg-secondary/20 transition-colors">
                        <td className="py-4 text-sm font-semibold">{claim.claimNumber}</td>
                        <td className="py-4 text-sm text-muted-foreground">{claim.dateLogged}</td>
                        <td className="py-4 text-sm text-center">
                          <span className={cn(
                            "px-2 py-0.5 rounded-md text-[11px] font-bold",
                            claim.daysOpen > 30 ? "bg-red-500/10 text-red-500" : "bg-yellow-500/10 text-yellow-500"
                          )}>
                            {claim.daysOpen} days
                          </span>
                        </td>
                        <td className="py-4 text-sm font-bold text-right">R{claim.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      </tr>
                    ))}
                    {report.outstandingClaims.length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-12 text-center text-muted-foreground">No outstanding claims for this period.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm">
              <h2 className="text-xl font-bold mb-6">Status Breakdown</h2>
              <div className="space-y-4">
                {Object.entries(report.statusBreakdown).map(([status, count], i) => {
                  const percentage = (count / report.totalClaims) * 100 || 0;
                  return (
                    <div key={status}>
                      <div className="flex justify-between items-center mb-1.5">
                        <span className="text-sm font-medium text-muted-foreground">{formatStatus(status)}</span>
                        <span className="text-sm font-bold">{count}</span>
                      </div>
                      <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${percentage}%` }}
                          transition={{ delay: i * 0.1, duration: 1 }}
                          className="h-full bg-primary"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-8 p-4 rounded-xl bg-primary/5 border border-primary/10">
                <p className="text-xs text-primary font-medium">Pro Tip: Focus on resolving claims that have been open for more than 15 days to maintain high throughput.</p>
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="p-12 text-center bg-card border border-dashed border-border rounded-2xl">
          <p className="text-muted-foreground">No data available for this month.</p>
        </div>
      )}

      <style jsx global>{`
        @media print {
          .no-print {
            display: none !important;
          }
          aside {
            display: none !important;
          }
          header {
            display: none !important;
          }
          main {
            padding: 0 !important;
          }
          .animate-in {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
}

function ReportCard({ label, value, icon: Icon, color, href }: any) {
  return (
    <Link
      href={href}
      className="bg-card border border-border/50 p-6 rounded-2xl shadow-sm hover:shadow-md hover:border-border transition-all group block"
    >
      <div className="flex justify-between items-start mb-4">
        <div className={cn("p-3 rounded-xl bg-background border border-border inline-block transition-transform group-hover:scale-110", color)}>
          <Icon size={24} />
        </div>
        <ChevronRight size={16} className="text-muted-foreground/40 group-hover:text-muted-foreground group-hover:translate-x-0.5 transition-all mt-1" />
      </div>
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
      <p className="text-3xl font-bold mt-1 tracking-tight">{value}</p>
    </Link>
  );
}

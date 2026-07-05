'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { 
  BarChart3, 
  FileText, 
  PlusCircle, 
  LayoutDashboard,
  Settings,
  ShieldCheck,
  ChevronRight
} from 'lucide-react';
import { motion } from 'framer-motion';

const menuItems = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'All Claims', href: '/claims', icon: FileText },
  { name: 'New Claim', href: '/claims/new', icon: PlusCircle },
  { name: 'Reports', href: '/reports/monthly', icon: BarChart3 },
];

export function Sidebar() {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <aside className="w-64 h-screen bg-card border-r border-border sticky top-0 flex flex-col transition-all duration-300">
      <div className="p-6 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-white shadow-lg shadow-primary/30">
          <ShieldCheck size={24} />
        </div>
        <span className="text-xl font-bold tracking-tight text-gradient">ClaimTrack</span>
      </div>

      <nav className="flex-1 px-4 space-y-2 mt-4">
        {menuItems.map((item) => {
          const isActive = mounted && (
            item.href === '/'
              ? pathname === '/'
              : pathname === item.href || pathname.startsWith(item.href + '/')
          );
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "group flex items-center justify-between px-3 py-2.5 rounded-lg transition-all duration-200",
                isActive 
                  ? "bg-primary text-primary-foreground shadow-md" 
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              )}
            >
              <div className="flex items-center gap-3">
                <item.icon size={20} className={cn(
                  "transition-transform duration-200",
                  isActive ? "scale-110" : "group-hover:scale-110"
                )} />
                <span className="font-medium text-sm">{item.name}</span>
              </div>
              {isActive && (
                <motion.div
                  layoutId="active-nav"
                  className="w-1 h-5 bg-primary-foreground/30 rounded-full"
                />
              )}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 mt-auto">
        <div className="p-4 rounded-xl bg-secondary/50 border border-border">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Need Help?</p>
          <p className="text-xs text-muted-foreground mb-3">Check our documentation or contact support.</p>
          <button className="w-full py-2 px-4 bg-background border border-border rounded-lg text-xs font-medium hover:bg-secondary transition-colors">
            Support Center
          </button>
        </div>
      </div>
    </aside>
  );
}

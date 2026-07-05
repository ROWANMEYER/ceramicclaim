'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import ImageUploader from '@/components/ImageUploader';
import { 
  ArrowLeft, 
  Save, 
  Trash2, 
  Plus, 
  Info, 
  Package, 
  Truck, 
  User,
  Hash,
  AlertCircle,
  FileCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

interface LineItem {
  stockCode: string;
  description: string;
  pallet: number;
  quantity: number;
  unitType: 'M2' | 'PC';
  ppUnit: number;
  disc: number;
  amount: number;
  vat: number;
  inclVat: number;
  driverLiableAmount: number;
}

interface ImageData {
  imageData: string;
  fileName: string;
  createdAt: string;
}

export default function NewClaimPage() {
  const router = useRouter();
  const today = new Date().toISOString().split('T')[0];
  const [dateLogged, setDateLogged] = useState(today);
  const [shipmentRef, setShipmentRef] = useState('');
  const [driver, setDriver] = useState('');
  const [vehicle, setVehicle] = useState('');
  const [claimType, setClaimType] = useState<'damage' | 'shortage' | 'both'>('damage');
  const [status, setStatus] = useState<'submitted' | 'under_review' | 'approved' | 'rejected' | 'paid'>('submitted');
  const [notes, setNotes] = useState('');
  const [lineItems, setLineItems] = useState<LineItem[]>([
    {
      stockCode: '',
      description: '',
      pallet: 0,
      quantity: 0,
      unitType: 'M2',
      ppUnit: 0,
      disc: 0,
      amount: 0,
      vat: 0,
      inclVat: 0,
      driverLiableAmount: 0,
    },
  ]);
  const [images, setImages] = useState<ImageData[]>([]);

  function calculateLineItem(item: LineItem): LineItem {
    const amount = item.quantity * item.ppUnit * (1 - (item.disc / 100));
    const vat = amount * 0.15;
    const inclVat = amount + vat;
    // clamp driverLiableAmount so it never exceeds the new inclVat
    const driverLiableAmount = Math.min(item.driverLiableAmount, inclVat);
    return { ...item, amount, vat, inclVat, driverLiableAmount };
  }

  function updateLineItem(index: number, updates: Partial<LineItem>) {
    setLineItems((prev) => {
      const newItems = [...prev];
      newItems[index] = calculateLineItem({ ...newItems[index], ...updates });
      return newItems;
    });
  }

  function addLineItem() {
    setLineItems((prev) => [
      ...prev,
      {
        stockCode: '',
        description: '',
        pallet: 0,
        quantity: 0,
        unitType: 'M2',
        ppUnit: 0,
        disc: 0,
        amount: 0,
        vat: 0,
        inclVat: 0,
        driverLiableAmount: 0,
      },
    ]);
  }

  function removeLineItem(index: number) {
    if (lineItems.length > 1) {
      setLineItems((prev) => prev.filter((_, i) => i !== index));
    }
  }

  const totalInclVat = lineItems.reduce((sum, item) => sum + item.inclVat, 0);
  const totalDriverLiable = lineItems.reduce((sum, item) => sum + item.driverLiableAmount, 0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch('/api/claims', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dateLogged,
          shipmentRef,
          driver,
          vehicle,
          claimType,
          status,
          notes,
          lineItems,
          images,
        }),
      });
      if (res.ok) {
        router.push('/claims');
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to create claim. Please try again.');
      }
    } catch (error) {
      alert('Network error. Please check your connection and try again.');
    }
  }

  return (
    <div className="max-w-6xl mx-auto pb-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex items-center gap-4 mb-8">
        <button 
          onClick={() => router.push('/claims')}
          className="p-2 rounded-xl bg-card border border-border hover:bg-secondary transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Create New Claim</h1>
          <p className="text-muted-foreground text-sm">Fill in the details below to log a new ceramic tile claim.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Basic Information */}
        <section className="bg-card border border-border/50 rounded-2xl p-8 shadow-sm space-y-6">
          <div className="flex items-center gap-2 text-primary font-bold uppercase tracking-widest text-xs">
            <Info size={14} />
            <span>General Information</span>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <FormInput label="Date Logged" icon={CalendarIcon}>
              <input
                type="date"
                value={dateLogged}
                onChange={(e) => setDateLogged(e.target.value)}
                className="form-input-premium"
              />
            </FormInput>
            <FormInput label="Shipment Reference" icon={Hash}>
              <input
                type="text"
                value={shipmentRef}
                onChange={(e) => setShipmentRef(e.target.value)}
                placeholder="e.g. S-10293"
                className="form-input-premium"
                required
              />
            </FormInput>
            <FormInput label="Claim Type" icon={AlertCircle}>
              <select
                value={claimType}
                onChange={(e) => setClaimType(e.target.value as any)}
                className="form-input-premium"
              >
                <option value="damage">Damage</option>
                <option value="shortage">Shortage</option>
                <option value="both">Both</option>
              </select>
            </FormInput>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <FormInput label="Driver Name" icon={User}>
              <input
                type="text"
                value={driver}
                onChange={(e) => setDriver(e.target.value)}
                placeholder="Full Name"
                className="form-input-premium"
                required
              />
            </FormInput>
            <FormInput label="Vehicle Registration" icon={Truck}>
              <input
                type="text"
                value={vehicle}
                onChange={(e) => setVehicle(e.target.value)}
                placeholder="ABC 123 GP"
                className="form-input-premium"
                required
              />
            </FormInput>
            <FormInput label="Processing Status" icon={FileCheck}>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="form-input-premium"
              >
                <option value="submitted">Submitted</option>
                <option value="under_review">Under Review</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="paid">Paid</option>
              </select>
            </FormInput>
          </div>

          <FormInput label="Additional Notes" icon={FileTextIcon} fullWidth>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Provide any additional context or details about the claim..."
              className="form-input-premium min-h-[100px] resize-none"
              rows={3}
            />
          </FormInput>
        </section>

        {/* Line Items */}
        <section className="bg-card border border-border/50 rounded-2xl p-8 shadow-sm">
          <div className="flex justify-between items-center mb-8">
            <div className="flex items-center gap-2 text-primary font-bold uppercase tracking-widest text-xs">
              <Package size={14} />
              <span>Line Items & Inventory</span>
            </div>
            <button
              type="button"
              onClick={addLineItem}
              className="bg-secondary text-primary px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 hover:bg-primary hover:text-primary-foreground transition-all active:scale-95 shadow-sm"
            >
              <Plus size={16} />
              Add Item
            </button>
          </div>

          <div className="overflow-x-auto -mx-8 px-8">
            <table className="w-full text-left border-collapse min-w-[1000px]">
              <thead>
                <tr className="border-b border-border/50">
                  <th className="pb-4 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Stock Code</th>
                  <th className="pb-4 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Description</th>
                  <th className="pb-4 text-[11px] font-bold uppercase tracking-wider text-muted-foreground text-center">Pallet</th>
                  <th className="pb-4 text-[11px] font-bold uppercase tracking-wider text-muted-foreground w-24">Qty</th>
                  <th className="pb-4 text-[11px] font-bold uppercase tracking-wider text-muted-foreground w-20">Unit</th>
                  <th className="pb-4 text-[11px] font-bold uppercase tracking-wider text-muted-foreground w-28 text-right">Price</th>
                  <th className="pb-4 text-[11px] font-bold uppercase tracking-wider text-muted-foreground w-20 text-center">Disc%</th>
                  <th className="pb-4 text-[11px] font-bold uppercase tracking-wider text-muted-foreground text-right w-32">Total (Incl)</th>
                  <th className="pb-4 text-[11px] font-bold uppercase tracking-wider text-muted-foreground w-40">Driver Liable (R)</th>
                  <th className="pb-4 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30">
                <AnimatePresence>
                  {lineItems.map((item, index) => (
                    <motion.tr 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      key={index} 
                      className="group"
                    >
                      <td className="py-4 pr-4">
                        <input
                          type="text"
                          value={item.stockCode}
                          onChange={(e) => updateLineItem(index, { stockCode: e.target.value })}
                          className="w-full bg-transparent border-none focus:ring-0 text-sm font-semibold p-0 placeholder:text-muted-foreground/30"
                          placeholder="CODE-XYZ"
                        />
                      </td>
                      <td className="py-4 pr-4">
                        <input
                          type="text"
                          value={item.description}
                          onChange={(e) => updateLineItem(index, { description: e.target.value })}
                          className="w-full bg-transparent border-none focus:ring-0 text-sm p-0 placeholder:text-muted-foreground/30"
                          placeholder="Tile description..."
                        />
                      </td>
                      <td className="py-4 text-center">
                        <input
                          type="checkbox"
                          checked={item.pallet === 1}
                          onChange={(e) => updateLineItem(index, { pallet: e.target.checked ? 1 : 0 })}
                          className="rounded border-border text-primary focus:ring-primary/20 w-4 h-4 transition-colors"
                        />
                      </td>
                      <td className="py-4 pr-4">
                        <input
                          type="number"
                          step="any"
                          value={item.quantity}
                          onChange={(e) => updateLineItem(index, { quantity: parseFloat(e.target.value) || 0 })}
                          className="w-full bg-secondary/30 rounded-lg border-none focus:ring-2 focus:ring-primary/20 text-sm font-bold px-2 py-1"
                        />
                      </td>
                      <td className="py-4 pr-4">
                        <select
                          value={item.unitType}
                          onChange={(e) => updateLineItem(index, { unitType: e.target.value as 'M2' | 'PC' })}
                          className="w-full bg-transparent border-none focus:ring-0 text-sm font-medium p-0"
                        >
                          <option value="M2">M2</option>
                          <option value="PC">PC</option>
                        </select>
                      </td>
                      <td className="py-4 pr-4">
                        <div className="flex items-center gap-1 bg-secondary/30 rounded-lg px-2 py-1 transition-all focus-within:ring-2 focus-within:ring-primary/20">
                          <span className="text-[10px] font-bold text-muted-foreground">R</span>
                          <input
                            type="number"
                            step="any"
                            value={item.ppUnit}
                            onChange={(e) => updateLineItem(index, { ppUnit: parseFloat(e.target.value) || 0 })}
                            className="w-full bg-transparent border-none focus:ring-0 text-sm font-bold p-0 text-right"
                          />
                        </div>
                      </td>
                      <td className="py-4 pr-4">
                         <input
                            type="number"
                            step="any"
                            value={item.disc}
                            onChange={(e) => updateLineItem(index, { disc: parseFloat(e.target.value) || 0 })}
                            className="w-full bg-transparent border-none focus:ring-0 text-sm font-medium p-0 text-center"
                          />
                      </td>
                      <td className="py-4 text-right">
                        <span className="font-bold text-sm">R{item.inclVat.toFixed(2)}</span>
                      </td>
                      <td className="py-4 pr-4">
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-1 bg-orange-500/10 rounded-lg px-2 py-1 focus-within:ring-2 focus-within:ring-orange-400/30 transition-all">
                            <span className="text-[10px] font-bold text-orange-400">R</span>
                            <input
                              type="number"
                              step="any"
                              min={0}
                              max={item.inclVat}
                              value={item.driverLiableAmount}
                              onChange={(e) => {
                                const val = Math.min(parseFloat(e.target.value) || 0, item.inclVat);
                                updateLineItem(index, { driverLiableAmount: val });
                              }}
                              className="w-full bg-transparent border-none focus:ring-0 text-sm font-bold p-0 text-right text-orange-500"
                            />
                          </div>
                          <span className="text-[10px] text-muted-foreground text-right">
                            Co: R{(item.inclVat - item.driverLiableAmount).toFixed(2)}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 text-right">
                        {lineItems.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeLineItem(index)}
                            className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
          
          <div className="mt-8 flex justify-end">
            <div className="p-6 rounded-2xl bg-secondary/50 border border-border w-full md:w-80">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm text-muted-foreground">Subtotal</span>
                <span className="text-sm font-medium">R{(totalInclVat / 1.15).toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center mb-4 pb-4 border-b border-border/50">
                <span className="text-sm text-muted-foreground">VAT (15%)</span>
                <span className="text-sm font-medium">R{(totalInclVat - (totalInclVat / 1.15)).toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-base font-bold">Total (Incl VAT)</span>
                <span className="text-xl font-black text-primary">R{totalInclVat.toFixed(2)}</span>
              </div>
              <div className="mt-4 pt-4 border-t border-border/50 space-y-1.5">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-orange-500 font-semibold">Driver liability</span>
                  <span className="font-bold text-orange-500">R{totalDriverLiable.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-muted-foreground font-semibold">Company liability</span>
                  <span className="font-bold">R{(totalInclVat - totalDriverLiable).toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Images */}
        <section className="bg-card border border-border/50 rounded-2xl p-8 shadow-sm space-y-6">
          <div className="flex items-center gap-2 text-primary font-bold uppercase tracking-widest text-xs">
            <Package size={14} />
            <span>Supporting Photos</span>
          </div>
          <ImageUploader images={images} onChange={setImages} />
        </section>

        {/* Actions */}
        <div className="flex justify-end gap-4 pb-12">
          <button
            type="button"
            onClick={() => router.push('/claims')}
            className="px-8 py-3 bg-secondary text-foreground font-bold rounded-xl hover:bg-secondary/80 transition-all"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-10 py-3 bg-primary text-primary-foreground font-black rounded-xl shadow-xl shadow-primary/30 hover:shadow-primary/50 hover:-translate-y-1 transition-all active:translate-y-0 flex items-center gap-2"
          >
            <Save size={20} />
            Finalize Claim
          </button>
        </div>
      </form>

      <style jsx global>{`
        .form-input-premium {
          @apply w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary/20 transition-all outline-none font-medium text-sm;
        }
        select.form-input-premium {
          @apply appearance-none;
        }
      `}</style>
    </div>
  );
}

function FormInput({ label, icon: Icon, children, fullWidth }: any) {
  return (
    <div className={cn(fullWidth ? "w-full" : "")}>
      <label className="flex items-center gap-2 text-xs font-bold text-muted-foreground mb-2 uppercase tracking-wider">
        <Icon size={12} className="text-primary/50" />
        {label}
      </label>
      {children}
    </div>
  )
}

function CalendarIcon(props: any) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={props.size || 12} height={props.size || 12} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={props.className}>
      <path d="M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z" />
    </svg>
  );
}

function FileTextIcon(props: any) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={props.size || 12} height={props.size || 12} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={props.className}>
      <path d="M14.5 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V7.5L14.5 2zM14 2v6h6M16 13H8M16 17H8M10 9H8" />
    </svg>
  );
}

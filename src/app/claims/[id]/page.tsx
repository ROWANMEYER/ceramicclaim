'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { claims, claimLineItems, claimImages } from '@/db/schema';
import ImageUploader from '@/components/ImageUploader';
import { 
  ArrowLeft, 
  Edit3, 
  Save, 
  X, 
  Trash2, 
  Plus, 
  ChevronLeft,
  FileText,
  Truck,
  User,
  Calendar,
  AlertCircle,
  Package,
  CreditCard,
  History,
  ExternalLink,
  Download
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

type Claim = typeof claims.$inferSelect & {
  lineItems: (typeof claimLineItems.$inferSelect)[];
  images: (typeof claimImages.$inferSelect)[];
};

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

function getStatusInfo(status: string) {
  switch (status) {
    case 'submitted':
      return { color: 'bg-blue-500/10 text-blue-500 border-blue-500/20', icon: FileText };
    case 'under_review':
      return { color: 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20', icon: History };
    case 'approved':
      return { color: 'bg-green-500/10 text-green-500 border-green-500/20', icon: FileText };
    case 'rejected':
      return { color: 'bg-red-500/10 text-red-500 border-red-500/20', icon: AlertCircle };
    case 'paid':
      return { color: 'bg-purple-500/10 text-purple-500 border-purple-500/20', icon: CreditCard };
    default:
      return { color: 'bg-gray-500/10 text-gray-500 border-gray-500/20', icon: FileText };
  }
}

export default function ClaimDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [claim, setClaim] = useState<Claim | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);

  const [dateLogged, setDateLogged] = useState('');
  const [shipmentRef, setShipmentRef] = useState('');
  const [driver, setDriver] = useState('');
  const [vehicle, setVehicle] = useState('');
  const [claimType, setClaimType] = useState<'damage' | 'shortage' | 'both'>('damage');
  const [status, setStatus] = useState<'submitted' | 'under_review' | 'approved' | 'rejected' | 'paid'>('submitted');
  const [notes, setNotes] = useState('');
  const [lineItems, setLineItems] = useState<LineItem[]>([]);
  const [images, setImages] = useState<ImageData[]>([]);

  useEffect(() => {
    async function fetchClaim() {
      try {
        const res = await fetch(`/api/claims/${params.id}`);
        if (res.ok) {
          const data = await res.json();
          setClaim(data);
          setDateLogged(data.dateLogged);
          setShipmentRef(data.shipmentRef);
          setDriver(data.driver);
          setVehicle(data.vehicle);
          setClaimType(data.claimType);
          setStatus(data.status);
          setNotes(data.notes || '');
          setLineItems(
            data.lineItems.map((item: any) => ({
              stockCode: item.stockCode,
              description: item.description,
              pallet: item.pallet,
              quantity: item.quantity,
              unitType: item.unitType,
              ppUnit: item.ppUnit,
              disc: item.disc,
              amount: item.amount,
              vat: item.vat,
              inclVat: item.inclVat,
              driverLiableAmount: item.driverLiableAmount ?? 0,
            }))
          );
          setImages(
            data.images.map((image: any) => ({
              imageData: image.imageData,
              fileName: image.fileName,
              createdAt: image.createdAt,
            }))
          );
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    fetchClaim();
  }, [params.id]);

  function calculateLineItem(item: LineItem): LineItem {
    const amount = item.quantity * item.ppUnit * (1 - (item.disc / 100));
    const vat = amount * 0.15;
    const inclVat = amount + vat;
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

  async function handleSave() {
    const res = await fetch(`/api/claims/${params.id}`, {
      method: 'PUT',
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
      const updated = await res.json();
      setClaim(updated);
      setIsEditing(false);
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <div className="animate-spin w-12 h-12 border-4 border-primary border-t-transparent rounded-full mb-4"></div>
        <p className="text-muted-foreground font-medium">Loading claim folder...</p>
      </div>
    );
  }
  
  if (!claim) {
    return (
      <div className="container mx-auto p-12 text-center bg-card rounded-2xl border-2 border-dashed border-border">
         <AlertCircle size={48} className="mx-auto text-muted-foreground mb-4" />
         <h2 className="text-2xl font-bold">Claim not found</h2>
         <p className="text-muted-foreground mb-6">The claim you are looking for does not exist or has been removed.</p>
         <button onClick={() => router.push('/claims')} className="bg-primary text-primary-foreground px-6 py-2 rounded-xl">Back to index</button>
      </div>
    );
  }

  const totalInclVat = lineItems.reduce((sum, item) => sum + item.inclVat, 0);
  const totalDriverLiable = lineItems.reduce((sum, item) => sum + item.driverLiableAmount, 0);
  const statusInfo = getStatusInfo(claim.status);

  return (
    <div className="max-w-6xl mx-auto pb-20 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => router.push('/claims')}
            className="p-2.5 rounded-xl bg-card border border-border hover:bg-secondary transition-colors"
          >
            <ChevronLeft size={20} />
          </button>
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-3xl font-black tracking-tight">{claim.claimNumber}</h1>
              <span className={cn(
                "px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-widest border",
                statusInfo.color
              )}>
                {claim.status.replace('_', ' ')}
              </span>
            </div>
            <p className="text-muted-foreground text-sm flex items-center gap-1.5">
              <History size={14} />
              Last updated {new Date(claim.updatedAt).toLocaleDateString()}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {!isEditing ? (
            <>
              <button className="flex items-center gap-2 px-5 py-2.5 bg-secondary font-bold rounded-xl hover:bg-secondary/80 transition-all text-sm">
                <Download size={18} />
                Export PDF
              </button>
              <button 
                onClick={() => setIsEditing(true)}
                className="flex items-center gap-2 px-6 py-2.5 bg-primary text-primary-foreground font-black rounded-xl shadow-lg shadow-primary/20 hover:shadow-primary/40 hover:-translate-y-0.5 transition-all active:translate-y-0 text-sm"
              >
                <Edit3 size={18} />
                Modify Claim
              </button>
            </>
          ) : (
            <>
               <button 
                onClick={() => setIsEditing(false)}
                className="px-6 py-2.5 bg-secondary font-bold rounded-xl hover:bg-secondary/80 transition-all text-sm"
              >
                Cancel Changes
              </button>
              <button 
                onClick={handleSave}
                className="flex items-center gap-2 px-8 py-2.5 bg-green-600 text-white font-black rounded-xl shadow-lg shadow-green-600/20 hover:shadow-green-600/40 hover:-translate-y-0.5 transition-all active:translate-y-0 text-sm"
              >
                <Save size={18} />
                Submit Updates
              </button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-8">
          {/* Information Section */}
          <section className="bg-card glass border border-border/50 rounded-3xl p-8 shadow-xl space-y-8">
            <div className="flex items-center gap-2 text-primary font-black uppercase tracking-widest text-[10px]">
              <FileText size={14} />
              <span>Diagnostic Details</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">
              <DetailItem label="Shipment Reference" icon={Package} isEditing={isEditing} value={shipmentRef}>
                <input 
                  type="text" 
                  value={shipmentRef} 
                  onChange={e => setShipmentRef(e.target.value)} 
                  className="form-input-minimal font-bold"
                />
              </DetailItem>
              <DetailItem label="Date Logged" icon={Calendar} isEditing={isEditing} value={dateLogged}>
                <input 
                  type="date" 
                  value={dateLogged} 
                  onChange={e => setDateLogged(e.target.value)} 
                  className="form-input-minimal"
                />
              </DetailItem>
              <DetailItem label="Primary Driver" icon={User} isEditing={isEditing} value={driver}>
                <input 
                  type="text" 
                  value={driver} 
                  onChange={e => setDriver(e.target.value)} 
                  className="form-input-minimal"
                />
              </DetailItem>
              <DetailItem label="Vehicle Registration" icon={Truck} isEditing={isEditing} value={vehicle}>
                <input 
                  type="text" 
                  value={vehicle} 
                  onChange={e => setVehicle(e.target.value)} 
                  className="form-input-minimal"
                />
              </DetailItem>
               <DetailItem label="Claim Category" icon={AlertCircle} isEditing={isEditing} value={claimType.toUpperCase()}>
                 <select 
                  value={claimType} 
                  onChange={e => setClaimType(e.target.value as any)} 
                  className="form-input-minimal"
                 >
                  <option value="damage">Damage</option>
                  <option value="shortage">Shortage</option>
                  <option value="both">Both</option>
                 </select>
              </DetailItem>
              <DetailItem label="Processing Status" icon={History} isEditing={isEditing} value={status.replace('_', ' ').toUpperCase()}>
                 <select 
                  value={status} 
                  onChange={e => setStatus(e.target.value as any)} 
                  className="form-input-minimal font-bold text-primary"
                 >
                  <option value="submitted">Submitted</option>
                  <option value="under_review">Under Review</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                  <option value="paid">Paid</option>
                 </select>
              </DetailItem>
            </div>

            <div className="pt-6 border-t border-border/50">
               <DetailItem label="Observation Notes" icon={Edit3} isEditing={isEditing} value={notes || 'No detailed observations recorded.'} fullWidth>
                <textarea 
                  value={notes} 
                  onChange={e => setNotes(e.target.value)} 
                  className="form-input-minimal min-h-[120px] resize-none"
                  placeholder="Record detailed observations here..."
                />
               </DetailItem>
            </div>
          </section>

          {/* Line Items Table */}
          <section className="bg-card border border-border/50 rounded-3xl p-8 shadow-sm">
             <div className="flex justify-between items-center mb-8">
              <div className="flex items-center gap-2 text-primary font-black uppercase tracking-widest text-[10px]">
                <Package size={14} />
                <span>Line Items Inventory</span>
              </div>
              {isEditing && (
                <button
                  type="button"
                  onClick={addLineItem}
                  className="bg-secondary text-primary px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 hover:bg-primary hover:text-primary-foreground transition-all active:scale-95"
                >
                  <Plus size={14} />
                  Add Line
                </button>
              )}
            </div>

            <div className="overflow-x-auto overflow-y-visible">
              <table className="w-full text-left border-collapse min-w-[800px]">
                <thead>
                  <tr className="border-b border-border/50 text-muted-foreground uppercase text-[10px] font-black tracking-widest">
                    <th className="pb-4">Stock</th>
                    <th className="pb-4">Description</th>
                    <th className="pb-4 text-center">Unit</th>
                    <th className="pb-4 text-right">Qty</th>
                    <th className="pb-4 text-right">Price</th>
                    <th className="pb-4 text-right">Total (Incl)</th>
                    <th className="pb-4 text-right">Driver Liable</th>
                    {isEditing && <th className="pb-4 w-10"></th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/30">
                  {lineItems.map((item, index) => (
                    <tr key={index} className="group hover:bg-secondary/10 transition-colors">
                      <td className="py-4 pr-4">
                        <div className="font-black text-sm">{isEditing ? <input value={item.stockCode} onChange={e => updateLineItem(index, {stockCode: e.target.value})} className="bg-transparent border-none p-0 w-full focus:ring-0 outline-none" /> : item.stockCode}</div>
                      </td>
                      <td className="py-4 pr-4">
                        <div className="text-xs text-muted-foreground">{isEditing ? <input value={item.description} onChange={e => updateLineItem(index, {description: e.target.value})} className="bg-transparent border-none p-0 w-full focus:ring-0 outline-none" /> : item.description}</div>
                      </td>
                      <td className="py-4 text-center">
                        <div className="text-[10px] font-bold bg-secondary px-2 py-0.5 rounded uppercase tracking-wider inline-block">
                          {isEditing ? (
                             <select value={item.unitType} onChange={e => updateLineItem(index, {unitType: e.target.value as any})} className="bg-transparent border-none p-0 focus:ring-0">
                               <option value="M2">M2</option>
                               <option value="PC">PC</option>
                             </select>
                          ) : item.unitType}
                        </div>
                      </td>
                      <td className="py-4 text-right font-black text-sm">
                        {isEditing ? <input type="number" value={item.quantity} onChange={e => updateLineItem(index, {quantity: parseFloat(e.target.value) || 0})} className="bg-secondary/30 rounded px-2 py-1 w-16 text-right outline-none" /> : item.quantity}
                      </td>
                      <td className="py-4 text-right text-xs font-medium">
                         {isEditing ? <input type="number" value={item.ppUnit} onChange={e => updateLineItem(index, {ppUnit: parseFloat(e.target.value) || 0})} className="bg-secondary/30 rounded px-2 py-1 w-20 text-right outline-none" /> : `R${item.ppUnit.toFixed(2)}`}
                      </td>
                      <td className="py-4 text-right font-black text-sm">R{item.inclVat.toFixed(2)}</td>
                      <td className="py-4 text-right">
                        {isEditing ? (
                          <div className="flex flex-col gap-1 items-end">
                            <div className="flex items-center gap-1 bg-orange-500/10 rounded px-2 py-1 focus-within:ring-1 focus-within:ring-orange-400/30">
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
                                className="w-20 bg-transparent border-none focus:ring-0 text-sm font-bold p-0 text-right text-orange-500 outline-none"
                              />
                            </div>
                            <span className="text-[10px] text-muted-foreground">
                              Co: R{(item.inclVat - item.driverLiableAmount).toFixed(2)}
                            </span>
                          </div>
                        ) : (
                          <div className="text-right">
                            <div className="text-sm font-bold text-orange-500">R{item.driverLiableAmount.toFixed(2)}</div>
                            <div className="text-[10px] text-muted-foreground">Co: R{(item.inclVat - item.driverLiableAmount).toFixed(2)}</div>
                          </div>
                        )}
                      </td>
                      {isEditing && (
                        <td className="py-4 text-right">
                           <button onClick={() => removeLineItem(index)} className="text-muted-foreground hover:text-destructive transition-colors"><Trash2 size={16} /></button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-8 flex justify-end">
               <div className="w-full md:w-72 space-y-3 p-6 rounded-3xl bg-secondary/30 border border-border">
                  <div className="flex justify-between items-center text-xs text-muted-foreground">
                    <span>Valuation (Excl VAT)</span>
                    <span className="font-bold">R{(totalInclVat / 1.15).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs text-muted-foreground border-b border-border/50 pb-3">
                    <span>Tax Allocation (15%)</span>
                    <span className="font-bold text-primary">R{(totalInclVat - (totalInclVat / 1.15)).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center pt-2">
                    <span className="text-xs font-black uppercase tracking-widest">Total Assessment</span>
                    <span className="text-2xl font-black text-primary">R{totalInclVat.toFixed(2)}</span>
                  </div>
                  <div className="mt-4 pt-4 border-t border-border/50 space-y-1.5">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-orange-500 font-bold">Driver liability</span>
                      <span className="font-bold text-orange-500">R{totalDriverLiable.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-muted-foreground font-bold">Company liability</span>
                      <span className="font-bold">R{(totalInclVat - totalDriverLiable).toFixed(2)}</span>
                    </div>
                  </div>
               </div>
            </div>
          </section>
        </div>

        {/* Sidebar Context */}
        <div className="space-y-8">
          {/* Images Section */}
          <section className="bg-card border border-border/50 rounded-3xl p-8 shadow-sm">
             <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2 text-primary font-black uppercase tracking-widest text-[10px]">
                  <CreditCard size={14} />
                  <span>Evidence Gallery</span>
                </div>
                {claim.images.length > 0 && <span className="text-[10px] font-bold text-muted-foreground bg-secondary px-2 py-0.5 rounded-full">{claim.images.length} Units</span>}
             </div>

             {isEditing ? (
               <ImageUploader images={images} onChange={setImages} />
             ) : (
               <div className="grid grid-cols-1 gap-4">
                  {images.map((image, i) => (
                    <motion.div 
                      whileHover={{ scale: 1.02 }}
                      key={i} 
                      className="group relative h-48 rounded-2xl overflow-hidden border border-border shadow-md"
                    >
                      <img src={image.imageData} alt={image.fileName} className="w-full h-full object-cover transition-transform group-hover:scale-110" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                         <span className="text-[10px] font-bold text-white truncate">{image.fileName}</span>
                      </div>
                      <button className="absolute top-3 right-3 p-2 bg-white/20 backdrop-blur-md rounded-xl text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white/40">
                         <ExternalLink size={14} />
                      </button>
                    </motion.div>
                  ))}
                  {images.length === 0 && (
                    <div className="py-12 text-center border-2 border-dashed border-border rounded-2xl">
                       <p className="text-xs font-bold text-muted-foreground italic">No evidence images provided</p>
                    </div>
                  )}
               </div>
             )}
          </section>

          {/* Quick Actions / Info */}
          <section className="bg-primary/95 text-primary-foreground rounded-3xl p-8 shadow-2xl shadow-primary/20 space-y-6">
             <h3 className="text-xl font-black tracking-tight">Need Assistance?</h3>
             <p className="text-primary-foreground/70 text-xs leading-relaxed">
               You are currently viewing a secured claim file. If you detect any discrepancies in the valuation or evidence, please contact the audit department immediately.
             </p>
             <div className="space-y-3">
                <button className="w-full py-3 px-4 bg-white/10 hover:bg-white/20 transition-all rounded-xl text-[11px] font-black uppercase tracking-widest flex items-center justify-between group">
                  <span>Knowledge Base</span>
                  <ChevronLeft size={16} className="rotate-180 group-hover:translate-x-1 transition-transform" />
                </button>
                 <button className="w-full py-3 px-4 bg-white/10 hover:bg-white/20 transition-all rounded-xl text-[11px] font-black uppercase tracking-widest flex items-center justify-between group">
                  <span>Audit Logs</span>
                  <ChevronLeft size={16} className="rotate-180 group-hover:translate-x-1 transition-transform" />
                </button>
             </div>
          </section>
        </div>
      </div>

      <style jsx global>{`
        .form-input-minimal {
          @apply w-full bg-transparent border-b border-border/50 py-1 font-semibold text-sm focus:border-primary transition-colors outline-none;
        }
        select.form-input-minimal {
          @apply appearance-none;
        }
      `}</style>
    </div>
  );
}

function DetailItem({ label, icon: Icon, value, children, isEditing, fullWidth }: any) {
  return (
    <div className={cn("space-y-1.5", fullWidth ? "col-span-full" : "")}>
      <label className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-muted-foreground">
        <Icon size={12} className="text-primary/50" />
        {label}
      </label>
      {isEditing ? (
        children
      ) : (
        <div className="font-bold text-sm tracking-tight truncate">{value || '-'}</div>
      )}
    </div>
  );
}

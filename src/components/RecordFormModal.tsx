import React, { useState, useEffect, useMemo } from 'react';
import { ServiceRecord } from '../types';
import { subscribeToCatalog } from '../lib/firebase';
import { X, Save, Car, User, Phone, Gauge, Wrench, AlertCircle, Sparkles, DollarSign, Search, CheckCircle2, History, Droplet, ShoppingBag, Calendar, Clock, ChevronDown, ChevronUp, Check, Edit3, ArrowRight, RotateCcw } from 'lucide-react';

interface RecordFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (record: Omit<ServiceRecord, 'id' | 'createdAt'> & { id?: string; createdAt?: string }) => void;
  initialData?: ServiceRecord | null;
  existingRecords?: ServiceRecord[];
  prefillPlate?: string | null;
}

const POPULAR_CAR_MODELS = [
  'Gentra 1.5',
  'Cobalt LTZ',
  'Nexia 3',
  'Damas DLX',
  'Matiz Best',
  'Tracker Turbo',
  'Malibu 2 Turbo',
  'Onix Premier',
  'Lacetti 1.8',
  'Spark 1.2',
];

const POPULAR_OILS = [
  'Shell Helix Ultra 5W-30',
  'Castrol EDGE 5W-30',
  'Mannol Classic 10W-40',
  'ZIC X7 5W-30',
  'Lukoil Genesis 5W-40',
  'Kixx G1 5W-30',
  'Mobil 1 ESP 5W-30',
  'Chevrolet Genuine 5W-30',
  'Hyundai XTeer 10W-40',
  'Total Quartz 5W-40',
];

const POPULAR_PARTS = [
  'Moy filtri & Havo filtri',
  'Salonnoy filtr',
  'Svecha (Aramatsiyalangan)',
  'Tormoz kolodkasi (Oldi)',
  'Tormoz kolodkasi (Orqa)',
  'Remen GRM + Rolik',
  'Pompa (Suv nasosi)',
  'Antifriz (G12+)',
  'Akkumulyator (60Ah)',
  'Sharovoy opora',
  'Amortizator',
];

const POPULAR_RECOMMENDATIONS = [
  'Keyingi safar moy va filtr almashtirish',
  'Tormoz kolodkalarini yangilash',
  'GRM remenini almashtirish',
  'Antifriz tizimini yuvish',
  'Svechalarni almashtirish',
  'Amortizator almashtirish',
  'Xodovoy sozlash',
  'Rulevoy tyaga yangilash',
  'Akkumulyatorni almashtirish',
];

export const RecordFormModal: React.FC<RecordFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialData,
  existingRecords = [],
  prefillPlate = null,
}) => {
  const [customerName, setCustomerName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [carPlate, setCarPlate] = useState('');
  const [carModel, setCarModel] = useState('');
  const [mileageKm, setMileageKm] = useState<string | number>('');
  const [replacedOil, setReplacedOil] = useState('');
  const [replacedParts, setReplacedParts] = useState('');
  const [partsToReplace, setPartsToReplace] = useState('');
  const [status, setStatus] = useState<'bajarildi' | 'jarayonda' | 'kutilmoqda'>('bajarildi');
  const [costUzs, setCostUzs] = useState<string | number>('');
  const [oilCostUzs, setOilCostUzs] = useState<string | number>('');
  const [partsCostUzs, setPartsCostUzs] = useState<string | number>('');
  const [showCostSplit, setShowCostSplit] = useState<boolean>(false);
  const [notes, setNotes] = useState('');
  const [selectedExistingCustomer, setSelectedExistingCustomer] = useState<string>('');
  const [existingCustomerInfo, setExistingCustomerInfo] = useState<ServiceRecord | null>(null);
  const [customerSearchQuery, setCustomerSearchQuery] = useState<string>('');

  // Service return interval (o'rtacha kelish oralig'i - ixtiyoriy)
  const [visitIntervalDays, setVisitIntervalDays] = useState<number | ''>('');
  const [isCustomInterval, setIsCustomInterval] = useState<boolean>(false);
  const [customIntervalInput, setCustomIntervalInput] = useState<string>('');

  // Service type selections: Moy almashtirildi, Zapchast sotildi, or both
  const [isOilChanged, setIsOilChanged] = useState<boolean>(true);
  const [isPartSold, setIsPartSold] = useState<boolean>(false);
  
  // Custom Service Date state
  const [useCustomDate, setUseCustomDate] = useState<boolean>(false);
  const [customDate, setCustomDate] = useState<string>(() => new Date().toISOString().split('T')[0]);

  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  // Real-time custom catalog items (from Firestore/admin)
  const [customCatalog, setCustomCatalog] = useState<{ customOils: string[]; customParts: string[] }>({
    customOils: [],
    customParts: [],
  });

  useEffect(() => {
    const unsub = subscribeToCatalog((data) => {
      setCustomCatalog(data);
    });
    return () => unsub();
  }, []);

  // Dropdown states for scrollable selection
  const [isOilDropdownOpen, setIsOilDropdownOpen] = useState<boolean>(false);
  const [isPartsDropdownOpen, setIsPartsDropdownOpen] = useState<boolean>(false);
  const [isRecDropdownOpen, setIsRecDropdownOpen] = useState<boolean>(false);
  const [oilSearchFilter, setOilSearchFilter] = useState<string>('');
  const [partsSearchFilter, setPartsSearchFilter] = useState<string>('');
  const [oilLimitNotice, setOilLimitNotice] = useState<string>('');

  const combinedOils = useMemo(() => {
    const list = [...POPULAR_OILS, ...(customCatalog.customOils || [])];
    return Array.from(new Set(list.map((s) => s.trim()))).filter(Boolean);
  }, [customCatalog.customOils]);

  const combinedParts = useMemo(() => {
    const list = [...POPULAR_PARTS, ...(customCatalog.customParts || [])];
    return Array.from(new Set(list.map((s) => s.trim()))).filter(Boolean);
  }, [customCatalog.customParts]);

  const filteredOilsList = useMemo(() => {
    if (!oilSearchFilter.trim()) return combinedOils;
    return combinedOils.filter((oil) =>
      oil.toLowerCase().includes(oilSearchFilter.toLowerCase())
    );
  }, [combinedOils, oilSearchFilter]);

  const filteredPartsList = useMemo(() => {
    if (!partsSearchFilter.trim()) return combinedParts;
    return combinedParts.filter((part) =>
      part.toLowerCase().includes(partsSearchFilter.toLowerCase())
    );
  }, [combinedParts, partsSearchFilter]);

  // Selected oils list from input
  const selectedOilsArray = useMemo(() => {
    return replacedOil.split(',').map((s) => s.trim()).filter(Boolean);
  }, [replacedOil]);

  // Customer's previous full service history when carPlate or customer is selected
  const customerPastHistory = useMemo(() => {
    const cleanPlate = carPlate.trim().toUpperCase().replace(/[\s\-_]/g, '');
    if (!cleanPlate) return [];
    return (existingRecords || [])
      .filter((r) => {
        const p = (r.carPlate || '').toUpperCase().replace(/[\s\-_]/g, '');
        return p === cleanPlate && (!initialData || r.id !== initialData.id);
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [carPlate, existingRecords, initialData]);

  // Helper to toggle item in replacedOil (Max 2 items)
  const handleToggleOil = (item: string) => {
    setReplacedOil((prev) => {
      const parts = prev.split(',').map((s) => s.trim()).filter(Boolean);
      const existsIndex = parts.findIndex((p) => p.toLowerCase() === item.toLowerCase());
      if (existsIndex >= 0) {
        parts.splice(existsIndex, 1);
        setOilLimitNotice('');
        return parts.join(', ');
      } else {
        if (parts.length >= 2) {
          setOilLimitNotice("Ko'pi bilan 2 xil moy tanlash mumkin! Boshqa moy tanlash uchun avval tanlangandan birini o'chiring.");
          return prev;
        }
        parts.push(item);
        setOilLimitNotice('');
        return parts.join(', ');
      }
    });
    if (errors.replacedOil) {
      setErrors((e) => ({ ...e, replacedOil: '' }));
    }
  };

  // Helper to toggle item in replacedParts
  const handleTogglePart = (item: string) => {
    setReplacedParts((prev) => {
      const parts = prev.split(',').map((s) => s.trim()).filter(Boolean);
      const existsIndex = parts.findIndex((p) => p.toLowerCase() === item.toLowerCase());
      if (existsIndex >= 0) {
        parts.splice(existsIndex, 1);
        return parts.join(', ');
      } else {
        parts.push(item);
        return parts.join(', ');
      }
    });
    if (errors.replacedParts) {
      setErrors((e) => ({ ...e, replacedParts: '' }));
    }
  };

  // Helper to append item to partsToReplace
  const handleAppendToReplace = (item: string) => {
    setPartsToReplace((prev) => {
      if (!prev.trim()) return item;
      if (prev.toLowerCase().includes(item.toLowerCase())) return prev;
      return `${prev}, ${item}`;
    });
  };

  // Get unique customers list from existing records (latest record per car plate)
  const uniqueCustomers = useMemo(() => {
    const sorted = [...(existingRecords || [])].sort(
      (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    );
    const map = new Map<string, ServiceRecord>();
    sorted.forEach((r) => {
      const key = (r.carPlate || '').trim().toUpperCase();
      if (key && !map.has(key)) {
        map.set(key, r);
      }
    });
    return Array.from(map.values()).sort((a, b) =>
      (a.customerName || '').localeCompare(b.customerName || '')
    );
  }, [existingRecords]);

  // Search through existing customers when at least 3 characters are typed
  const customerSearchResults = useMemo(() => {
    const q = customerSearchQuery.trim().toLowerCase();
    if (q.length < 3) return [];

    return uniqueCustomers
      .filter((c) => {
        const name = (c.customerName || '').toLowerCase();
        const plate = (c.carPlate || '').toLowerCase().replace(/\s+/g, '');
        const qNoSpace = q.replace(/\s+/g, '');
        return name.includes(q) || plate.includes(qNoSpace);
      })
      .sort((a, b) => {
        // Prioritize names that START with the search term
        const aStarts = (a.customerName || '').toLowerCase().startsWith(q) ? 0 : 1;
        const bStarts = (b.customerName || '').toLowerCase().startsWith(q) ? 0 : 1;
        if (aStarts !== bStarts) return aStarts - bStarts;
        return (a.customerName || '').localeCompare(b.customerName || '');
      });
  }, [customerSearchQuery, uniqueCustomers]);

  useEffect(() => {
    if (initialData) {
      setCustomerName(initialData.customerName || '');
      setPhoneNumber(initialData.phoneNumber || '');
      setCarPlate(initialData.carPlate || '');
      setCarModel(initialData.carModel || '');
      setMileageKm(initialData.mileageKm || '');
      setReplacedOil(initialData.replacedOil || '');
      setReplacedParts(initialData.replacedParts || '');
      setPartsToReplace(initialData.partsToReplace || '');
      setStatus(initialData.status || 'bajarildi');
      setCostUzs(initialData.costUzs || '');
      setOilCostUzs(initialData.oilCostUzs || '');
      setPartsCostUzs(initialData.partsCostUzs || '');
      setShowCostSplit(Boolean(initialData.oilCostUzs || initialData.partsCostUzs));
      setNotes(initialData.notes || '');
      setSelectedExistingCustomer('');
      setExistingCustomerInfo(null);
      setCustomerSearchQuery('');

      // Restore visit interval
      setVisitIntervalDays(initialData.visitIntervalDays || '');
      if (initialData.visitIntervalDays && ![7, 14, 21, 30, 60, 90].includes(initialData.visitIntervalDays)) {
        setIsCustomInterval(true);
        setCustomIntervalInput(String(initialData.visitIntervalDays));
      } else {
        setIsCustomInterval(false);
        setCustomIntervalInput('');
      }

      const oilText = (initialData.replacedOil || '').toLowerCase();
      const partsText = (initialData.replacedParts || '').toLowerCase();
      setIsOilChanged(Boolean(oilText) || partsText.includes('moy') || partsText.includes('oil'));
      setIsPartSold(Boolean(partsText) || partsText.includes('zapchast') || partsText.includes('sotildi'));

      if (initialData.createdAt) {
        setCustomDate(new Date(initialData.createdAt).toISOString().split('T')[0]);
        setUseCustomDate(true);
      } else {
        setCustomDate(new Date().toISOString().split('T')[0]);
        setUseCustomDate(false);
      }
    } else {
      // Reset defaults - start completely empty for strict explicit user selection/typing
      setCustomerName('');
      setPhoneNumber('+998 ');
      setCarPlate('');
      setCarModel('');
      setMileageKm('');
      setReplacedOil('');
      setReplacedParts('');
      setPartsToReplace('');
      setStatus('bajarildi');
      setCostUzs('');
      setOilCostUzs('');
      setPartsCostUzs('');
      setShowCostSplit(false);
      setNotes('');
      setSelectedExistingCustomer('');
      setExistingCustomerInfo(null);
      setCustomerSearchQuery('');
      setVisitIntervalDays('');
      setIsCustomInterval(false);
      setCustomIntervalInput('');
      setIsOilChanged(true);
      setIsPartSold(false);
      setCustomDate(new Date().toISOString().split('T')[0]);
      setUseCustomDate(false);

      if (isOpen && prefillPlate) {
        const found = [...(existingRecords || [])]
          .filter(
            (r) =>
              (r.carPlate || '').trim().toUpperCase().replace(/\s+/g, '') ===
              prefillPlate.trim().toUpperCase().replace(/\s+/g, '')
          )
          .sort(
            (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
          )[0];

        if (found) {
          setSelectedExistingCustomer(found.carPlate);
          setCustomerName(found.customerName);
          setPhoneNumber(found.phoneNumber);
          setCarPlate(found.carPlate);
          setCarModel(found.carModel);
          setExistingCustomerInfo(found);
          if (found.partsToReplace) {
            setPartsToReplace(found.partsToReplace);
          }
          const prevIntervalRecord = existingRecords.find(
            (r) =>
              (r.carPlate || '').trim().toUpperCase() === prefillPlate.trim().toUpperCase() &&
              r.visitIntervalDays
          );
          if (prevIntervalRecord?.visitIntervalDays) {
            setVisitIntervalDays(prevIntervalRecord.visitIntervalDays);
            if (![7, 14, 21, 30, 60, 90].includes(prevIntervalRecord.visitIntervalDays)) {
              setIsCustomInterval(true);
              setCustomIntervalInput(String(prevIntervalRecord.visitIntervalDays));
            }
          }
        }
      }
    }
    setIsOilDropdownOpen(false);
    setIsPartsDropdownOpen(false);
    setIsRecDropdownOpen(false);
    setOilSearchFilter('');
    setPartsSearchFilter('');
    setOilLimitNotice('');
    setErrors({});
  }, [initialData, isOpen, prefillPlate]);

  // Handle selecting an existing customer
  const handleSelectExistingCustomer = (plate: string) => {
    setSelectedExistingCustomer(plate);
    if (!plate) {
      setExistingCustomerInfo(null);
      return;
    }

    const found = [...(existingRecords || [])]
      .filter(
        (r) =>
          (r.carPlate || '').trim().toUpperCase().replace(/\s+/g, '') ===
          plate.trim().toUpperCase().replace(/\s+/g, '')
      )
      .sort(
        (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      )[0];

    if (found) {
      setCustomerName(found.customerName);
      setPhoneNumber(found.phoneNumber);
      setCarPlate(found.carPlate);
      setCarModel(found.carModel);
      setExistingCustomerInfo(found);

      // Pre-fill parts to replace if customer had pending recommendations
      if (found.partsToReplace && !partsToReplace) {
        setPartsToReplace(found.partsToReplace);
      }

      // Pre-fill return interval if customer previously had it
      const prevIntervalRecord = existingRecords.find(
        (r) =>
          (r.carPlate || '').trim().toUpperCase() === plate.trim().toUpperCase() &&
          r.visitIntervalDays
      );
      if (prevIntervalRecord?.visitIntervalDays) {
        setVisitIntervalDays(prevIntervalRecord.visitIntervalDays);
        if (![7, 14, 21, 30, 60, 90].includes(prevIntervalRecord.visitIntervalDays)) {
          setIsCustomInterval(true);
          setCustomIntervalInput(String(prevIntervalRecord.visitIntervalDays));
        } else {
          setIsCustomInterval(false);
          setCustomIntervalInput('');
        }
      }
    }
  };

  const handleClearSelectedCustomer = () => {
    setSelectedExistingCustomer('');
    setExistingCustomerInfo(null);
    setCustomerSearchQuery('');
  };

  if (!isOpen) return null;

  const validate = () => {
    const newErrors: { [key: string]: string } = {};

    if (!customerName.trim()) {
      newErrors.customerName = 'Mijoz ismi majburiy!';
    }
    if (!phoneNumber.trim() || phoneNumber.trim() === '+998') {
      newErrors.phoneNumber = 'Telefon nomeri majburiy!';
    }
    if (!carPlate.trim()) {
      newErrors.carPlate = 'Mashina raqami (nomeri) majburiy!';
    }
    // Strict validation for Oil and Spare Parts: No auto-fill defaults!
    if (!isOilChanged && !isPartSold) {
      newErrors.serviceType = "Moy almashtirish yoki Zapchast sotishdan kamida birini tanlang!";
    }

    // Km is required ONLY IF oil was changed. If only parts were sold, mileage is optional!
    if (isOilChanged) {
      if (!mileageKm || Number(mileageKm) <= 0) {
        newErrors.mileageKm = "Moy almashtirilganda bosib o'tilgan masofa (Km) majburiy!";
      }
    }

    // Cost validation based on service selection (oil, parts, or both)
    if (isOilChanged && !isPartSold) {
      if (!oilCostUzs || Number(oilCostUzs) <= 0) {
        newErrors.oilCostUzs = "Moy almashtirish narxi (summasi) majburiy!";
      }
    } else if (!isOilChanged && isPartSold) {
      if (!partsCostUzs || Number(partsCostUzs) <= 0) {
        newErrors.partsCostUzs = "Zapchast narxi (summasi) majburiy!";
      }
    } else if (isOilChanged && isPartSold) {
      if (!oilCostUzs || Number(oilCostUzs) <= 0) {
        newErrors.oilCostUzs = "Moy narxi majburiy!";
      }
      if (!partsCostUzs || Number(partsCostUzs) <= 0) {
        newErrors.partsCostUzs = "Zapchast narxi majburiy!";
      }
    }

    if (isOilChanged && !replacedOil.trim()) {
      newErrors.replacedOil = "Moy almashtirildi tanlandi! Pastdagi katalogdan bittasini bosing yoki qo'lda turini yozing.";
    }

    if (isPartSold && !replacedParts.trim()) {
      newErrors.replacedParts = "Zapchast sotildi tanlandi! Pastdagi katalogdan bittasini bosing yoki qo'lda zapchast nomini yozing.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) {
      return;
    }

    const finalOil = isOilChanged ? replacedOil.trim() : '';
    const finalParts = isPartSold ? replacedParts.trim() : '';

    let finalCreatedAt: string | undefined = undefined;
    if (useCustomDate && customDate) {
      try {
        const [yStr, mStr, dStr] = customDate.split('-');
        const year = Number(yStr);
        const month = Number(mStr);
        const day = Number(dStr);
        const now = new Date();
        const parsed = new Date(year, month - 1, day, now.getHours(), now.getMinutes(), now.getSeconds());
        if (!isNaN(parsed.getTime())) {
          finalCreatedAt = parsed.toISOString();
        } else {
          finalCreatedAt = new Date().toISOString();
        }
      } catch {
        finalCreatedAt = new Date().toISOString();
      }
    } else if (initialData?.createdAt) {
      finalCreatedAt = initialData.createdAt;
    } else {
      finalCreatedAt = new Date().toISOString();
    }

    // Calculate split cost and total values
    let finalOilCost = isOilChanged && oilCostUzs ? Number(oilCostUzs) : undefined;
    let finalPartsCost = isPartSold && partsCostUzs ? Number(partsCostUzs) : undefined;
    let totalCost = 0;

    if (isOilChanged && !isPartSold) {
      totalCost = Number(oilCostUzs) || 0;
      finalPartsCost = 0;
    } else if (!isOilChanged && isPartSold) {
      totalCost = Number(partsCostUzs) || 0;
      finalOilCost = 0;
    } else if (isOilChanged && isPartSold) {
      totalCost = (Number(oilCostUzs) || 0) + (Number(partsCostUzs) || 0);
    }

    onSave({
      id: initialData?.id,
      createdAt: finalCreatedAt,
      customerName: initialData ? initialData.customerName : customerName.trim(),
      phoneNumber: phoneNumber.trim(),
      carPlate: carPlate.trim().toUpperCase(),
      carModel: carModel.trim() || 'Gentra 1.5',
      mileageKm: mileageKm ? Number(mileageKm) : '',
      replacedOil: finalOil,
      replacedParts: finalParts,
      partsToReplace: partsToReplace.trim(),
      status,
      costUzs: totalCost,
      oilCostUzs: finalOilCost,
      partsCostUzs: finalPartsCost,
      visitIntervalDays: visitIntervalDays ? Number(visitIntervalDays) : undefined,
      notes: notes.trim(),
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-stretch lg:items-center justify-center p-0 lg:p-4 bg-slate-950/90 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full min-h-screen lg:min-h-0 lg:max-w-2xl bg-slate-900 border-0 lg:border lg:border-slate-800 rounded-none lg:rounded-2xl shadow-2xl overflow-hidden lg:my-8 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 bg-slate-950 border-b border-slate-800 shrink-0 sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/30">
              <Wrench className="w-6 h-6 lg:w-5 lg:h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-xl lg:text-lg font-extrabold uppercase lg:normal-case tracking-wide lg:tracking-normal text-white">
                {initialData ? "Yozuvni Tahrirlash" : "Yangi Xizmat Yozuvini Qo'shish"}
              </h2>
              <p className="text-xs text-slate-400 hidden lg:block">
                Mijoz va avtomobil zapchast ma'lumotlarini kiritish
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center p-2 rounded-xl text-slate-300 hover:text-white bg-slate-900 lg:bg-transparent hover:bg-slate-800 border border-slate-700 lg:border-transparent transition-colors cursor-pointer"
          >
            <X className="w-6 h-6 lg:w-5 lg:h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 p-4 sm:p-6 space-y-5 lg:max-h-[80vh] overflow-y-auto">
          {/* Section: Select from Existing Customers (3-letter name search + dropdown) */}
          {!initialData && uniqueCustomers.length > 0 && (
            <div className="p-4 sm:p-5 lg:p-4 rounded-2xl lg:rounded-xl bg-gradient-to-br from-blue-950/40 via-slate-900/60 to-slate-950 border-2 lg:border border-blue-700/60 lg:border-blue-800/60 shadow-lg space-y-4 lg:space-y-3">
              <div className="flex items-center justify-between gap-2 border-b border-blue-900/40 pb-3 lg:pb-2">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 lg:p-1.5 rounded-xl lg:rounded-lg bg-blue-500/20 text-blue-400">
                    <History className="w-6 h-6 lg:w-4 lg:h-4" />
                  </div>
                  <div>
                    <span className="text-base lg:text-xs font-extrabold uppercase lg:normal-case text-blue-200 block">
                      Eski mijozdan tanlash
                    </span>
                    <span className="text-xs lg:text-[10px] text-blue-400/80 hidden lg:inline">
                      (Qidirish yoki ro'yxatdan tanlash)
                    </span>
                  </div>
                </div>
                <span className="text-sm lg:text-[11px] font-mono font-bold px-3 py-1 lg:px-2.5 lg:py-0.5 rounded-xl lg:rounded-full bg-blue-900/40 text-blue-300 border border-blue-800/50 shrink-0">
                  {uniqueCustomers.length} ta
                </span>
              </div>

              {/* 1. Ismi bo'yicha qidirish (kamida 3 ta harf) */}
              <div className="space-y-2 lg:space-y-1.5">
                <label className="text-sm lg:text-xs font-extrabold lg:font-semibold uppercase lg:normal-case text-slate-200 lg:text-slate-300 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <Search className="w-5 h-5 lg:w-3.5 lg:h-3.5 text-blue-400" />
                    <span>Mijoz ismini yozib qidirish:</span>
                  </span>
                  <span className="text-xs lg:text-[11px] text-slate-400 font-normal shrink-0">
                    kamida 3 ta harf
                  </span>
                </label>

                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 lg:pl-3 flex items-center pointer-events-none text-slate-500">
                    <Search className="w-5 h-5 lg:w-4 lg:h-4" />
                  </div>
                  <input
                    type="text"
                    value={customerSearchQuery}
                    onChange={(e) => setCustomerSearchQuery(e.target.value)}
                    placeholder="Ism yoki raqam yozing..."
                    className="w-full min-h-[54px] lg:min-h-0 pl-11 lg:pl-9 pr-11 lg:pr-9 py-3.5 lg:py-2 bg-slate-900/90 border-2 lg:border border-slate-700 hover:border-blue-500/60 focus:border-blue-500 rounded-xl text-lg lg:text-xs text-white placeholder-slate-500 focus:outline-none transition-all font-semibold"
                  />
                  {customerSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setCustomerSearchQuery('')}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-white cursor-pointer"
                      title="Qidiruvni tozalash"
                    >
                      <X className="w-5 h-5 lg:w-3.5 lg:h-3.5" />
                    </button>
                  )}
                </div>

                {/* Ko'rsatma / Qidiruv natijalari */}
                {customerSearchQuery.trim().length > 0 && customerSearchQuery.trim().length < 3 && (
                  <div className="text-sm lg:text-[11px] text-amber-300 lg:text-amber-400/90 flex items-center gap-1 px-1 font-semibold lg:font-normal">
                    <span>Qidirish uchun mijoz ismining kamida 3 ta harfini kiriting (yana {3 - customerSearchQuery.trim().length} ta harf)...</span>
                  </div>
                )}

                {customerSearchQuery.trim().length >= 3 && (
                  <div className="rounded-xl border border-blue-800/60 bg-slate-950/95 overflow-hidden shadow-xl animate-fadeIn mt-1.5">
                    <div className="px-3.5 lg:px-3 py-2 lg:py-1.5 bg-blue-950/60 border-b border-blue-900/50 flex items-center justify-between text-xs lg:text-[11px]">
                      <span className="text-blue-200 lg:text-blue-300 font-bold lg:font-medium">
                        &ldquo;{customerSearchQuery}&rdquo; bo&apos;yicha qidiruv:
                      </span>
                      <span className="font-mono text-blue-300 lg:text-blue-400 font-bold">
                        {customerSearchResults.length} ta mijoz topildi
                      </span>
                    </div>

                    {customerSearchResults.length === 0 ? (
                      <div className="p-4 lg:p-3 text-center text-sm lg:text-xs text-slate-300 lg:text-slate-400 font-medium">
                        Bunday ismli eski mijoz topilmadi. Yangi mijoz sifatida pastdagi maydonlarga kiriting.
                      </div>
                    ) : (
                      <div className="max-h-56 lg:max-h-52 overflow-y-auto divide-y divide-slate-800/80">
                        {customerSearchResults.map((cust) => {
                          const isSelected = selectedExistingCustomer.toUpperCase() === cust.carPlate.toUpperCase();
                          return (
                            <div
                              key={cust.id}
                              onClick={() => handleSelectExistingCustomer(cust.carPlate)}
                              className={`p-2.5 flex items-center justify-between gap-3 hover:bg-blue-900/30 cursor-pointer transition-colors ${
                                isSelected ? 'bg-blue-900/40 ring-1 ring-inset ring-blue-500' : ''
                              }`}
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-base lg:text-xs font-extrabold text-white">
                                    {cust.customerName}
                                  </span>
                                  <span className="px-2 py-0.5 rounded font-mono text-xs lg:text-[10px] font-bold bg-slate-900 text-blue-300 border border-blue-800/60">
                                    {cust.carPlate}
                                  </span>
                                  <span className="text-xs lg:text-[11px] text-slate-400">
                                    {cust.carModel || 'Model noma\'lum'}
                                  </span>
                                </div>
                                <div className="text-xs lg:text-[10px] text-slate-400 flex items-center gap-3 mt-1">
                                  <span>📞 {cust.phoneNumber || 'Tel yo\'q'}</span>
                                  {cust.mileageKm ? (
                                    <span>⏱️ {cust.mileageKm.toLocaleString()} km</span>
                                  ) : null}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSelectExistingCustomer(cust.carPlate);
                                }}
                                className={`min-h-[44px] lg:min-h-0 px-4 lg:px-2.5 py-2 lg:py-1 rounded-xl lg:rounded-lg text-sm lg:text-xs font-extrabold uppercase lg:normal-case flex items-center gap-1 transition-all shrink-0 cursor-pointer ${
                                  isSelected
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-blue-600/80 hover:bg-blue-600 text-white shadow-sm'
                                }`}
                              >
                                {isSelected ? (
                                  <>
                                    <Check className="w-4 h-4 lg:w-3.5 lg:h-3.5" />
                                    <span>Tanlangan</span>
                                  </>
                                ) : (
                                  <>
                                    <span>Tanlash</span>
                                    <ArrowRight className="w-4 h-4 lg:w-3 lg:h-3" />
                                  </>
                                )}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* 2. Eski holatida mavjud ro'yxatdan tanlash */}
              <div className="space-y-2 lg:space-y-1.5 pt-2 lg:pt-1 border-t border-slate-800/80">
                <div className="flex items-center justify-between text-sm lg:text-xs font-bold lg:font-medium uppercase lg:normal-case text-slate-200 lg:text-slate-300">
                  <span>Ro&apos;yxatdan tanlash:</span>
                  {selectedExistingCustomer && (
                    <button
                      type="button"
                      onClick={handleClearSelectedCustomer}
                      className="text-xs lg:text-[11px] text-red-400 hover:text-red-300 flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5 lg:w-3 lg:h-3" />
                      <span>Bekor qilish</span>
                    </button>
                  )}
                </div>
                <select
                  value={selectedExistingCustomer}
                  onChange={(e) => handleSelectExistingCustomer(e.target.value)}
                  className="w-full min-h-[54px] lg:min-h-0 px-3.5 lg:px-3 py-3.5 lg:py-2 bg-slate-900 border-2 lg:border border-slate-700 rounded-xl text-base lg:text-xs font-semibold text-white focus:outline-none focus:border-blue-500 cursor-pointer"
                >
                  <option value="">-- Eski mijozni tanlang ({uniqueCustomers.length} ta) --</option>
                  {uniqueCustomers.map((cust) => (
                    <option key={cust.id} value={cust.carPlate}>
                      {cust.carPlate} - {cust.customerName} ({cust.carModel || 'Model noma\'lum'})
                    </option>
                  ))}
                </select>
              </div>

              {/* Tanlangan mijoz ma'lumoti */}
              {existingCustomerInfo && (
                <div className="p-3.5 lg:p-2.5 rounded-xl bg-emerald-950/40 border-2 lg:border border-emerald-700/60 text-emerald-300 text-sm lg:text-xs flex items-center justify-between gap-2 animate-fadeIn">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CheckCircle2 className="w-5 h-5 lg:w-4 lg:h-4 text-emerald-400 shrink-0" />
                    <div className="truncate font-semibold">
                      <strong>{existingCustomerInfo.customerName}</strong> ({existingCustomerInfo.carPlate}) tanlandi!
                      <span className="text-emerald-400/80 block sm:inline sm:ml-2">
                        Oxirgi km: {existingCustomerInfo.mileageKm || 0} km
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleClearSelectedCustomer}
                    className="p-2 lg:p-1 rounded-md text-emerald-400 hover:text-white hover:bg-emerald-900/50 transition-colors shrink-0 cursor-pointer"
                    title="Tanlovni bekor qilish"
                  >
                    <X className="w-5 h-5 lg:w-4 lg:h-4" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Section: Service Date Selection (Katta qarilarga mos interfeys) */}
          <div className="p-4 sm:p-5 lg:p-3.5 rounded-2xl lg:rounded-xl bg-slate-950/80 border-2 lg:border border-indigo-500/40 lg:border-slate-800 space-y-3.5 lg:space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="space-y-2 lg:space-y-0 lg:flex lg:items-center lg:gap-2">
                <div className="flex items-center gap-2.5">
                  <Calendar className="w-6 h-6 lg:w-4 lg:h-4 text-indigo-400 shrink-0" />
                  <span className="text-base lg:text-xs font-extrabold lg:font-semibold uppercase lg:normal-case tracking-wide lg:tracking-normal text-white lg:text-slate-200">
                    Xizmat Ko&apos;rsatilgan Kuni
                  </span>
                </div>
                <div className="w-full lg:w-auto px-4 py-3 lg:px-2 lg:py-0.5 rounded-xl lg:rounded font-mono font-black lg:font-bold text-lg lg:text-[11px] bg-slate-900 text-indigo-200 lg:text-indigo-300 border-2 lg:border border-indigo-500/40 lg:border-slate-800 text-center">
                  {useCustomDate && customDate ? customDate : "BUGUNGI SANA (AVTOMATIK)"}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  const nextVal = !useCustomDate;
                  setUseCustomDate(nextVal);
                  if (nextVal && !customDate) {
                    setCustomDate(new Date().toISOString().split('T')[0]);
                  }
                }}
                className={`w-full lg:w-auto min-h-[56px] lg:min-h-0 px-5 lg:px-3 py-4 lg:py-1.5 rounded-2xl lg:rounded-xl text-base lg:text-xs font-black lg:font-bold uppercase lg:normal-case tracking-wide lg:tracking-normal flex items-center justify-center gap-2.5 lg:gap-1.5 border-2 lg:border transition-all cursor-pointer active:scale-[0.99] ${
                  useCustomDate
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 border-indigo-400'
                    : 'bg-slate-900 hover:bg-slate-800 text-indigo-200 lg:text-slate-300 hover:text-white border-indigo-500/60 lg:border-slate-700'
                }`}
              >
                <Calendar className="w-5 h-5 lg:w-3.5 lg:h-3.5 text-indigo-200 lg:text-indigo-300 shrink-0" />
                <span>{useCustomDate ? "MAXSUS SANA TANLANDI" : "BOSHQA KUNNI TANLASH"}</span>
              </button>
            </div>

            {useCustomDate && (
              <div className="pt-3 lg:pt-2.5 border-t border-slate-800 space-y-3.5 lg:space-y-2.5 animate-fadeIn">
                <label className="block text-sm lg:text-xs font-extrabold lg:font-medium uppercase lg:normal-case text-indigo-200 lg:text-indigo-300">
                  Sanani tanlang:
                </label>

                <div className="flex flex-col gap-3">
                  <input
                    type="date"
                    value={customDate}
                    max={new Date().toISOString().split('T')[0]}
                    onChange={(e) => setCustomDate(e.target.value)}
                    className="w-full min-h-[58px] lg:min-h-0 p-4 lg:p-2.5 bg-slate-900 border-2 border-indigo-400/80 lg:border-indigo-500/70 rounded-2xl lg:rounded-xl text-xl lg:text-sm text-white lg:text-indigo-200 font-mono font-bold focus:outline-none focus:border-indigo-300 transition-all cursor-pointer"
                  />

                  {/* Big Senior-Friendly Preset Buttons */}
                  <div className="grid grid-cols-2 lg:flex lg:flex-wrap items-stretch lg:items-center gap-2.5 lg:gap-1.5">
                    {(() => {
                      const todayStr = new Date().toISOString().split('T')[0];
                      const d1 = new Date();
                      d1.setDate(d1.getDate() - 1);
                      const yesterdayStr = d1.toISOString().split('T')[0];
                      const d2 = new Date();
                      d2.setDate(d2.getDate() - 2);
                      const twoDaysStr = d2.toISOString().split('T')[0];
                      const d7 = new Date();
                      d7.setDate(d7.getDate() - 7);
                      const weekStr = d7.toISOString().split('T')[0];

                      const presets = [
                        { label: 'BUGUN', val: todayStr },
                        { label: 'KECHA', val: yesterdayStr },
                        { label: '2 KUN OLDIN', val: twoDaysStr },
                        { label: '1 HAFTA OLDIN', val: weekStr },
                      ];

                      return presets.map((p) => (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => setCustomDate(p.val)}
                          className={`min-h-[52px] lg:min-h-0 text-sm lg:text-[11px] font-extrabold lg:font-semibold uppercase px-4 lg:px-2.5 py-3 lg:py-1 rounded-xl lg:rounded-lg border-2 lg:border transition-all cursor-pointer ${
                            customDate === p.val
                              ? 'bg-indigo-600 text-white border-indigo-400 shadow-md shadow-indigo-600/30'
                              : 'bg-slate-900 hover:bg-slate-800 text-slate-200 lg:text-slate-300 border-slate-700'
                          }`}
                        >
                          {p.label}
                        </button>
                      ));
                    })()}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Section: Required Client Info */}
          <div className="p-4 sm:p-5 lg:p-4 rounded-2xl lg:rounded-xl bg-slate-950/60 border-2 lg:border border-slate-700/80 lg:border-slate-800/80 space-y-4">
            {initialData && (
              <div className="p-3.5 lg:p-3 rounded-xl bg-amber-950/40 border border-amber-800/60 text-amber-300 text-sm lg:text-xs flex items-center gap-2">
                <AlertCircle className="w-5 h-5 lg:w-4 lg:h-4 text-amber-400 shrink-0" />
                <span>
                  🔒 <strong>Mijoz ismi qulflangan:</strong> Tahrirlashda faqat mijoz ismini o'zgartirib bo'lmaydi.
                </span>
              </div>
            )}

            <div className="flex items-center gap-2 text-base lg:text-xs font-extrabold lg:font-semibold text-blue-400 uppercase tracking-wider">
              <User className="w-5 h-5 lg:w-4 lg:h-4" />
              <span>Mijoz va Avto Ma&apos;lumotlari</span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Mijoz Ismi (Mandatory - Locked on Edit) */}
              <div>
                <label className="block text-sm lg:text-xs font-extrabold lg:font-medium uppercase lg:normal-case text-slate-200 lg:text-slate-300 mb-2 lg:mb-1.5">
                  Mijoz Ismi <span className="text-red-400 font-bold">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 lg:pl-3 flex items-center pointer-events-none text-slate-500">
                    <User className="w-5 h-5 lg:w-4 lg:h-4" />
                  </div>
                  <input
                    type="text"
                    required
                    disabled={Boolean(initialData)}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Masalan: Alisher Qodirov"
                    className={`w-full min-h-[56px] lg:min-h-0 pl-11 lg:pl-9 pr-3 py-4 lg:py-2.5 ${
                      initialData
                        ? 'bg-slate-950 text-slate-400 border-slate-800 cursor-not-allowed opacity-75'
                        : 'bg-slate-900 border-2 lg:border border-slate-700 text-white focus:outline-none focus:border-blue-500'
                    } ${errors.customerName ? 'border-red-500' : ''} rounded-xl text-lg lg:text-sm font-semibold transition-all`}
                  />
                </div>
                {errors.customerName && (
                  <p className="mt-1.5 text-sm lg:text-xs font-bold text-red-400 flex items-center gap-1">
                    <AlertCircle className="w-4 h-4 lg:w-3 lg:h-3" /> {errors.customerName}
                  </p>
                )}

                {/* Inline suggestion if typing 3+ letters in customer name field */}
                {!initialData && !selectedExistingCustomer && customerName.trim().length >= 3 && (
                  (() => {
                    const inlineMatches = uniqueCustomers
                      .filter((c) =>
                        (c.customerName || '').toLowerCase().includes(customerName.trim().toLowerCase())
                      )
                      .slice(0, 3);
                    if (inlineMatches.length === 0) return null;
                    return (
                      <div className="mt-2 p-3 rounded-xl bg-blue-950/80 border border-blue-800/70 text-xs space-y-2 shadow-lg animate-fadeIn">
                        <div className="text-xs lg:text-[10px] text-blue-300 font-bold flex items-center gap-1.5">
                          <Sparkles className="w-4 h-4 lg:w-3 lg:h-3 text-blue-400" />
                          <span>Eski mijoz topildi (bosing):</span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {inlineMatches.map((match) => (
                            <button
                              key={match.id}
                              type="button"
                              onClick={() => handleSelectExistingCustomer(match.carPlate)}
                              className="min-h-[44px] lg:min-h-0 px-3 py-2 lg:px-2 lg:py-1 rounded-xl lg:rounded-lg bg-blue-900/60 hover:bg-blue-800 text-blue-100 border border-blue-700/60 text-sm lg:text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                            >
                              <User className="w-4 h-4 lg:w-3 lg:h-3 text-blue-400" />
                              <span>{match.customerName} ({match.carPlate})</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })()
                )}
              </div>

              {/* Telefon Nomer (Editable anytime) */}
              <div>
                <label className="block text-sm lg:text-xs font-extrabold lg:font-medium uppercase lg:normal-case text-slate-200 lg:text-slate-300 mb-2 lg:mb-1.5">
                  Telefon Nomer <span className="text-red-400 font-bold">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 lg:pl-3 flex items-center pointer-events-none text-slate-500">
                    <Phone className="w-5 h-5 lg:w-4 lg:h-4" />
                  </div>
                  <input
                    type="text"
                    required
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="+998 90 123 45 67"
                    className={`w-full min-h-[56px] lg:min-h-0 pl-11 lg:pl-9 pr-3 py-4 lg:py-2.5 bg-slate-900 border-2 lg:border border-slate-700 text-white focus:outline-none focus:border-blue-500 ${
                      errors.phoneNumber ? 'border-red-500' : ''
                    } rounded-xl text-lg lg:text-sm font-mono font-bold transition-all`}
                  />
                </div>
                {errors.phoneNumber && (
                  <p className="mt-1.5 text-sm lg:text-xs font-bold text-red-400 flex items-center gap-1">
                    <AlertCircle className="w-4 h-4 lg:w-3 lg:h-3" /> {errors.phoneNumber}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Mashina Raqami (Editable anytime) */}
              <div className="lg:col-span-1">
                <label className="block text-sm lg:text-xs font-extrabold lg:font-medium uppercase lg:normal-case text-slate-200 lg:text-slate-300 mb-2 lg:mb-1.5">
                  Mashina Raqami <span className="text-red-400 font-bold">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={carPlate}
                  onChange={(e) => setCarPlate(e.target.value.toUpperCase())}
                  placeholder="01 A 777 AA"
                  className={`w-full min-h-[56px] lg:min-h-0 px-4 lg:px-3 py-4 lg:py-2.5 bg-slate-900 border-2 lg:border border-slate-700 text-white font-mono font-bold uppercase focus:outline-none focus:border-blue-500 ${
                    errors.carPlate ? 'border-red-500' : ''
                  } rounded-xl text-lg lg:text-sm transition-all`}
                />
                {errors.carPlate && (
                  <p className="mt-1.5 text-sm lg:text-xs font-bold text-red-400 flex items-center gap-1">
                    <AlertCircle className="w-4 h-4 lg:w-3 lg:h-3" /> {errors.carPlate}
                  </p>
                )}
              </div>

              {/* Mashina Modeli (Editable anytime) */}
              <div className="lg:col-span-2">
                <label className="block text-sm lg:text-xs font-extrabold lg:font-medium uppercase lg:normal-case text-slate-200 lg:text-slate-300 mb-2 lg:mb-1.5">
                  Mashina Modeli
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 lg:pl-3 flex items-center pointer-events-none text-slate-500">
                    <Car className="w-5 h-5 lg:w-4 lg:h-4" />
                  </div>
                  <input
                    type="text"
                    value={carModel}
                    onChange={(e) => setCarModel(e.target.value)}
                    placeholder="Masalan: Gentra 1.5, Cobalt LTZ"
                    className="w-full min-h-[56px] lg:min-h-0 pl-11 lg:pl-9 pr-3 py-4 lg:py-2.5 bg-slate-900 border-2 lg:border border-slate-700 text-white focus:outline-none focus:border-blue-500 rounded-xl text-lg lg:text-sm font-semibold transition-all"
                  />
                </div>
              </div>
            </div>

            {/* Quick Car Model Chips */}
            <div>
              <span className="text-xs lg:text-[11px] font-bold uppercase lg:normal-case text-slate-300 lg:text-slate-400 block mb-2">
                Tezkor tanlash:
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:flex lg:flex-wrap gap-2">
                {POPULAR_CAR_MODELS.map((model) => (
                  <button
                    key={model}
                    type="button"
                    onClick={() => setCarModel(model)}
                    className={`min-h-[48px] lg:min-h-0 text-sm lg:text-xs font-extrabold lg:font-bold px-3.5 lg:px-2.5 py-2.5 lg:py-1 rounded-xl lg:rounded-lg border-2 lg:border transition-colors cursor-pointer ${
                      carModel === model
                        ? 'bg-blue-600 border-blue-400 text-white'
                        : 'bg-slate-900 border-slate-700 lg:border-slate-800 text-slate-200 lg:text-slate-400 hover:text-white hover:border-slate-600'
                    }`}
                  >
                    {model}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Section: Technical Details (KM, Replaced Parts, Parts to Replace) */}
          <div className="p-4 sm:p-5 lg:p-4 rounded-2xl lg:rounded-xl bg-slate-950/60 border-2 lg:border border-slate-700/80 lg:border-slate-800/80 space-y-5 lg:space-y-4">
            <div className="flex items-center gap-2 text-base lg:text-xs font-extrabold lg:font-semibold text-emerald-400 uppercase tracking-wider">
              <Gauge className="w-5 h-5 lg:w-4 lg:h-4" />
              <span>Xizmat va Zapchastlar</span>
            </div>

            {/* Service Category Selection (Moy almashtirildi, Zapchast sotildi, or both) */}
            <div className="p-4 lg:p-3.5 rounded-2xl lg:rounded-xl bg-slate-900 border-2 lg:border border-slate-800 space-y-3 lg:space-y-2.5">
              <label className="block text-sm lg:text-xs font-extrabold lg:font-semibold uppercase lg:normal-case text-slate-200 lg:text-slate-300 flex items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 lg:w-4 lg:h-4 text-amber-400" />
                  <span>Xizmat Turi <span className="text-red-400 font-bold">*</span></span>
                </span>
                <span className="text-xs lg:text-[10px] text-blue-400 font-normal hidden lg:inline">Moy yoki Zapchast xizmati</span>
              </label>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 lg:gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsOilChanged(!isOilChanged);
                    if (errors.serviceType) setErrors((e) => ({ ...e, serviceType: '' }));
                  }}
                  className={`min-h-[60px] lg:min-h-0 p-4 lg:p-2.5 rounded-2xl lg:rounded-xl border-2 lg:border text-base lg:text-xs font-black lg:font-bold uppercase lg:normal-case flex items-center justify-center gap-2.5 lg:gap-2 transition-all cursor-pointer ${
                    isOilChanged
                      ? 'bg-amber-950/80 border-amber-500 text-amber-200 shadow-md shadow-amber-900/30'
                      : 'bg-slate-950 border-slate-800 text-slate-300 lg:text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  }`}
                >
                  <span className="text-xl lg:text-base">🛢️</span>
                  <span>Moy Almashtirildi</span>
                  {isOilChanged && <CheckCircle2 className="w-5 h-5 lg:w-4 lg:h-4 text-amber-400 ml-auto" />}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsPartSold(!isPartSold);
                    if (errors.serviceType) setErrors((e) => ({ ...e, serviceType: '' }));
                  }}
                  className={`min-h-[60px] lg:min-h-0 p-4 lg:p-2.5 rounded-2xl lg:rounded-xl border-2 lg:border text-base lg:text-xs font-black lg:font-bold uppercase lg:normal-case flex items-center justify-center gap-2.5 lg:gap-2 transition-all cursor-pointer ${
                    isPartSold
                      ? 'bg-blue-950/80 border-blue-500 text-blue-200 shadow-md shadow-blue-900/30'
                      : 'bg-slate-950 border-slate-800 text-slate-300 lg:text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  }`}
                >
                  <span className="text-xl lg:text-base">⚙️</span>
                  <span>Zapchast Sotildi</span>
                  {isPartSold && <CheckCircle2 className="w-5 h-5 lg:w-4 lg:h-4 text-blue-400 ml-auto" />}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsOilChanged(true);
                    setIsPartSold(true);
                    if (errors.serviceType) setErrors((e) => ({ ...e, serviceType: '' }));
                  }}
                  className={`min-h-[60px] lg:min-h-0 p-4 lg:p-2.5 rounded-2xl lg:rounded-xl border-2 lg:border text-base lg:text-xs font-black lg:font-bold uppercase lg:normal-case flex items-center justify-center gap-2.5 lg:gap-2 transition-all cursor-pointer ${
                    isOilChanged && isPartSold
                      ? 'bg-emerald-950/80 border-emerald-500 text-emerald-200 shadow-md shadow-emerald-900/30'
                      : 'bg-slate-950 border-slate-800 text-slate-300 lg:text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  }`}
                >
                  <span className="text-xl lg:text-base">⚡</span>
                  <span>Ikkalasi Ham</span>
                  {isOilChanged && isPartSold && <CheckCircle2 className="w-5 h-5 lg:w-4 lg:h-4 text-emerald-400 ml-auto" />}
                </button>
              </div>

              {errors.serviceType && (
                <p className="text-sm lg:text-xs text-red-400 flex items-center gap-1.5 font-bold pt-1">
                  <AlertCircle className="w-4 h-4 lg:w-3.5 lg:h-3.5" /> {errors.serviceType}
                </p>
              )}
            </div>

            {/* Km & Service Cost Section - Dynamic based on service selection */}
            <div className="space-y-4 lg:space-y-3">
              {/* Only Oil Changed */}
              {isOilChanged && !isPartSold && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Km - Mandatory */}
                  <div>
                    <label className="block text-sm lg:text-xs font-extrabold lg:font-medium uppercase lg:normal-case text-slate-200 lg:text-slate-300 mb-2 lg:mb-1.5">
                      Yurgan Masofasi (KM) <span className="text-red-400 font-bold">*</span>
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 lg:pl-3 flex items-center pointer-events-none text-slate-500">
                        <Gauge className="w-5 h-5 lg:w-4 lg:h-4" />
                      </div>
                      <input
                        type="number"
                        value={mileageKm}
                        onChange={(e) => {
                          setMileageKm(e.target.value);
                          if (errors.mileageKm) setErrors((err) => ({ ...err, mileageKm: '' }));
                        }}
                        placeholder="Masalan: 125000"
                        className={`w-full min-h-[56px] lg:min-h-0 pl-11 lg:pl-9 pr-12 py-4 lg:py-2.5 bg-slate-900 border-2 lg:border ${
                          errors.mileageKm ? 'border-red-500 ring-1 ring-red-500' : 'border-slate-700'
                        } rounded-xl text-lg lg:text-sm font-mono font-bold text-white focus:outline-none focus:border-amber-500 transition-all`}
                      />
                      <span className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-sm lg:text-xs text-slate-400 font-bold">
                        km
                      </span>
                    </div>
                    {errors.mileageKm && (
                      <p className="mt-1.5 text-sm lg:text-xs font-bold text-red-400 flex items-center gap-1">
                        <AlertCircle className="w-4 h-4 lg:w-3 lg:h-3" /> {errors.mileageKm}
                      </p>
                    )}
                  </div>

                  {/* Oil Cost - Mandatory */}
                  <div>
                    <label className="block text-sm lg:text-xs font-extrabold lg:font-medium uppercase lg:normal-case text-amber-300 mb-2 lg:mb-1.5 flex items-center gap-1.5">
                      <Droplet className="w-4 h-4 lg:w-3.5 lg:h-3.5 text-amber-400" />
                      <span>Moy Narxi (UZS) <span className="text-red-400 font-bold">*</span></span>
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 lg:pl-3 flex items-center pointer-events-none text-amber-500/70">
                        <DollarSign className="w-5 h-5 lg:w-4 lg:h-4" />
                      </div>
                      <input
                        type="number"
                        required
                        value={oilCostUzs}
                        onChange={(e) => {
                          setOilCostUzs(e.target.value);
                          setCostUzs(e.target.value);
                          if (errors.oilCostUzs) setErrors((err) => ({ ...err, oilCostUzs: '' }));
                        }}
                        placeholder="Masalan: 320000"
                        className={`w-full min-h-[56px] lg:min-h-0 pl-11 lg:pl-9 pr-14 py-4 lg:py-2.5 bg-slate-900 border-2 lg:border ${
                          errors.oilCostUzs ? 'border-red-500 ring-1 ring-red-500' : 'border-amber-700/70 lg:border-amber-800/60'
                        } rounded-xl text-lg lg:text-sm font-mono font-bold text-amber-100 focus:outline-none focus:border-amber-500 transition-all`}
                      />
                      <span className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-sm lg:text-xs text-slate-400 font-bold">
                        so&apos;m
                      </span>
                    </div>
                    {errors.oilCostUzs && (
                      <p className="mt-1.5 text-sm lg:text-xs font-bold text-red-400 flex items-center gap-1">
                        <AlertCircle className="w-4 h-4 lg:w-3 lg:h-3" /> {errors.oilCostUzs}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Only Parts Sold */}
              {!isOilChanged && isPartSold && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Km - Optional */}
                  <div>
                    <label className="block text-sm lg:text-xs font-extrabold lg:font-medium uppercase lg:normal-case text-slate-200 lg:text-slate-300 mb-2 lg:mb-1.5">
                      Yurgan Masofasi (KM) <span className="text-blue-400/80 font-normal text-xs">(Ixtiyoriy)</span>
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 lg:pl-3 flex items-center pointer-events-none text-slate-500">
                        <Gauge className="w-5 h-5 lg:w-4 lg:h-4" />
                      </div>
                      <input
                        type="number"
                        value={mileageKm}
                        onChange={(e) => {
                          setMileageKm(e.target.value);
                          if (errors.mileageKm) setErrors((err) => ({ ...err, mileageKm: '' }));
                        }}
                        placeholder="Ixtiyoriy"
                        className="w-full min-h-[56px] lg:min-h-0 pl-11 lg:pl-9 pr-12 py-4 lg:py-2.5 bg-slate-900 border-2 lg:border border-slate-700 rounded-xl text-lg lg:text-sm font-mono font-bold text-white focus:outline-none focus:border-blue-500 transition-all"
                      />
                      <span className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-sm lg:text-xs text-slate-400 font-bold">
                        km
                      </span>
                    </div>
                  </div>

                  {/* Parts Cost - Mandatory */}
                  <div>
                    <label className="block text-sm lg:text-xs font-extrabold lg:font-medium uppercase lg:normal-case text-blue-300 mb-2 lg:mb-1.5 flex items-center gap-1.5">
                      <Wrench className="w-4 h-4 lg:w-3.5 lg:h-3.5 text-blue-400" />
                      <span>Zapchast Narxi (UZS) <span className="text-red-400 font-bold">*</span></span>
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 lg:pl-3 flex items-center pointer-events-none text-blue-500/70">
                        <DollarSign className="w-5 h-5 lg:w-4 lg:h-4" />
                      </div>
                      <input
                        type="number"
                        required
                        value={partsCostUzs}
                        onChange={(e) => {
                          setPartsCostUzs(e.target.value);
                          setCostUzs(e.target.value);
                          if (errors.partsCostUzs) setErrors((err) => ({ ...err, partsCostUzs: '' }));
                        }}
                        placeholder="Masalan: 150000"
                        className={`w-full min-h-[56px] lg:min-h-0 pl-11 lg:pl-9 pr-14 py-4 lg:py-2.5 bg-slate-900 border-2 lg:border ${
                          errors.partsCostUzs ? 'border-red-500 ring-1 ring-red-500' : 'border-blue-700/70 lg:border-blue-800/60'
                        } rounded-xl text-lg lg:text-sm font-mono font-bold text-blue-100 focus:outline-none focus:border-blue-500 transition-all`}
                      />
                      <span className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-sm lg:text-xs text-slate-400 font-bold">
                        so&apos;m
                      </span>
                    </div>
                    {errors.partsCostUzs && (
                      <p className="mt-1.5 text-sm lg:text-xs font-bold text-red-400 flex items-center gap-1">
                        <AlertCircle className="w-4 h-4 lg:w-3 lg:h-3" /> {errors.partsCostUzs}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Both Oil and Parts Selected */}
              {isOilChanged && isPartSold && (
                <div className="space-y-4 lg:space-y-3 p-4 lg:p-3.5 rounded-2xl bg-slate-950/70 border-2 lg:border border-slate-800">
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-3">
                    {/* Km - Mandatory because oil is changed */}
                    <div>
                      <label className="block text-sm lg:text-xs font-extrabold lg:font-medium uppercase lg:normal-case text-slate-200 lg:text-slate-300 mb-2 lg:mb-1.5">
                        Yurgan Masofasi <span className="text-red-400 font-bold">*</span>
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 lg:pl-3 flex items-center pointer-events-none text-slate-500">
                          <Gauge className="w-5 h-5 lg:w-4 lg:h-4" />
                        </div>
                        <input
                          type="number"
                          value={mileageKm}
                          onChange={(e) => {
                            setMileageKm(e.target.value);
                            if (errors.mileageKm) setErrors((err) => ({ ...err, mileageKm: '' }));
                          }}
                          placeholder="125000"
                          className={`w-full min-h-[56px] lg:min-h-0 pl-11 lg:pl-9 pr-12 py-4 lg:py-2 bg-slate-900 border-2 lg:border ${
                            errors.mileageKm ? 'border-red-500 ring-1 ring-red-500' : 'border-slate-700'
                          } rounded-xl text-lg lg:text-sm font-mono font-bold text-white focus:outline-none focus:border-amber-500 transition-all`}
                        />
                        <span className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-sm lg:text-xs text-slate-400 font-bold">
                          km
                        </span>
                      </div>
                      {errors.mileageKm && (
                        <p className="mt-1.5 text-sm lg:text-[11px] font-bold text-red-400 flex items-center gap-1">
                          <AlertCircle className="w-4 h-4 lg:w-3 lg:h-3" /> {errors.mileageKm}
                        </p>
                      )}
                    </div>

                    {/* Moy Narxi - Mandatory */}
                    <div>
                      <label className="block text-sm lg:text-xs font-extrabold lg:font-medium uppercase lg:normal-case text-amber-300 mb-2 lg:mb-1.5 flex items-center gap-1.5">
                        <Droplet className="w-4 h-4 lg:w-3.5 lg:h-3.5 text-amber-400" />
                        <span>Moy Narxi <span className="text-red-400 font-bold">*</span></span>
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          required
                          value={oilCostUzs}
                          onChange={(e) => {
                            const val = e.target.value;
                            setOilCostUzs(val);
                            setCostUzs((Number(val) || 0) + (Number(partsCostUzs) || 0));
                            if (errors.oilCostUzs) setErrors((err) => ({ ...err, oilCostUzs: '' }));
                          }}
                          placeholder="Moy narxi"
                          className={`w-full min-h-[56px] lg:min-h-0 px-4 lg:px-3 py-4 lg:py-2 bg-slate-900 border-2 lg:border ${
                            errors.oilCostUzs ? 'border-red-500 ring-1 ring-red-500' : 'border-amber-700/70 lg:border-amber-800/60'
                          } rounded-xl text-lg lg:text-sm font-mono font-bold text-amber-100 focus:outline-none focus:border-amber-500 transition-all`}
                        />
                      </div>
                      {errors.oilCostUzs && (
                        <p className="mt-1.5 text-sm lg:text-[11px] font-bold text-red-400 flex items-center gap-1">
                          <AlertCircle className="w-4 h-4 lg:w-3 lg:h-3" /> {errors.oilCostUzs}
                        </p>
                      )}
                    </div>

                    {/* Zapchast Narxi - Mandatory */}
                    <div>
                      <label className="block text-sm lg:text-xs font-extrabold lg:font-medium uppercase lg:normal-case text-blue-300 mb-2 lg:mb-1.5 flex items-center gap-1.5">
                        <Wrench className="w-4 h-4 lg:w-3.5 lg:h-3.5 text-blue-400" />
                        <span>Zapchast Narxi <span className="text-red-400 font-bold">*</span></span>
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          required
                          value={partsCostUzs}
                          onChange={(e) => {
                            const val = e.target.value;
                            setPartsCostUzs(val);
                            setCostUzs((Number(oilCostUzs) || 0) + (Number(val) || 0));
                            if (errors.partsCostUzs) setErrors((err) => ({ ...err, partsCostUzs: '' }));
                          }}
                          placeholder="Zapchast narxi"
                          className={`w-full min-h-[56px] lg:min-h-0 px-4 lg:px-3 py-4 lg:py-2 bg-slate-900 border-2 lg:border ${
                            errors.partsCostUzs ? 'border-red-500 ring-1 ring-red-500' : 'border-blue-700/70 lg:border-blue-800/60'
                          } rounded-xl text-lg lg:text-sm font-mono font-bold text-blue-100 focus:outline-none focus:border-blue-500 transition-all`}
                        />
                      </div>
                      {errors.partsCostUzs && (
                        <p className="mt-1.5 text-sm lg:text-[11px] font-bold text-red-400 flex items-center gap-1">
                          <AlertCircle className="w-4 h-4 lg:w-3 lg:h-3" /> {errors.partsCostUzs}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Summary cost calculation badge */}
                  <div className="flex items-center justify-between px-4 py-3 lg:px-3 lg:py-2 bg-slate-900 rounded-xl border border-slate-800 text-sm lg:text-xs">
                    <span className="text-slate-300 lg:text-slate-400 font-bold uppercase lg:normal-case flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 lg:w-3.5 lg:h-3.5 text-emerald-400" />
                      <span>Jami Summa:</span>
                    </span>
                    <span className="font-mono font-black text-emerald-400 text-lg lg:text-sm">
                      {((Number(oilCostUzs) || 0) + (Number(partsCostUzs) || 0)).toLocaleString('uz-UZ')} so&apos;m
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Almashtirilgan Moy */}
            {isOilChanged && (
              <div className="space-y-3 lg:space-y-2 p-4 lg:p-3.5 rounded-2xl bg-amber-950/20 border-2 lg:border border-amber-700/50 lg:border-amber-800/40 relative">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div>
                    <label className="text-base lg:text-xs font-extrabold lg:font-bold uppercase lg:normal-case text-amber-300 flex items-center gap-2 lg:gap-1.5">
                      <Droplet className="w-5 h-5 lg:w-4 lg:h-4 text-amber-400" />
                      <span>Almashtirilgan Moy <span className="text-red-400 font-bold">*</span></span>
                    </label>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {replacedOil && (
                      <button
                        type="button"
                        onClick={() => {
                          setReplacedOil('');
                          setOilLimitNotice('');
                        }}
                        className="min-h-[44px] lg:min-h-0 text-sm lg:text-[11px] font-bold px-3.5 lg:px-2 py-2 lg:py-0.5 rounded-xl lg:rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors cursor-pointer"
                        title="Tozalash"
                      >
                        Tozalash ✕
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setIsOilDropdownOpen(!isOilDropdownOpen);
                        setIsPartsDropdownOpen(false);
                        setIsRecDropdownOpen(false);
                      }}
                      className={`w-full sm:w-auto min-h-[50px] lg:min-h-0 text-sm lg:text-xs px-4 lg:px-2.5 py-3 lg:py-1 rounded-xl border-2 lg:border flex items-center justify-center gap-2 font-extrabold lg:font-semibold uppercase lg:normal-case transition-all cursor-pointer ${
                        isOilDropdownOpen
                          ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md shadow-amber-500/20'
                          : 'bg-amber-950/60 hover:bg-amber-900 text-amber-200 border-amber-700/80'
                      }`}
                    >
                      <span>RO&apos;YXATDAN TANLASH ({selectedOilsArray.length}/2)</span>
                      {isOilDropdownOpen ? <ChevronUp className="w-5 h-5 lg:w-3.5 lg:h-3.5" /> : <ChevronDown className="w-5 h-5 lg:w-3.5 lg:h-3.5" />}
                    </button>
                  </div>
                </div>

                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 lg:pl-3 flex items-center pointer-events-none text-slate-500">
                    <Edit3 className="w-5 h-5 lg:w-4 lg:h-4 text-amber-400/70" />
                  </div>
                  <input
                    type="text"
                    value={replacedOil}
                    onChange={(e) => {
                      setReplacedOil(e.target.value);
                      if (errors.replacedOil) setErrors((err) => ({ ...err, replacedOil: '' }));
                    }}
                    placeholder="Moy nomini yozing yoki tanlang..."
                    className={`w-full min-h-[56px] lg:min-h-0 pl-11 lg:pl-9 pr-12 lg:pr-10 py-4 lg:py-2.5 bg-slate-900 border-2 lg:border ${
                      errors.replacedOil ? 'border-red-500 ring-1 ring-red-500' : 'border-slate-700 focus:border-amber-500'
                    } rounded-xl text-lg lg:text-sm text-amber-200 placeholder-slate-500 focus:outline-none transition-all font-bold lg:font-medium`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setIsOilDropdownOpen(!isOilDropdownOpen);
                      setIsPartsDropdownOpen(false);
                      setIsRecDropdownOpen(false);
                    }}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-amber-400 hover:text-amber-300 cursor-pointer"
                    title="Moylar ro'yxatini ochish/yopish"
                  >
                    {isOilDropdownOpen ? <ChevronUp className="w-6 h-6 lg:w-4 lg:h-4" /> : <ChevronDown className="w-6 h-6 lg:w-4 lg:h-4" />}
                  </button>
                </div>

                {errors.replacedOil && (
                  <p className="mt-1 text-sm lg:text-xs text-red-400 flex items-center gap-1.5 font-bold">
                    <AlertCircle className="w-4 h-4 lg:w-3.5 lg:h-3.5" /> {errors.replacedOil}
                  </p>
                )}

                {/* Scrollable Dropdown Menu for Oils */}
                {isOilDropdownOpen && (
                  <div className="p-3 lg:p-2.5 bg-slate-900 border-2 lg:border border-amber-500/60 rounded-2xl shadow-2xl space-y-3 lg:space-y-2 z-20 animate-fadeIn">
                    <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                      <div className="relative flex-1">
                        <Search className="w-4 h-4 lg:w-3.5 lg:h-3.5 text-slate-500 absolute left-3 top-3.5 lg:top-2.5 pointer-events-none" />
                        <input
                          type="text"
                          value={oilSearchFilter}
                          onChange={(e) => setOilSearchFilter(e.target.value)}
                          placeholder="Moy qidirish..."
                          className="w-full min-h-[46px] lg:min-h-0 pl-9 lg:pl-8 pr-3 py-2.5 lg:py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-base lg:text-xs text-amber-200 placeholder-slate-500 focus:outline-none focus:border-amber-500"
                          autoFocus
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsOilDropdownOpen(false)}
                        className="min-h-[46px] lg:min-h-0 px-4 lg:px-2.5 py-2 lg:py-1 text-sm lg:text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl lg:rounded-lg transition-colors cursor-pointer shrink-0"
                      >
                        Yopish ✕
                      </button>
                    </div>

                    <div className="text-xs lg:text-[11px] text-slate-400 flex items-center justify-between px-1">
                      <span>Ko&apos;pi bilan 2 xil tanlang:</span>
                      <span className="font-mono text-amber-400 font-bold">
                        {selectedOilsArray.length}/2 tanlandi
                      </span>
                    </div>

                    {/* Notice if trying to pick 3rd */}
                    {oilLimitNotice && (
                      <div className="px-3 py-2.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-300 text-sm lg:text-xs flex items-center gap-2 animate-fadeIn">
                        <AlertCircle className="w-5 h-5 lg:w-4 lg:h-4 text-amber-400 shrink-0" />
                        <span className="font-semibold">{oilLimitNotice}</span>
                      </div>
                    )}

                    {/* The scrollable list */}
                    <div className="max-h-64 overflow-y-auto space-y-1.5 lg:space-y-1 pr-1 divide-y divide-slate-800/60">
                      {filteredOilsList.length === 0 ? (
                        <div className="text-center py-5 text-sm lg:text-xs text-slate-500">
                          Moy topilmadi.
                        </div>
                      ) : (
                        filteredOilsList.map((oil) => {
                          const isSelected = selectedOilsArray.some((o) => o.toLowerCase() === oil.toLowerCase());
                          const isLimitReached = selectedOilsArray.length >= 2 && !isSelected;
                          return (
                            <div
                              key={oil}
                              onClick={() => {
                                handleToggleOil(oil);
                              }}
                              className={`min-h-[50px] lg:min-h-0 flex items-center justify-between px-4 lg:px-3 py-3 lg:py-2 rounded-xl text-base lg:text-xs cursor-pointer transition-all ${
                                isSelected
                                  ? 'bg-amber-500 text-slate-950 font-extrabold shadow-md shadow-amber-500/20'
                                  : isLimitReached
                                  ? 'opacity-40 hover:opacity-75 hover:bg-slate-800/50 text-slate-400'
                                  : 'hover:bg-amber-950/40 text-slate-100 hover:text-amber-200 font-semibold'
                              }`}
                            >
                              <div className="flex items-center gap-2.5">
                                <Droplet className={`w-4 h-4 lg:w-3.5 lg:h-3.5 shrink-0 ${isSelected ? 'text-slate-950' : 'text-amber-400'}`} />
                                <span>{oil}</span>
                              </div>
                              {isSelected ? (
                                <span className="flex items-center gap-1 text-xs lg:text-[11px] font-black uppercase">
                                  <Check className="w-5 h-5 lg:w-4 lg:h-4" /> Tanlandi
                                </span>
                              ) : isLimitReached ? (
                                <span className="text-xs lg:text-[10px] text-slate-500 italic">
                                  2 ta to&apos;lgan
                                </span>
                              ) : (
                                <span className="text-xs lg:text-[11px] text-amber-400 font-bold">
                                  + Tanlash
                                </span>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
                      <span className="text-xs lg:text-[10px] text-slate-400">
                        {selectedOilsArray.length === 2 ? "2 xil moy tanlandi" : "Tanlashingiz mumkin"}
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsOilDropdownOpen(false)}
                        className="min-h-[44px] lg:min-h-0 px-5 lg:px-3 py-2 lg:py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-sm lg:text-xs font-black uppercase transition-all shadow-md shadow-amber-500/20 cursor-pointer"
                      >
                        Tayyor
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Almashtirilgan Zapchastlar */}
            {isPartSold && (
              <div className="space-y-3 lg:space-y-2 p-4 lg:p-3.5 rounded-2xl bg-blue-950/20 border-2 lg:border border-blue-700/50 lg:border-blue-800/40 relative">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div>
                    <label className="text-base lg:text-xs font-extrabold lg:font-bold uppercase lg:normal-case text-blue-300 flex items-center gap-2 lg:gap-1.5">
                      <ShoppingBag className="w-5 h-5 lg:w-4 lg:h-4 text-blue-400" />
                      <span>Almashtirilgan Zapchast <span className="text-red-400 font-bold">*</span></span>
                    </label>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {replacedParts && (
                      <button
                        type="button"
                        onClick={() => setReplacedParts('')}
                        className="min-h-[44px] lg:min-h-0 text-sm lg:text-[11px] font-bold px-3.5 lg:px-2 py-2 lg:py-0.5 rounded-xl lg:rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors cursor-pointer"
                        title="Tozalash"
                      >
                        Tozalash ✕
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setIsPartsDropdownOpen(!isPartsDropdownOpen);
                        setIsOilDropdownOpen(false);
                        setIsRecDropdownOpen(false);
                      }}
                      className={`w-full sm:w-auto min-h-[50px] lg:min-h-0 text-sm lg:text-xs px-4 lg:px-2.5 py-3 lg:py-1 rounded-xl border-2 lg:border flex items-center justify-center gap-2 font-extrabold lg:font-semibold uppercase lg:normal-case transition-all cursor-pointer ${
                        isPartsDropdownOpen
                          ? 'bg-blue-600 text-white border-blue-400 shadow-md shadow-blue-600/20'
                          : 'bg-blue-950/60 hover:bg-blue-900 text-blue-200 border-blue-700/80'
                      }`}
                    >
                      <span>RO&apos;YXATDAN TANLASH ({combinedParts.length})</span>
                      {isPartsDropdownOpen ? <ChevronUp className="w-5 h-5 lg:w-3.5 lg:h-3.5" /> : <ChevronDown className="w-5 h-5 lg:w-3.5 lg:h-3.5" />}
                    </button>
                  </div>
                </div>

                <div className="relative">
                  <textarea
                    rows={2}
                    value={replacedParts}
                    onChange={(e) => {
                      setReplacedParts(e.target.value);
                      if (errors.replacedParts) setErrors((err) => ({ ...err, replacedParts: '' }));
                    }}
                    placeholder="Zapchast nomini yozing yoki tanlang..."
                    className={`w-full p-4 lg:p-2.5 bg-slate-900 border-2 lg:border ${
                      errors.replacedParts ? 'border-red-500 ring-1 ring-red-500' : 'border-slate-700 focus:border-blue-500'
                    } rounded-xl text-lg lg:text-sm text-white placeholder-slate-500 focus:outline-none transition-all font-semibold lg:font-medium`}
                  />
                </div>

                {errors.replacedParts && (
                  <p className="mt-1 text-sm lg:text-xs text-red-400 flex items-center gap-1.5 font-bold">
                    <AlertCircle className="w-4 h-4 lg:w-3.5 lg:h-3.5" /> {errors.replacedParts}
                  </p>
                )}

                {/* Scrollable Dropdown Menu for Spare Parts */}
                {isPartsDropdownOpen && (
                  <div className="p-3 lg:p-2.5 bg-slate-900 border-2 lg:border border-blue-500/60 rounded-2xl shadow-2xl space-y-3 lg:space-y-2 z-20 animate-fadeIn">
                    <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                      <div className="relative flex-1">
                        <Search className="w-4 h-4 lg:w-3.5 lg:h-3.5 text-slate-500 absolute left-3 top-3.5 lg:top-2.5 pointer-events-none" />
                        <input
                          type="text"
                          value={partsSearchFilter}
                          onChange={(e) => setPartsSearchFilter(e.target.value)}
                          placeholder="Zapchast qidirish..."
                          className="w-full min-h-[46px] lg:min-h-0 pl-9 lg:pl-8 pr-3 py-2.5 lg:py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-base lg:text-xs text-blue-200 placeholder-slate-500 focus:outline-none focus:border-blue-500"
                          autoFocus
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsPartsDropdownOpen(false)}
                        className="min-h-[46px] lg:min-h-0 px-4 lg:px-2.5 py-2 lg:py-1 text-sm lg:text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl lg:rounded-lg transition-colors cursor-pointer shrink-0"
                      >
                        Yopish ✕
                      </button>
                    </div>

                    <div className="text-xs lg:text-[11px] text-slate-400 flex items-center justify-between px-1">
                      <span>Kerakli zapchastlarni tanlang:</span>
                      <span className="font-mono text-blue-400 font-bold">{filteredPartsList.length} ta</span>
                    </div>

                    {/* The scrollable list */}
                    <div className="max-h-64 overflow-y-auto space-y-1.5 lg:space-y-1 pr-1 divide-y divide-slate-800/60">
                      {filteredPartsList.length === 0 ? (
                        <div className="text-center py-5 text-sm lg:text-xs text-slate-500">
                          Zapchast topilmadi.
                        </div>
                      ) : (
                        filteredPartsList.map((part) => {
                          const isSelected = replacedParts.toLowerCase().includes(part.toLowerCase());
                          return (
                            <div
                              key={part}
                              onClick={() => {
                                handleTogglePart(part);
                              }}
                              className={`min-h-[50px] lg:min-h-0 flex items-center justify-between px-4 lg:px-3 py-3 lg:py-2 rounded-xl text-base lg:text-xs cursor-pointer transition-all ${
                                isSelected
                                  ? 'bg-blue-600 text-white font-extrabold shadow-md shadow-blue-600/20'
                                  : 'hover:bg-blue-950/40 text-slate-100 hover:text-blue-200 font-semibold'
                              }`}
                            >
                              <div className="flex items-center gap-2.5">
                                <Wrench className={`w-4 h-4 lg:w-3.5 lg:h-3.5 shrink-0 ${isSelected ? 'text-white' : 'text-blue-400'}`} />
                                <span>{part}</span>
                              </div>
                              {isSelected ? (
                                <span className="flex items-center gap-1 text-xs lg:text-[11px] font-black uppercase text-white">
                                  <Check className="w-5 h-5 lg:w-4 lg:h-4" /> Tanlandi
                                </span>
                              ) : (
                                <span className="text-xs lg:text-[11px] text-blue-400 font-bold">
                                  + Qo&apos;shish
                                </span>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-800 flex justify-end">
                      <button
                        type="button"
                        onClick={() => setIsPartsDropdownOpen(false)}
                        className="min-h-[44px] lg:min-h-0 px-5 lg:px-3.5 py-2 lg:py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-sm lg:text-xs font-black uppercase transition-all shadow-md shadow-blue-600/20 cursor-pointer"
                      >
                        Tayyor
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Tavsiya va Rejadagi Zapchastlar */}
            <div className="space-y-2.5 lg:space-y-2 relative">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label className="text-sm lg:text-xs font-extrabold lg:font-bold uppercase lg:normal-case text-amber-300 flex items-center gap-2 lg:gap-1.5">
                  <Wrench className="w-4 h-4 lg:w-3.5 lg:h-3.5 text-amber-400" />
                  <span>Tavsiya Zapchastlar (Ixtiyoriy)</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setIsRecDropdownOpen(!isRecDropdownOpen);
                    setIsOilDropdownOpen(false);
                    setIsPartsDropdownOpen(false);
                  }}
                  className={`w-full sm:w-auto min-h-[48px] lg:min-h-0 text-sm lg:text-xs px-4 lg:px-2.5 py-2.5 lg:py-1 rounded-xl border-2 lg:border flex items-center justify-center gap-1.5 font-extrabold lg:font-semibold uppercase lg:normal-case transition-all cursor-pointer ${
                    isRecDropdownOpen
                      ? 'bg-amber-600 text-white border-amber-500 shadow-md shadow-amber-600/20'
                      : 'bg-amber-950/50 hover:bg-amber-900/80 text-amber-300 border-amber-800/70'
                  }`}
                >
                  <span>Tavsiyalar ro&apos;yxatidan tanlash</span>
                  {isRecDropdownOpen ? <ChevronUp className="w-5 h-5 lg:w-3.5 lg:h-3.5" /> : <ChevronDown className="w-5 h-5 lg:w-3.5 lg:h-3.5" />}
                </button>
              </div>

              {isRecDropdownOpen && (
                <div className="p-3 lg:p-2.5 bg-slate-900 border-2 lg:border border-amber-600/50 rounded-2xl shadow-2xl space-y-2 z-20 animate-fadeIn">
                  <div className="text-xs lg:text-[11px] text-slate-400 flex items-center justify-between px-1">
                    <span>Tavsiya qilinadigan ishni bosing:</span>
                    <button
                      type="button"
                      onClick={() => setIsRecDropdownOpen(false)}
                      className="min-h-[40px] lg:min-h-0 px-3 lg:px-2 py-1.5 lg:py-0.5 text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg transition-colors cursor-pointer"
                    >
                      Yopish ✕
                    </button>
                  </div>
                  <div className="max-h-56 overflow-y-auto space-y-1.5 lg:space-y-1 pr-1 divide-y divide-slate-800/60">
                    {POPULAR_RECOMMENDATIONS.map((rec) => {
                      const isSelected = partsToReplace.toLowerCase().includes(rec.toLowerCase());
                      return (
                        <div
                          key={rec}
                          onClick={() => handleAppendToReplace(rec)}
                          className={`min-h-[48px] lg:min-h-0 flex items-center justify-between px-4 lg:px-3 py-3 lg:py-1.5 rounded-xl text-sm lg:text-xs cursor-pointer transition-all ${
                            isSelected
                              ? 'bg-amber-500/30 text-amber-200 font-bold'
                              : 'hover:bg-amber-950/40 text-slate-200 hover:text-amber-200 font-semibold'
                          }`}
                        >
                          <span>{rec}</span>
                          <span className="text-xs lg:text-[11px] text-amber-400 font-extrabold shrink-0 ml-2">{isSelected ? '✓ Qo\'shilgan' : '+ Qo\'shish'}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <textarea
                rows={2}
                value={partsToReplace}
                onChange={(e) => setPartsToReplace(e.target.value)}
                placeholder="Masalan: Orqa amortizator, Remen GRM..."
                className="w-full p-4 lg:p-3 bg-slate-900 border-2 lg:border border-slate-700 rounded-xl text-base lg:text-sm font-medium text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-all"
              />
            </div>

            {/* Qo'shimcha Izoh (Ixtiyoriy) */}
            <div>
              <label className="block text-sm lg:text-xs font-extrabold lg:font-medium uppercase lg:normal-case text-slate-200 lg:text-slate-300 mb-2 lg:mb-1.5">
                Qo&apos;shimcha Izoh (Ixtiyoriy)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Kafolat muddati yoki usta eslatmasi"
                className="w-full min-h-[54px] lg:min-h-0 px-4 lg:px-3 py-3.5 lg:py-2.5 bg-slate-900 border-2 lg:border border-slate-700 rounded-xl text-base lg:text-sm font-medium text-white focus:outline-none focus:border-blue-500 transition-all"
              />
            </div>

            {/* O'rtacha Kelish Oralig'i */}
            <div className="p-4 lg:p-3.5 bg-slate-950/80 border-2 lg:border border-slate-800/90 rounded-2xl space-y-3 lg:space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                <label className="text-sm lg:text-xs font-extrabold lg:font-bold uppercase lg:normal-case text-slate-200 flex items-center gap-2 lg:gap-1.5">
                  <Clock className="w-5 h-5 lg:w-3.5 lg:h-3.5 text-blue-400" />
                  <span>Kelish Oralig&apos;i (Ixtiyoriy)</span>
                </label>
                <span className="text-xs lg:text-[11px] text-slate-400 font-semibold">
                  {visitIntervalDays ? (
                    <span className="text-emerald-400 font-bold">{visitIntervalDays} kundan keyin eslatiladi</span>
                  ) : (
                    'Standart: 30 kun'
                  )}
                </span>
              </div>

              {/* Interval Presets */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap items-stretch lg:items-center gap-2.5 lg:gap-1.5">
                {[
                  { days: 7, label: "1 haftada bir (7 kun)" },
                  { days: 14, label: "2 haftada bir (14 kun)" },
                  { days: 21, label: "3 haftada bir (21 kun)" },
                  { days: 30, label: "1 oyda bir (30 kun)" },
                  { days: 60, label: "2 oyda bir (60 kun)" },
                  { days: 90, label: "3 oyda bir (90 kun)" },
                ].map((preset) => {
                  const isSelected = !isCustomInterval && visitIntervalDays === preset.days;
                  return (
                    <button
                      key={preset.days}
                      type="button"
                      onClick={() => {
                        if (isSelected) {
                          setVisitIntervalDays('');
                        } else {
                          setIsCustomInterval(false);
                          setVisitIntervalDays(preset.days);
                          setCustomIntervalInput('');
                        }
                      }}
                      className={`min-h-[50px] lg:min-h-0 text-sm lg:text-xs px-4 lg:px-2.5 py-3 lg:py-1.5 rounded-xl border-2 lg:border font-extrabold lg:font-medium uppercase lg:normal-case transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-blue-600 border-blue-400 text-white font-bold shadow-md shadow-blue-600/30'
                          : 'bg-slate-900 border-slate-700 text-slate-200 lg:text-slate-300 hover:text-white hover:bg-slate-800'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}

                {/* Custom Days Input Toggle Button */}
                <button
                  type="button"
                  onClick={() => {
                    const next = !isCustomInterval;
                    setIsCustomInterval(next);
                    if (next && customIntervalInput) {
                      setVisitIntervalDays(Number(customIntervalInput));
                    }
                  }}
                  className={`min-h-[50px] lg:min-h-0 text-sm lg:text-xs px-4 lg:px-2.5 py-3 lg:py-1.5 rounded-xl border-2 lg:border font-extrabold lg:font-medium uppercase lg:normal-case transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    isCustomInterval
                      ? 'bg-indigo-600 border-indigo-400 text-white font-bold shadow-md shadow-indigo-600/30'
                      : 'bg-slate-900 border-slate-700 text-slate-200 lg:text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <span>Qo&apos;lda kun kiritish</span>
                </button>

                {visitIntervalDays !== '' && (
                  <button
                    type="button"
                    onClick={() => {
                      setVisitIntervalDays('');
                      setIsCustomInterval(false);
                      setCustomIntervalInput('');
                    }}
                    className="min-h-[44px] lg:min-h-0 text-xs lg:text-[11px] font-bold px-3 py-2 lg:py-1 rounded-xl lg:rounded-lg text-slate-300 lg:text-slate-400 hover:text-rose-400 hover:bg-rose-950/30 transition-all cursor-pointer lg:ml-auto"
                    title="Oraliqni tozalash"
                  >
                    Tozalash ✕
                  </button>
                )}
              </div>

              {/* Custom Interval Input */}
              {isCustomInterval && (
                <div className="flex items-center gap-3 pt-2 animate-fadeIn">
                  <span className="text-sm lg:text-xs text-indigo-300 font-bold">Kunlar soni:</span>
                  <input
                    type="number"
                    min="1"
                    max="365"
                    value={customIntervalInput}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCustomIntervalInput(val);
                      setVisitIntervalDays(val ? Number(val) : '');
                    }}
                    placeholder="45"
                    className="w-36 min-h-[50px] lg:min-h-0 px-4 lg:px-3 py-3 lg:py-1.5 bg-slate-900 border-2 lg:border border-indigo-500/80 rounded-xl text-lg lg:text-xs font-mono font-bold text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                  <span className="text-sm lg:text-xs text-indigo-300 font-bold">kun</span>
                </div>
              )}
            </div>

            {/* Selected Existing Customer Service History (Pastda Barcha Tarixi) */}
            {customerPastHistory.length > 0 && (
              <div className="p-4 bg-slate-950/90 border-2 lg:border border-blue-900/60 rounded-2xl space-y-3 shadow-inner">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5 lg:gap-2">
                    <div className="p-2 lg:p-1.5 rounded-xl lg:rounded-lg bg-blue-600/20 text-blue-400 border border-blue-500/30">
                      <History className="w-5 h-5 lg:w-4 lg:h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm lg:text-xs font-extrabold lg:font-bold text-white flex items-center gap-2 flex-wrap">
                        <span className="uppercase lg:normal-case">Mijozning Barcha Xizmatlar Tarixi:</span>
                        <span className="px-2.5 lg:px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 text-xs lg:text-[10px] font-mono font-bold border border-blue-500/30">
                          {customerPastHistory.length} ta xizmat
                        </span>
                      </h4>
                      <p className="text-xs lg:text-[11px] text-slate-400 hidden lg:block">
                        Tanlangan avtomobil uchun bazada mavjud barcha yozuvlar
                      </p>
                    </div>
                  </div>
                </div>

                <div className="max-h-60 lg:max-h-56 overflow-y-auto space-y-2.5 lg:space-y-2 pr-1 divide-y divide-slate-800/80">
                  {customerPastHistory.map((h, i) => (
                    <div key={h.id || i} className="pt-2.5 lg:pt-2 text-sm lg:text-xs space-y-1.5 lg:space-y-1">
                      <div className="flex items-center justify-between gap-2 flex-wrap text-xs lg:text-[11px]">
                        <span className="font-semibold text-slate-200 flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-slate-500">#{i + 1}</span>
                          <span className="text-white font-bold lg:font-medium">{new Date(h.createdAt).toLocaleDateString('uz-UZ')}</span>
                          {h.mileageKm ? (
                            <span className="font-mono text-slate-200 lg:text-slate-300 bg-slate-900 px-2 lg:px-1.5 py-0.5 rounded border border-slate-800">
                              {Number(h.mileageKm).toLocaleString('uz-UZ')} km
                            </span>
                          ) : null}
                          {h.visitIntervalDays ? (
                            <span className="text-xs lg:text-[10px] text-blue-400 bg-blue-950/60 px-2 lg:px-1.5 py-0.5 rounded border border-blue-800/50">
                              Oraliq: {h.visitIntervalDays} kun
                            </span>
                          ) : null}
                        </span>
                        <span className="font-mono font-extrabold lg:font-bold text-emerald-400 text-sm lg:text-xs">
                          {h.costUzs ? `${Number(h.costUzs).toLocaleString('uz-UZ')} so'm` : '0 so\'m'}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 lg:gap-2 text-xs lg:text-[11px] text-slate-200 lg:text-slate-300 bg-slate-900/70 p-3 lg:p-2.5 rounded-xl border border-slate-800/80">
                        <div>
                          <span className="text-slate-400 lg:text-slate-500 text-xs lg:text-[10px] block">Quyilgan Moy:</span>
                          <span className="text-amber-300 font-bold lg:font-medium">{h.replacedOil || '—'}</span>
                          {h.oilCostUzs ? (
                            <span className="text-xs lg:text-[10px] text-amber-400/80 block font-mono">
                              ({Number(h.oilCostUzs).toLocaleString('uz-UZ')} so'm)
                            </span>
                          ) : null}
                        </div>
                        <div>
                          <span className="text-slate-400 lg:text-slate-500 text-xs lg:text-[10px] block">O'rnatilgan Zapchast:</span>
                          <span className="text-blue-300 font-bold lg:font-medium">{h.replacedParts || '—'}</span>
                          {h.partsCostUzs ? (
                            <span className="text-xs lg:text-[10px] text-blue-400/80 block font-mono">
                              ({Number(h.partsCostUzs).toLocaleString('uz-UZ')} so'm)
                            </span>
                          ) : null}
                        </div>
                        {h.partsToReplace && (
                          <div className="col-span-full pt-1.5 lg:pt-1 border-t border-slate-800/50">
                            <span className="text-amber-400 text-xs lg:text-[10px] block font-semibold">Tavsiya qilingan zapchast:</span>
                            <span className="text-amber-300">{h.partsToReplace}</span>
                          </div>
                        )}
                        {h.notes && (
                          <div className="col-span-full text-slate-400 italic text-xs lg:text-[10px]">
                            Izoh: {h.notes}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Buttons */}
          <div className="pt-3 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3 border-t border-slate-800 sticky bottom-0 bg-slate-900 pb-2 lg:pb-0">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto min-h-[52px] lg:min-h-0 px-5 py-3.5 lg:py-2.5 rounded-xl border-2 lg:border border-slate-700 text-slate-200 hover:bg-slate-800 hover:text-white transition-colors text-base lg:text-sm font-extrabold uppercase lg:normal-case cursor-pointer"
            >
              Bekor qilish
            </button>
            <button
              type="submit"
              className="w-full sm:w-auto min-h-[56px] lg:min-h-0 px-6 py-4 lg:py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 active:from-blue-700 active:to-indigo-700 text-white font-black uppercase lg:normal-case text-base lg:text-sm shadow-lg shadow-blue-600/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Save className="w-5 h-5 lg:w-4 lg:h-4" />
              <span>{initialData ? "Saqlash" : "Bazaga Qo'shish"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};


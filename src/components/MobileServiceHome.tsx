import React, { useState, useMemo } from 'react';
import { ServiceRecord } from '../types';
import { RecordsList } from './RecordsList';
import { createAdminLog } from '../lib/adminSession';
import {
  getOverdueOilCustomers,
  getOilReminderSmsHref,
  OIL_REMINDER_SMS_TEMPLATE,
} from '../lib/oilUtils';
import {
  Wifi,
  WifiOff,
  LogOut,
  Plus,
  Droplet,
  Table,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Phone,
  PhoneCall,
  MessageSquare,
  History,
  Car,
  Clock,
  Check,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Copy,
  FileText,
} from 'lucide-react';

interface MobileServiceHomeProps {
  username: string;
  isOnline: boolean;
  offlineRecordsCount: number;
  records: ServiceRecord[];
  onLogout: () => void;
  onOpenNewModal: () => void;
  onNewServiceForCustomer: (carPlate: string) => void;
  onEdit: (record: ServiceRecord) => void;
  onDelete: (id: string) => void;
  onPrint: (record: ServiceRecord) => void;
  onSelectCustomer: (carPlate: string, customerName?: string) => void;
  onSyncRecord: (id: string) => void;
  onSyncAllOffline: () => void;
  onToggleReminder: (
    recordId: string,
    type: 'call' | 'sms',
    customerName: string,
    carPlate: string
  ) => void;
}

type ContactFilter = 'all' | 'unmarked' | 'called' | 'sms';

function formatShortTimestamp(isoDate?: string): string {
  if (!isoDate) return '';
  const d = new Date(isoDate);
  if (isNaN(d.getTime())) return '';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${day}.${month} ${hours}:${minutes}`;
}

export const MobileServiceHome: React.FC<MobileServiceHomeProps> = ({
  username,
  isOnline,
  offlineRecordsCount,
  records,
  onLogout,
  onOpenNewModal,
  onNewServiceForCustomer,
  onEdit,
  onDelete,
  onPrint,
  onSelectCustomer,
  onSyncRecord,
  onSyncAllOffline,
  onToggleReminder,
}) => {
  const [isOverdueExpanded, setIsOverdueExpanded] = useState(false);
  const [isTableExpanded, setIsTableExpanded] = useState(false);
  const [contactFilter, setContactFilter] = useState<ContactFilter>('all');
  const [showTemplate, setShowTemplate] = useState(false);
  const [copiedTemplate, setCopiedTemplate] = useState(false);

  const overdueCustomers = useMemo(() => {
    return getOverdueOilCustomers(records);
  }, [records]);

  const todayCount = useMemo(() => {
    const today = new Date();
    return records.filter((r) => {
      const d = new Date(r.createdAt);
      return (
        d.getFullYear() === today.getFullYear() &&
        d.getMonth() === today.getMonth() &&
        d.getDate() === today.getDate()
      );
    }).length;
  }, [records]);

  const contactStats = useMemo(() => {
    let calledCount = 0;
    let smsCount = 0;
    let unmarkedCount = 0;
    overdueCustomers.forEach((item) => {
      const hasCall = Boolean(item.latestOilRecord.reminderCalledAt);
      const hasSms = Boolean(item.latestOilRecord.reminderSmsSentAt);
      if (hasCall) calledCount += 1;
      if (hasSms) smsCount += 1;
      if (!hasCall && !hasSms) unmarkedCount += 1;
    });
    return { calledCount, smsCount, unmarkedCount };
  }, [overdueCustomers]);

  const filteredOverdueList = useMemo(() => {
    if (contactFilter === 'unmarked') {
      return overdueCustomers.filter(
        (item) =>
          !item.latestOilRecord.reminderCalledAt &&
          !item.latestOilRecord.reminderSmsSentAt
      );
    }
    if (contactFilter === 'called') {
      return overdueCustomers.filter((item) =>
        Boolean(item.latestOilRecord.reminderCalledAt)
      );
    }
    if (contactFilter === 'sms') {
      return overdueCustomers.filter((item) =>
        Boolean(item.latestOilRecord.reminderSmsSentAt)
      );
    }
    return overdueCustomers;
  }, [overdueCustomers, contactFilter]);

  const handleOpenNew = async () => {
    await createAdminLog(
      'Tugma Bosildi',
      "Yangi mijoz qo'shish formasi ochildi (Mobil)",
      username
    );
    onOpenNewModal();
  };

  const handleToggleOverdue = async () => {
    const next = !isOverdueExpanded;
    setIsOverdueExpanded(next);
    if (next) {
      await createAdminLog(
        "Moy Vaqti O'tganlar Ko'rildi",
        "Mobil ekranda moy almashtirish vaqti kelganlar ro'yxati ochildi",
        username
      );
    }
  };

  const handleToggleTable = async () => {
    const next = !isTableExpanded;
    setIsTableExpanded(next);
    if (next) {
      await createAdminLog(
        "Bugungi Jadval Ko'rildi",
        'Mobil ekranda bugungi almashgan jadval ochildi',
        username
      );
    }
  };

  const handleCopyTemplate = () => {
    try {
      navigator.clipboard.writeText(OIL_REMINDER_SMS_TEMPLATE);
      setCopiedTemplate(true);
      setTimeout(() => setCopiedTemplate(false), 2000);
    } catch {}
  };

  return (
    <div className="w-full min-h-screen bg-slate-950 px-3 sm:px-4 py-4 space-y-3">
      {/* 1-TUGMA: INTERNET STATUSI (BOSILMAYDI) */}
      <div
        role="status"
        aria-disabled="true"
        className={`w-full min-h-[64px] px-5 py-4 rounded-2xl border-2 flex items-center justify-between gap-3 select-none pointer-events-none ${
          isOnline
            ? 'bg-emerald-950/60 border-emerald-700/70 text-emerald-300'
            : 'bg-amber-950/80 border-amber-700 text-amber-300'
        }`}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          {isOnline ? (
            <Wifi className="w-6 h-6 text-emerald-400 shrink-0" />
          ) : (
            <WifiOff className="w-6 h-6 text-amber-400 shrink-0" />
          )}
          <span className="text-base sm:text-lg font-extrabold uppercase tracking-wide truncate">
            {isOnline ? 'INTERNET: ONLINE' : 'INTERNET: OFFLINE'}
          </span>
        </div>
        <span className="text-xs sm:text-sm font-mono font-bold uppercase shrink-0">
          {offlineRecordsCount > 0
            ? `${offlineRecordsCount} TA OFFLINE`
            : isOnline
            ? 'ULANGAN'
            : "TARMOQ YO'Q"}
        </span>
      </div>

      {/* 2-TUGMA: PROFILDAN CHIQISH */}
      <button
        type="button"
        onClick={onLogout}
        className="w-full min-h-[64px] px-5 py-4 rounded-2xl bg-slate-900 hover:bg-red-950/60 active:bg-red-950/80 border-2 border-red-800/70 text-red-300 flex items-center justify-between gap-3 transition-all cursor-pointer active:scale-[0.99]"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <LogOut className="w-6 h-6 text-red-400 shrink-0" />
          <span className="text-base sm:text-lg font-extrabold uppercase tracking-wide text-left">
            PROFILDAN CHIQISH
          </span>
        </div>
        <ChevronRight className="w-6 h-6 text-red-400/80 shrink-0" />
      </button>

      {/* 3-TUGMA: YANGI MIJOZ QO'SHISH */}
      <button
        type="button"
        onClick={handleOpenNew}
        className="w-full min-h-[68px] px-5 py-4 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 active:from-blue-700 active:to-indigo-700 border-2 border-blue-400/50 text-white shadow-lg shadow-blue-600/25 flex items-center justify-between gap-3 transition-all cursor-pointer active:scale-[0.99]"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <Plus className="w-7 h-7 text-white shrink-0" />
          <span className="text-base sm:text-lg font-black uppercase tracking-wide text-left">
            YANGI MIJOZ QO&apos;SHISH
          </span>
        </div>
        <ChevronRight className="w-6 h-6 text-white/90 shrink-0" />
      </button>

      {/* 4-TUGMA: MOY ALMASHTIRISH VAQTI KELGANLAR (PASTDA KENGAYIB CHIQADI) */}
      <div className="w-full space-y-2.5">
        <button
          type="button"
          onClick={handleToggleOverdue}
          aria-expanded={isOverdueExpanded}
          className={`w-full min-h-[64px] px-5 py-4 rounded-2xl border-2 flex items-center justify-between gap-3 transition-all cursor-pointer active:scale-[0.99] ${
            isOverdueExpanded
              ? 'bg-amber-950/80 border-amber-500 text-amber-200 shadow-lg shadow-amber-950/50'
              : 'bg-amber-950/40 hover:bg-amber-950/60 border-amber-600/60 text-amber-200'
          }`}
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <Droplet className="w-6 h-6 text-amber-400 shrink-0" />
            <span className="text-base sm:text-lg font-extrabold uppercase tracking-wide text-left">
              MOY ALMASHTIRISH VAQTI KELGANLAR
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono font-black text-lg text-amber-300 tabular-nums">
              {overdueCustomers.length}
            </span>
            {isOverdueExpanded ? (
              <ChevronUp className="w-6 h-6 text-amber-400" />
            ) : (
              <ChevronDown className="w-6 h-6 text-amber-400" />
            )}
          </div>
        </button>

        {isOverdueExpanded && (
          <div className="w-full bg-slate-900 border border-amber-600/40 rounded-2xl p-3 sm:p-4 space-y-3">
            {/* Filter & SMS Template Controls */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => setContactFilter('all')}
                  className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold uppercase border cursor-pointer ${
                    contactFilter === 'all'
                      ? 'bg-amber-500/25 text-amber-200 border-amber-500'
                      : 'bg-slate-950 text-slate-400 border-slate-800'
                  }`}
                >
                  Barchasi ({overdueCustomers.length})
                </button>
                <button
                  type="button"
                  onClick={() => setContactFilter('unmarked')}
                  className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold uppercase border cursor-pointer ${
                    contactFilter === 'unmarked'
                      ? 'bg-slate-700 text-white border-slate-500'
                      : 'bg-slate-950 text-slate-400 border-slate-800'
                  }`}
                >
                  Belgilanmagan ({contactStats.unmarkedCount})
                </button>
                <button
                  type="button"
                  onClick={() => setContactFilter('called')}
                  className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold uppercase border flex items-center gap-1.5 cursor-pointer ${
                    contactFilter === 'called'
                      ? 'bg-emerald-500/25 text-emerald-200 border-emerald-500'
                      : 'bg-slate-950 text-slate-400 border-slate-800'
                  }`}
                >
                  <PhoneCall className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Qo&apos;ng&apos;iroq ({contactStats.calledCount})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setContactFilter('sms')}
                  className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold uppercase border flex items-center gap-1.5 cursor-pointer ${
                    contactFilter === 'sms'
                      ? 'bg-sky-500/25 text-sky-200 border-sky-500'
                      : 'bg-slate-950 text-slate-400 border-slate-800'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5 text-sky-400" />
                  <span>SMS ({contactStats.smsCount})</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowTemplate((prev) => !prev)}
                className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold uppercase border border-slate-700 bg-slate-950 text-amber-300 flex items-center gap-1.5 cursor-pointer"
              >
                <FileText className="w-4 h-4 text-amber-400" />
                <span>SMS Shabloni</span>
              </button>
            </div>

            {showTemplate && (
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-amber-300">
                    SMS Xabar Shabloni
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyTemplate}
                    className="px-3 py-1.5 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/40 text-xs font-bold uppercase flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedTemplate ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Nusxalandi</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Nusxa olish</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="text-xs text-slate-200 font-sans whitespace-pre-wrap bg-slate-900 p-3 rounded-lg border border-slate-800 leading-relaxed">
                  {OIL_REMINDER_SMS_TEMPLATE}
                </pre>
              </div>
            )}

            {/* Overdue Customer Cards */}
            {filteredOverdueList.length === 0 ? (
              <div className="text-center py-8 bg-slate-950 rounded-xl border border-slate-800">
                <p className="text-sm font-bold text-slate-400 uppercase">
                  Moy almashtirish vaqti kelgan mijozlar topilmadi
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredOverdueList.map((item) => {
                  const {
                    key,
                    plate,
                    customerName,
                    phoneNumber,
                    carModel,
                    latestOilRecord,
                    daysAgo,
                    thresholdDays,
                    isCustomInterval,
                  } = item;
                  const formattedPhone =
                    phoneNumber || latestOilRecord.phoneNumber || '';
                  const cleanPhone = formattedPhone.replace(/\s+/g, '');
                  const isCalled = Boolean(latestOilRecord.reminderCalledAt);
                  const isSmsSent = Boolean(latestOilRecord.reminderSmsSentAt);
                  const isCritical =
                    daysAgo >= thresholdDays * 2 || daysAgo >= 90;
                  const isWarning =
                    !isCritical &&
                    (daysAgo >= thresholdDays + 15 || daysAgo >= 60);

                  return (
                    <div
                      key={key}
                      className={`bg-slate-950 border rounded-2xl p-4 space-y-3 ${
                        isCalled || isSmsSent
                          ? 'border-emerald-500/50'
                          : 'border-slate-800'
                      }`}
                    >
                      {/* Customer Title & Days Overdue */}
                      <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-3">
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <Car className="w-4 h-4 text-amber-400 shrink-0" />
                            <h3 className="text-base font-extrabold text-white uppercase">
                              {customerName}
                            </h3>
                          </div>
                          <div className="flex items-center gap-2 flex-wrap text-xs text-slate-300 font-mono">
                            <span className="font-bold text-blue-300 bg-slate-900 px-2 py-0.5 rounded border border-slate-700">
                              {plate}
                            </span>
                            {carModel && (
                              <span className="text-slate-400 font-sans font-semibold">
                                {carModel}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-extrabold uppercase border ${
                              isCritical
                                ? 'bg-red-950 text-red-300 border-red-700'
                                : isWarning
                                ? 'bg-orange-950 text-orange-300 border-orange-700'
                                : 'bg-amber-950 text-amber-300 border-amber-700'
                            }`}
                          >
                            {isCritical ? (
                              <ShieldAlert className="w-3.5 h-3.5" />
                            ) : isWarning ? (
                              <AlertTriangle className="w-3.5 h-3.5" />
                            ) : (
                              <Clock className="w-3.5 h-3.5" />
                            )}
                            <span>{daysAgo} KUN</span>
                          </span>
                          {isCustomInterval && (
                            <span className="block text-[11px] text-slate-400 font-mono mt-1">
                              Oraliq: {thresholdDays} kun
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Oil & Mileage Summary */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs bg-slate-900 p-3 rounded-xl border border-slate-800">
                        <div>
                          <span className="text-slate-400 block">
                            Oxirgi moy:
                          </span>
                          <strong className="text-amber-300 font-bold text-sm">
                            {latestOilRecord.replacedOil ||
                              latestOilRecord.replacedParts ||
                              'Moy almashtirildi'}
                          </strong>
                        </div>
                        <div>
                          <span className="text-slate-400 block">
                            Oxirgi sana:
                          </span>
                          <strong className="text-slate-200 font-bold text-sm">
                            {new Date(
                              latestOilRecord.createdAt
                            ).toLocaleDateString('uz-UZ')}
                            {latestOilRecord.mileageKm
                              ? ` · ${Number(
                                  latestOilRecord.mileageKm
                                ).toLocaleString('uz-UZ')} km`
                              : ''}
                          </strong>
                        </div>
                      </div>

                      {/* Reminder Status Toggles */}
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            onToggleReminder(
                              latestOilRecord.id,
                              'call',
                              customerName,
                              plate
                            )
                          }
                          className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-extrabold uppercase flex items-center justify-center gap-1.5 border cursor-pointer ${
                            isCalled
                              ? 'bg-emerald-600/25 text-emerald-300 border-emerald-500'
                              : 'bg-slate-900 text-slate-300 border-slate-700'
                          }`}
                        >
                          {isCalled ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          ) : (
                            <PhoneCall className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                          <span>
                            Telefon Qilindi
                            {latestOilRecord.reminderCalledAt
                              ? ` (${formatShortTimestamp(
                                  latestOilRecord.reminderCalledAt
                                )})`
                              : ''}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            onToggleReminder(
                              latestOilRecord.id,
                              'sms',
                              customerName,
                              plate
                            )
                          }
                          className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-extrabold uppercase flex items-center justify-center gap-1.5 border cursor-pointer ${
                            isSmsSent
                              ? 'bg-sky-600/25 text-sky-300 border-sky-500'
                              : 'bg-slate-900 text-slate-300 border-slate-700'
                          }`}
                        >
                          {isSmsSent ? (
                            <CheckCircle2 className="w-4 h-4 text-sky-400 shrink-0" />
                          ) : (
                            <MessageSquare className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                          <span>
                            SMS Yuborildi
                            {latestOilRecord.reminderSmsSentAt
                              ? ` (${formatShortTimestamp(
                                  latestOilRecord.reminderSmsSentAt
                                )})`
                              : ''}
                          </span>
                        </button>
                      </div>

                      {/* Action Buttons */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                        {formattedPhone && (
                          <>
                            <a
                              href={`tel:${cleanPhone}`}
                              className="min-h-[44px] px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs uppercase rounded-xl flex items-center justify-center gap-1.5"
                            >
                              <Phone className="w-4 h-4" />
                              <span>QO&apos;NG&apos;IROQ</span>
                            </a>
                            <a
                              href={getOilReminderSmsHref(formattedPhone)}
                              className="min-h-[44px] px-3 py-2 bg-amber-600 hover:bg-amber-500 text-white font-extrabold text-xs uppercase rounded-xl flex items-center justify-center gap-1.5"
                            >
                              <MessageSquare className="w-4 h-4" />
                              <span>SMS XABAR</span>
                            </a>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => onSelectCustomer(plate, customerName)}
                          className="min-h-[44px] px-3 py-2 bg-slate-800 hover:bg-slate-700 text-blue-300 font-extrabold text-xs uppercase rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <History className="w-4 h-4" />
                          <span>TARIX</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onNewServiceForCustomer(plate)}
                          className="min-h-[44px] px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs uppercase rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          <span>YANGI XIZMAT</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 5-TUGMA: BUGUNGI ALMASHGAN JADVAL (PASTDA JADVAL VA QIDIRISH CHIQADI) */}
      <div className="w-full space-y-2.5">
        <button
          type="button"
          onClick={handleToggleTable}
          aria-expanded={isTableExpanded}
          className={`w-full min-h-[64px] px-5 py-4 rounded-2xl border-2 flex items-center justify-between gap-3 transition-all cursor-pointer active:scale-[0.99] ${
            isTableExpanded
              ? 'bg-emerald-950/80 border-emerald-500 text-emerald-200 shadow-lg shadow-emerald-950/50'
              : 'bg-emerald-950/40 hover:bg-emerald-950/60 border-emerald-600/60 text-emerald-200'
          }`}
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <Table className="w-6 h-6 text-emerald-400 shrink-0" />
            <span className="text-base sm:text-lg font-extrabold uppercase tracking-wide text-left">
              BUGUNGI ALMASHGAN JADVAL
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono font-black text-lg text-emerald-300 tabular-nums">
              {todayCount}
            </span>
            {isTableExpanded ? (
              <ChevronUp className="w-6 h-6 text-emerald-400" />
            ) : (
              <ChevronDown className="w-6 h-6 text-emerald-400" />
            )}
          </div>
        </button>

        {isTableExpanded && (
          <div className="w-full pt-1">
            <RecordsList
              records={records}
              username={username}
              onEdit={onEdit}
              onDelete={onDelete}
              onPrint={onPrint}
              onOpenNewModal={onOpenNewModal}
              onSelectCustomer={onSelectCustomer}
              onSyncRecord={onSyncRecord}
              onSyncAllOffline={onSyncAllOffline}
            />
          </div>
        )}
      </div>
    </div>
  );
};

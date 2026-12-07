
import React, { useState, useEffect, useRef, useMemo, Component, useCallback } from 'react';
import { 
  User, LogOut, Printer, Plus, Trash2, Edit, CheckCircle, 
  Clock, Smartphone, Settings, BarChart3, Search, X, Upload, 
  Phone, MessageCircle, Check, Download, Database, 
  Wallet, CheckSquare, Store, CreditCard, Banknote, ShieldAlert, Lock, ArrowRight, Copy, ShieldCheck, Users, Calendar, FileText, ImageIcon as ImageIcon,
  AlertTriangle, Info, Key, KeyRound,
  PieChart, DollarSign, Home, Loader2, RefreshCw, Save, History, RotateCcw, ImageIcon as ImgIcon,
  TrendingUp, Landmark, Globe, Cloud, Activity, Maximize, Minimize,
  Trophy, TrendingDown, ListFilter, Image as ImageIconLucide, Play,
  Layers, LayoutDashboard, ArrowDownLeft, Wrench as Tool, Monitor,
  Zap, FileQuestion, BookOpen, ShieldQuestion, Cpu, ShieldX, ChevronLeft, ChevronRight, FileWarning, FileBarChart, History as HistoryIcon, FileSearch, Timer, FileSpreadsheet, Code, WifiOff, ClipboardCheck, MessageSquare, Activity as ActivityIcon,
  Receipt, HandCoins, QrCode, GripVertical, ArrowUp, ArrowDown, ArrowLeft, Move, Minus, ZoomIn, ZoomOut,
  Star, Bookmark, Share2, XCircle,
  Building, MapPin, Navigation, Send, Bike, Sparkles, ExternalLink, ClipboardPaste
} from 'lucide-react';
import { Button } from './components/Button';
import { Input } from './components/Input';
import { Employee, Device, AttendanceRecord, AppSettings, UserRole, DeviceStatus, PaymentMethod, Expense, ExpenseType, ToastProps, DeviceFilter, CategoryConfig, DebtPayment, ReceiptSettings, ReceiptSectionId, ReceiptItemId, ReceiptElementOffset } from './types';
import { motion, AnimatePresence, Reorder } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import QRCode from 'qrcode';
import { 
  getStoredLicense, 
  verifyRemoteLicenseStatus, 
  activateWithCode,
  LicenseState, 
  getDaysRemaining, 
  formatDurationLabel 
} from './services/licenseService';

declare var html2canvas: any;

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState;
  props: ErrorBoundaryProps;

  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.props = props;
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() { return { hasError: true }; }
  componentDidCatch(error: any, errorInfo: any) { console.error("App Crash:", error, errorInfo); }
  handleReset = () => {
    if (window.confirm('هل تريد مسح البيانات المؤقتة وإعادة التشغيل؟ (لن يتم مسح الإعدادات الرئيسية)')) {
      const settings = localStorage.getItem('mobifix_settings');
      localStorage.clear();
      if (settings) localStorage.setItem('mobifix_settings', settings);
      window.location.reload();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-6 text-center" dir="rtl">
          <div className="w-24 h-24 bg-red-500/10 text-red-500 rounded-full flex items-center justify-center mb-6 animate-pulse">
            <ShieldAlert size={48} />
          </div>
          <h1 className="text-2xl font-black text-white mb-4">عذراً، حدث خطأ غير متوقع</h1>
          <p className="text-slate-400 mb-8 max-w-md">لقد واجه النظام مشكلة تقنية. يرجى إعادة تحميل الصفحة للمتابعة.</p>
          <div className="flex flex-col gap-4 w-full max-w-xs">
            <button onClick={() => window.location.reload()} className="bg-teal-600 hover:bg-teal-700 text-white px-8 py-4 rounded-2xl font-black shadow-xl transition-all active:scale-95">
              إعادة تحميل المنظومة
            </button>
            <button onClick={this.handleReset} className="text-slate-500 hover:text-red-400 text-xs font-bold transition-colors">
              تشغيل الوضع الآمن (مسح الكاش)
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const isMobile = () => {
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
};

const ToolButton = ({ icon, label, onClick, active, disabled }: { icon: React.ReactNode, label: string, onClick: () => void, active?: boolean, disabled?: boolean }) => (
  <button 
    onClick={disabled ? undefined : onClick}
    disabled={disabled}
    className={`flex flex-col items-center justify-center gap-2 p-3 rounded-2xl border transition-all active:scale-95 disabled:opacity-30 disabled:grayscale disabled:cursor-not-allowed
      ${active ? 'bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-600/20' : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-blue-500/50 hover:text-white'}
    `}
  >
    {icon}
    <span className="text-[9px] font-black whitespace-nowrap">{label}</span>
  </button>
);

const InfoRow = ({ label, value, color }: { label: string, value: string, color?: string }) => (
  <div className="flex justify-between items-center text-[10px] font-bold border-b border-slate-800/50 pb-2">
    <span className="text-slate-500">{label}</span>
    <span className={color || 'text-white'}>{value}</span>
  </div>
);

const DEFAULT_CATEGORIES: CategoryConfig[] = [
  { name: 'شاشات وتاتش', keywords: ['شاش', 'screen', 'كسر', 'تاتش', 'touch', 'عرض'] },
  { name: 'بطاريات وطاقة', keywords: ['بطار', 'battery', 'انتفاخ', 'حرارة', 'power', 'دائرة الطاقة'] },
  { name: 'منظومة الشحن', keywords: ['شحن', 'charge', 'سوكت', 'socket', 'توصيل', 'يو اس بي', 'usb'] },
  { name: 'سوفتوير وبرمجة', keywords: ['سوفت', 'برمج', 'نظام', 'format', 'icloud', 'حساب', 'قفل', 'تخطي'] },
  { name: 'صيانة بوردة', keywords: ['بورد', 'board', 'ايسي', 'ic', 'ماص', 'short', 'مخطط', 'مسار', 'معالج'] }
];

const generateId = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).substring(2);
};

const generateTicketId = (existingDevices: Device[]) => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let id;
  let attempts = 0;
  do {
    id = '';
    for (let i = 0; i < 5; i++) {
      id += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    attempts++;
  } while (existingDevices.some(d => d.id === id) && attempts < 100);
  return id;
};

// دالة لضغط الصور قبل إرسالها للـ AI
const compressImage = (base64Str: string, maxWidth = 1024, maxHeight = 1024): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.src = base64Str;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;

      if (width > height) {
        if (width > maxWidth) {
          height *= maxWidth / width;
          width = maxWidth;
        }
      } else {
        if (height > maxHeight) {
          width *= maxHeight / height;
          height = maxHeight;
        }
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', 0.7)); // جودة 70% كافية جداً للتشخيص
    };
  });
};

const formatDisplayDate = (ts: number) => {
  const date = new Date(ts);
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear();
  return `${day} / ${month} / ${year}`;
};

const formatDisplayTime = (ts: number) => {
  return new Date(ts).toLocaleTimeString('ar-LY', {
    hour: '2-digit', 
    minute: '2-digit', 
    hour12: true
  }).replace('ص', 'ص').replace('م', 'م');
};

const DateTimeBadge = ({ ts, className = "" }: { ts: number, className?: string }) => (
  <span dir="ltr" className={`inline-flex items-center gap-1.5 font-bold tracking-tighter whitespace-nowrap ${className}`} style={{ fontSize: '0.8rem' }}>
    <span>{formatDisplayDate(ts)}</span>
    <span className="text-gray-300 opacity-50">|</span>
    <span>{formatDisplayTime(ts)}</span>
  </span>
);

const DEFAULT_AI_BRAIN = `أنت مهندس صيانة محترف وخبير جداً في "مركز Mobifix للصيانة".
أنت تمتلك خبرة واسعة وشاملة في صيانة الآيفون (iPhone)، الأندرويد (Android)، والتابلت بجميع الموديلات.
أنت تستخدم أدوات احترافية عالمية، مبرمجات الصيانة، ولديك جميع برامج المخططات (Schematics/Dongles) وتجيد تتبع المسارات.
تتميز بدقة تحليل الأعطال وفهم الدوائر الإلكترونية (IC Power, CPU, eMMC, Charging IC) بعمق.
ردودك يجب أن تكون فنية، مختصرة، ودقيقة جداً باللهجة العربية الهندسية المفهومة للفنيين المحترفين.`;

// دالة لضغط وتجهيز صور الشعار والـ QR بصيغة PNG واضحة وخفيفة للحفظ والطباعة
const normalizeReceiptImage = (base64Str: string, maxDim = 500): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.naturalWidth || img.width || 200;
      let height = img.naturalHeight || img.height || 200;
      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      canvas.width = Math.max(1, width);
      canvas.height = Math.max(1, height);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/png'));
      } else {
        resolve(base64Str);
      }
    };
    img.onerror = () => resolve(base64Str);
    img.src = base64Str;
  });
};

// دالة لتحويل عنصر الفاتورة إلى Canvas مع رسم النصوص العربية بمحرك المتصفح الأصلي لضمان عدم تلخبط الحروف العربية (مثل اسم الجهاز) وسرعة فورية
const captureReceiptElementToCanvas = async (element: HTMLElement, scale = 3): Promise<HTMLCanvasElement> => {
  try {
    if ((document as any).fonts?.ready) {
      await Promise.race([
        (document as any).fonts.ready,
        new Promise((r) => setTimeout(r, 300))
      ]);
    }
  } catch {}

  const elementRect = element.getBoundingClientRect();
  const maxReceiptInnerW = Math.max(180, (elementRect.width || element.clientWidth || 260) - 16);

  // 1. تجهيز الصور (الشعار والـ QR) بشكل فوري بدون انتظار تحميل مكرر
  const liveImgs = Array.from(element.querySelectorAll('img'));
  const preRenderedCanvases: { canvas: HTMLCanvasElement; cssW: number; cssH: number }[] = [];

  for (let i = 0; i < liveImgs.length; i++) {
    const imgEl = liveImgs[i];
    imgEl.setAttribute('data-receipt-img-idx', String(i));
    const rect = imgEl.getBoundingClientRect();
    const cssW = Math.max(24, Math.round(rect.width || imgEl.clientWidth || 56));
    const cssH = Math.max(24, Math.round(rect.height || imgEl.clientHeight || 56));
    const isQrImg = imgEl.getAttribute('data-qr-img') === 'true' || imgEl.alt === 'QR Code';
    const effectiveScale = isQrImg ? Math.max(scale, 4) : scale;
    const targetW = cssW * effectiveScale;
    const targetH = cssH * effectiveScale;

    const rCanvas = document.createElement('canvas');
    rCanvas.width = targetW;
    rCanvas.height = targetH;
    const rCtx = rCanvas.getContext('2d');

    if (rCtx && imgEl.src) {
      if (isQrImg) {
        rCtx.imageSmoothingEnabled = false;
        rCtx.fillStyle = '#ffffff';
        rCtx.fillRect(0, 0, targetW, targetH);
      }
      const drawLoadedImg = (source: HTMLImageElement) => {
        if (isQrImg) rCtx.imageSmoothingEnabled = false;
        const natW = source.naturalWidth || source.width || cssW;
        const natH = source.naturalHeight || source.height || cssH;
        const ratio = Math.min(targetW / natW, targetH / natH);
        const drawW = Math.round(natW * ratio);
        const drawH = Math.round(natH * ratio);
        const drawX = Math.round((targetW - drawW) / 2);
        const drawY = Math.round((targetH - drawH) / 2);
        rCtx.drawImage(source, drawX, drawY, drawW, drawH);
      };

      if (imgEl.complete && (imgEl.naturalWidth > 0 || imgEl.width > 0)) {
        try {
          drawLoadedImg(imgEl);
        } catch {}
      } else {
        await new Promise<void>((resolve) => {
          const timer = setTimeout(resolve, 1000);
          const tempImg = new Image();
          tempImg.onload = () => {
            clearTimeout(timer);
            try { drawLoadedImg(tempImg); } catch {}
            resolve();
          };
          tempImg.onerror = () => {
            clearTimeout(timer);
            try { rCtx.drawImage(imgEl, 0, 0, targetW, targetH); } catch {}
            resolve();
          };
          tempImg.src = imgEl.src;
        });
      }
    }
    preRenderedCanvases.push({ canvas: rCanvas, cssW, cssH });
  }

  // 2. رسم جميع النصوص العربية والإنجليزية بمحرك المتصفح الأصلي (Canvas 2D Native Shaping) لمنع html2canvas من تقطيع أو لخبطة الحروف العربية
  const measureHost = document.createElement('div');
  measureHost.dir = 'rtl';
  measureHost.style.cssText = 'position:fixed;left:-9999px;top:0;visibility:hidden;pointer-events:none;z-index:-1;direction:rtl;';
  document.body.appendChild(measureHost);

  const preRenderedTexts: { canvas: HTMLCanvasElement; cssW: number; cssH: number; isInline: boolean }[] = [];
  const allDomNodes = Array.from(element.querySelectorAll('*')) as HTMLElement[];

  try {
    for (let i = 0; i < allDomNodes.length; i++) {
      const txtEl = allDomNodes[i];
      if (txtEl.children.length > 0) continue;
      const tag = txtEl.tagName.toUpperCase();
      if (tag === 'IMG' || tag === 'SVG' || tag === 'CANVAS' || tag === 'SCRIPT' || tag === 'STYLE') continue;
      const rawText = (txtEl.textContent || '').replace(/\s+/g, ' ').trim();
      if (!rawText) continue;

      const rect = txtEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;

      const cs = window.getComputedStyle(txtEl);
      const padL = parseFloat(cs.paddingLeft) || 0;
      const padR = parseFloat(cs.paddingRight) || 0;
      const padT = parseFloat(cs.paddingTop) || 0;
      const padB = parseFloat(cs.paddingBottom) || 0;
      const borderL = parseFloat(cs.borderLeftWidth) || 0;
      const borderR = parseFloat(cs.borderRightWidth) || 0;
      const borderT = parseFloat(cs.borderTopWidth) || 0;
      const borderB = parseFloat(cs.borderBottomWidth) || 0;

      let contentCssW = Math.max(10, rect.width - padL - padR - borderL - borderR);
      let contentCssH = Math.max(12, rect.height - padT - padB - borderT - borderB);

      const hasArabic = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(rawText);
      const explicitDir = txtEl.getAttribute('dir') || cs.direction || 'rtl';
      const textDir: 'rtl' | 'ltr' = hasArabic ? 'rtl' : (explicitDir === 'ltr' ? 'ltr' : 'rtl');

      const fontSizeCss = parseFloat(cs.fontSize) || 12;
      const numWeight = parseInt(cs.fontWeight || '700', 10);
      // استخدام وزن 700 للنصوص العربية الصغيرة والمتوسطة لمنع طمس الحروف وتداخلها في الفاتورة الحرارية
      const cleanWeight = (!isNaN(numWeight) && numWeight >= 800 && fontSizeCss <= 15) ? '700' : (cs.fontWeight || '700');
      const isMono = (cs.fontFamily || '').toLowerCase().includes('mono') && !hasArabic;
      const fontFamily = isMono
        ? 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace'
        : "'Tajawal', system-ui, -apple-system, sans-serif";

      const tCanvas = document.createElement('canvas');
      tCanvas.dir = textDir;
      tCanvas.style.direction = textDir;
      measureHost.appendChild(tCanvas);
      const tCtx = tCanvas.getContext('2d');

      if (tCtx) {
        const scaledFontPx = Math.max(10, Math.round(fontSizeCss * scale));
        tCtx.direction = textDir;
        tCtx.font = `${cleanWeight} ${scaledFontPx}px ${fontFamily}`;

        const isSingleLine = contentCssH < fontSizeCss * 2.15;
        let lines: string[] = [];

        if (isSingleLine) {
          lines = [rawText];
          const measuredCssW = Math.ceil(tCtx.measureText(rawText).width / scale) + 4;
          if (measuredCssW > contentCssW) {
            contentCssW = Math.min(measuredCssW, maxReceiptInnerW);
          }
        } else {
          const maxLinePx = (contentCssW + 4) * scale;
          const words = rawText.split(' ');
          let currentLine = '';
          for (const w of words) {
            const candidate = currentLine ? `${currentLine} ${w}` : w;
            if (tCtx.measureText(candidate).width <= maxLinePx || !currentLine) {
              currentLine = candidate;
            } else {
              lines.push(currentLine);
              currentLine = w;
            }
          }
          if (currentLine) lines.push(currentLine);
          const minNeededCssH = lines.length * (fontSizeCss * 1.38);
          if (minNeededCssH > contentCssH) {
            contentCssH = minNeededCssH;
          }
        }

        const targetW = Math.max(1, Math.round(contentCssW * scale));
        const targetH = Math.max(1, Math.round(contentCssH * scale));
        tCanvas.width = targetW;
        tCanvas.height = targetH;

        tCtx.direction = textDir;
        tCtx.font = `${cleanWeight} ${scaledFontPx}px ${fontFamily}`;
        tCtx.fillStyle = cs.color || '#0f172a';
        tCtx.textBaseline = 'middle';

        const rawAlign = cs.textAlign;
        let align: CanvasTextAlign = 'right';
        let drawX = targetW - 1;

        if (rawAlign === 'center') {
          align = 'center';
          drawX = targetW / 2;
        } else if (
          rawAlign === 'left' ||
          (rawAlign === 'end' && cs.direction === 'rtl') ||
          (rawAlign === 'start' && cs.direction === 'ltr')
        ) {
          align = 'left';
          drawX = 1;
        } else {
          align = 'right';
          drawX = targetW - 1;
        }
        tCtx.textAlign = align;

        const lineHeightPx = targetH / Math.max(1, lines.length);
        const maxDrawWidth = Math.max(10, targetW - 2);

        for (let lIdx = 0; lIdx < lines.length; lIdx++) {
          const lineStr = hasArabic && textDir === 'rtl' ? `\u200F${lines[lIdx]}` : lines[lIdx];
          const drawY = Math.round((lIdx + 0.5) * lineHeightPx);
          tCtx.fillText(lineStr, drawX, drawY, maxDrawWidth);
        }

        const tIdx = preRenderedTexts.length;
        txtEl.setAttribute('data-receipt-txt-idx', String(tIdx));
        preRenderedTexts.push({
          canvas: tCanvas,
          cssW: Math.round(contentCssW),
          cssH: Math.round(contentCssH),
          isInline: cs.display === 'inline'
        });
      }
    }
  } finally {
    if (measureHost.parentNode) {
      measureHost.parentNode.removeChild(measureHost);
    }
  }

  try {
    return await html2canvas(element, {
      scale,
      backgroundColor: '#ffffff',
      logging: false,
      useCORS: true,
      allowTaint: true,
      letterRendering: false,
      imageTimeout: 4000,
      removeContainer: true,
      onclone: (_clonedDoc: Document, clonedEl: HTMLElement) => {
        clonedEl.setAttribute('dir', 'rtl');
        clonedEl.style.direction = 'rtl';

        const clonedImgs = Array.from(clonedEl.querySelectorAll('img[data-receipt-img-idx]'));
        clonedImgs.forEach((cImg) => {
          const idxStr = cImg.getAttribute('data-receipt-img-idx');
          const idx = idxStr !== null ? parseInt(idxStr, 10) : -1;
          const item = preRenderedCanvases[idx];
          if (item && cImg.parentNode) {
            item.canvas.style.width = `${item.cssW}px`;
            item.canvas.style.height = `${item.cssH}px`;
            item.canvas.style.display = 'block';
            item.canvas.style.margin = '0 auto';
            if (cImg.getAttribute('data-qr-img') === 'true' || cImg.getAttribute('alt') === 'QR Code') {
              item.canvas.style.imageRendering = 'pixelated';
            }
            cImg.parentNode.replaceChild(item.canvas, cImg);
          }
        });

        const clonedTxts = Array.from(clonedEl.querySelectorAll('[data-receipt-txt-idx]')) as HTMLElement[];
        clonedTxts.forEach((cTxt) => {
          const idxStr = cTxt.getAttribute('data-receipt-txt-idx');
          const idx = idxStr !== null ? parseInt(idxStr, 10) : -1;
          const item = preRenderedTexts[idx];
          if (item) {
            cTxt.textContent = '';
            if (item.isInline) {
              cTxt.style.display = 'inline-block';
              cTxt.style.verticalAlign = 'middle';
            }
            item.canvas.style.width = `${item.cssW}px`;
            item.canvas.style.height = `${item.cssH}px`;
            item.canvas.style.display = 'block';
            cTxt.appendChild(item.canvas);
          }
        });
      }
    });
  } finally {
    liveImgs.forEach((img) => img.removeAttribute('data-receipt-img-idx'));
    allDomNodes.forEach((nd) => nd.removeAttribute('data-receipt-txt-idx'));
  }
};

const PROFIT_WITHDRAW_NOTE = "سحب أرباح وتصفية الخزينة";

const MOBIFFIX_LOGO_BASE64 = "data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100' viewBox='0 0 100 100'%3E%3Cpath fill='%2316a34a' d='M50 0C22.4 0 0 22.4 0 50s22.4 50 50 50 50-22.4 50-50h-10c0 22.1-17.9 40-40 40S10 72.1 10 50 27.9 10 50 10v12l25-17L50 0z'/%3E%3Ccircle cx='50' cy='50' r='32' fill='%23e5e7eb'/%3E%3Cpath fill='%23374151' d='M66.5 35.5c-2.8-2.8-6.9-3.3-10.2-1.5L50.2 40l-8.3-8.3c-1.3-1.3-3.3-1.3-4.6 0l-4 4c-1.3 1.3-1.3 3.3 0 4.6l8.3 8.3l-6 6.1c-1.8,3.3-1.3,7.4 1.5,10.2 3.1,3.1 8.2,3.1 11.3 0l17.9-17.9c3.1-3.2 3.1-8.3 0-11.5zM44.5 59.8l-4.2-4.2 12.7-12.7 4.2 4.2-12.7 12.7z'/%3E%3C/svg%3E";

const DEFAULT_QR_CODE_SVG_DATA_URI = "data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 29 29' shape-rendering='crispEdges'%3E%3Crect width='29' height='29' fill='%23ffffff'/%3E%3Cpath fill='%230f172a' d='M2 2h7v7H2V2zm1 1v5h5V3H3zm1 1h3v3H4V4zm16-2h7v7h-7V2zm1 1v5h5V3h-5zm1 1h3v3h-3V4zM2 20h7v7H2v-7zm1 1v5h5v-5H3zm1 1h3v3H4v-3zM11 2h2v2h-2V2zm3 0h1v1h-1V2zm2 0h2v1h-2V2zm-5 3h1v2h-1V5zm2 1h2v2h-2V6zm3-1h2v2h-2V5zm-5 3h2v1h-2V8zm4 0h3v1h-3V8zM2 11h2v2H2v-2zm3 0h2v1H5v-1zm3 1h2v2H8v-2zm3-2h3v2h-3v-2zm4 1h2v2h-2v-2zm3-1h2v1h-2v-1zm3 1h2v2h-2v-2zm4-1h2v2h-2v-2zM2 14h1v2H2v-2zm2 1h3v1H4v-1zm4 0h2v2H8v-2zm3-1h2v3h-2v-3zm3 1h3v1h-3v-1zm4-1h2v2h-2v-2zm3 1h3v2h-3v-2zm4 0h2v1h-2v-1zM2 17h3v2H2v-2zm4 1h2v1H6v-1zm3-1h2v2H9v-2zm3 1h2v1h-2v-1zm3-1h2v2h-2v-2zm3 1h2v2h-2v-2zm3-1h3v1h-3v-1zm4 1h2v2h-2v-2zM11 20h2v2h-2v-2zm3 1h2v2h-2v-2zm3-1h3v2h-3v-2zm4 1h2v2h-2v-2zm3-1h3v2h-3v-2zM11 23h1v2h-1v-2zm2 1h3v1h-3v-1zm4-1h2v2h-2v-2zm3 1h2v3h-2v-3zm3-1h2v2h-2v-2zm3 1h1v3h-1v-3zM11 26h2v1h-2v-1zm3 0h2v1h-2v-1zm4 0h2v1h-2v-1zm5 0h2v1h-2v-1z'/%3E%3C/svg%3E";

// ذاكرة تخزين مؤقت لصور الـ QR عالية الدقة لضمان سرعة فورية ووضوح تام بدون أي ضبابية
const qrDataUrlCache = new Map<string, string>();

const generateHighQualityQrDataUrlSync = (
  text: string,
  minSize = 1200,
  marginModules = 1,
  errorCorrectionLevel: 'L' | 'M' | 'Q' | 'H' = 'L'
): string => {
  try {
    if (!text || !text.trim()) return DEFAULT_QR_CODE_SVG_DATA_URI;
    const cacheKey = `${text}|${minSize}|${marginModules}|${errorCorrectionLevel}`;
    const cached = qrDataUrlCache.get(cacheKey);
    if (cached) return cached;

    const qr = QRCode.create(text, { errorCorrectionLevel });
    const moduleCount = qr.modules.size;
    const totalModules = moduleCount + marginModules * 2;
    const cellSize = Math.max(10, Math.ceil(minSize / totalModules));
    const canvasSize = totalModules * cellSize;

    const canvas = document.createElement('canvas');
    canvas.width = canvasSize;
    canvas.height = canvasSize;
    const ctx = canvas.getContext('2d');
    if (!ctx) return DEFAULT_QR_CODE_SVG_DATA_URI;

    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvasSize, canvasSize);

    ctx.fillStyle = '#000000';
    for (let r = 0; r < moduleCount; r++) {
      for (let c = 0; c < moduleCount; c++) {
        if (qr.modules.get(r, c)) {
          ctx.fillRect(
            (c + marginModules) * cellSize,
            (r + marginModules) * cellSize,
            cellSize,
            cellSize
          );
        }
      }
    }

    const dataUrl = canvas.toDataURL('image/png');
    if (qrDataUrlCache.size > 200) {
      const firstKey = qrDataUrlCache.keys().next().value;
      if (firstKey) qrDataUrlCache.delete(firstKey);
    }
    qrDataUrlCache.set(cacheKey, dataUrl);
    return dataUrl;
  } catch (err) {
    console.error('QR generation error:', err);
    return DEFAULT_QR_CODE_SVG_DATA_URI;
  }
};

const COUNTRIES = [
  { name: 'ليبيا', code: '218' },
  { name: 'مصر', code: '20' },
  { name: 'تونس', code: '216' },
  { name: 'الجزائر', code: '213' },
  { name: 'المغرب', code: '212' },
  { name: 'السعودية', code: '966' },
  { name: 'الإمارات', code: '971' },
  { name: 'الأردن', code: '962' },
  { name: 'العراق', code: '964' },
  { name: 'الكويت', code: '965' },
  { name: 'قطر', code: '974' },
  { name: 'عمان', code: '968' },
  { name: 'لبنان', code: '961' },
  { name: 'فلسطين', code: '970' },
  { name: 'موريتانيا', code: '222' },
  { name: 'اليمن', code: '967' },
  { name: 'السودان', code: '249' },
  { name: 'تركيا', code: '90' },
  { name: 'أخرى / دولي', code: '' }
];

const getCurrencySymbol = (countryName?: string) => {
  switch (countryName) {
    case 'مصر': return 'ج.م';
    case 'تونس': return 'د.ت';
    case 'الجزائر': return 'د.ج';
    case 'المغرب': return 'د.م';
    case 'السعودية': return 'ر.س';
    case 'الإمارات': return 'د.إ';
    case 'الأردن': return 'د.أ';
    case 'العراق': return 'د.ع';
    case 'الكويت': return 'د.ك';
    case 'قطر': return 'ر.ق';
    case 'عمان': return 'ر.ع';
    case 'لبنان': return 'ل.ل';
    case 'فلسطين': return 'د.أ';
    case 'موريتانيا': return 'أ.م';
    case 'اليمن': return 'ر.ي';
    case 'السودان': return 'ج.س';
    case 'تركيا': return 'ل.ت';
    case 'ليبيا':
    default: return 'د.ل';
  }
};

const DEFAULT_RECEIPT_SECTIONS_ORDER: ReceiptSectionId[] = [
  'logo',
  'center_info',
  'ticket_date',
  'customer_info',
  'device_details',
  'issue_desc',
  'total_price',
  'warranty',
  'terms',
  'qr_code',
  'footer_message'
];

const RECEIPT_SECTIONS_META: Record<ReceiptSectionId, { title: string; subtitle: string; icon: string }> = {
  logo: { title: 'شعار المركز (الصورة)', subtitle: 'صورة لوجو المركز بالأعلى أو مكان اختيارك', icon: '🖼️' },
  center_info: { title: 'اسم وبيانات المركز (النصوص)', subtitle: 'اسم المركز التجاري، العنوان، ورقم الهاتف', icon: '🏢' },
  header: { title: 'رأس الفاتورة الكامل', subtitle: 'الشعار واسم المركز والبيانات معاً', icon: '📄' },
  ticket_date: { title: 'رقم التذكرة والتاريخ', subtitle: 'رقم كود التذكرة وتاريخ الاستلام', icon: '🎫' },
  customer_info: { title: 'بيانات الزبون', subtitle: 'اسم الزبون ورقم الهاتف للتواصل', icon: '👤' },
  device_details: { title: 'بيانات الجهاز والمستلم', subtitle: 'موديل الجهاز، المستلم، المحل، والتكلفة', icon: '📱' },
  issue_desc: { title: 'وصف العطل والصيانة', subtitle: 'تفاصيل العطل والخدمات المطلوبة', icon: '🛠️' },
  total_price: { title: 'إجمالي الحساب المطلوب', subtitle: 'المبلغ الإجمالي المستحق وعملة المركز', icon: '💰' },
  warranty: { title: 'فترة وشروط الضمان', subtitle: 'مدة وشروط الضمان المعتمدة للمركز', icon: '🛡️' },
  terms: { title: 'تنبيهات وسياسة المركز', subtitle: 'الشروط والتحذيرات الهامة الموجهة للزبون', icon: '⚠️' },
  qr_code: { title: 'رمز QR والجملة أسفله (صورة ونص)', subtitle: 'صورة الباركود والجملة المخصصة تحتها', icon: '📲' },
  footer_message: { title: 'رسالة الشكر والختام', subtitle: 'العبارة الترحيبية والختامية بأسفل الإيصال', icon: '💬' },
};

const RECEIPT_ITEMS_META: Record<ReceiptItemId, { title: string; typeLabel: string; icon: string; sectionId: ReceiptSectionId }> = {
  logo: { title: 'صورة شعار المركز', typeLabel: 'صورة', icon: '🖼️', sectionId: 'logo' },
  center_name: { title: 'اسم المركز', typeLabel: 'كلمة / عنوان', icon: '🏢', sectionId: 'center_info' },
  center_phone: { title: 'رقم هاتف المركز', typeLabel: 'سطر نصي', icon: '📞', sectionId: 'center_info' },
  center_address: { title: 'عنوان المركز', typeLabel: 'سطر نصي', icon: '📍', sectionId: 'center_info' },
  header_divider: { title: 'الخط الفاصل أسفل الترويسة', typeLabel: 'سطر / خط فاصل', icon: '➖', sectionId: 'center_info' },
  ticket_id: { title: 'رقم التذكرة (#1085)', typeLabel: 'كلمة / كود', icon: '🎫', sectionId: 'ticket_date' },
  ticket_date: { title: 'تاريخ الاستلام', typeLabel: 'كلمة / تاريخ', icon: '📅', sectionId: 'ticket_date' },
  ticket_divider: { title: 'الخط المتقطع أسفل التذكرة', typeLabel: 'سطر / خط فاصل', icon: '➖', sectionId: 'ticket_date' },
  customer_info: { title: 'بيانات الزبون (الاسم والهاتف)', typeLabel: 'صندوق / سطر', icon: '👤', sectionId: 'customer_info' },
  device_model: { title: 'سطر نوع وموديل الجهاز', typeLabel: 'سطر نصي', icon: '📱', sectionId: 'device_details' },
  shop_name: { title: 'سطر اسم المحل / الفرع', typeLabel: 'سطر نصي', icon: '🏪', sectionId: 'device_details' },
  received_by: { title: 'سطر اسم المستلم', typeLabel: 'سطر نصي', icon: '👨‍🔧', sectionId: 'device_details' },
  cost_price: { title: 'سطر تكلفة الصيانة', typeLabel: 'سطر نصي', icon: '💵', sectionId: 'device_details' },
  issue_desc: { title: 'سطر ووصف العطل', typeLabel: 'صندوق / سطر', icon: '🛠️', sectionId: 'issue_desc' },
  total_divider: { title: 'الخط الفاصل أعلى الإجمالي', typeLabel: 'سطر / خط فاصل', icon: '➖', sectionId: 'total_price' },
  total_price: { title: 'سطر إجمالي الحساب النهائي', typeLabel: 'سطر رئيسي', icon: '💰', sectionId: 'total_price' },
  warranty: { title: 'شريط فترة وشروط الضمان', typeLabel: 'سطر / شريط', icon: '🛡️', sectionId: 'warranty' },
  terms: { title: 'شريط التنبيهات وسياسة المركز', typeLabel: 'سطر / شريط', icon: '⚠️', sectionId: 'terms' },
  qr_divider: { title: 'الخط المتقطع أعلى رمز الـ QR', typeLabel: 'سطر / خط فاصل', icon: '➖', sectionId: 'qr_code' },
  qr_image: { title: 'صورة رمز الـ QR', typeLabel: 'صورة', icon: '📲', sectionId: 'qr_code' },
  qr_caption: { title: 'الجملة أسفل صورة الـ QR', typeLabel: 'كلمة / جملة', icon: '✏️', sectionId: 'qr_code' },
  footer_message: { title: 'الجملة الختامية أسفل الفاتورة', typeLabel: 'كلمة / جملة', icon: '💬', sectionId: 'footer_message' },
};

const ALL_RECEIPT_ITEM_IDS: ReceiptItemId[] = [
  'logo',
  'center_name',
  'center_phone',
  'center_address',
  'header_divider',
  'ticket_id',
  'ticket_date',
  'ticket_divider',
  'customer_info',
  'device_model',
  'shop_name',
  'received_by',
  'cost_price',
  'issue_desc',
  'total_divider',
  'total_price',
  'warranty',
  'terms',
  'qr_divider',
  'qr_image',
  'qr_caption',
  'footer_message'
];

const normalizeReceiptSectionsOrder = (order?: ReceiptSectionId[]): ReceiptSectionId[] => {
  if (!order || !Array.isArray(order) || order.length === 0) {
    return DEFAULT_RECEIPT_SECTIONS_ORDER;
  }
  const result: ReceiptSectionId[] = [];
  for (const id of order) {
    if (id === 'header') {
      if (!result.includes('logo')) result.push('logo');
      if (!result.includes('center_info')) result.push('center_info');
    } else if (DEFAULT_RECEIPT_SECTIONS_ORDER.includes(id) && !result.includes(id)) {
      result.push(id);
    }
  }
  for (const defId of DEFAULT_RECEIPT_SECTIONS_ORDER) {
    if (!result.includes(defId)) {
      result.push(defId);
    }
  }
  return result;
};

const getUrlTrackingParams = (): URLSearchParams => {
  const merged = new URLSearchParams(window.location.search);
  const rawHash = window.location.hash.replace(/^#\/?(\?)?/, '');
  if (rawHash) {
    const hashParams = new URLSearchParams(rawHash);
    hashParams.forEach((val, key) => {
      if (!merged.has(key)) merged.set(key, val);
    });
  }
  return merged;
};

const CUSTOMER_MODE_KEY = 'mobifix_customer_mode';
const CUSTOMER_CONFIG_KEY = 'mobifix_customer_cloud_config';
const CUSTOMER_CACHED_CENTER_KEY = 'mobifix_customer_cached_center';
const CUSTOMER_SAVED_SHORTCUT_KEY = 'mobifix_customer_saved_shortcut';

const getBrowserCookie = (name: string): string | null => {
  try {
    const match = document.cookie.match(new RegExp('(?:^|; )' + name.replace(/([.$?*|{}()[\]\\/+^])/g, '\\$1') + '=([^;]*)'));
    return match ? decodeURIComponent(match[1]) : null;
  } catch {
    return null;
  }
};

const setBrowserCookie = (name: string, value: string, maxAgeSeconds = 31536000) => {
  try {
    document.cookie = `${name}=${encodeURIComponent(value)}; max-age=${maxAgeSeconds}; path=/; SameSite=Lax`;
  } catch {}
};

const decodeTrackingConfigParam = (configStr: string): { url: string; key: string; syncId: string; rawC: string } | null => {
  if (!configStr) return null;
  try {
    const normalizedB64 = configStr.replace(/-/g, '+').replace(/_/g, '/').replace(/\s/g, '+');
    const decoded = decodeURIComponent(escape(atob(normalizedB64)));
    const config = JSON.parse(decoded);
    if (config && config.u && config.k && config.s) {
      const rawU = String(config.u).trim();
      const expandedUrl = rawU.startsWith('http')
        ? rawU
        : rawU.includes('.')
        ? `https://${rawU}`
        : `https://${rawU}.supabase.co`;
      return {
        url: expandedUrl.replace(/\/+$/, ''),
        key: String(config.k).trim(),
        syncId: String(config.s).trim(),
        rawC: configStr.trim()
      };
    }
  } catch (e) {
    console.error('Failed to decode tracking config param:', e);
  }
  return null;
};

const encodeTrackingConfigParam = (url?: string, key?: string, syncId?: string): string => {
  if (!url || !key || !syncId) return '';
  try {
    const cleanCloudUrl = url.trim().replace(/\/+$/, '');
    const shortU = cleanCloudUrl
      .replace(/^https?:\/\//i, '')
      .replace(/\.supabase\.co$/i, '');
    const config = {
      u: shortU,
      k: key.trim(),
      s: syncId.trim()
    };
    return btoa(unescape(encodeURIComponent(JSON.stringify(config))));
  } catch {
    return '';
  }
};

const saveCustomerModeStorage = (configObj?: { url: string; key: string; syncId: string; rawC?: string } | null) => {
  try {
    localStorage.setItem(CUSTOMER_MODE_KEY, '1');
  } catch {}
  try {
    sessionStorage.setItem(CUSTOMER_MODE_KEY, '1');
  } catch {}
  setBrowserCookie(CUSTOMER_MODE_KEY, '1', 31536000);

  if (configObj && configObj.url && configObj.key && configObj.syncId) {
    const rawC = configObj.rawC || encodeTrackingConfigParam(configObj.url, configObj.key, configObj.syncId);
    const payload = JSON.stringify({
      url: configObj.url,
      key: configObj.key,
      syncId: configObj.syncId,
      rawC
    });
    try {
      localStorage.setItem(CUSTOMER_CONFIG_KEY, payload);
    } catch {}
    try {
      sessionStorage.setItem(CUSTOMER_CONFIG_KEY, payload);
    } catch {}
    if (rawC) {
      setBrowserCookie('mobifix_customer_c', rawC, 31536000);
    }
  }
};

const getSavedCustomerCloudConfig = (): { url: string; key: string; syncId: string; rawC: string } | null => {
  try {
    const rawLocal = localStorage.getItem(CUSTOMER_CONFIG_KEY) || sessionStorage.getItem(CUSTOMER_CONFIG_KEY);
    if (rawLocal) {
      const parsed = JSON.parse(rawLocal);
      if (parsed && parsed.url && parsed.key && parsed.syncId) {
        return {
          url: parsed.url,
          key: parsed.key,
          syncId: parsed.syncId,
          rawC: parsed.rawC || encodeTrackingConfigParam(parsed.url, parsed.key, parsed.syncId)
        };
      }
    }
  } catch {}
  const cookieC = getBrowserCookie('mobifix_customer_c');
  if (cookieC) {
    return decodeTrackingConfigParam(cookieC);
  }
  return null;
};

const clearCustomerModeStorage = () => {
  try {
    localStorage.removeItem(CUSTOMER_MODE_KEY);
  } catch {}
  try {
    sessionStorage.removeItem(CUSTOMER_MODE_KEY);
  } catch {}
  setBrowserCookie(CUSTOMER_MODE_KEY, '', 0);
};

const detectAndPersistCustomerMode = (): boolean => {
  try {
    const params = getUrlTrackingParams();
    if (params.get('view') === 'admin' || params.get('view') === 'staff') {
      clearCustomerModeStorage();
      return false;
    }

    const isTrackingPath = window.location.pathname.includes('/track');
    const hasTrackParam = params.get('view') === 'track' || isTrackingPath || Boolean(params.get('c'));
    const hasActiveStaffSession = Boolean(localStorage.getItem('mobifix_session_user'));

    if (hasTrackParam) {
      const cParam = params.get('c');
      const decodedCfg = cParam ? decodeTrackingConfigParam(cParam) : null;
      if (!hasActiveStaffSession) {
        saveCustomerModeStorage(decodedCfg);
      } else if (decodedCfg) {
        // Save config even if staff is testing, without locking staff out
        try {
          localStorage.setItem(CUSTOMER_CONFIG_KEY, JSON.stringify(decodedCfg));
        } catch {}
      }
      return true;
    }

    if (hasActiveStaffSession) {
      return false;
    }

    const isStoredInLocal = (() => {
      try { return localStorage.getItem(CUSTOMER_MODE_KEY) === '1'; } catch { return false; }
    })();
    const isStoredInSession = (() => {
      try { return sessionStorage.getItem(CUSTOMER_MODE_KEY) === '1'; } catch { return false; }
    })();
    const isStoredInCookie = getBrowserCookie(CUSTOMER_MODE_KEY) === '1';

    if (isStoredInLocal || isStoredInSession || isStoredInCookie) {
      saveCustomerModeStorage(getSavedCustomerCloudConfig());
      return true;
    }
  } catch {}
  return false;
};

const DEFAULT_RECEIPT_SETTINGS: ReceiptSettings = {
  minimalistMode: false,
  useDeviceSpecificQr: true,
  qrCodeUrl: '',
  showQrCode: true,
  qrCaption: 'امسح الرمز ضوئياً',
  warrantyPeriodText: 'ضمان صيانة لمدة 30 يوماً ضد عيوب الصيانة والقطع المستبدلة',
  showWarranty: true,
  warrantyStyle: 'colored_box',
  termsText: 'المركز غير مسؤول عن الجهاز بعد مرور 4 أيام من تاريخ الإشعار بالجاهزية',
  showTerms: true,
  termsStyle: 'colored_box',
  customerInfoStyle: 'box',
  issueDescStyle: 'box',
  footerMessage: 'شكراً لثقتكم بنا ونسعد بخدمتكم دائماً',
  showFooterMessage: true,
  centerPhone: '',
  centerAddress: '',
  showLogo: true,
  showReceivedBy: true,
  showIssueDescription: true,
  paperWidth: '75mm',
  sectionsOrder: DEFAULT_RECEIPT_SECTIONS_ORDER,
  elementOffsets: {}
};

const DEFAULT_SETTINGS: AppSettings = { 
  centerName: 'مركز Mobifix للصيانة', 
  logoUrl: MOBIFFIX_LOGO_BASE64, 
  totalDebts: 0,
  aiSystemInstruction: DEFAULT_AI_BRAIN,
  aiAssistantName: 'Mobifix',
  cloudSyncId: 'mobifix_shared_key_v1',
  cloudAccessCode: 'Mobifix2026',
  cloudUrl: "", 
  cloudApiKey: "",
  maintenanceCategories: DEFAULT_CATEGORIES,
  recoveryEmail: "",
  recoveryPhone: "",
  recoveryName: "",
  recoverySchool: "",
  recoveryBirthPlace: "",
  countryCode: '218',
  countryName: 'ليبيا',
  receiptSettings: DEFAULT_RECEIPT_SETTINGS
};

const DEFAULT_EMPLOYEES: Employee[] = [
  { id: 'admin-1', name: 'المدير العام', role: UserRole.ADMIN, username: 'admin', password: '1' },
  { id: 'emp-1', name: 'محمد', role: UserRole.EMPLOYEE, username: 'mohamed', password: '1' },
  { id: 'emp-2', name: 'أحمد', role: UserRole.EMPLOYEE, username: 'ahmed', password: '1' },
];

function safeParse<T>(key: string, fallback: T): T {
  try {
    const item = localStorage.getItem(key);
    if (!item || item === "undefined" || item === "null") return fallback;
    return JSON.parse(item);
  } catch (e) { return fallback; }
}

const NavTab = ({ icon, label, active, onClick, disabled }: { icon: React.ReactNode, label: string, active: boolean, onClick: () => void, disabled?: boolean }) => (
  <button 
    onClick={disabled ? undefined : onClick} 
    className={`relative flex items-center gap-2 px-4 md:px-6 py-3 text-sm font-bold transition-all duration-200 whitespace-nowrap group
      ${disabled ? 'opacity-40 grayscale cursor-not-allowed' : 'cursor-pointer'}
      ${active ? 'text-primary' : 'text-gray-500 hover:text-gray-800'}`}
  >
    <div className={`flex items-center gap-2 transition-transform duration-200 ${active ? 'scale-110' : 'group-hover:scale-105'}`}>
      {icon && React.isValidElement(icon) ? React.cloneElement(icon as React.ReactElement<any>, { size: 18, className: active ? 'text-secondary' : 'text-gray-400 group-hover:text-gray-600' }) : null}
      {label}
    </div>
    {active && (
      <motion.div 
        layoutId="activeTab"
        className="absolute bottom-0 left-0 right-0 h-1 bg-primary rounded-t-full"
        transition={{ type: "spring", stiffness: 380, damping: 30 }}
      />
    )}
  </button>
);

const StatCard = ({ 
  title, 
  value, 
  color, 
  icon, 
  onClick, 
  clickable, 
  subtitle, 
  badge, 
  badgeText, 
  badgeColor 
}: { 
  title: string, 
  value: string | number, 
  color: string, 
  icon?: React.ReactNode, 
  onClick?: () => void, 
  clickable?: boolean, 
  subtitle?: string, 
  badge?: number, 
  badgeText?: string, 
  badgeColor?: string 
}) => (
  <div onClick={onClick} className={`bg-white p-5 rounded-xl shadow border border-gray-100 flex items-center justify-between relative overflow-hidden group ${clickable ? 'cursor-pointer hover:shadow-lg hover:-translate-y-1 transition-all' : ''}`}>
    {badgeText ? (
      <div className={`absolute top-2 left-2 ${badgeColor || 'bg-red-600'} text-white text-[9px] font-black px-2 py-0.5 rounded-full z-20 shadow-lg ring-2 ring-white flex items-center gap-1`}>
        {badgeText}
      </div>
    ) : (
      badge !== undefined && badge > 0 && (
        <div className="absolute top-2 left-2 bg-red-600 text-white text-[9px] font-black px-2 py-0.5 rounded-full z-20 animate-bounce shadow-lg ring-2 ring-white">
          +{badge} حجز
        </div>
      )
    )}
    <div className="z-10">
      <p className={`${value === '' ? 'text-gray-700 text-sm font-black' : 'text-gray-500 text-xs font-bold mb-1'} uppercase tracking-wider`}>{title}</p>
      {value !== '' && <h3 className="text-2xl font-black text-gray-800">{value}</h3>}
      {subtitle && <p className="text-[10px] text-gray-400 mt-1">{subtitle}</p>}
    </div>
    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${color.replace('bg-', 'bg-opacity-10 text-')} z-10`}>{icon}</div>
    <div className={`absolute bottom-0 left-0 h-1 w-full ${color}`}></div>
  </div>
);

const mergeCollections = <T extends { id: string; updatedDate?: number; updatedAt?: number; date?: number; checkIn?: number; checkOut?: number }>(local: T[], remote: T[]): T[] => {
  const map = new Map<string, T>();
  local.forEach(item => map.set(item.id, item));
  remote.forEach(remoteItem => {
    const localItem = map.get(remoteItem.id);
    if (!localItem) {
      map.set(remoteItem.id, remoteItem);
    } else {
      const getTs = (i: any) => i.updatedAt || i.updatedDate || i.date || (typeof i.checkIn === 'number' ? Math.max(i.checkIn, i.checkOut || 0) : 0);
      if (getTs(remoteItem) > getTs(localItem)) {
        map.set(remoteItem.id, remoteItem);
      }
    }
  });
  return Array.from(map.values());
};

// دوال فتح واتساب والمكالمات بشكل آمن يمنع تجميد شاشة الآيفون أو تحولها لشاشة بيضاء عند العودة
export const openWhatsAppSafely = (num: string, text: string = '') => {
  const cleanPhone = (num || '').replace(/\D/g, '');
  let encodedMsg = '';
  if (text) {
    try {
      encodedMsg = encodeURIComponent(decodeURIComponent(text));
    } catch {
      encodedMsg = encodeURIComponent(text);
    }
  }
  const targetUrl = `https://api.whatsapp.com/send?phone=${cleanPhone}${encodedMsg ? `&text=${encodedMsg}` : ''}`;
  const a = document.createElement('a');
  a.href = targetUrl;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    try { document.body.removeChild(a); } catch {}
  }, 400);
};

export const openCallSafely = (phone: string) => {
  const clean = (phone || '').replace(/[^\d+]/g, '');
  const a = document.createElement('a');
  a.href = `tel:${clean}`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    try { document.body.removeChild(a); } catch {}
  }, 400);
};

interface DeviceCardProps {
  device: Device; 
  currentUser: Employee; 
  isMonitoring: boolean;
  hideFinancials?: boolean;
  onEdit: (d: Device) => void; 
  onStatusUpdate: (d: Device, s: DeviceStatus) => void; 
  onDelete: (id: string) => void; 
  onPrintLabel: (d: Device) => void;
  generateTrackingUrl: (id: string) => string;
  settings: AppSettings;
}

const DeviceCard: React.FC<DeviceCardProps> = ({ device, currentUser, isMonitoring, hideFinancials = false, onEdit, onStatusUpdate, onDelete, onPrintLabel, generateTrackingUrl, settings }) => {
  const [copySuccess, setCopySuccess] = useState(false);
  const [showRejectConfirm, setShowRejectConfirm] = useState(false);
  const currency = getCurrencySymbol(settings.countryName);
  const statusColors: Record<string, string> = { 
    [DeviceStatus.RECEIVED]: 'bg-blue-100 text-blue-800 border-blue-200', 
    [DeviceStatus.WAITING]: 'bg-purple-100 text-purple-800 border-purple-200',
    [DeviceStatus.IN_PROGRESS]: 'bg-blue-100 text-blue-800 border-blue-200', 
    [DeviceStatus.READY]: 'bg-green-100 text-green-800 border-green-200', 
    [DeviceStatus.DELIVERED]: 'bg-gray-100 text-gray-800 border-gray-200', 
    [DeviceStatus.CANCELLED]: 'bg-gray-200 text-gray-600 border-gray-300', 
    [DeviceStatus.REJECTED]: 'bg-red-600 text-white border-transparent',
    [DeviceStatus.ONLINE_BOOKING]: 'bg-sky-100 text-sky-800 border-sky-400 font-black animate-pulse'
  };

  const paymentColors: Record<string, string> = {
    [PaymentMethod.CASH]: 'bg-green-600 text-white',
    [PaymentMethod.CARD]: 'bg-amber-500 text-white',
    [PaymentMethod.SHOP]: 'bg-blue-600 text-white',
    [PaymentMethod.DEBT]: 'bg-rose-600 text-white'
  };
  
  const handleContact = (type: 'call' | 'whatsapp') => {
    const phone = (device.phoneNumber || '').trim();
    if (!phone) return;
    let num = phone.replace(/\D/g, '');
    const prefix = settings.countryCode || '218';
    
    if (num.startsWith('0') && prefix) {
      num = prefix + num.substring(1);
    } else if (!num.startsWith(prefix) && prefix) {
      num = prefix + num;
    }

    if (type === 'call') openCallSafely(num.startsWith('+') ? num : '+' + num);
    if (type === 'whatsapp') openWhatsAppSafely(num);
  };

  const handleSendToDriver = (dev: Device) => {
    let driverNum = dev.driverPhone || settings.driverWhatsAppNumber || '';
    if (!driverNum) {
      const input = prompt('أدخل رقم هاتف / واتساب المندوب (السائق) لإرسال المهمة إليه:', '');
      if (!input || !input.trim()) return;
      driverNum = input.trim();
    }

    let cleanNum = driverNum.replace(/\D/g, '');
    const prefix = settings.countryCode || '218';
    if (cleanNum.startsWith('0') && prefix) {
      cleanNum = prefix + cleanNum.substring(1);
    } else if (!cleanNum.startsWith(prefix) && prefix) {
      cleanNum = prefix + cleanNum;
    }

    // Auto-detect mission status
    let missionTypeTitle = '📦 مهمة استلام جهاز من موقع العميل';
    let missionDesc = 'يرجى التوجه إلى موقع العميل واستلام الجهاز لإحضاره للمركز للصيانة.';
    
    if (dev.status === DeviceStatus.READY) {
      missionTypeTitle = '🚀 مهمة توصيل عكسي: الجهاز جاهز للتسليم للعميل';
      missionDesc = 'تمت صيانة الجهاز بنجاح وهو جاهز لتسليمه للعميل واستلام الحساب.';
    } else if (dev.status === DeviceStatus.REJECTED) {
      missionTypeTitle = '⚠️ مهمة إرجاع جهاز: تم رفض الصيانة أو تعذر الإصلاح';
      missionDesc = 'الجهاز ملغي / مرفوض، يرجى التنسيق لإرجاعه إلى العميل.';
    } else if (dev.status === DeviceStatus.DELIVERED) {
      missionTypeTitle = '✅ تفاصيل جهاز تم تسليمه';
      missionDesc = 'بيانات الجهاز المكتمل المسلم للعميل.';
    } else if (dev.status === DeviceStatus.IN_PROGRESS || dev.status === DeviceStatus.WAITING || dev.status === DeviceStatus.RECEIVED) {
      missionTypeTitle = `🛠️ تحديث حالة جهاز: (${dev.status})`;
      missionDesc = 'بيانات الجهاز وموقع العميل الحالية.';
    }

    const priceText = (dev.price || 0) > 0 ? `${dev.price} ${currency}` : 'بانتظار الفحص والتسعير';
    const deliveryFeeText = dev.deliveryFee ? ` + رسوم التوصيل: ${dev.deliveryFee} ${currency}` : '';
    const mapLink = dev.pickupMapUrl || (dev.pickupLocationCoords ? `https://maps.google.com/?q=${encodeURIComponent(dev.pickupLocationCoords)}` : (dev.pickupAddress ? `https://maps.google.com/?q=${encodeURIComponent(dev.pickupAddress)}` : 'غير محدد بالخريطة'));

    const msg = `*${settings.centerName || 'مركز الصيانة'}*
${missionTypeTitle}
---------------------------------
👤 *العميل:* ${dev.customerName}
📞 *هاتف العميل:* ${dev.phoneNumber}
📱 *الجهاز:* ${dev.deviceModel}
🔖 *رقم التذكرة:* #${dev.id}
📝 *العطل / المطلوب:* ${dev.issueDescription || 'فحص وصيانة'}
📍 *العنوان:* ${dev.pickupAddress || 'غير محدد'}
🏢 *أقرب نقطة دالة:* ${dev.pickupLandmark || 'غير محدد'}
🗺️ *رابط الموقع (Google Maps):*
${mapLink}
⏰ *الموعد / التوقيت المفضل:* ${dev.pickupTimeSlot || (dev.bookingDate ? `${dev.bookingDate} ${dev.bookingTime || ''}` : 'في أقرب وقت')}
💰 *المبلغ المطلوب تحصيله:* ${priceText}${deliveryFeeText}
---------------------------------
📌 *توجيهات:* ${missionDesc}`;

    openWhatsAppSafely(cleanNum, msg);
  };

  return (
    <div className={`bg-white rounded-xl shadow-sm border-2 transition-all flex flex-col h-full relative overflow-hidden ${device.isDeliveryPickup ? 'border-amber-400 ring-4 ring-amber-500/10' : device.isOnlineBooking ? 'border-sky-300 ring-4 ring-sky-500/10' : 'border-gray-200'} hover:shadow-md`}>
       {device.isDeliveryPickup ? (
         <div className="absolute top-2 left-2 z-20 bg-amber-600 text-white px-2 py-0.5 rounded-full text-[8px] font-black flex items-center gap-1 shadow-lg border border-white/20 animate-pulse">
           <Bike size={10}/> طلب مندوب
         </div>
       ) : device.isOnlineBooking ? (
         <div className="absolute top-2 left-2 z-20 bg-sky-600 text-white px-2 py-0.5 rounded-full text-[8px] font-black flex items-center gap-1 shadow-lg border border-white/20">
           <Globe size={10}/> حجز أونلاين
         </div>
       ) : null}
       <div className={`h-1 w-full ${device.isDeliveryPickup ? 'bg-amber-500' : device.isOnlineBooking ? 'bg-sky-500' : (statusColors[device.status]?.split(' ')[0] || 'bg-gray-300')}`}></div>
       <div className="p-4 border-b flex justify-between items-center bg-gray-50/50">
         <div className="flex items-center gap-2 overflow-hidden">
            <h3 className="font-bold text-gray-900 truncate max-w-[150px]">{device.deviceModel}</h3>
            {!hideFinancials && (
              <div onClick={() => { navigator.clipboard.writeText(device.id); setCopySuccess(true); setTimeout(() => setCopySuccess(false), 2000); }} className="flex items-center gap-1 cursor-pointer shrink-0"><span className="text-[10px] font-black text-white bg-slate-700 px-1.5 py-0.5 rounded shadow-sm">#{device.id}</span>{copySuccess && <Check size={10} className="text-green-500"/>}</div>
            )}
         </div>
         <span className={`text-[10px] px-2 py-1 rounded-md font-bold border shrink-0 ${statusColors[device.status] || ''}`}>{device.status}</span>
       </div>
       <div className="p-4 flex-1 space-y-3">
          {(() => {
            const isDebtDevice = device.paymentMethod === PaymentMethod.DEBT;
            const debtRemaining = typeof device.debtRemainingAmount === 'number' 
              ? device.debtRemainingAmount 
              : Math.max(0, (Number(device.price) || 0) - (Number(device.debtPaidAmount) || 0));
            const isDebtPaid = isDebtDevice && debtRemaining <= 0;

             return (
               <div className="flex items-center justify-between text-sm">
                  <div>
                    <User size={14} className="inline ml-1 text-gray-400" />
                    <span className="font-semibold">{device.customerName}</span>
                    {!hideFinancials && device.shopName && device.shopName.trim() && (
                      <span className="mr-1.5 text-[11px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">
                        محل: {device.shopName}
                      </span>
                    )}
                  </div>
                  {!hideFinancials && (
                    <div className="flex items-center gap-1.5">
                      {isDebtDevice ? (
                        isDebtPaid ? (
                          <span className="text-[9px] font-black px-1.5 py-0.5 rounded-md bg-emerald-600 text-white flex items-center gap-1 shadow-xs">
                            <CheckCircle size={10}/>
                            دين مسدد
                          </span>
                        ) : (
                          <span className="text-[9px] font-black px-1.5 py-0.5 rounded-md bg-rose-600 text-white shadow-xs">
                            دين
                          </span>
                        )
                      ) : (
                        <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-md ${paymentColors[device.paymentMethod || PaymentMethod.CASH]}`}>
                          {device.paymentMethod || PaymentMethod.CASH}
                        </span>
                      )}
                      <div className="flex flex-col items-end">
                        <div className="text-primary font-bold">{(device.price || 0).toFixed(0)} {currency}</div>
                        {currentUser.role === UserRole.ADMIN && device.priceChangedBy && (
                          <div className="text-[8px] text-red-500 font-bold -mt-1">تعديل: {device.priceChangedBy} {device.previousPrice !== undefined && `(${device.previousPrice} سابقاً)`}</div>
                        )}
                        {currentUser.role === UserRole.ADMIN && device.status === DeviceStatus.DELIVERED && device.costPrice !== undefined && device.costPrice > 0 && (
                          <div className="text-[10px] text-red-600 font-black bg-red-50 px-1.5 py-0.5 rounded mt-0.5 border border-red-100 flex items-center gap-1">
                            <Banknote size={10}/>
                            التكلفة: {device.costPrice.toFixed(0)} {currency}
                          </div>
                        )}
                        {isDebtDevice && device.status === DeviceStatus.DELIVERED && !isDebtPaid && (
                          <div className="text-[10px] text-rose-700 font-black bg-rose-50 px-1.5 py-0.5 rounded mt-0.5 border border-rose-200 flex items-center gap-1">
                            <Receipt size={10}/>
                            متبقي: {debtRemaining.toFixed(0)} {currency}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
               </div>
             );
          })()}
          <div className="flex flex-col gap-2">
            <div className="flex flex-col gap-0.5 text-[9px] font-bold text-gray-500 px-1 border-r-2 border-gray-100">
               <div className="flex items-center gap-1.5 shrink-0"><Calendar size={10}/> <span>{device.receivedBy ? `استلم ${device.receivedBy} في ` : ''}</span><DateTimeBadge ts={device.receivedDate} /></div>
               {device.deliveredBy && <div className="flex items-center gap-1.5 text-green-600 shrink-0"><CheckSquare size={10}/> <span>سلم {device.deliveredBy} في </span><DateTimeBadge ts={device.deliveredDate || 0} /></div>}
            </div>
            {!device.deliveredBy && device.status === DeviceStatus.DELIVERED && device.deliveredDate && (
              <div className="flex items-center gap-4 text-[10px] text-green-700 bg-green-50 p-2 rounded-lg border border-green-100">
                 <div className="flex items-center gap-1 font-bold shrink-0"><CheckSquare size={12}/> التسليم:</div>
                 <DateTimeBadge ts={device.deliveredDate} />
              </div>
            )}
          </div>
          <div className="bg-gray-50 p-2 rounded text-xs text-gray-600 line-clamp-2 h-10">{device.issueDescription}</div>
          
          {!hideFinancials && device.refundedBy && (
             <div className="bg-rose-50 border-r-4 border-rose-600 p-2 rounded text-[10px] text-rose-900 shadow-xs space-y-0.5">
               <div className="font-black flex items-center gap-1 text-rose-700">
                 <ShieldAlert size={12}/>
                 <span>تم إرجاع المبلغ بواسطة: {device.refundedBy}</span>
               </div>
               {device.refundReason && <p className="font-bold text-rose-800">السبب: {device.refundReason}</p>}
               {device.refundedDate && <div className="text-[9px] text-rose-600 flex items-center gap-1"><span>وقت الإرجاع:</span><DateTimeBadge ts={device.refundedDate} /></div>}
             </div>
          )}

          {device.internalNotes && (
             <div className="bg-amber-50 border-r-4 border-amber-500 p-2 rounded text-[10px] text-amber-900 shadow-sm">
                <span className="font-black flex items-center gap-1 mb-1 text-amber-700 uppercase"><ShieldAlert size={12}/> ملاحظة داخلية للموظفين:</span>
                <p className="font-medium whitespace-pre-wrap">{device.internalNotes}</p>
             </div>
          )}

          {device.isDeliveryPickup && (
             <div className="bg-amber-50/90 border-2 border-amber-300/80 rounded-xl p-2.5 space-y-1.5 text-xs shadow-xs">
               <div className="flex items-center justify-between">
                 <span className="font-black text-amber-800 flex items-center gap-1.5 text-[11px]">
                   <Bike size={14} className="text-amber-600 animate-bounce" />
                   طلب مندوب استلام / توصيل
                 </span>
                 {device.pickupTimeSlot && (
                   <span className="text-[9px] bg-amber-200/80 text-amber-900 font-bold px-1.5 py-0.5 rounded">
                     {device.pickupTimeSlot}
                   </span>
                 )}
               </div>

               {device.pickupAddress && (
                 <div className="text-[10px] text-gray-700 font-bold flex items-start gap-1">
                   <MapPin size={12} className="text-amber-600 shrink-0 mt-0.5" />
                   <span className="line-clamp-2">العنوان: {device.pickupAddress}</span>
                 </div>
               )}

               {device.pickupLandmark && (
                 <div className="text-[10px] text-gray-600 font-medium flex items-center gap-1">
                   <Building size={12} className="text-amber-500 shrink-0" />
                   <span className="truncate">نقطة دالة: {device.pickupLandmark}</span>
                 </div>
               )}

               <div className="flex items-center gap-1.5 pt-1.5 border-t border-amber-200/60">
                 {(device.pickupMapUrl || device.pickupLocationCoords || device.pickupAddress) && (
                   <a
                     href={device.pickupMapUrl || (device.pickupLocationCoords ? `https://maps.google.com/?q=${encodeURIComponent(device.pickupLocationCoords)}` : `https://maps.google.com/?q=${encodeURIComponent(device.pickupAddress!)}`)}
                     target="_blank"
                     rel="noopener noreferrer"
                     className="flex-1 py-1.5 px-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-black text-[10px] flex items-center justify-center gap-1 shadow-xs transition-colors"
                   >
                     <Navigation size={12}/> الخريطة
                   </a>
                 )}
                 <button
                   type="button"
                   onClick={() => handleSendToDriver(device)}
                   className="flex-1 py-1.5 px-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-black text-[10px] flex items-center justify-center gap-1 shadow-xs transition-colors"
                   title="إرسال بيانات وموقع الجهاز للمندوب عبر واتساب"
                 >
                   <Send size={12} />
                   <span>إرسال للمندوب</span>
                 </button>
               </div>
             </div>
           )}

           {!device.isDeliveryPickup && (device.status === DeviceStatus.READY || device.status === DeviceStatus.REJECTED) && (
             <button
               type="button"
               onClick={() => handleSendToDriver(device)}
               className="w-full py-1.5 px-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg font-bold text-[10px] flex items-center justify-center gap-1.5 transition-colors"
               title="إرسال بيانات الجهاز للسائق للتوصيل العكسي أو الإرجاع"
             >
               <Bike size={13} className="text-amber-600" />
               <span>إرسال للسائق للتوصيل للعميل</span>
             </button>
           )}

          <div className="flex justify-between gap-2">
             <button onClick={() => handleContact('call')} className="flex-1 py-1.5 bg-green-50 text-green-700 rounded hover:bg-green-100 flex justify-center transition-colors"><Phone size={16} /></button>
             <button onClick={() => handleContact('whatsapp')} className="flex-1 py-1.5 bg-green-50 text-green-700 rounded hover:bg-green-100 flex justify-center transition-colors"><MessageCircle size={16} /></button>
          </div>
          
          {!hideFinancials && device.status === DeviceStatus.REJECTED && device.cardRefundPending && (
            <div className="mt-2 bg-red-50 border border-red-200 text-red-700 text-[10px] font-black p-2 rounded-lg flex items-center gap-1.5 shadow-sm">
              <AlertTriangle size={14} className="shrink-0" />
              <span>المبلغ لم يسترد للزبون من حساب البطاقة</span>
            </div>
          )}
       </div>
       
        <div className="px-4 pb-2">
              {device.status === DeviceStatus.ONLINE_BOOKING && !isMonitoring && (
                <div className="flex flex-col gap-2 mb-2">
                  {device.bookingDate && (
                    <div className="bg-sky-50 p-2 rounded-lg border border-sky-100 flex items-center justify-between text-[10px] font-bold text-sky-700">
                       <span className="flex items-center gap-1"><Calendar size={12}/> موعد الزيارة:</span>
                       <span>{device.bookingDate} {device.bookingTime && `في ${device.bookingTime}`}</span>
                    </div>
                  )}
                  <Button 
                    className="w-full h-14 bg-sky-600 hover:bg-sky-700 text-white font-black flex flex-col items-center justify-center gap-1 shadow-lg shadow-sky-600/20"
                    onClick={() => {
                      onStatusUpdate(device, DeviceStatus.RECEIVED);
                      onEdit({ ...device, status: DeviceStatus.RECEIVED });
                    }}
                  >
                    <ClipboardCheck size={20}/>
                    <span>تأكيد استلام الجهاز</span>
                  </Button>
                </div>
              )}
          {!isMonitoring && (
            device.status === DeviceStatus.REJECTED ? (
             !hideFinancials && !device.cardRefundPending && <Button variant="ghost" className="w-full py-1 text-[10px] h-8 bg-blue-50 text-blue-700 px-1 font-black border-blue-200" onClick={() => onStatusUpdate(device, DeviceStatus.RECEIVED)}>إرجاع للصيانة</Button>
           ) : device.status === DeviceStatus.DELIVERED ? (
            !hideFinancials && (
              <Button variant="ghost" className="w-full py-1 text-[10px] h-8 bg-blue-50 text-blue-700 px-1 font-black border-blue-200 flex items-center justify-center gap-1.5" onClick={() => onStatusUpdate(device, 'RETURN_REQUEST' as any)}>
                <RotateCcw size={14}/>
                إرجاع للصيانة
              </Button>
            )
          ) : device.status !== DeviceStatus.DELIVERED && (
             <div className="grid grid-cols-4 gap-2">
                {/* Column 1 & 2: Wait / Continue / Ready */}
                {device.status === DeviceStatus.WAITING ? (
                  <Button 
                    className="col-span-2 py-2 text-xs h-14 bg-blue-600 text-white px-1 font-black flex flex-col items-center justify-center gap-1 shadow-sm" 
                    onClick={() => onStatusUpdate(device, DeviceStatus.IN_PROGRESS)}
                  >
                    <Play size={20}/>
                    <span>استمرار</span>
                  </Button>
                ) : device.status === DeviceStatus.IN_PROGRESS ? (
                  <Button 
                    className="col-span-2 py-2 text-xs h-14 bg-green-500 text-white px-1 font-black flex flex-col items-center justify-center gap-1 shadow-sm" 
                    onClick={() => onStatusUpdate(device, DeviceStatus.READY)}
                  >
                    <CheckCircle size={20}/>
                    <span>جاهز</span>
                  </Button>
                ) : device.status === DeviceStatus.RECEIVED ? (
                  <>
                    <Button 
                      className="col-span-1 py-2 text-xs h-14 bg-purple-600 text-white px-1 font-black flex flex-col items-center justify-center gap-1 shadow-sm" 
                      onClick={() => onStatusUpdate(device, DeviceStatus.WAITING)}
                    >
                      <Clock size={20}/>
                      <span>إنتظار</span>
                    </Button>
                    <Button 
                      className="col-span-1 py-2 text-xs h-14 bg-green-500 text-white px-1 font-black flex flex-col items-center justify-center gap-1 shadow-sm" 
                      onClick={() => onStatusUpdate(device, DeviceStatus.READY)}
                    >
                      <CheckCircle size={20}/>
                      <span>جاهز</span>
                    </Button>
                  </>
                ) : device.status === DeviceStatus.READY ? (
                  <Button 
                    className="col-span-1 py-2 text-xs h-14 bg-purple-600 text-white px-1 font-black flex flex-col items-center justify-center gap-1 shadow-sm" 
                    onClick={() => onStatusUpdate(device, DeviceStatus.WAITING)}
                  >
                    <Tool size={20}/>
                    <span>صيانة</span>
                  </Button>
                ) : null}

                {/* Column 3 (and 2 if Ready) */}
                <Button 
                  variant="secondary" 
                  className={`${device.status === DeviceStatus.READY ? 'col-span-3' : 'col-span-1'} py-2 text-xs h-14 bg-green-600 text-white px-1 font-black flex flex-col items-center justify-center gap-1 shadow-sm`} 
                  onClick={() => onStatusUpdate(device, DeviceStatus.DELIVERED)}
                >
                  <ArrowRight size={20}/>
                  <span>تسليم</span>
                </Button>
                
                {/* Column 4 */}
                {device.status !== DeviceStatus.READY && (
                  <div className="col-span-1 relative">
                    {showRejectConfirm ? (
                      <div className="absolute inset-0 flex flex-col gap-1 z-10">
                        <Button 
                          variant="danger" 
                          className="flex-1 py-1 text-[8px] h-7 bg-red-700 text-white font-black" 
                          onClick={() => {
                            onStatusUpdate(device, DeviceStatus.REJECTED);
                            setShowRejectConfirm(false);
                          }}
                        >
                          تأكيد الرفض
                        </Button>
                        <Button 
                          variant="secondary" 
                          className="flex-1 py-1 text-[8px] h-7 bg-slate-600 text-white font-black" 
                          onClick={() => setShowRejectConfirm(false)}
                        >
                          إلغاء
                        </Button>
                      </div>
                    ) : (
                      <Button 
                        variant="danger" 
                        className="w-full py-2 text-xs h-14 bg-red-600 text-white px-1 font-black flex flex-col items-center justify-center gap-1 shadow-sm" 
                        onClick={() => setShowRejectConfirm(true)}
                      >
                        <X size={20}/>
                        <span>مرفوض</span>
                      </Button>
                    )}
                  </div>
                )}
             </div>
          )
         )}
       </div>
       
       {!hideFinancials && (
         <div className="bg-gray-50 p-2 rounded-b-xl flex border-t border-gray-100 mt-auto">
           {!isMonitoring && <button className="flex-1 flex justify-center py-1 text-gray-500 hover:text-primary transition-colors" onClick={() => onEdit(device)}><Edit size={16} /></button>}
           <button title="معاينة الطابعة" className="flex-1 flex justify-center py-1 text-blue-600 hover:text-blue-800 transition-colors" onClick={() => onPrintLabel(device)}><Printer size={16} /></button>
           <button title="مشاركة رابط التتبع" className="flex-1 flex justify-center py-1 text-teal-600 hover:text-teal-800 transition-colors" onClick={() => {
             const url = generateTrackingUrl(device.id);
             navigator.clipboard.writeText(url);
             alert('تم نسخ رابط التتبع الخاص بالجهاز لإرساله للزبون');
           }} />
           {!isMonitoring && currentUser.role === UserRole.ADMIN && <button className="flex-1 flex justify-center py-1 text-red-400 hover:text-red-600 transition-colors" onClick={() => onDelete(device.id)}><Trash2 size={16} /></button>}
         </div>
       )}
    </div>
  );
};

const DeviceFormModal: React.FC<{ isOpen: boolean; onClose: () => void; onSave: (d: Partial<Device>, options?: { keepOpen?: boolean }) => Promise<Device | null>; onPrintDevices?: (devicesToPrint: Device[]) => void; initialData: Partial<Device>; existingDevices: Device[]; isOnline: boolean; employees: Employee[]; showToast: (m: string, t: any) => void }> = ({ isOpen, onClose, onSave, onPrintDevices, initialData, existingDevices, isOnline, employees, showToast }) => {
  const [formData, setFormData] = useState<Partial<Device>>({ 
    customerName: '', 
    phoneNumber: '', 
    deviceModel: '', 
    serialNumber: '', 
    issueDescription: '', 
    price: undefined, 
    notes: '', 
    internalNotes: '', 
    paymentMethod: PaymentMethod.CASH, 
    shopName: '', 
    receivedBy: '',
    ...initialData 
  });
  const [isDiagnosing, setIsDiagnosing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [sessionSavedDevices, setSessionSavedDevices] = useState<Device[]>([]);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const initializedRef = useRef(false);

  useEffect(() => { 
    if (isOpen && !initializedRef.current) {
      setFormData({ 
        customerName: '', 
        phoneNumber: '', 
        deviceModel: '', 
        serialNumber: '', 
        issueDescription: '', 
        price: initialData.id ? initialData.price : undefined, 
        notes: '', 
        internalNotes: '', 
        paymentMethod: PaymentMethod.CASH, 
        shopName: '', 
        receivedBy: initialData.receivedBy || (employees.length === 1 ? employees[0].name : ''),
        ...initialData 
  }); 
      setIsSaving(false);
      setSessionSavedDevices([]);
      initializedRef.current = true;
    } else if (!isOpen) {
      initializedRef.current = false;
      setIsSaving(false);
      setSessionSavedDevices([]);
    }
    if (isOpen && initializedRef.current) {
      if (employees.length === 1 && !formData.receivedBy) {
        setFormData(prev => ({ ...prev, receivedBy: employees[0].name }));
      }
    }
  }, [initialData, isOpen, employees, formData.receivedBy]);

  const uniqueCustomers = useMemo(() => {
    const map = new Map();
    existingDevices.forEach(d => {
      const name = (d.customerName || '').trim();
      if (name && !map.has(name)) map.set(name, { name: d.customerName, phone: d.phoneNumber, shop: d.shopName });
    });
    return Array.from(map.values());
  }, [existingDevices]);

  const validateDeviceFields = () => {
    if (!formData.receivedBy) {
      showToast('يرجى اختيار الموظف المستلم', 'error');
      return false;
    }
    if (!formData.customerName || !formData.customerName.trim()) {
      showToast('يرجى إدخال اسم الزبون', 'error');
      return false;
    }
    if (!formData.deviceModel || !formData.deviceModel.trim()) {
      showToast('يرجى إدخال موديل الجهاز', 'error');
      return false;
    }
    if (formData.paymentMethod === PaymentMethod.SHOP && (!formData.shopName || !formData.shopName.trim())) {
      showToast('يرجى إدخال اسم المحل', 'error');
      return false;
    }
    return true;
  };

  const handleAddAnotherDevice = async () => {
    if (isSaving) return;
    if (!validateDeviceFields()) return;
    setIsSaving(true);
    try {
      const savedDevice = await onSave(formData, { keepOpen: true });
      if (savedDevice) {
        setSessionSavedDevices(prev => [...prev, savedDevice]);
        setFormData(prev => ({
          ...prev,
          deviceModel: '',
          serialNumber: '',
          price: undefined,
          issueDescription: '',
          internalNotes: '',
          notes: ''
        }));
        showToast(`تم حفظ الجهاز (${savedDevice.deviceModel} #${savedDevice.id})، أدخل بيانات الجهاز التالي`, 'success');
      }
    } catch (err) {
      console.error("Save another device failed:", err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleFormSave = async () => {
    if (isSaving) return;
    if (!formData.deviceModel && sessionSavedDevices.length > 0) {
      onClose();
      return;
    }
    if (!validateDeviceFields()) return;
    setIsSaving(true);
    try {
      await onSave(formData, { keepOpen: false });
    } catch (err) {
      console.error("Save failed:", err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleFormSaveAndPrint = async () => {
    if (isSaving) return;
    if (!formData.deviceModel && sessionSavedDevices.length > 0) {
      onClose();
      if (onPrintDevices) onPrintDevices(sessionSavedDevices);
      return;
    }
    if (!validateDeviceFields()) return;
    setIsSaving(true);
    try {
      const savedDevice = await onSave(formData, { keepOpen: false });
      if (savedDevice && onPrintDevices) {
        const allDevicesToPrint = [...sessionSavedDevices, savedDevice];
        onPrintDevices(allDevicesToPrint);
      }
    } catch (err) {
      console.error("Save and print failed:", err);
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[220] flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-2xl shadow-2xl animate-scale-in flex flex-col rounded-2xl overflow-hidden max-h-[92vh] my-auto">
        <div className="bg-slate-900 text-white px-4 py-3 flex justify-between items-center shrink-0 z-20">
          <h2 className="text-lg font-bold flex items-center gap-2">{initialData.id ? <Edit size={20}/> : <Plus size={20}/>}{initialData.id ? 'تعديل بيانات الجهاز' : 'استلام جهاز جديد'}</h2>
          <button onClick={onClose} className="hover:bg-white/10 p-1 rounded-full transition-colors"><X/></button>
        </div>
        
        <div className="p-6 space-y-6 flex-1 min-h-0 overflow-y-auto overscroll-contain custom-scrollbar text-right bg-white" dir="rtl">
          {sessionSavedDevices.length > 0 && (
            <div className="bg-teal-50 border-2 border-teal-200 rounded-2xl p-3.5 space-y-2 animate-fade-in">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-xs font-black text-teal-900 flex items-center gap-1.5">
                  <CheckCircle size={16} className="text-teal-600 shrink-0" />
                  الأجهزة المحفوظة لهذا الزبون حتى الآن ({sessionSavedDevices.length}):
                </span>
                <span className="text-[11px] font-black bg-teal-600 text-white px-2.5 py-0.5 rounded-full">
                  جاري إدخال الجهاز رقم {sessionSavedDevices.length + 1}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {sessionSavedDevices.map((sd) => (
                  <div key={sd.id} className="bg-white border border-teal-200 rounded-xl px-2.5 py-1 text-xs font-bold text-slate-800 flex items-center gap-1.5 shadow-2xs">
                    <span className="text-[10px] font-black bg-teal-100 text-teal-800 px-1.5 py-0.5 rounded font-mono">#{sd.id}</span>
                    <span className="font-black">{sd.deviceModel}</span>
                    <span className="text-teal-700 font-black">({Number(sd.price || 0).toFixed(0)})</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-black text-slate-800 mb-1.5 block">الموظف المستلم</label>
              <div className="flex flex-wrap gap-2">
                {employees.map(emp => (
                  <button
                    key={emp.id}
                    type="button"
                    onClick={() => setFormData({...formData, receivedBy: emp.name})}
                    className={`px-4 py-2 rounded-xl text-sm font-bold transition-all border-2 ${
                      formData.receivedBy === emp.name 
                        ? 'bg-teal-600 border-teal-600 text-white shadow-md' 
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-teal-200'
                    }`}
                  >
                    {emp.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="relative">
              <Input label="اسم الزبون" value={formData.customerName} onChange={e => {
                const v = e.target.value;
                setFormData({...formData, customerName: v});
                if(v.length >= 2) {
                  setSuggestions(uniqueCustomers.filter(c => c.name.includes(v)).slice(0, 5));
                  setShowSuggestions(true);
                } else setShowSuggestions(false);
              }} />
              {showSuggestions && suggestions.length > 0 && (
                <ul className="absolute z-50 w-full bg-white border rounded-lg shadow-xl mt-1 overflow-hidden border-teal-100">
                  {suggestions.map((c, i) => (
                    <li key={i} onClick={() => { setFormData({...formData, customerName: c.name, phoneNumber: c.phone, shopName: c.shopName || '', paymentMethod: c.shopName ? PaymentMethod.SHOP : PaymentMethod.CASH}); setShowSuggestions(false); }} className="px-3 py-2 hover:bg-teal-50 cursor-pointer border-b text-sm font-bold last:border-0">{c.name}</li>
                  ))}
                </ul>
              )}
            </div>
            <Input label="رقم الهاتف" type="tel" dir="ltr" value={formData.phoneNumber} onChange={e => setFormData({...formData, phoneNumber: e.target.value})} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input label="موديل الجهاز" value={formData.deviceModel} onChange={e => setFormData({...formData, deviceModel: e.target.value})} />
            <Input label="الرمز أو S/N" value={formData.serialNumber} onChange={e => setFormData({...formData, serialNumber: e.target.value})} />
          </div>

          <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
            <div className="flex gap-4 items-end">
              <div className="w-24 md:w-28 flex-none">
                <Input 
                  label="السعر" 
                  type="number" 
                  value={formData.price ?? ''} 
                  placeholder="0"
                  onChange={e => setFormData({...formData, price: e.target.value === '' ? undefined : Number(e.target.value)})} 
                />
              </div>
              <div className="flex-1">
                <label className="text-xs font-bold text-gray-700 mb-1.5 block">طريقة الدفع</label>
                <div className="flex gap-1.5 h-11">
                  <button onClick={() => setFormData({...formData, paymentMethod: PaymentMethod.CASH})} className={`flex-1 rounded-xl font-bold border transition-all shadow-sm ${formData.paymentMethod === PaymentMethod.CASH ? 'bg-green-600 text-white border-transparent' : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-100'}`}>كاش</button>
                  <button onClick={() => setFormData({...formData, paymentMethod: PaymentMethod.CARD})} className={`flex-1 rounded-xl font-bold border transition-all shadow-sm ${formData.paymentMethod === PaymentMethod.CARD ? 'bg-amber-500 text-white border-transparent' : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-100'}`}>بطاقة</button>
                  <button onClick={() => setFormData({...formData, paymentMethod: PaymentMethod.SHOP})} className={`flex-1 rounded-xl font-bold border transition-all shadow-sm ${formData.paymentMethod === PaymentMethod.SHOP ? 'bg-blue-600 text-white border-transparent' : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-100'}`}>محل</button>
                </div>
              </div>
            </div>
            {formData.paymentMethod === PaymentMethod.SHOP && <div className="mt-3"><Input label="اسم المحل" placeholder="أدخل اسم المحل..." value={formData.shopName} onChange={e => setFormData({...formData, shopName: e.target.value})} /></div>}
          </div>

          <div className="relative">
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-xs font-bold text-gray-700">وصف العطل</label>
            </div>
            <textarea className="w-full border border-gray-300 rounded-xl p-3 h-20 bg-gray-50 text-sm focus:ring-2 focus:ring-primary focus:outline-none" placeholder="اشرح المشكلة..." value={formData.issueDescription} onChange={e => setFormData({...formData, issueDescription: e.target.value})} />
          </div>

          <div className="bg-amber-50/50 p-4 rounded-xl border border-amber-200 border-dashed">
            <label className="text-xs font-bold text-amber-800 mb-1.5 block flex items-center gap-1.5 justify-end">ملاحظات داخلية (خاصة بالفنيين) <ShieldAlert size={14}/></label>
            <textarea className="w-full border border-amber-300 rounded-xl p-3 h-20 bg-white text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none text-right" placeholder="اكتب أي ملاحظات لا تظهر للزبون..." value={formData.internalNotes} onChange={e => setFormData({...formData, internalNotes: e.target.value})} />
          </div>

          {formData.isDeliveryPickup && (
            <div className="bg-amber-50 p-4 rounded-xl border border-amber-300 space-y-2 text-right" dir="rtl">
              <div className="flex items-center justify-between text-amber-800 font-black text-xs">
                <span className="flex items-center gap-1.5"><Bike size={16}/> طلب استلام عبر مندوب (توصيل)</span>
                {formData.pickupTimeSlot && <span className="bg-amber-200/80 px-2 py-0.5 rounded text-[10px]">{formData.pickupTimeSlot}</span>}
              </div>
              {formData.pickupAddress && <div className="text-xs text-gray-700 font-bold">العنوان: {formData.pickupAddress}</div>}
              {formData.pickupLandmark && <div className="text-xs text-gray-600">أقرب نقطة دالة: {formData.pickupLandmark}</div>}
              {(formData.pickupMapUrl || formData.pickupLocationCoords) && (
                <a href={formData.pickupMapUrl || `https://maps.google.com/?q=${encodeURIComponent(formData.pickupLocationCoords!)}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[11px] text-blue-700 font-bold underline mt-1">
                  <Navigation size={12}/> فتح الموقع على Google Maps
                </a>
              )}
            </div>
          )}

          {!initialData.id && (
            <div className="pt-1 pb-6">
              <button
                type="button"
                onClick={handleAddAnotherDevice}
                disabled={isSaving}
                className="w-full py-3.5 px-4 rounded-2xl border-2 border-dashed border-teal-500 bg-teal-50/70 hover:bg-teal-100/80 disabled:opacity-40 disabled:cursor-not-allowed text-teal-800 font-black text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer shadow-2xs"
              >
                <Plus size={18} className="text-teal-600" />
                <span>إضافة جهاز آخر لنفس الزبون</span>
              </button>
            </div>
          )}
        </div>

        <div className="p-4 border-t bg-gray-50 flex gap-2.5 shrink-0 z-20 shadow-[0_-4px_10px_rgba(0,0,0,0.05)]">
          <Button 
            onClick={handleFormSave} 
            isLoading={isSaving}
            className="flex-1 bg-slate-900 py-3 text-base sm:text-lg font-black" 
            disabled={isSaving}
          >
            <Save className="ml-1.5" size={20}/> {isSaving ? 'جاري الحفظ...' : 'حفظ البيانات'}
          </Button>
          <Button 
            onClick={handleFormSaveAndPrint} 
            isLoading={isSaving}
            className="flex-1 bg-teal-600 hover:bg-teal-700 text-white py-3 text-base sm:text-lg font-black shadow-lg shadow-teal-600/20" 
            disabled={isSaving}
          >
            <Printer className="ml-1.5" size={20}/> {sessionSavedDevices.length > 0 ? `طباعة (${sessionSavedDevices.length + (formData.deviceModel ? 1 : 0)})` : 'طباعة'}
          </Button>
          <Button variant="ghost" onClick={onClose} className="px-4 sm:px-6" disabled={isSaving}>إلغاء</Button>
        </div>
      </div>
    </div>
  );
};

const EmployeeSettlementModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  employees: Employee[];
  attendance: AttendanceRecord[];
  expenses: Expense[];
  setExpenses: React.Dispatch<React.SetStateAction<Expense[]>>;
  showToast: (m: string, t?: any) => void;
  setLastLocalChangeTs: (ts: number) => void;
  settings: AppSettings;
}> = ({ isOpen, onClose, employees, attendance, expenses, setExpenses, showToast, setLastLocalChangeTs, settings }) => {
  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [amount, setAmount] = useState<string>('');
  const [dailyHours, setDailyHours] = useState<string>('');
  const [baseSalary, setBaseSalary] = useState<string>('');
  const [latePenaltyRate, setLatePenaltyRate] = useState<string>('');
  const [fridayOption, setFridayOption] = useState<'exclude' | 'include' | 'alternating'>('exclude');
  const [deductExpenses, setDeductExpenses] = useState<boolean>(true);
  const [dateRange, setDateRange] = useState({
    start: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0]
  });
  const [note, setNote] = useState('');
  
  const currency = useMemo(() => getCurrencySymbol(settings.countryName), [settings.countryName]);
  
  const emp = useMemo(() => employees.find(e => e.id === selectedEmpId), [selectedEmpId, employees]);
  
  useEffect(() => {
    if (emp) {
      setDailyHours((emp.dailyWorkingHours || 8).toString());
      if (emp.hourlyRate) setLatePenaltyRate(emp.hourlyRate.toString());
    }
  }, [emp]);

  const stats = useMemo(() => {
    if (!selectedEmpId) return null;
    
    const startTs = new Date(dateRange.start).setHours(0,0,0,0);
    const endTs = new Date(dateRange.end).setHours(23,59,59,999);

    const empAttendance = attendance.filter(a => 
      a.employeeId === selectedEmpId && 
      a.checkIn >= startTs && 
      a.checkIn <= endTs
    );
    
    let totalMs = 0;
    const targetHoursNum = Number(dailyHours) || 8;
    const workedDaysSet = new Set();

    empAttendance.forEach(a => {
      if (a.checkIn && a.checkOut) {
        totalMs += (a.checkOut - a.checkIn);
        workedDaysSet.add(new Date(a.checkIn).toDateString());
      }
    });

    const totalHours = totalMs / 3600000;
    
    // Calculate working days manually based on Friday option
    let daysDiff = 0;
    const tempDate = new Date(startTs);
    let fridayIndex = 0;
    while (tempDate.getTime() <= endTs) {
      const dayOfWeek = tempDate.getDay(); 
      // JavaScript getDay(): 0=Sunday, 5=Friday
      if (dayOfWeek === 5) {
        if (fridayOption === 'include') {
          daysDiff++;
        } else if (fridayOption === 'alternating') {
          fridayIndex++;
          if (fridayIndex % 2 !== 0) daysDiff++; // Only odd Fridays (first, third, etc.)
        }
        // if 'exclude', don't increment daysDiff
      } else {
        daysDiff++;
      }
      tempDate.setDate(tempDate.getDate() + 1);
    }
    
    const targetTotalHours = daysDiff * targetHoursNum;
    
    // Missing hours = Target - Worked
    const missingHours = Math.max(0, targetTotalHours - totalHours);

    // Derived Rate: Salary / TargetHours
    const salaryNum = Number(baseSalary) || 0;
    const derivedHourlyRate = targetTotalHours > 0 ? (salaryNum / targetTotalHours) : 0;
    
    // Penalty Rate
    const penaltyRateNum = Number(latePenaltyRate) || derivedHourlyRate;
    
    // Period Expenses
    const periodExpenses = expenses.filter(e => 
      e.relatedEmployeeId === selectedEmpId && 
      e.isEmployeeExpense === true &&
      e.type !== ExpenseType.MAINTENANCE_COST &&
      e.type !== ExpenseType.SALARY &&
      e.date >= startTs && 
      e.date <= endTs
    );
    const totalPeriodExpenses = periodExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);

    // Final Due Calculation: Base Salary - (Missing Hours * Penalty Rate)
    const baseDue = Math.max(0, salaryNum - (missingHours * penaltyRateNum));
    const totalDue = deductExpenses ? Math.max(0, baseDue - totalPeriodExpenses) : baseDue;

    return {
       totalHours,
       totalDue,
       missingHours,
       attendanceCount: empAttendance.length,
       daysInRange: daysDiff,
       daysWorked: workedDaysSet.size,
       targetTotalHours,
       derivedHourlyRate,
       penaltyRateUsed: penaltyRateNum,
       totalPeriodExpenses
    };
  }, [selectedEmpId, attendance, emp, dailyHours, dateRange, baseSalary, latePenaltyRate, fridayOption, expenses, deductExpenses]);

  useEffect(() => {
    if (stats && stats.totalDue !== undefined) {
      setAmount(stats.totalDue.toFixed(0));
    }
  }, [stats?.totalDue]);

  const handleSave = () => {
    const amt = Number(amount);
    if (!selectedEmpId || !amt || amt <= 0) {
      showToast('يرجى التأكد من اختيار الموظف وإدخال المبلغ', 'error');
      return;
    }
    
    const newExpense: Expense = {
      id: 'settle-' + Date.now(),
      type: ExpenseType.SALARY,
      amount: amt,
      date: Date.now(),
      updatedAt: Date.now(),
      note: `سداد مرتب للموظف ${emp?.name}. ${note}`.trim(),
      relatedEmployeeId: selectedEmpId
    };

    setExpenses(prev => [newExpense, ...prev]);
    setLastLocalChangeTs(Date.now());
    showToast('تم تسجيل سداد الموظف بنجاح', 'success');
    onClose();
    setSelectedEmpId('');
    setAmount('');
    setNote('');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/80 z-[120] flex items-center justify-center p-4 backdrop-blur-md text-right" dir="rtl">
      <div className="bg-white rounded-[2rem] w-full max-w-xl shadow-[0_20px_50px_rgba(0,0,0,0.3)] animate-scale-in flex flex-col max-h-[90vh] border border-slate-200">
        <div className="px-8 py-6 bg-slate-50 border-b flex justify-between items-center shrink-0">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-orange-600 text-white rounded-2xl shadow-lg shadow-orange-600/20">
              <CreditCard size={24}/>
            </div>
            <div className="text-right">
              <h2 className="font-black text-xl text-slate-900 tracking-tight">سداد مستحقات الموظفين</h2>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">إدارة الرواتب والساعات</p>
            </div>
          </div>
          <button onClick={onClose} className="hover:bg-slate-200 text-slate-500 p-2 rounded-full transition-all">
            <X size={24}/>
          </button>
        </div>

        <div className="p-8 overflow-y-auto custom-scrollbar flex-1 space-y-6">
           <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-black text-slate-800 mb-1.5 block">من تاريخ</label>
                <Input 
                   type="date" 
                   value={dateRange.start} 
                   onChange={e => setDateRange(p => ({...p, start: e.target.value}))} 
                   className="rounded-xl border-slate-200 h-11"
                />
              </div>
              <div>
                <label className="text-xs font-black text-slate-800 mb-1.5 block">إلى تاريخ</label>
                <Input 
                   type="date" 
                   value={dateRange.end} 
                   onChange={e => setDateRange(p => ({...p, end: e.target.value}))} 
                   className="rounded-xl border-slate-200 h-11"
                />
              </div>
           </div>

           <div>
             <label className="text-xs font-black text-slate-800 mb-1.5 block">اختر الموظف</label>
             <select 
               value={selectedEmpId} 
               onChange={e => setSelectedEmpId(e.target.value)}
               className="w-full h-12 px-4 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-orange-500 transition-all outline-none"
             >
               <option value="">اختر الموظف...</option>
               {employees.filter(e => e.role !== UserRole.ADMIN).map(e => (
                 <option key={e.id} value={e.id}>{e.name}</option>
               ))}
             </select>
           </div>

           {emp && stats && (
             <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4">
                <div className="bg-orange-50 p-5 rounded-2xl border border-orange-100 space-y-4">
                   <div>
                     <label className="text-xs font-black text-orange-900 block mb-1.5">المرتب الكامل المتفق عليه للمدة</label>
                     <Input 
                        type="number" 
                        value={baseSalary} 
                        onChange={e => setBaseSalary(e.target.value)} 
                        placeholder="أدخل الراتب الأساسي..."
                        className="text-center text-xl font-black text-orange-800 h-12 rounded-xl bg-white border-orange-200"
                     />
                   </div>
                   <div>
                     <label className="text-xs font-black text-orange-900 block mb-1.5">ساعات العمل اليومية المطلوبة</label>
                     <div className="flex items-center gap-2">
                        <input 
                          type="number" 
                          value={dailyHours} 
                          onChange={e => setDailyHours(e.target.value)}
                          className="w-full h-10 bg-white border border-orange-200 rounded-xl text-center font-black text-blue-600 outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <span className="font-bold text-orange-900 text-xs">ساعة</span>
                      </div>
                   </div>
                   <div>
                     <label className="text-xs font-black text-orange-900 block mb-1.5">سعر ساعة التأخير ({currency})</label>
                     <Input 
                        type="number" 
                        value={latePenaltyRate} 
                        onChange={e => setLatePenaltyRate(e.target.value)} 
                        placeholder="سيُحسب تلقائياً إذا تركه فارغاً"
                        className="text-center text-sm font-black text-red-600 h-10 rounded-xl bg-white border-orange-200"
                     />
                     <p className="text-[8px] text-orange-600 font-bold mt-1">إذا تركتها فارغة، سيتم حسابها بناءً على تقسيم الراتب على إجمالي الساعات المطلوبة.</p>
                   </div>

                   <div className="pt-3 border-t border-orange-100">
                     <label className="text-[10px] font-black text-orange-900 block mb-2 text-right uppercase tracking-widest leading-none">نظام احتساب يوم الجمعة</label>
                     <div className="flex bg-white/40 p-1 rounded-xl border border-orange-200">
                       <button 
                         type="button"
                         onClick={() => setFridayOption('exclude')}
                         className={`flex-1 py-1.5 rounded-lg text-[9px] font-black transition-all ${fridayOption === 'exclude' ? 'bg-orange-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-600'}`}
                       >
                         راحة
                       </button>
                       <button 
                         type="button"
                         onClick={() => setFridayOption('include')}
                         className={`flex-1 py-1.5 rounded-lg text-[9px] font-black transition-all ${fridayOption === 'include' ? 'bg-orange-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-600'}`}
                       >
                         شغل
                       </button>
                       <button 
                         type="button"
                         onClick={() => setFridayOption('alternating')}
                         className={`flex-1 py-1.5 rounded-lg text-[9px] font-black transition-all ${fridayOption === 'alternating' ? 'bg-orange-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-600'}`}
                       >
                         متقطع
                       </button>
                     </div>
                   </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                   <div className="bg-blue-50 p-4 rounded-2xl border border-blue-100 shadow-sm col-span-2 sm:col-span-1">
                      <span className="text-[9px] font-black text-blue-600 uppercase block mb-1">ساعات العمل الفعلية</span>
                      <div className="text-2xl font-black text-blue-700">{stats.totalHours.toFixed(1)} <small className="text-[10px]">ساعة</small></div>
                   </div>
                   <div className="bg-emerald-50 p-4 rounded-2xl border border-emerald-100 shadow-sm relative overflow-hidden group col-span-2 sm:col-span-1">
                      <div className="absolute top-0 right-0 p-1 bg-emerald-600 text-white text-[8px] font-black rounded-bl-lg">الصافي بعد الخصومات</div>
                      <div className="h-4"></div>
                      <div className="text-2xl font-black text-emerald-700">{stats.totalDue.toFixed(0)} <small className="text-[10px]">{currency}</small></div>
                   </div>
                   <div className="bg-red-50 p-4 rounded-2xl border border-red-100 shadow-sm">
                      <span className="text-[9px] font-black text-red-600 uppercase block mb-1">ساعات الغياب (المفقودة)</span>
                      <div className="text-xl font-black text-red-700">{stats.missingHours.toFixed(1)} <small className="text-[10px]">ساعة</small></div>
                   </div>
                   <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 shadow-sm">
                      <span className="text-[9px] font-black text-slate-500 uppercase block mb-1">إجمالي المطلوب بالفترة</span>
                      <div className="text-xl font-black text-slate-700">{stats.targetTotalHours.toFixed(0)} <small className="text-[10px]">ساعة</small></div>
                   </div>
                </div>
                
                <div className="bg-white p-5 rounded-2xl border border-slate-100 space-y-3 shadow-sm">
                   <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-slate-400">سعر الساعة (حسب المرتب):</span>
                      <span className="font-black text-teal-600 bg-teal-50 px-2 py-1 rounded-lg">{stats.derivedHourlyRate.toFixed(2)} {currency}/ساعة</span>
                   </div>
                   <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-slate-400">سعر خصم ساعة الغياب:</span>
                      <span className="font-black text-red-600 bg-red-50 px-2 py-1 rounded-lg">{stats.penaltyRateUsed.toFixed(2)} {currency}/ساعة</span>
                   </div>
                   <div className="flex justify-between items-center text-xs pt-2 border-t border-slate-50">
                      <span className="font-bold text-slate-400">أيام العمل الفعلية:</span>
                      <div className="font-black text-purple-700">{stats.daysWorked} <span className="text-[10px] font-bold opacity-60">يوم (من أصل {stats.daysInRange})</span></div>
                   </div>
                   <div className="flex justify-between items-center text-xs pt-2 border-t border-slate-50">
                      <span className="font-bold text-slate-400">ساعة العمل اليومية المستهدفة:</span>
                      <span className="font-black text-blue-600">{dailyHours} ساعة</span>
                   </div>
                </div>

                {stats.totalPeriodExpenses > 0 && (
                  <div className="bg-red-50/50 p-5 rounded-2xl border border-red-100 space-y-3">
                     <div className="flex justify-between items-center text-xs">
                        <span className="font-bold text-slate-800">إجمالي سلفيات الموظف لهذه الفترة:</span>
                        <span className="font-black text-red-700 bg-red-100 px-3 py-1.5 rounded-lg">{stats.totalPeriodExpenses.toFixed(0)} {currency}</span>
                     </div>
                     <div className="flex items-center gap-3 mt-3 pt-3 border-t border-red-100">
                        <input 
                          type="checkbox" 
                          id="deductExpenses"
                          checked={deductExpenses}
                          onChange={(e) => setDeductExpenses(e.target.checked)}
                          className="w-5 h-5 rounded border-red-300 text-red-600 focus:ring-red-500"
                        />
                        <label htmlFor="deductExpenses" className="text-xs font-black text-red-900 select-none cursor-pointer">
                          خصم قيمة المصاريف ({stats.totalPeriodExpenses.toFixed(0)} {currency})
                        </label>
                     </div>
                  </div>
                )}

                <div className="space-y-4 pt-4 border-t border-slate-100">
                  <div>
                    <label className="text-xs font-black text-slate-800 mb-1.5 block">قيمة السداد المراد صرفها</label>
                    <Input 
                      type="number" 
                      value={amount} 
                      onChange={e => setAmount(e.target.value)} 
                      placeholder="أدخل المبلغ..."
                      className="text-center text-3xl font-black text-orange-700 h-16 rounded-2xl bg-orange-50/50 border-orange-100 placeholder:text-orange-200"
                    />
                    <p className="text-[10px] text-slate-400 font-bold mt-2 text-center italic">يمكنك إدخال مبلغ مختلف عن المستحق حسب الرغبة</p>
                  </div>
                  <div>
                    <label className="text-xs font-black text-slate-800 mb-1.5 block">ملاحظات إضافية</label>
                    <textarea 
                      value={note} 
                      onChange={e => setNote(e.target.value)} 
                      placeholder="بيان لعملية الصرف..."
                      className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-orange-500 transition-all outline-none resize-none h-24"
                    />
                  </div>
                </div>
             </div>
           )}
        </div>

        <div className="p-6 bg-slate-50 border-t flex shrink-0">
          <Button 
            onClick={handleSave} 
            className="w-full bg-orange-600 hover:bg-orange-700 text-white py-5 font-black rounded-2xl shadow-xl shadow-orange-600/20 active:scale-95 transition-all flex items-center justify-center gap-3"
          >
            <Banknote size={24}/> تأكيد صرف المبلغ
          </Button>
        </div>
      </div>
    </div>
  );
};

const CustomerPortal = ({ settings: initialSettings, devices: initialDevices, isOnline, initialTicketId, onBack }: { settings: AppSettings, devices: Device[], isOnline: boolean, initialTicketId?: string, onBack?: () => void }) => {
  const [ticketId, setTicketId] = useState(initialTicketId || '');
  const [foundDevice, setFoundDevice] = useState<Device | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isLoadingCloud, setIsLoadingCloud] = useState(false);
  const [error, setError] = useState('');
  const [cloudSettings, setCloudSettings] = useState<AppSettings | null>(() => {
    try {
      const cached = localStorage.getItem(CUSTOMER_CACHED_CENTER_KEY);
      if (cached) return JSON.parse(cached);
    } catch {}
    return null;
  });
  const [cloudDevices, setCloudDevices] = useState<Device[]>([]);
  const [showSavePortalModal, setShowSavePortalModal] = useState(false);
  const [isShortcutSaved, setIsShortcutSaved] = useState<boolean>(() => {
    try {
      return localStorage.getItem(CUSTOMER_SAVED_SHORTCUT_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [copiedMainUrl, setCopiedMainUrl] = useState(false);
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState<any>(null);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  }, []);

  // Effect to load config from URL or persistent browser storage (supports both ?query, #hash, localStorage, sessionStorage, and cookies)
  useEffect(() => {
    const params = getUrlTrackingParams();
    const configStr = params.get('c');
    const decodedFromUrl = configStr ? decodeTrackingConfigParam(configStr) : null;
    const savedConfig = getSavedCustomerCloudConfig();
    const activeConfig = decodedFromUrl || savedConfig;

    if (!onBack) {
      // Automatically persist Customer Mode across all browsers for customer visitors
      saveCustomerModeStorage(activeConfig);
    }

    if (activeConfig && activeConfig.url && activeConfig.key && activeConfig.syncId) {
      setIsLoadingCloud(true);
      fetchCloudData(activeConfig.url, activeConfig.key, activeConfig.syncId);
    } else if (initialSettings.cloudUrl && initialSettings.cloudApiKey && initialSettings.cloudSyncId) {
      const fallbackCfg = {
        url: initialSettings.cloudUrl.replace(/\/+$/, ''),
        key: initialSettings.cloudApiKey.trim(),
        syncId: initialSettings.cloudSyncId.trim(),
        rawC: encodeTrackingConfigParam(initialSettings.cloudUrl, initialSettings.cloudApiKey, initialSettings.cloudSyncId)
      };
      if (!onBack) {
        saveCustomerModeStorage(fallbackCfg);
      }
      fetchCloudData(fallbackCfg.url, fallbackCfg.key, fallbackCfg.syncId);
    }
  }, []);

  const fetchCloudData = async (url: string, key: string, syncId: string) => {
    if (!url || !key || !syncId) return;
    try {
      setIsLoadingCloud(true);
      const targetUrl = url.endsWith('/') ? url.slice(0, -1) : url;
      const headers = { 'apikey': key, 'Authorization': `Bearer ${key}` };

      // جلب الخانات الخمس للأجهزة + جلب الشعار الدائم المحفوظ في السحابة بشكل مستقل بالتوازي
      const [res, logoRes] = await Promise.all([
        fetch(`${targetUrl}/rest/v1/sync_data?center_name=like.${encodeURIComponent(syncId)}_*&order=last_updated.desc`, { headers }),
        fetch(`${targetUrl}/rest/v1/sync_data?center_name=eq.${encodeURIComponent(`logo_${syncId}`)}&select=settings`, { headers }).catch(() => null)
      ]);

      let permanentCloudLogo = '';
      if (logoRes && logoRes.ok) {
        try {
          const logoRows = await logoRes.json();
          if (Array.isArray(logoRows) && logoRows.length > 0 && logoRows[0]?.settings?.logoUrl) {
            permanentCloudLogo = logoRows[0].settings.logoUrl;
          }
        } catch {}
      }
      
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          // 1. Take settings from the most recent slot
          const mostRecent = data[0];
          if (mostRecent.settings) {
            const mergedSettings: AppSettings = {
              ...mostRecent.settings,
              cloudUrl: targetUrl,
              cloudApiKey: key,
              cloudSyncId: syncId
            };
            
            if (permanentCloudLogo) {
              mergedSettings.logoUrl = permanentCloudLogo;
            } else if (!mergedSettings.logoUrl || mergedSettings.logoUrl === MOBIFFIX_LOGO_BASE64 || mergedSettings.logoUrl.length < 50) {
              const slotWithLogo = data.find((s: any) => s.settings && s.settings.logoUrl && s.settings.logoUrl.length > 50 && s.settings.logoUrl !== MOBIFFIX_LOGO_BASE64);
              if (slotWithLogo) {
                mergedSettings.logoUrl = slotWithLogo.settings.logoUrl;
              } else if (!mergedSettings.logoUrl) {
                mergedSettings.logoUrl = initialSettings.logoUrl || MOBIFFIX_LOGO_BASE64;
              }
            }
            
            setCloudSettings(mergedSettings);
            try {
              localStorage.setItem(CUSTOMER_CACHED_CENTER_KEY, JSON.stringify(mergedSettings));
            } catch {}
            if (!onBack) {
              saveCustomerModeStorage({
                url: targetUrl,
                key,
                syncId,
                rawC: encodeTrackingConfigParam(targetUrl, key, syncId)
              });
            }
          }
          
          // 2. Merge all devices from all slots to ensure no ticket is missed
          const allDevicesMap = new Map<string, Device>();
          // Process from oldest to newest so newer versions of the same device overwrite
          [...data].reverse().forEach((slot: any) => {
            if (slot.devices && Array.isArray(slot.devices)) {
              slot.devices.forEach((d: Device) => {
                if (d && d.id) allDevicesMap.set(d.id.toUpperCase(), d);
              });
            }
          });
          setCloudDevices(Array.from(allDevicesMap.values()));
        }
      }
    } catch (e) {
      console.error('Failed to fetch cloud data for portal', e);
    } finally {
      setIsLoadingCloud(false);
    }
  };

  const currentSettings = cloudSettings || initialSettings;
  const currentDevices = cloudDevices.length > 0 ? cloudDevices : initialDevices;
  const displayCenterName = currentSettings.customerPortal?.centerName || currentSettings.centerName || 'مركز الصيانة';

  // بناء رابط الصفحة الرئيسية الخاصة بالمركز فقط (بدون رقم تذكرة الجهاز نهائياً)
  const centerMainPortalUrl = useMemo(() => {
    let originAndPath = (window.location.origin + window.location.pathname).replace('://ais-dev-', '://ais-pre-');
    if (!originAndPath.endsWith('/')) originAndPath += '/';

    const params = new URLSearchParams();
    params.set('view', 'track');

    const urlParams = getUrlTrackingParams();
    const savedCfg = getSavedCustomerCloudConfig();
    const cStr =
      urlParams.get('c') ||
      savedCfg?.rawC ||
      encodeTrackingConfigParam(currentSettings.cloudUrl, currentSettings.cloudApiKey, currentSettings.cloudSyncId);

    if (cStr) {
      params.set('c', cStr);
    }

    return `${originAndPath}?${params.toString()}#${params.toString()}`;
  }, [currentSettings.cloudUrl, currentSettings.cloudApiKey, currentSettings.cloudSyncId]);

  // تحديث عنوان المتصفح والرابط تلقائياً ليكون دائماً رابط الصفحة الرئيسية للمركز (وليس الجهاز) عند التواجد في الصفحة الرئيسية أو الحفظ
  useEffect(() => {
    const pageTitle = `${displayCenterName} - بوابة تتبع الصيانة`;
    document.title = pageTitle;

    // إذا كان الزبون في الصفحة الرئيسية (أو حتى بعد قراءة التذكرة الأولية)، نجعل عنوان المتصفح يشير للصفحة الرئيسية للمركز فقط بدون ticket
    // حتى إذا قام الزبون بإضافة الصفحة إلى المميزة (المفضلة) من المتصفح في أي لحظة، يتم حفظ الصفحة الرئيسية للمركز فقط!
    if (!foundDevice && !onBack) {
      try {
        window.history.replaceState(null, pageTitle, centerMainPortalUrl);
      } catch {}
    }

    // تحديث الأيقونة وملف الـ Manifest الديناميكي باسم وشعار المركز ورابط الصفحة الرئيسية للمركز
    try {
      const logoHref = currentSettings.logoUrl || MOBIFFIX_LOGO_BASE64;
      let iconLink = document.querySelector("link[rel~='icon']") as HTMLLinkElement | null;
      if (!iconLink) {
        iconLink = document.createElement('link');
        iconLink.rel = 'icon';
        document.head.appendChild(iconLink);
      }
      iconLink.href = logoHref;

      let appleIconLink = document.querySelector("link[rel='apple-touch-icon']") as HTMLLinkElement | null;
      if (!appleIconLink) {
        appleIconLink = document.createElement('link');
        appleIconLink.rel = 'apple-touch-icon';
        document.head.appendChild(appleIconLink);
      }
      appleIconLink.href = logoHref;

      const manifestData = {
        name: pageTitle,
        short_name: displayCenterName,
        description: `بوابة تتبع حالة الأجهزة وحجز المواعيد - ${displayCenterName}`,
        start_url: centerMainPortalUrl,
        display: 'standalone',
        background_color: '#020617',
        theme_color: '#0d9488',
        dir: 'rtl',
        lang: 'ar',
        icons: [
          {
            src: logoHref,
            sizes: '192x192',
            type: logoHref.startsWith('data:image/svg') ? 'image/svg+xml' : 'image/png',
            purpose: 'any maskable'
          },
          {
            src: logoHref,
            sizes: '512x512',
            type: logoHref.startsWith('data:image/svg') ? 'image/svg+xml' : 'image/png',
            purpose: 'any maskable'
          }
        ]
      };
      const manifestBlob = new Blob([JSON.stringify(manifestData)], { type: 'application/manifest+json' });
      const manifestUrl = URL.createObjectURL(manifestBlob);
      let manifestLink = document.querySelector("link[rel='manifest']") as HTMLLinkElement | null;
      if (!manifestLink) {
        manifestLink = document.createElement('link');
        manifestLink.rel = 'manifest';
        document.head.appendChild(manifestLink);
      }
      manifestLink.href = manifestUrl;
      return () => URL.revokeObjectURL(manifestUrl);
    } catch {}
  }, [displayCenterName, currentSettings.logoUrl, centerMainPortalUrl, foundDevice, onBack]);

  const handleSaveCenterMainPage = async () => {
    const pageTitle = `${displayCenterName} - الصفحة الرئيسية`;
    document.title = pageTitle;

    // 1. ضمان استبدال الرابط في شريط المتصفح برابط الصفحة الرئيسية للمركز فقط (بدون أي رقم تذكرة جهاز)
    try {
      window.history.replaceState(null, pageTitle, centerMainPortalUrl);
    } catch {}

    // 2. تخزين وضع الزبون وبيانات سحابة المركز بشكل دائم في جميع المتصفحات
    const savedCfg = getSavedCustomerCloudConfig();
    const activeCfg = savedCfg || (currentSettings.cloudUrl && currentSettings.cloudApiKey && currentSettings.cloudSyncId ? {
      url: currentSettings.cloudUrl,
      key: currentSettings.cloudApiKey,
      syncId: currentSettings.cloudSyncId,
      rawC: encodeTrackingConfigParam(currentSettings.cloudUrl, currentSettings.cloudApiKey, currentSettings.cloudSyncId)
    } : null);
    saveCustomerModeStorage(activeCfg);

    try {
      localStorage.setItem(CUSTOMER_SAVED_SHORTCUT_KEY, '1');
    } catch {}
    setIsShortcutSaved(true);

    // 3. نسخ رابط الصفحة الرئيسية للمركز تلقائياً
    try {
      await navigator.clipboard.writeText(centerMainPortalUrl);
      setCopiedMainUrl(true);
      setTimeout(() => setCopiedMainUrl(false), 3500);
    } catch {}

    // 4. محاولة التثبيت المباشر كاختصار تطبيق إن كان المتصفح يدعم beforeinstallprompt
    if (deferredInstallPrompt) {
      try {
        deferredInstallPrompt.prompt();
        const choiceResult = await deferredInstallPrompt.userChoice;
        if (choiceResult?.outcome === 'accepted') {
          setDeferredInstallPrompt(null);
          return;
        }
      } catch {}
    }

    // 5. محاولة الإضافة المباشرة للمفضلة في المتصفحات التي تدعم AddFavorite / sidebar
    const winAny = window as any;
    if (winAny.external && typeof winAny.external.AddFavorite === 'function') {
      try {
        winAny.external.AddFavorite(centerMainPortalUrl, pageTitle);
      } catch {}
    } else if (winAny.sidebar && typeof winAny.sidebar.addPanel === 'function') {
      try {
        winAny.sidebar.addPanel(pageTitle, centerMainPortalUrl, '');
      } catch {}
    }

    // 6. فتح نافذة الحفظ في المميزة واختصار الصفحة الرئيسية للمركز
    setShowSavePortalModal(true);
  };

  const handleDownloadCenterShortcutFile = () => {
    const safeName = displayCenterName.replace(/[^\u0600-\u06FFa-zA-Z0-9\s-_]/g, '').trim() || 'مركز-الصيانة';
    const shortcutHtml = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta http-equiv="refresh" content="0; url=${centerMainPortalUrl}">
<title>${displayCenterName}</title>
<style>
  body { background: #020617; color: #fff; font-family: sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; text-align: center; }
  .box { padding: 24px; border-radius: 20px; background: #0f172a; border: 1px solid #1e293b; max-width: 340px; }
  a { display: inline-block; margin-top: 16px; padding: 12px 24px; background: #0d9488; color: #fff; text-decoration: none; border-radius: 12px; font-weight: bold; }
</style>
<script>window.location.replace(${JSON.stringify(centerMainPortalUrl)});</script>
</head>
<body>
  <div class="box">
    <h3>${displayCenterName}</h3>
    <p>جاري فتح الصفحة الرئيسية للمركز...</p>
    <a href="${centerMainPortalUrl}">اضغط هنا إذا لم تفتح الصفحة تلقائياً</a>
  </div>
</body>
</html>`;
    const blob = new Blob([shortcutHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `اختصار-${safeName}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const browserPlatform = useMemo(() => {
    const ua = navigator.userAgent || '';
    if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
    if (/Android/i.test(ua)) return 'android';
    return 'desktop';
  }, []);

  // Auto-search if ticket ID is provided
  useEffect(() => {
    if (initialTicketId) {
      setTicketId(initialTicketId);
      if (currentDevices.length > 0) {
        const device = currentDevices.find(d => d.id.toUpperCase() === initialTicketId.toUpperCase().trim());
        if (device) {
          setFoundDevice(device);
          setError('');
        }
      }
    } else {
      setFoundDevice(null);
    }
  }, [initialTicketId, currentDevices]);

  const [customerMessage, setCustomerMessage] = useState('');

  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [bookingFormData, setBookingFormData] = useState({ 
    name: '', 
    phone: '', 
    model: '', 
    issue: '', 
    date: new Date(Date.now() + 86400000).toISOString().split('T')[0], 
    time: '15:00',
    paymentMethod: PaymentMethod.CASH,
    notes: '',
    isDeliveryPickup: false,
    pickupAddress: '',
    pickupLandmark: '',
    pickupLocationCoords: '',
    pickupMapUrl: '',
    pickupTimeSlot: 'صباحاً (10:00 - 13:00)'
  });
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);
  const [locationSuccess, setLocationSuccess] = useState(false);

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      alert('خاصية تحديد الموقع الجغرافي غير مدعومة في جهازك أو متصفحك');
      return;
    }
    setIsDetectingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lng = pos.coords.longitude.toFixed(6);
        const coords = `${lat}, ${lng}`;
        const mapUrl = `https://maps.google.com/?q=${lat},${lng}`;
        setBookingFormData(prev => ({
          ...prev,
          pickupLocationCoords: coords,
          pickupMapUrl: mapUrl
        }));
        setIsDetectingLocation(false);
        setLocationSuccess(true);
      },
      (err) => {
        setIsDetectingLocation(false);
        console.warn('Geolocation error:', err);
        alert('تعذر تحديد موقعك تلقائياً. يرجى تفعيل إذن الوصول للموقع في المتصفح أو كتابة العنوان وأقرب نقطة دالة يدوياً.');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const [isBookingSubmitting, setIsBookingSubmitting] = useState(false);
  const [bookingResponse, setBookingResponse] = useState<{ ticketId: string } | null>(null);

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingFormData.name || !bookingFormData.phone || !bookingFormData.model || !isOnline) {
      alert('يرجى تعبئة كافة البيانات الأساسية (الاسم، الهاتف، موديل الجهاز) والتأكد من الاتصال بالإنترنت');
      return;
    }

    if (bookingFormData.isDeliveryPickup && !bookingFormData.pickupAddress.trim() && !bookingFormData.pickupLocationCoords) {
      alert('يرجى كتابة عنوان استلام الجهاز أو الضغط على زر تحديد الموقع بالخريطة');
      return;
    }

    if (!bookingFormData.isDeliveryPickup && (!bookingFormData.date || !bookingFormData.time)) {
      alert('يرجى تحديد تاريخ وتوقيت الحضور للمركز');
      return;
    }

    try {
      setIsBookingSubmitting(true);
      const url = (currentSettings.cloudUrl || '').endsWith('/') ? currentSettings.cloudUrl!.slice(0, -1) : (currentSettings.cloudUrl || '');
      const key = currentSettings.cloudApiKey;
      const syncId = currentSettings.cloudSyncId;
      
      if (!url || !key || !syncId) throw new Error('بيانات السحابة غير مكتملة لهذا المركز');

      // 1. Fetch latest state first to avoid overwriting recent changes
      const metaRes = await fetch(`${url}/rest/v1/sync_data?center_name=like.${encodeURIComponent(syncId)}_*&select=center_name,devices,employees,attendance,expenses,settings,last_updated&order=last_updated.desc&limit=1`, {
        headers: { 'apikey': key, 'Authorization': `Bearer ${key}` }
      });
      
      if (!metaRes.ok) throw new Error('فشل جلب أحدث البيانات لتسجيل الحجز');
      const latestDataArr = await metaRes.json();
      if (latestDataArr.length === 0) throw new Error('لا يوجد قاعدة بيانات نشطة لهذا المركز');
      
      const latestState = latestDataArr[0];
      const newTicketId = 'B-' + Math.random().toString(36).substring(2, 7).toUpperCase();
      
      const newBooking: Device = {
        id: newTicketId,
        customerName: bookingFormData.name,
        phoneNumber: bookingFormData.phone,
        deviceModel: bookingFormData.model,
        issueDescription: bookingFormData.issue,
        status: DeviceStatus.ONLINE_BOOKING,
        price: 0,
        serialNumber: '',
        receivedBy: bookingFormData.isDeliveryPickup ? 'طلب مندوب استلام' : 'حجز أونلاين',
        receivedDate: Date.now(),
        updatedDate: Date.now(),
        isOnlineBooking: true,
        bookingDate: bookingFormData.date,
        bookingTime: bookingFormData.time,
        paymentMethod: bookingFormData.paymentMethod,
        notes: bookingFormData.notes,
        isDeliveryPickup: bookingFormData.isDeliveryPickup,
        pickupAddress: bookingFormData.pickupAddress,
        pickupLandmark: bookingFormData.pickupLandmark,
        pickupLocationCoords: bookingFormData.pickupLocationCoords,
        pickupMapUrl: bookingFormData.pickupMapUrl,
        pickupTimeSlot: bookingFormData.pickupTimeSlot,
        deliveryFee: bookingFormData.isDeliveryPickup ? (currentSettings.customerPortal?.deliveryFee || currentSettings.defaultDeliveryFee || 0) : 0,
      };

      const updatedState = {
        ...latestState,
        devices: [...(latestState.devices || []), newBooking],
        last_updated: Date.now(),
        metadata: { 
          device_count: (latestState.devices?.length || 0) + 1, 
          employee_count: latestState.employees?.length || 0 
        }
      };

      const pushRes = await fetch(`${url}/rest/v1/sync_data?center_name=eq.${latestState.center_name}`, {
        method: 'POST',
        headers: {
          'apikey': key,
          'Authorization': `Bearer ${key}`,
          'Content-Type': 'application/json',
          'Prefer': 'resolution=merge-duplicates'
        },
        body: JSON.stringify([updatedState])
      });

      if (!pushRes.ok) throw new Error('فشل رفع الحجز للسحابة');

      setBookingResponse({ ticketId: newTicketId });
      setCloudDevices(prev => [...prev, newBooking]); // Update local list for immediate search
    } catch (err: any) {
      alert(err.message || 'حدث خطأ أثناء حجز الموعد');
    } finally {
      setIsBookingSubmitting(false);
    }
  };

  const handleSearch = async () => {
    const searchId = ticketId.trim().toUpperCase();
    if (!searchId) return;
    
    setIsSearching(true);
    setError('');
    setFoundDevice(null);

    // Small delay for UX
    await new Promise(r => setTimeout(r, 600));

    // Search from current devices (local or cloud-fetched)
    const device = currentDevices.find(d => d.id.toUpperCase() === searchId);
    
    if (device) {
      setFoundDevice(device);
    } else {
      setError('عذراً، لم يتم العثور على تذكرة بهذا الرقم. يرجى التأكد من الرقم والمحاولة مرة أخرى.');
    }
    setIsSearching(false);
  };

  const statusSteps = [
    { status: DeviceStatus.ONLINE_BOOKING, label: 'حجز مبدئي', icon: <Globe size={20}/> },
    { status: DeviceStatus.RECEIVED, label: 'تم الاستلام', icon: <Download size={20}/> },
    { status: DeviceStatus.WAITING, label: 'انتظار قطع غيار', icon: <Timer size={20}/> },
    { status: DeviceStatus.IN_PROGRESS, label: 'قيد الصيانة', icon: <Tool size={20}/> },
    { status: DeviceStatus.READY, label: 'جاهز للتسليم', icon: <CheckCircle size={20}/> },
    { status: DeviceStatus.DELIVERED, label: 'تم التسليم', icon: <Smartphone size={20}/> },
  ];

  const currentStepIndex = foundDevice ? statusSteps.findIndex(s => s.status === foundDevice.status) : -1;

  const handleContactWhatsApp = () => {
    const num = currentSettings.customerPortal?.whatsappNumber || currentSettings.recoveryPhone || '';
    if (!num) return;
    let cleanNum = num.replace(/\D/g, '');
    const prefix = currentSettings.countryCode || '218';
    
    if (cleanNum.startsWith('0') && prefix) cleanNum = prefix + cleanNum.substring(1);
    else if (!cleanNum.startsWith(prefix) && prefix) cleanNum = prefix + cleanNum;
    
    const baseMessage = `السلام عليكم، استفسار بخصوص التذكرة رقم #${foundDevice?.id}`;
    const fullMessage = customerMessage.trim() 
      ? `${baseMessage}\n\n*رسالة الزبون:*\n${customerMessage.trim()}`
      : baseMessage;
      
    openWhatsAppSafely(cleanNum, fullMessage);
  };

  if (isLoadingCloud) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center" dir="rtl">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="text-teal-500 animate-spin" size={48} />
          <p className="text-slate-400 font-bold">جاري تحميل بيانات المركز...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white font-sans selection:bg-teal-500/30" dir="rtl">
      {/* Header */}
      <header className="bg-slate-900/80 backdrop-blur-2xl border-b border-slate-800 sticky top-0 z-30 px-4 sm:px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <div className="w-12 h-12 sm:w-14 sm:h-14 bg-white rounded-2xl flex items-center justify-center shadow-2xl border-2 border-slate-800 overflow-hidden shrink-0">
              {currentSettings.logoUrl ? (
                <img src={currentSettings.logoUrl} alt="Logo" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <Smartphone className="text-slate-400" size={28} />
              )}
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-xl font-black tracking-tight text-white truncate">{displayCenterName}</h1>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-teal-500 rounded-full animate-pulse shrink-0"></span>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest truncate">بوابة تتبع الأجهزة الذكية</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* زر الحفظ يظهر فقط في الصفحة الرئيسية للمركز (!foundDevice) لحفظ الصفحة الرئيسية وليس صفحة الجهاز */}
            {!foundDevice && (
              <button
                type="button"
                onClick={handleSaveCenterMainPage}
                className={`px-3.5 sm:px-4 py-2.5 rounded-xl text-xs font-black flex items-center gap-2 transition-all cursor-pointer shadow-lg active:scale-95 border ${
                  isShortcutSaved
                    ? 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-400 border-amber-500/40'
                    : 'bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-400 shadow-amber-500/20'
                }`}
                title="حفظ الصفحة الرئيسية للمركز في المميزة واختصار المتصفح"
              >
                <Star size={16} className={isShortcutSaved ? 'fill-amber-400 text-amber-400' : 'fill-slate-950 text-slate-950'} />
                <span>{isShortcutSaved ? 'تم الحفظ في المميزة' : 'حفظ الصفحة'}</span>
              </button>
            )}

            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="px-3.5 sm:px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-teal-400 border border-slate-700 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer shadow-lg"
              >
                <ChevronRight size={16} />
                <span>العودة للمنظومة</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-6 pb-24">
        <AnimatePresence mode="wait">
          {!foundDevice ? (
            <motion.div 
              key="search"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="mt-8 sm:mt-12 text-center"
            >
              <div className="mb-8">
                <div className="w-24 h-24 bg-white rounded-3xl flex items-center justify-center mx-auto mb-6 border border-slate-800 shadow-2xl overflow-hidden p-2">
                  {currentSettings.logoUrl ? (
                    <img src={currentSettings.logoUrl} alt="Logo" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
                  ) : (
                    <Search size={32} className="text-teal-500" />
                  )}
                </div>
                <h2 className="text-2xl font-black mb-2">تتبع حالة جهازك</h2>
                <p className="text-slate-400 text-sm font-medium">أدخل رقم التذكرة الخاص بالجهاز</p>
              </div>

              <div className="max-w-md mx-auto relative">
                <input 
                  type="text" 
                  value={ticketId}
                  onChange={e => setTicketId(e.target.value.toUpperCase())}
                  onKeyDown={e => e.key === 'Enter' && handleSearch()}
                  placeholder="مثال: ABC12"
                  className="w-full bg-slate-900 border-2 border-slate-800 rounded-2xl px-6 py-5 text-2xl font-black text-center tracking-[0.2em] focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 transition-all outline-none placeholder:text-slate-700 placeholder:tracking-normal"
                />
                <button 
                  onClick={handleSearch}
                  disabled={isSearching || !ticketId.trim()}
                  className="w-full mt-4 bg-teal-600 hover:bg-teal-500 disabled:opacity-50 disabled:hover:bg-teal-600 text-white py-4 rounded-2xl font-black text-lg shadow-xl shadow-teal-900/20 transition-all active:scale-95 flex items-center justify-center gap-2"
                >
                  {isSearching ? <Loader2 className="animate-spin" /> : <Search size={20} />}
                  {isSearching ? 'جاري البحث...' : 'بحث عن التذكرة'}
                </button>

                {/* زر حفظ واختصار الصفحة الرئيسية الخاصة بالمركز (يظهر فقط في الصفحة الرئيسية) */}
                <div className="mt-5">
                  <button
                    type="button"
                    onClick={handleSaveCenterMainPage}
                    className="w-full bg-slate-900/90 hover:bg-slate-800 border-2 border-amber-500/40 hover:border-amber-400 text-amber-400 py-4 px-5 rounded-2xl font-black text-sm transition-all active:scale-95 flex items-center justify-center gap-3 shadow-lg shadow-amber-500/10 cursor-pointer"
                  >
                    <Bookmark size={20} className="fill-amber-400/20 text-amber-400 shrink-0" />
                    <div className="text-right">
                      <div className="text-xs sm:text-sm font-black text-white flex items-center gap-1.5">
                        <span>حفظ الصفحة الرئيسية للمركز في المميزة</span>
                        <Star size={14} className="fill-amber-400 text-amber-400 shrink-0" />
                      </div>
                      <p className="text-[10px] text-slate-400 font-bold mt-0.5">
                        اختصار مباشر لصفحة {displayCenterName} في متصفحك للوصول السريع دائماً
                      </p>
                    </div>
                  </button>
                </div>

                <div className="mt-8 pt-8 border-t border-slate-800">
                   <p className="text-slate-500 text-xs font-bold mb-4">ليس لديك تذكرة؟ قم بحجز موعد صيانة جديد الآن</p>
                   <button 
                     onClick={() => setIsBookingModalOpen(true)}
                     className="w-full bg-teal-600 border-4 border-white/20 hover:bg-teal-500 text-white py-6 rounded-3xl font-black text-xl transition-all active:scale-95 flex flex-col items-center justify-center gap-2 group shadow-2xl shadow-teal-500/30"
                   >
                     <div className="flex items-center gap-3">
                        <Tool size={28} className="group-hover:rotate-12 transition-transform"/>
                        حجز موعد صيانة الآن
                     </div>
                     <span className="text-[10px] opacity-80 font-bold uppercase tracking-widest">وفر وقتك واحجز مكانك في المنظومة</span>
                   </button>
                </div>

                {error && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="mt-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm font-bold flex items-center gap-3"
                  >
                    <AlertTriangle size={20} className="shrink-0" />
                    <p>{error}</p>
                  </motion.div>
                )}
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="result"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-6"
            >
              {/* Back Button to Center Main Page */}
              <button 
                onClick={() => {
                  setFoundDevice(null);
                  setTicketId('');
                  try {
                    window.history.replaceState(null, `${displayCenterName} - بوابة تتبع الصيانة`, centerMainPortalUrl);
                  } catch {}
                }}
                className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 px-4 py-2.5 rounded-xl text-teal-400 hover:text-white font-black text-xs sm:text-sm transition-all mb-4 cursor-pointer shadow-md"
              >
                <ChevronRight size={18} />
                <span>الصفحة الرئيسية للمركز / بحث جديد</span>
              </button>

              {/* Status Header Card */}
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-teal-500 to-blue-500"></div>
                
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shadow-xl border-2 border-slate-800 overflow-hidden p-1 shrink-0">
                      {currentSettings.logoUrl ? (
                         <img src={currentSettings.logoUrl} alt="Logo" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
                      ) : (
                         <Smartphone className="text-slate-400" size={24} />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-3 mb-2">
                        <span className="bg-teal-500/10 text-teal-500 px-3 py-1 rounded-lg text-xs font-black border border-teal-500/20">تذكرة رقم #{foundDevice.id}</span>
                        <span className="text-slate-500 text-[10px] font-bold flex items-center gap-1">
                          <Clock size={12}/> آخر تحديث: {formatDisplayDate(foundDevice.updatedDate)} - {formatDisplayTime(foundDevice.updatedDate)}
                        </span>
                      </div>
                      <h2 className="text-3xl font-black">{foundDevice.deviceModel}</h2>
                    </div>
                  </div>
                  <div className="text-left md:text-right">
                    <p className="text-slate-500 text-xs font-bold mb-1">التكلفة الإجمالية</p>
                    <div className="text-4xl font-black text-teal-500">{foundDevice.price} <span className="text-lg">{getCurrencySymbol(currentSettings.countryName)}</span></div>
                  </div>
                </div>

                {/* Prominent Current Status */}
                <div className="mt-8 p-6 bg-slate-950/50 rounded-2xl border border-slate-800 flex flex-col items-center gap-2">
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">الحالة الحالية</span>
                  <div className={`text-2xl font-black px-6 py-2 rounded-xl border-2 ${
                    foundDevice.status === DeviceStatus.READY ? 'text-green-500 border-green-500/30 bg-green-500/5' :
                    foundDevice.status === DeviceStatus.DELIVERED ? 'text-blue-500 border-blue-500/30 bg-blue-500/5' :
                    foundDevice.status === DeviceStatus.WAITING ? 'text-amber-500 border-amber-500/30 bg-amber-500/5' :
                    foundDevice.status === DeviceStatus.REJECTED ? 'text-red-500 border-red-500/30 bg-red-500/5' :
                    'text-teal-500 border-teal-500/30 bg-teal-500/5'
                  }`}>
                    {foundDevice.status === DeviceStatus.RECEIVED ? 'جاري الصيانة' : foundDevice.status}
                  </div>
                </div>

                {/* Stepper */}
                <div className="relative pt-4">
                  <div className="absolute top-[2.25rem] left-0 w-full h-1.5 bg-slate-800 rounded-full"></div>
                  <div 
                    className="absolute top-[2.25rem] right-0 h-1.5 bg-gradient-to-l from-teal-500 to-blue-500 rounded-full transition-all duration-1000 shadow-[0_0_15px_rgba(20,184,166,0.5)]"
                    style={{ width: `${currentStepIndex === -1 ? 0 : (currentStepIndex / (statusSteps.length - 1)) * 100}%` }}
                  ></div>

                  <div className="relative flex justify-between gap-1">
                    {statusSteps.map((step, idx) => {
                      const isCompleted = idx < currentStepIndex;
                      const isCurrent = idx === currentStepIndex;
                      const isWaiting = step.status === DeviceStatus.WAITING && isCurrent;

                      return (
                        <div key={idx} className="flex flex-col items-center gap-2 z-10 flex-1 min-w-0">
                          <div className={`w-10 h-10 md:w-12 md:h-12 rounded-2xl flex items-center justify-center border-4 transition-all duration-500 shrink-0 ${
                            isCompleted ? 'bg-teal-500 border-slate-900 text-white shadow-lg shadow-teal-500/20' :
                            isCurrent ? `${isWaiting ? 'bg-amber-500 border-slate-900 text-white animate-pulse' : 'bg-slate-900 border-teal-500 text-teal-500'} scale-110 md:scale-125 shadow-xl shadow-teal-500/30` :
                            'bg-slate-900 border-slate-800 text-slate-600'
                          }`}>
                            {isCompleted ? <Check size={20} strokeWidth={3} /> : React.cloneElement(step.icon as React.ReactElement, { size: isCurrent ? 24 : 20 })}
                          </div>
                          <span className={`text-[8px] md:text-[10px] font-black text-center leading-tight transition-colors duration-500 break-words w-full px-1 ${isCurrent ? (isWaiting ? 'text-amber-500' : 'text-teal-500') : isCompleted ? 'text-slate-300' : 'text-slate-600'}`}>
                            {step.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {foundDevice.status === DeviceStatus.WAITING && (
                <motion.div 
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-amber-500/10 border border-amber-500/20 p-5 rounded-2xl flex items-center gap-4 shadow-lg shadow-amber-900/10"
                >
                  <div className="w-12 h-12 bg-amber-500 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-lg shadow-amber-500/20">
                    <Timer size={24} />
                  </div>
                  <div>
                    <h4 className="text-amber-500 font-black text-sm">في انتظار قطع الغيار</h4>
                    <p className="text-amber-500/70 text-[10px] font-bold leading-relaxed">تم طلب قطع الغيار اللازمة لجهازك من المورد، سنقوم بمباشرة العمل فور وصولها مباشرة.</p>
                  </div>
                </motion.div>
              )}

              {foundDevice.status === DeviceStatus.DELIVERED && (
                <motion.div 
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-blue-500/10 border border-blue-500/20 p-6 rounded-3xl flex flex-col gap-4 shadow-xl shadow-blue-900/10"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 bg-blue-600 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-lg shadow-blue-600/20">
                      <Trophy size={28} />
                    </div>
                    <div>
                      <h4 className="text-blue-400 font-black text-lg">شكراً لثقتكم بنا!</h4>
                      <p className="text-blue-400/70 text-xs font-bold">نسعد دائماً بخدمتكم في {currentSettings.customerPortal?.centerName || currentSettings.centerName}</p>
                    </div>
                  </div>
                  <div className="bg-slate-900/80 p-4 rounded-2xl border border-blue-500/20 text-center">
                    <p className="text-slate-400 text-[10px] font-bold mb-2">هدية خاصة لزيارتك القادمة</p>
                    <div className="text-xl font-black text-white mb-1">كود الخصم: <span className="text-blue-500 tracking-widest">RE-FIX{currentSettings.customerPortal?.discountPercentage || 15}</span></div>
                    <p className="text-blue-500/80 text-xs font-black">خصم بقيمة {Math.round(foundDevice.price * ((currentSettings.customerPortal?.discountPercentage || 15) / 100))} {getCurrencySymbol(currentSettings.countryName)} ({currentSettings.customerPortal?.discountPercentage || 15}%) على الصيانة القادمة</p>
                  </div>
                </motion.div>
              )}

              {foundDevice.status === DeviceStatus.REJECTED && (
                <motion.div 
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-red-500/10 border border-red-500/20 p-6 rounded-3xl flex flex-col gap-4 shadow-xl shadow-red-900/10"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 bg-red-600 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-lg shadow-red-600/20">
                      <AlertTriangle size={28} />
                    </div>
                    <div>
                      <h4 className="text-red-400 font-black text-lg">تنبيه: لم تتم الصيانة</h4>
                      <p className="text-red-400/70 text-xs font-bold">نعتذر عن عدم إمكانية إصلاح الجهاز حالياً.</p>
                    </div>
                  </div>
                  <div className="bg-slate-900/80 p-4 rounded-2xl border border-red-500/20">
                    <p className="text-red-400 text-xs font-black mb-2 flex items-center gap-2 animate-pulse">
                      <ShieldAlert size={16}/> تحذير هام:
                    </p>
                    <p className="text-slate-300 text-xs font-bold leading-relaxed">
                      المركز غير مسؤول علي الجهاز بعد مرور 5 أيام الرجاء الإستلام. نعتذر عن عدم إمكانية إصلاح الجهاز حالياً.
                    </p>
                  </div>
                </motion.div>
              )}

              {/* Delivery Pickup Notice */}
              {foundDevice.isDeliveryPickup && (
                <div className="bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-slate-900 border border-amber-500/30 rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-amber-400 font-black text-sm flex items-center gap-2">
                      <Bike size={20} className="animate-bounce" />
                      طلب استلام وتوصيل عبر مندوب
                    </span>
                    {foundDevice.pickupTimeSlot && (
                      <span className="text-[10px] bg-amber-500/20 text-amber-300 font-bold px-2.5 py-1 rounded-full border border-amber-500/30">
                        {foundDevice.pickupTimeSlot}
                      </span>
                    )}
                  </div>
                  {foundDevice.pickupAddress && (
                    <div className="text-slate-300 text-xs font-bold flex items-start gap-2">
                      <MapPin size={14} className="text-amber-400 shrink-0 mt-0.5" />
                      <span>العنوان المسجل: {foundDevice.pickupAddress}</span>
                    </div>
                  )}
                  {foundDevice.pickupLandmark && (
                    <div className="text-slate-400 text-xs font-medium flex items-center gap-2">
                      <Building size={14} className="text-amber-500 shrink-0" />
                      <span>أقرب نقطة دالة: {foundDevice.pickupLandmark}</span>
                    </div>
                  )}
                  <p className="text-[11px] text-amber-300 font-bold pt-2 border-t border-amber-500/20">
                    {foundDevice.status === DeviceStatus.ONLINE_BOOKING ? '🛵 تم استلام طلبك وجاري تنسيق المندوب للتوجه لموقعك لاستلام الجهاز.' :
                     foundDevice.status === DeviceStatus.READY ? '🎉 جهازك جاهز للتسليم! سيقوم المندوب بالتواصل معك لتوصيله إلى موقعك واستلام الحساب.' :
                     foundDevice.status === DeviceStatus.REJECTED ? '⚠️ تم رفض الجهاز أو تعذر صيانة، وسيقوم المندوب بالتنسيق لإرجاعه إليك.' :
                     '🔧 الجهاز تم استلامه وهو قيد المتابعة لدى مهندسي المركز.'}
                  </p>
                </div>
              )}

              {/* Details Grid */}
              <div className="grid md:grid-cols-2 gap-6">
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg">
                  <h3 className="text-sm font-black text-slate-400 mb-4 flex items-center gap-2"><Info size={16} className="text-teal-500"/> تفاصيل الجهاز</h3>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center border-b border-slate-800/50 pb-3">
                      <span className="text-slate-500 text-xs font-bold">اسم الزبون</span>
                      <span className="font-bold text-white">{foundDevice.customerName}</span>
                    </div>
                    <div className="flex justify-between items-center border-b border-slate-800/50 pb-3">
                      <span className="text-slate-500 text-xs font-bold">المستلم</span>
                      <span className="font-bold text-teal-400">{currentSettings.customerPortal?.centerName || currentSettings.centerName}</span>
                    </div>
                    <div className="flex justify-between items-center border-b border-slate-800/50 pb-3">
                      <span className="text-slate-500 text-xs font-bold">تاريخ الاستلام</span>
                      <span className="font-bold text-white text-xs" dir="ltr">{formatDisplayDate(foundDevice.receivedDate)} - {formatDisplayTime(foundDevice.receivedDate)}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500 text-xs font-bold">العطل المذكور</span>
                      <span className="font-bold text-amber-500 text-xs max-w-[150px] text-left">{foundDevice.issueDescription}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg flex flex-col justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-black text-slate-400 mb-4 flex items-center gap-2"><MessageCircle size={16} className="text-blue-500"/> تواصل معنا</h3>
                    <p className="text-[10px] text-slate-500 font-bold mb-4">يمكنك كتابة استفسارك هنا ثم الضغط على الزر للإرسال عبر واتساب.</p>
                    <textarea 
                      value={customerMessage}
                      onChange={e => setCustomerMessage(e.target.value)}
                      placeholder="اكتب استفسارك هنا..."
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs font-bold text-white placeholder:text-slate-700 focus:border-blue-500 outline-none min-h-[80px] transition-all"
                    />
                  </div>
                  <button 
                    onClick={handleContactWhatsApp}
                    className="w-full bg-green-600 hover:bg-green-500 text-white py-4 rounded-xl font-black flex items-center justify-center gap-3 transition-all active:scale-95 shadow-lg shadow-green-900/20"
                  >
                    <MessageCircle size={20} />
                    تواصل عبر واتساب
                  </button>
                </div>
              </div>
              {/* Custom Footer Text Area */}
              {currentSettings.customerPortal?.customFooterText && (
                <div className="bg-slate-900/50 border border-slate-800 rounded-3xl p-8 text-center shadow-inner">
                  <div className="w-12 h-1 bg-teal-500/30 mx-auto mb-6 rounded-full"></div>
                  <p className="text-slate-300 text-sm font-bold leading-relaxed whitespace-pre-wrap">
                    {currentSettings.customerPortal.customFooterText}
                  </p>
                </div>
              )}

              {/* Footer Note */}
              <p className="text-center text-slate-500 text-[10px] font-bold py-8">
                جميع الحقوق محفوظة لـ {currentSettings.customerPortal?.centerName || currentSettings.centerName} &copy; {new Date().getFullYear()}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
        {/* Booking Modal */}
        {isBookingModalOpen && (
          <div className="fixed inset-0 bg-black/95 z-[100] flex items-center justify-center p-4 backdrop-blur-xl transition-all">
            <div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] w-full max-w-lg shadow-2xl animate-scale-in overflow-hidden flex flex-col max-h-[90vh]">
               <div className="p-6 bg-slate-950 flex justify-between items-center border-b border-slate-800 shrink-0">
                  <h3 className="font-black text-xl flex items-center gap-3">
                    <Tool className="text-teal-500"/> حجز موعد زيارة
                  </h3>
                  <button onClick={() => { setIsBookingModalOpen(false); setBookingResponse(null); }} className="p-2 hover:bg-slate-800 rounded-full transition-colors text-slate-400 hover:text-white"><X size={24}/></button>
               </div>
               
               <div className="p-8 overflow-y-auto custom-scrollbar">
                   {!bookingResponse ? (
                    <form onSubmit={handleBookingSubmit} className="space-y-6">
                       {/* Booking Mode Selector */}
                       <div className="bg-slate-950 p-1.5 rounded-2xl border border-slate-800 grid grid-cols-2 gap-2">
                         <button
                           type="button"
                           onClick={() => setBookingFormData(prev => ({ ...prev, isDeliveryPickup: false }))}
                           className={`py-3 px-3 rounded-xl font-black text-xs transition-all flex items-center justify-center gap-2 ${
                             !bookingFormData.isDeliveryPickup 
                               ? 'bg-teal-600 text-white shadow-lg shadow-teal-900/30' 
                               : 'text-slate-400 hover:text-white'
                           }`}
                         >
                           <User size={16} />
                           <span>حضور للمركز بنفسي</span>
                         </button>
                         <button
                           type="button"
                           onClick={() => setBookingFormData(prev => ({ ...prev, isDeliveryPickup: true }))}
                           className={`py-3 px-3 rounded-xl font-black text-xs transition-all flex items-center justify-center gap-2 ${
                             bookingFormData.isDeliveryPickup 
                               ? 'bg-amber-600 text-white shadow-lg shadow-amber-900/30' 
                               : 'text-slate-400 hover:text-white'
                           }`}
                         >
                           <Bike size={18} className={bookingFormData.isDeliveryPickup ? 'animate-bounce' : ''} />
                           <span>🛵 طلب مندوب يستلم الجهاز</span>
                         </button>
                       </div>

                       {/* Delivery Service Perks Notice */}
                       {bookingFormData.isDeliveryPickup && (
                         <div className="bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent border-2 border-amber-500/30 rounded-2xl p-4 space-y-2.5 animate-scale-in">
                           <div className="flex items-center gap-2 text-amber-400 font-black text-xs">
                             <Sparkles size={16} className="text-amber-400" />
                             <span>مميزات خدمة مندوب الاستلام والتوصيل:</span>
                           </div>
                           <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px] text-slate-300 font-bold">
                             <div className="flex items-center gap-1.5">
                               <CheckCircle size={12} className="text-emerald-400 shrink-0" />
                               <span>استلام الجهاز من باب منزلك أو مكان عملك</span>
                             </div>
                             <div className="flex items-center gap-1.5">
                               <CheckCircle size={12} className="text-emerald-400 shrink-0" />
                               <span>سند استلام رسمي وتتبع مباشر في المنظومة</span>
                             </div>
                             <div className="flex items-center gap-1.5">
                               <CheckCircle size={12} className="text-emerald-400 shrink-0" />
                               <span>إمكانية التوصيل العكسي بعد اكتمال الصيانة</span>
                             </div>
                             <div className="flex items-center gap-1.5">
                               <CheckCircle size={12} className="text-emerald-400 shrink-0" />
                               <span>توفير وقتك والمحافظة على أمان جهازك</span>
                             </div>
                           </div>
                         </div>
                       )}

                       <div className="space-y-5">
                          <div className="relative group">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 flex items-center justify-between px-1">
                               <span>الاسم الكامل للزبون</span>
                               <span className="text-teal-500 font-black">مطلوب *</span>
                            </label>
                            <div className="relative">
                              <User size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-teal-500 transition-colors" />
                              <input required value={bookingFormData.name} onChange={e => setBookingFormData({...bookingFormData, name: e.target.value})} className="w-full bg-slate-950/50 border-2 border-slate-800 rounded-2xl pr-12 pl-5 py-4 font-bold text-white focus:border-teal-500 transition-all outline-none" placeholder="مثال: أحمد محمد علي" />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div className="relative group">
                               <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 flex items-center justify-between px-1">
                                  <span>رقم الهاتف للتواصل</span>
                                  <span className="text-teal-500 font-black">مطلوب *</span>
                               </label>
                               <div className="relative">
                                 <Phone size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-teal-500 transition-colors" />
                                 <input required type="tel" inputMode="numeric" value={bookingFormData.phone} onChange={e => setBookingFormData({...bookingFormData, phone: e.target.value.replace(/\D/g, '')})} className="w-full bg-slate-950/50 border-2 border-slate-800 rounded-2xl pr-12 pl-5 py-4 font-bold text-white focus:border-teal-500 transition-all outline-none font-sans" placeholder="09XXXXXXXX" />
                               </div>
                            </div>
                            <div className="relative group">
                               <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 flex items-center justify-between px-1">
                                  <span>نوع وموديل الجهاز</span>
                                  <span className="text-teal-500 font-black">مطلوب *</span>
                               </label>
                               <div className="relative">
                                 <Smartphone size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-teal-500 transition-colors" />
                                 <input required value={bookingFormData.model} onChange={e => setBookingFormData({...bookingFormData, model: e.target.value})} className="w-full bg-slate-950/50 border-2 border-slate-800 rounded-2xl pr-12 pl-5 py-4 font-bold text-white focus:border-teal-500 transition-all outline-none" placeholder="مثال: iPhone 14 Pro" />
                               </div>
                            </div>
                          </div>

                          {/* Delivery Section */}
                          {bookingFormData.isDeliveryPickup ? (
                            <div className="bg-slate-950/60 border-2 border-amber-500/20 rounded-2xl p-5 space-y-4 animate-scale-in">
                              <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 flex items-center justify-between px-1">
                                  <span>تحديد الموقع عبر الخريطة (GPS)</span>
                                  <span className="text-amber-400 font-black text-[9px]">تحديد سريع ودقيق</span>
                                </label>
                                <div className="flex flex-col sm:flex-row gap-2">
                                  <button
                                    type="button"
                                    onClick={handleGetLocation}
                                    disabled={isDetectingLocation}
                                    className="flex-1 py-3 px-4 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white rounded-xl font-black text-xs flex items-center justify-center gap-2 shadow-lg shadow-amber-900/30 transition-all active:scale-95"
                                  >
                                    {isDetectingLocation ? <Loader2 size={16} className="animate-spin" /> : <Navigation size={16} />}
                                    <span>{isDetectingLocation ? 'جاري تحديد موقعك...' : locationSuccess ? '✓ تم تحديد الموقع بنجاح' : '📍 اضغط لتحديد موقعي الحالي تلقائياً'}</span>
                                  </button>

                                  {bookingFormData.pickupMapUrl && (
                                    <a
                                      href={bookingFormData.pickupMapUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="py-3 px-4 bg-slate-800 hover:bg-slate-700 text-teal-400 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-colors border border-slate-700"
                                    >
                                      <span>معاينة بالخريطة</span>
                                      <ExternalLink size={14} />
                                    </a>
                                  )}
                                </div>
                                {locationSuccess && bookingFormData.pickupLocationCoords && (
                                  <p className="text-[10px] text-emerald-400 font-bold mt-1.5 px-1 flex items-center gap-1">
                                    <Check size={12}/> الإحداثيات: {bookingFormData.pickupLocationCoords}
                                  </p>
                                )}
                              </div>

                              <div className="relative group">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 flex items-center justify-between px-1">
                                  <span>العنوان بالتفصيل (المدينة - الحي - الشارع)</span>
                                  <span className="text-amber-400 font-black">مطلوب *</span>
                                </label>
                                <div className="relative">
                                  <MapPin size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-amber-500 transition-colors" />
                                  <input
                                    required={bookingFormData.isDeliveryPickup}
                                    value={bookingFormData.pickupAddress}
                                    onChange={e => setBookingFormData({ ...bookingFormData, pickupAddress: e.target.value })}
                                    className="w-full bg-slate-950 border-2 border-slate-800 rounded-xl pr-12 pl-4 py-3.5 font-bold text-white focus:border-amber-500 transition-all outline-none text-xs sm:text-sm"
                                    placeholder="مثال: طرابلس - النوفليين - بالقرب من..."
                                  />
                                </div>
                              </div>

                              <div className="relative group">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 flex items-center justify-between px-1">
                                  <span>أقرب نقطة دالة (مسجد، مدرسة، محل تجاري معروف)</span>
                                  <span className="text-slate-500 font-black">مهم للسائق</span>
                                </label>
                                <div className="relative">
                                  <Building size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-amber-500 transition-colors" />
                                  <input
                                    value={bookingFormData.pickupLandmark}
                                    onChange={e => setBookingFormData({ ...bookingFormData, pickupLandmark: e.target.value })}
                                    className="w-full bg-slate-950 border-2 border-slate-800 rounded-xl pr-12 pl-4 py-3.5 font-bold text-white focus:border-amber-500 transition-all outline-none text-xs sm:text-sm"
                                    placeholder="مثال: بجانب صيدلية الشفاء / خلف جامع القدس"
                                  />
                                </div>
                              </div>

                              <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 flex items-center gap-1.5 px-1">
                                  <Clock size={14} className="text-amber-500" />
                                  <span>الوقت المفضل لزيارة المندوب واستلام الجهاز</span>
                                </label>
                                <select
                                  value={bookingFormData.pickupTimeSlot}
                                  onChange={e => setBookingFormData({ ...bookingFormData, pickupTimeSlot: e.target.value })}
                                  className="w-full bg-slate-950 border-2 border-slate-800 rounded-xl px-4 py-3.5 font-bold text-white focus:border-amber-500 transition-all outline-none text-xs sm:text-sm"
                                >
                                  <option value="الفترة الصباحية (10:00 - 13:00)">الفترة الصباحية (10:00 - 13:00)</option>
                                  <option value="فترة الظهيرة (13:00 - 17:00)">فترة الظهيرة (13:00 - 17:00)</option>
                                  <option value="الفترة المسائية (17:00 - 21:00)">الفترة المسائية (17:00 - 21:00)</option>
                                  <option value="في أي وقت مناسب خلال اليوم">في أي وقت مناسب خلال اليوم</option>
                                </select>
                              </div>
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 gap-5">
                               <div className="relative group">
                                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 flex items-center gap-2">
                                    <Calendar size={14} className="text-teal-500"/> تاريخ الزيارة
                                  </label>
                                  <input type="date" required value={bookingFormData.date} onChange={e => setBookingFormData({...bookingFormData, date: e.target.value})} className="w-full bg-slate-950/50 border-2 border-slate-800 rounded-2xl px-5 py-4 font-bold text-white focus:border-teal-500 transition-all outline-none [color-scheme:dark]" />
                               </div>
                               <div className="relative group">
                                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 flex items-center gap-2">
                                    <Clock size={14} className="text-teal-500"/> توقيت الزيارة
                                  </label>
                                  <input type="time" required value={bookingFormData.time} onChange={e => setBookingFormData({...bookingFormData, time: e.target.value})} className="w-full bg-slate-950/50 border-2 border-slate-800 rounded-2xl px-5 py-4 font-bold text-white focus:border-teal-500 transition-all outline-none [color-scheme:dark]" />
                                </div>
                            </div>
                          )}

                          <div>
                             <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">طريقة الدفع المتوقعة</label>
                             <div className="grid grid-cols-2 gap-3">
                                <button type="button" onClick={() => setBookingFormData({...bookingFormData, paymentMethod: PaymentMethod.CASH})} className={`py-4 rounded-2xl border-2 font-black transition-all flex items-center justify-center gap-2 ${bookingFormData.paymentMethod === PaymentMethod.CASH ? 'bg-teal-600/20 border-teal-500 text-teal-400 shadow-[0_0_15px_rgba(20,184,166,0.1)]' : 'bg-slate-950/50 border-slate-800 text-slate-500 hover:border-slate-700'}`}>
                                   <DollarSign size={18}/> نقدًا (كاش)
                                </button>
                                <button type="button" onClick={() => setBookingFormData({...bookingFormData, paymentMethod: PaymentMethod.CARD})} className={`py-4 rounded-2xl border-2 font-black transition-all flex items-center justify-center gap-2 ${bookingFormData.paymentMethod === PaymentMethod.CARD ? 'bg-teal-600/20 border-teal-500 text-teal-400 shadow-[0_0_15px_rgba(20,184,166,0.1)]' : 'bg-slate-950/50 border-slate-800 text-slate-500 hover:border-slate-700'}`}>
                                   <CreditCard size={18}/> بطاقة مصرفية
                                </button>
                             </div>
                          </div>

                          <div>
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 flex items-center gap-2">
                              <MessageSquare size={14} className="text-teal-500"/> ملاحظات إضافية أو وصف للعطل
                            </label>
                            <textarea required value={bookingFormData.issue} onChange={e => setBookingFormData({...bookingFormData, issue: e.target.value})} className="w-full bg-slate-950/50 border-2 border-slate-800 rounded-2xl px-5 py-4 font-bold text-white focus:border-teal-500 transition-all outline-none min-h-[100px] resize-none" placeholder="اشرح لنا المشكلة أو أي ملاحظات تريد إضافتها..." />
                          </div>
                       </div>
                       
                       <div className="p-5 bg-teal-500/5 border border-teal-500/10 rounded-2xl flex items-start gap-3">
                          <ShieldCheck size={20} className="text-teal-500 shrink-0 mt-0.5" />
                          <p className="text-[10px] font-bold text-slate-400 leading-relaxed">نضمن لك خصوصية بياناتك وتوفير قطع الغيار المضمونة. بمجرد التأكيد، سيتم حجز مكان لجهازك في المنظومة ومتابعته خطوة بخطوة.</p>
                       </div>

                       <button 
                         type="submit" 
                         disabled={isBookingSubmitting || !isOnline}
                         className={`w-full ${bookingFormData.isDeliveryPickup ? 'bg-amber-600 hover:bg-amber-500 shadow-amber-900/30' : 'bg-teal-600 hover:bg-teal-500 shadow-teal-500/20'} disabled:opacity-50 text-white py-6 rounded-2xl font-black text-lg transition-all active:scale-95 shadow-xl flex items-center justify-center gap-3 group`}
                       >
                         {isBookingSubmitting ? <Loader2 className="animate-spin"/> : <CheckCircle className="group-hover:scale-110 transition-transform"/>}
                         {isBookingSubmitting ? 'جاري معالجة طلبك...' : bookingFormData.isDeliveryPickup ? 'تأكيد طلب المندوب' : 'تأكيد الحجز والإرسال'}
                       </button>
                    </form>
                  ) : (
                    <div className="text-center space-y-8 animate-scale-in">
                        <div className="w-24 h-24 bg-green-500/10 text-green-500 rounded-full flex items-center justify-center mx-auto shadow-2xl border-4 border-green-500/20">
                          <Check size={48} strokeWidth={4} />
                        </div>
                        <div className="space-y-3">
                           <h4 className="text-3xl font-black text-white">ممتاز، تم تسجيل طلبك بنجاح!</h4>
                           <p className="text-slate-400 text-sm font-bold">
                             {bookingFormData.isDeliveryPickup ? 'تم استلام طلب المندوب وسيتواصل معك السائق للاستلام.' : 'يرجى الاحتفاظ برقم التذكرة أو الضغط أدناه لإرسال الموعد للمركز'}
                           </p>
                        </div>
                        
                        <div className="bg-slate-950 border-2 border-dashed border-teal-500 p-10 rounded-[2.5rem] relative group">
                           <span className="text-[10px] font-black text-teal-500 absolute top-4 left-1/2 -translate-x-1/2 uppercase tracking-widest">كود المتابعة</span>
                           <span className="text-5xl font-black text-white tracking-[0.2em]">{bookingResponse.ticketId}</span>
                           <button 
                             onClick={() => { navigator.clipboard.writeText(bookingResponse.ticketId); alert('تم نسخ الكود بنجاح'); }}
                             className="absolute bottom-4 left-1/2 -translate-x-1/2 p-2 px-4 bg-slate-900 rounded-full text-slate-500 hover:text-teal-500 transition-colors font-black text-[10px] border border-slate-800"
                           >نسخ الكود</button>
                        </div>

                        <div className="space-y-3">
                          <button 
                            onClick={() => {
                              const num = currentSettings.customerPortal?.whatsappNumber || currentSettings.recoveryPhone || '';
                              if (!num) { alert('عذراً، رقم واتساب المركز غير محدد في الإعدادات'); return; }
                              let cleanNum = num.replace(/\D/g, '');
                              const prefix = currentSettings.countryCode || '218';
                              if (cleanNum.startsWith('0') && prefix) cleanNum = prefix + cleanNum.substring(1);
                              else if (!cleanNum.startsWith(prefix) && prefix) cleanNum = prefix + cleanNum;
                              
                              const deliveryPart = bookingFormData.isDeliveryPickup
                                ? `\n🛵 *نوع الطلب:* طلب مندوب استلام من الموقع\n📍 *العنوان:* ${bookingFormData.pickupAddress || 'غير محدد'}\n🏢 *أقرب نقطة دالة:* ${bookingFormData.pickupLandmark || 'غير محدد'}${bookingFormData.pickupMapUrl ? `\n🗺️ *رابط الموقع:* ${bookingFormData.pickupMapUrl}` : ''}\n⏰ *الفترة المفضلة:* ${bookingFormData.pickupTimeSlot}`
                                : `\n🏢 *نوع الحضور:* حضور شخصي للمركز\n⏰ *الموعد:* ${bookingFormData.date} في ${bookingFormData.time}`;

                              const msg = `السلام عليكم، قمت بتسجيل طلب صيانة جديد عبر البوابة:
- الاسم: ${bookingFormData.name}
- الهاتف: ${bookingFormData.phone}
- الجهاز: ${bookingFormData.model}
- التذكرة: ${bookingResponse.ticketId}${deliveryPart}`;
                              openWhatsAppSafely(cleanNum, msg);
                            }}
                            className="w-full bg-green-600 hover:bg-green-500 text-white py-5 rounded-2xl font-black flex items-center justify-center gap-3 transition-all active:scale-95 shadow-xl shadow-green-900/40"
                          >
                            <MessageCircle size={24} />
                            {bookingFormData.isDeliveryPickup ? 'إرسال بيانات وموقع الاستلام للمركز (واتساب)' : 'إرسال تفاصيل الموعد للمركز (واتساب)'}
                          </button>

                          <button 
                            onClick={() => { setIsBookingModalOpen(false); setBookingResponse(null); setTicketId(bookingResponse.ticketId); handleSearch(); }}
                            className="w-full bg-slate-800 text-slate-300 py-4 rounded-2xl font-black hover:bg-slate-700 transition-all text-sm mb-4"
                          >مشاهدة حالة التذكرة في المنظومة</button>
                        </div>

                        <p className="text-[10px] text-slate-500 font-bold italic">ملاحظة: يمكنك متابعة حالة الصيانة في أي وقت باستخدام رقم التذكرة من الصفحة الرئيسية</p>
                    </div>
                  )}
               </div>
            </div>
          </div>
        )}

        {/* نافذة حفظ الصفحة الرئيسية للمركز في المميزة واختصار الهاتف */}
        {showSavePortalModal && (
          <div className="fixed inset-0 bg-black/90 z-[110] flex items-center justify-center p-4 backdrop-blur-xl">
            <div className="bg-slate-900 border border-slate-800 rounded-[2rem] w-full max-w-md shadow-2xl animate-scale-in overflow-hidden flex flex-col max-h-[90vh]">
              <div className="p-5 bg-slate-950 flex justify-between items-center border-b border-slate-800 shrink-0">
                <h3 className="font-black text-base sm:text-lg flex items-center gap-2.5 text-white">
                  <Star size={20} className="fill-amber-400 text-amber-400 shrink-0" />
                  <span>حفظ الصفحة الرئيسية للمركز</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setShowSavePortalModal(false)}
                  className="p-2 hover:bg-slate-800 rounded-full transition-colors text-slate-400 hover:text-white cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-5 text-right">
                {/* تأكيد الحفظ التلقائي لوضع الزبون */}
                <div className="bg-teal-500/10 border border-teal-500/30 rounded-2xl p-4 flex items-start gap-3">
                  <CheckCircle size={22} className="text-teal-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h4 className="text-xs sm:text-sm font-black text-teal-300">
                      تم تفعيل وحفظ وضع الزبون في متصفحك تلقائياً ✅
                    </h4>
                    <p className="text-[11px] font-bold text-slate-300 leading-relaxed">
                      تم ضبط الرابط على <span className="text-amber-400 font-black">الصفحة الرئيسية لـ {displayCenterName}</span> فقط (وليس صفحة جهاز معين) لتتمكن من فتحها في أي وقت.
                    </p>
                  </div>
                </div>

                {/* خطوات الإضافة إلى المميزة (المفضلة) حسب نوع المتصفح */}
                <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center gap-2 text-amber-400 font-black text-xs sm:text-sm">
                    <Bookmark size={18} className="fill-amber-400/20" />
                    <span>إضافة الصفحة إلى المميزة (المفضلة ⭐) في متصفحك:</span>
                  </div>

                  {browserPlatform === 'ios' ? (
                    <ol className="text-xs font-bold text-slate-300 space-y-2 list-decimal list-inside leading-relaxed">
                      <li>اضغط على زر <span className="text-white font-black bg-slate-800 px-2 py-0.5 rounded">المشاركة (Share ⬆️)</span> في شريط المتصفح، أو اضغط الزر بالأسفل.</li>
                      <li>اختر <span className="text-amber-400 font-black">إضافة إلى المفضلة (Add Bookmark ⭐)</span> لإضافتها للمميزة.</li>
                      <li>أو اختر <span className="text-teal-400 font-black">إضافة إلى الشاشة الرئيسية (Add to Home Screen)</span> لوضع أيقونة المركز على هاتفك.</li>
                    </ol>
                  ) : browserPlatform === 'android' ? (
                    <ol className="text-xs font-bold text-slate-300 space-y-2 list-decimal list-inside leading-relaxed">
                      <li>اضغط على قائمة المتصفح <span className="text-white font-black bg-slate-800 px-2 py-0.5 rounded">⋮</span> في أعلى المتصفح ثم اضغط على علامة <span className="text-amber-400 font-black">النجمة (⭐ المميزة)</span>.</li>
                      <li>أو اختر <span className="text-teal-400 font-black">إضافة إلى الشاشة الرئيسية (Add to Home screen)</span> لإنشاء اختصار مباشر باسم وشعار المركز.</li>
                    </ol>
                  ) : (
                    <ol className="text-xs font-bold text-slate-300 space-y-2 list-decimal list-inside leading-relaxed">
                      <li>اضغط على علامة <span className="text-amber-400 font-black">النجمة (⭐)</span> في شريط عنوان المتصفح بالأعلى، أو اضغط <span className="text-white font-mono bg-slate-800 px-2 py-0.5 rounded" dir="ltr">Ctrl + D</span>.</li>
                      <li>سيتم حفظ الصفحة الرئيسية لـ <span className="text-teal-400 font-black">{displayCenterName}</span> في شريط الإشارات المميزة لديك.</li>
                    </ol>
                  )}
                </div>

                {/* أزرار الحفظ والاختصار المباشر */}
                <div className="space-y-2.5">
                  {typeof navigator !== 'undefined' && (navigator as any).share && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await (navigator as any).share({
                            title: `${displayCenterName} - الصفحة الرئيسية`,
                            text: `الصفحة الرئيسية لمركز ${displayCenterName} لتتبع الصيانة وحجز المواعيد`,
                            url: centerMainPortalUrl
                          });
                        } catch {}
                      }}
                      className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 py-3.5 px-4 rounded-xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition-all active:scale-95 cursor-pointer"
                    >
                      <Share2 size={18} />
                      <span>فتح قائمة المتصفح (إضافة للمميزة / الشاشة الرئيسية)</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleDownloadCenterShortcutFile}
                    className="w-full bg-teal-600 hover:bg-teal-500 text-white py-3.5 px-4 rounded-xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-teal-600/20 transition-all active:scale-95 cursor-pointer"
                  >
                    <Download size={18} />
                    <span>تنزيل اختصار مباشر لصفحة المركز على جهازك</span>
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(centerMainPortalUrl);
                        setCopiedMainUrl(true);
                        setTimeout(() => setCopiedMainUrl(false), 3000);
                      } catch {}
                    }}
                    className="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 py-3 px-4 rounded-xl font-black text-xs flex items-center justify-center gap-2 border border-slate-700 transition-all active:scale-95 cursor-pointer"
                  >
                    {copiedMainUrl ? <Check size={16} className="text-green-400" /> : <Copy size={16} className="text-teal-400" />}
                    <span>{copiedMainUrl ? 'تم نسخ رابط الصفحة الرئيسية للمركز بنجاح!' : 'نسخ رابط الصفحة الرئيسية للمركز'}</span>
                  </button>
                </div>
              </div>

              <div className="p-4 bg-slate-950 border-t border-slate-800 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowSavePortalModal(false)}
                  className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-black text-xs transition-all cursor-pointer"
                >
                  إغلاق
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

interface LicenseModalProps {
  currentLicense: LicenseState | null;
  onActivated: (license: LicenseState) => void;
  canDismiss?: boolean;
  onClose?: () => void;
}

const LicenseActivationModal: React.FC<LicenseModalProps> = ({
  currentLicense,
  onActivated,
  canDismiss = false,
  onClose
}) => {
  const [codeDigits, setCodeDigits] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [successInfo, setSuccessInfo] = useState<LicenseState | null>(null);

  const isExpired = currentLicense?.status === 'expired';
  const isDisabled = currentLicense?.status === 'disabled';
  const isActive = currentLicense?.status === 'active';
  const daysRemaining = getDaysRemaining(currentLicense);

  // دالة معالجة واستخراج كود التفعيل المكون من 5 خانات (حروف وأرقام)
  const processAndSetCode = (rawText: string) => {
    if (!rawText) return;
    // استخراج أول 5 خانات حروف وأرقام إنجليزية وتجاهل المسافات والرموز
    const cleaned = rawText.replace(/[^a-zA-Z0-9]/g, '').slice(0, 5).toUpperCase();
    if (cleaned.length > 0) {
      setCodeDigits(cleaned);
      setErrorMsg('');
      if (cleaned.length === 5) {
        // فحص تلقائي أو انتظار ضغط زر موافق
      }
    } else {
      setErrorMsg('النص المنسوخ لا يحتوي على كود تفعيل صالح مكون من 5 خانات');
    }
  };

  // لصق الكود المنسوخ من الحافظة (Clipboard)
  const handlePasteCode = async () => {
    setErrorMsg('');
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const text = await navigator.clipboard.readText();
        if (text && text.trim()) {
          processAndSetCode(text);
          return;
        }
      }
    } catch (err) {
      console.warn('Clipboard read error:', err);
    }
    // في حال تعذر القراءة المباشرة من المتصفح بدون إذن، يظهر تنبيه للمستخدم
    setErrorMsg('يرجى النقر المطول على الخانات أدناه واختيار "لصق" (Paste)');
  };

  const handleActivate = async () => {
    if (!codeDigits || codeDigits.length !== 5) {
      setErrorMsg('يرجى لصق كود التفعيل المكون من 5 خانات (حروف وأرقام)');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const res = await activateWithCode(codeDigits);
      if (res.success && res.license) {
        setSuccessInfo(res.license);
        setTimeout(() => {
          onActivated(res.license!);
        }, 1200);
      } else {
        setErrorMsg(res.message);
      }
    } catch {
      setErrorMsg('حدث خطأ أثناء فحص كود التفعيل، يرجى المحاولة مرة أخرى');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div 
      className="fixed inset-0 z-[99999] bg-slate-950/95 backdrop-blur-xl flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      dir="rtl"
    >
      <div className="relative w-full max-w-md bg-slate-900 border border-slate-700/80 rounded-3xl p-6 sm:p-8 shadow-2xl text-center overflow-hidden">
        
        {/* زر الإغلاق إذا كان مسموحاً إغلاقه (من الإعدادات) */}
        {canDismiss && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="absolute top-5 left-5 w-8 h-8 rounded-full bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center transition-all cursor-pointer"
          >
            <X size={16} />
          </button>
        )}

        {/* أيقونة المنظومة الرسمية والعنوان */}
        <div className="flex flex-col items-center mb-6">
          <div className="relative w-20 h-20 mb-3 group">
            <img 
              src="./icon-512.png" 
              alt="Mobifix Pro" 
              className="w-full h-full object-cover rounded-2xl shadow-xl shadow-teal-500/10 border-2 border-teal-500/40"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
            <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-slate-800 border-2 border-slate-700 flex items-center justify-center text-teal-400 shadow-md">
              <KeyRound size={14} />
            </div>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-wide">
            {isExpired ? 'انتهت مدة اشتراك المنظومة' : isDisabled ? 'النسخة موقوفة مؤقتاً' : 'تنشيط رخصة المنظومة (iOS)'}
          </h2>
          <p className="text-xs text-slate-400 font-bold mt-1 leading-relaxed">
            {isExpired 
              ? 'انتهت فترة استخدام نسختك. الصق كود التجديد للاستمرار مع حفظ كافة بياناتك'
              : isDisabled
              ? 'تم إيقاف هذا الكود من قبل الإدارة. يرجى لصق كود تفعيل جديد'
              : 'قم بلصق كود التفعيل المكون من 5 خانات (حروف وأرقام) لتشغيل المنظومة'}
          </p>
        </div>

        {/* عرض تفاصيل الرخصة الحالية لو كانت مفعلة مسبقاً */}
        {isActive && !isExpired && !isDisabled && currentLicense && (
          <div className="mb-6 p-4 rounded-2xl bg-teal-950/30 border border-teal-500/30 text-right space-y-2">
            <div className="flex items-center justify-between text-xs font-black">
              <span className="text-teal-400 flex items-center gap-1.5">
                <ShieldCheck size={16} />
                الاشتراك الحالي:
              </span>
              <span className="text-white bg-teal-500/20 px-2.5 py-0.5 rounded-full border border-teal-500/30">
                {formatDurationLabel(currentLicense.duration, currentLicense.unit)}
              </span>
            </div>
            <div className="text-[11px] text-slate-300 space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-400">اسم المشترك:</span>
                <span className="font-bold text-white">{currentLicense.clientName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">الصلاحية:</span>
                <span className="font-bold text-amber-300">
                  {daysRemaining === 'lifetime' ? 'دائم مدى الحياة' : `متبقي ${daysRemaining} يوم`}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* رسالة النجاح */}
        {successInfo ? (
          <div className="p-6 rounded-2xl bg-teal-900/30 border-2 border-teal-500 text-teal-300 space-y-3 animate-scale-in">
            <CheckCircle size={40} className="mx-auto text-teal-400 animate-bounce" />
            <h3 className="text-lg font-black text-white">تم التفعيل بنجاح!</h3>
            <p className="text-xs font-bold text-teal-300">
              {formatDurationLabel(successInfo.duration, successInfo.unit)} • {successInfo.clientName}
            </p>
            <p className="text-[11px] text-slate-400">جاري فتح المنظومة الآن...</p>
          </div>
        ) : (
          <>
            {/* خانات عرض الكود الملصق (للقراءة فقط - لا يمكن الكتابة فيها باليد) */}
            <div className="relative mb-5">
              <div className="flex justify-center items-center gap-2 sm:gap-2.5" dir="ltr">
                {[0, 1, 2, 3, 4].map(idx => {
                  const char = codeDigits[idx] || '';
                  const isFilled = Boolean(char);
                  return (
                    <div
                      key={idx}
                      className={`w-12 h-14 rounded-2xl flex items-center justify-center text-2xl font-black transition-all ${
                        isFilled
                          ? 'bg-teal-600/20 border-2 border-teal-500 text-teal-300 shadow-md shadow-teal-500/20 scale-105'
                          : 'bg-slate-800/80 border border-slate-700 text-slate-600'
                      }`}
                    >
                      {char || '•'}
                    </div>
                  );
                })}
              </div>

              {/* حقل إدخال مخفي للقراءة فقط يلتقط ميزة اللصق المباشر من iOS */}
              <input
                type="text"
                readOnly
                inputMode="none"
                value={codeDigits}
                onPaste={(e) => {
                  e.preventDefault();
                  const pasted = e.clipboardData.getData('text');
                  processAndSetCode(pasted);
                }}
                onKeyDown={(e) => e.preventDefault()}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                title="اضغط للصق كود التفعيل"
              />
            </div>

            {/* رسالة الخطأ */}
            {errorMsg && (
              <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-500/50 text-red-400 text-xs font-bold flex items-center justify-center gap-2 animate-shake">
                <AlertTriangle size={15} />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* أزرار التحكم: زر اللصق وزر المسح وزر موافق */}
            <div className="space-y-3 max-w-sm mx-auto mb-6">
              {/* زر لصق الكود من الحافظة */}
              <button
                type="button"
                onClick={handlePasteCode}
                className="w-full py-3.5 bg-slate-800 hover:bg-slate-700 text-slate-100 hover:text-white rounded-2xl font-black text-sm flex items-center justify-center gap-2 border border-slate-600 shadow-md active:scale-98 transition-all cursor-pointer"
              >
                <ClipboardPaste size={18} className="text-teal-400" />
                <span>لصق كود التفعيل المنسوخ</span>
              </button>

              <div className="flex items-center gap-2">
                {/* زر موافق وتفعيل المنظومة */}
                <button
                  type="button"
                  onClick={handleActivate}
                  disabled={loading || codeDigits.length !== 5}
                  className="flex-1 py-3.5 bg-teal-600 hover:bg-teal-500 text-white rounded-2xl font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-teal-900/30 disabled:opacity-40 disabled:cursor-not-allowed active:scale-98 transition-all cursor-pointer"
                >
                  <Check size={18} />
                  <span>{loading ? 'جاري التحقق...' : 'موافق وتفعيل المنظومة'}</span>
                </button>

                {/* زر مسح الكود لإعادة اللصق */}
                {codeDigits.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setCodeDigits('');
                      setErrorMsg('');
                    }}
                    className="p-3.5 bg-red-900/20 hover:bg-red-900/30 text-red-400 rounded-2xl border border-red-800/40 active:scale-95 transition-all cursor-pointer"
                    title="مسح الكود"
                  >
                    <Trash2 size={18} />
                  </button>
                )}
              </div>
            </div>

            {/* خطوات التفعيل وزر التواصل عبر واتساب */}
            <div className="pt-4 border-t border-slate-800/80 space-y-3">
              <div className="bg-slate-800/40 p-3 rounded-2xl border border-slate-700/50 text-[11px] text-slate-300 font-medium text-right space-y-1">
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 rounded-full bg-teal-500/20 text-teal-400 font-black text-[10px] flex items-center justify-center shrink-0">1</span>
                  <span>تواصل عبر واتساب لطلب كود التفعيل المكون من 5 خانات.</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 rounded-full bg-teal-500/20 text-teal-400 font-black text-[10px] flex items-center justify-center shrink-0">2</span>
                  <span>انسخ الكود الذي يرسله لك المدير من محادثة الواتساب.</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 rounded-full bg-teal-500/20 text-teal-400 font-black text-[10px] flex items-center justify-center shrink-0">3</span>
                  <span>ارجع هنا واضغط <strong className="text-white">"لصق كود التفعيل"</strong> ثم اضغط <strong className="text-teal-400">"موافق"</strong>.</span>
                </div>
              </div>

              <a
                href="https://wa.me/218910818866?text=مرحباً،%20أريد%20طلب%20كود%20تفعيل%20تطبيق%20الآيفون%20(Mobifix%20Pro)"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 text-xs font-black text-emerald-300 bg-emerald-950/40 hover:bg-emerald-950/70 border border-emerald-500/30 py-3 rounded-2xl transition-all hover:scale-102 active:scale-98 shadow-md"
              >
                <MessageCircle size={16} className="text-emerald-400" />
                <span>طلب كود التفعيل عبر واتساب (الإدارة)</span>
              </a>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export const App: React.FC = () => {


  const [user, setUser] = useState<Employee | null>(() => {
    try {
      const saved = localStorage.getItem('mobifix_session_user');
      if (saved) return JSON.parse(saved);
    } catch (e) { console.error('Session restore error:', e); }
    return null;
  });
  const [employees, setEmployees] = useState<Employee[]>(() => safeParse('mobifix_employees', DEFAULT_EMPLOYEES));
  const [devices, setDevices] = useState<Device[]>(() => safeParse('mobifix_devices', []));
  const [attendance, setAttendance] = useState<AttendanceRecord[]>(() => safeParse('mobifix_attendance', []));
  const [expenses, setExpenses] = useState<Expense[]>(() => safeParse('mobifix_expenses', [])); 
  
  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = safeParse<Partial<AppSettings>>('mobifix_settings', {});
    return { 
      ...DEFAULT_SETTINGS, 
      ...saved,
      receiptSettings: {
        ...DEFAULT_RECEIPT_SETTINGS,
        ...(saved.receiptSettings || {})
      }
    };
  });

  const [showPrinterSettingsModal, setShowPrinterSettingsModal] = useState(false);
  const [tempReceiptSettings, setTempReceiptSettings] = useState<ReceiptSettings>(() => {
    return DEFAULT_RECEIPT_SETTINGS;
  });

  const [draggedReceiptSectionId, setDraggedReceiptSectionId] = useState<ReceiptSectionId | null>(null);
  const [dragOverReceiptSectionId, setDragOverReceiptSectionId] = useState<ReceiptSectionId | null>(null);
  const [activeMovingReceiptSectionId, setActiveMovingReceiptSectionId] = useState<ReceiptSectionId | null>(null);
  const receiptLongPressTimerRef = useRef<any>(null);

  const [selectedReceiptItemId, setSelectedReceiptItemId] = useState<ReceiptItemId | null>(null);
  const [isFastMovingReceiptItem, setIsFastMovingReceiptItem] = useState<boolean>(false);
  const receiptMoveIntervalRef = useRef<any>(null);
  const receiptMoveStartTimeRef = useRef<number>(0);
  const [controlPadPos, setControlPadPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const isDraggingControlPadRef = useRef<boolean>(false);
  const controlPadDragStartRef = useRef<{ startX: number; startY: number; origX: number; origY: number }>({
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0
  });
  const bluetoothPrinterDeviceRef = useRef<any>(null);
  const bluetoothPrinterCharRef = useRef<any>(null);
  const [connectedBluetoothPrinterName, setConnectedBluetoothPrinterName] = useState<string>('');
  const usbPrinterDeviceRef = useRef<any>(null);
  const usbPrinterEndpointRef = useRef<{ interfaceNumber: number; endpointNumber: number }>({ interfaceNumber: 0, endpointNumber: 1 });
  const serialPrinterPortRef = useRef<any>(null);
  const [connectedUsbPrinterName, setConnectedUsbPrinterName] = useState<string>('');
  const [isSharingReceiptImg, setIsSharingReceiptImg] = useState<boolean>(false);
  const [isTestPrintMode, setIsTestPrintMode] = useState<boolean>(false);
  const [showPrinterAppModal, setShowPrinterAppModal] = useState<boolean>(false);
  const [printerAppModalPreviewMode, setPrinterAppModalPreviewMode] = useState<boolean>(false);
  const preGeneratedReceiptRef = useRef<{ blob: Blob; file: File; dataUrl: string; fileName: string; ticketId: string } | null>(null);

  const nudgeReceiptItem = useCallback((itemId: ReceiptItemId, dx: number, dy: number) => {
    const applyOffset = (prevReceipt: ReceiptSettings): ReceiptSettings => {
      const currentOffsets = prevReceipt.elementOffsets || {};
      const current = currentOffsets[itemId] || { x: 0, y: 0, scale: 1 };
      return {
        ...prevReceipt,
        elementOffsets: {
          ...currentOffsets,
          [itemId]: {
            ...current,
            x: Math.round(current.x + dx),
            y: Math.round(current.y + dy)
          }
        }
      };
    };

    setSettings(prev => ({
      ...prev,
      receiptSettings: applyOffset(prev.receiptSettings || DEFAULT_RECEIPT_SETTINGS)
    }));
    setTempReceiptSettings(prev => applyOffset(prev || DEFAULT_RECEIPT_SETTINGS));
  }, []);

  const scaleReceiptItem = useCallback((itemId: ReceiptItemId, dScale: number) => {
    const applyScale = (prevReceipt: ReceiptSettings): ReceiptSettings => {
      const currentOffsets = prevReceipt.elementOffsets || {};
      const current = currentOffsets[itemId] || { x: 0, y: 0, scale: 1 };
      const currentScale = current.scale ?? 1;
      const nextScale = Math.min(2.5, Math.max(0.4, Math.round((currentScale + dScale) * 100) / 100));
      return {
        ...prevReceipt,
        elementOffsets: {
          ...currentOffsets,
          [itemId]: {
            ...current,
            scale: nextScale
          }
        }
      };
    };

    setSettings(prev => ({
      ...prev,
      receiptSettings: applyScale(prev.receiptSettings || DEFAULT_RECEIPT_SETTINGS)
    }));
    setTempReceiptSettings(prev => applyScale(prev || DEFAULT_RECEIPT_SETTINGS));
  }, []);

  const resetReceiptItemOffset = useCallback((itemId: ReceiptItemId) => {
    const clearOffset = (prevReceipt: ReceiptSettings): ReceiptSettings => {
      const currentOffsets = { ...(prevReceipt.elementOffsets || {}) };
      delete currentOffsets[itemId];
      return {
        ...prevReceipt,
        elementOffsets: currentOffsets
      };
    };
    setSettings(prev => ({
      ...prev,
      receiptSettings: clearOffset(prev.receiptSettings || DEFAULT_RECEIPT_SETTINGS)
    }));
    setTempReceiptSettings(prev => clearOffset(prev || DEFAULT_RECEIPT_SETTINGS));
  }, []);

  const resetAllReceiptOffsets = useCallback(() => {
    const clearAll = (prevReceipt: ReceiptSettings): ReceiptSettings => ({
      ...prevReceipt,
      sectionsOrder: DEFAULT_RECEIPT_SECTIONS_ORDER,
      elementOffsets: {}
    });
    setSettings(prev => ({
      ...prev,
      receiptSettings: clearAll(prev.receiptSettings || DEFAULT_RECEIPT_SETTINGS)
    }));
    setTempReceiptSettings(prev => clearAll(prev || DEFAULT_RECEIPT_SETTINGS));
  }, []);

  const updateReceiptStyleField = useCallback(<K extends keyof ReceiptSettings>(field: K, value: ReceiptSettings[K]) => {
    setSettings(prev => {
      const currentReceipt = prev.receiptSettings || DEFAULT_RECEIPT_SETTINGS;
      const nextSettings = {
        ...prev,
        receiptSettings: {
          ...currentReceipt,
          [field]: value
        }
      };
      try {
        localStorage.setItem('mobifix_settings', JSON.stringify(nextSettings));
      } catch {}
      return nextSettings;
    });
    setTempReceiptSettings(prev => ({
      ...(prev || DEFAULT_RECEIPT_SETTINGS),
      [field]: value
    }));
  }, []);

  const stopContinuousReceiptMove = useCallback(() => {
    if (receiptMoveIntervalRef.current) {
      clearInterval(receiptMoveIntervalRef.current);
      receiptMoveIntervalRef.current = null;
    }
    setIsFastMovingReceiptItem(false);
  }, []);

  const startContinuousReceiptMove = useCallback((itemId: ReceiptItemId, dir: 'up' | 'down' | 'left' | 'right') => {
    if (receiptMoveIntervalRef.current) {
      clearInterval(receiptMoveIntervalRef.current);
      receiptMoveIntervalRef.current = null;
    }

    const getDelta = (step: number) => {
      switch (dir) {
        case 'up': return { dx: 0, dy: -step };
        case 'down': return { dx: 0, dy: step };
        case 'right': return { dx: step, dy: 0 };
        case 'left': return { dx: -step, dy: 0 };
      }
    };

    // ضغطة واحدة = تحرك بسيط ودقيق فوراً (2px)
    const initial = getDelta(2);
    nudgeReceiptItem(itemId, initial.dx, initial.dy);

    receiptMoveStartTimeRef.current = Date.now();
    setIsFastMovingReceiptItem(false);

    // عند استمرار الضغط (ضغط مطول) يتحرك باستمرار وبسرعة تتزايد تلقائياً
    receiptMoveIntervalRef.current = setInterval(() => {
      const elapsed = Date.now() - receiptMoveStartTimeRef.current;
      if (elapsed < 180) return;

      let step = 2;
      if (elapsed >= 450 && elapsed < 1000) {
        step = 5;
        setIsFastMovingReceiptItem(true);
      } else if (elapsed >= 1000) {
        step = 9;
        setIsFastMovingReceiptItem(true);
      }

      const delta = getDelta(step);
      nudgeReceiptItem(itemId, delta.dx, delta.dy);
    }, 40);
  }, [nudgeReceiptItem]);

  const startContinuousReceiptScale = useCallback((itemId: ReceiptItemId, dir: 'in' | 'out') => {
    if (receiptMoveIntervalRef.current) {
      clearInterval(receiptMoveIntervalRef.current);
      receiptMoveIntervalRef.current = null;
    }

    const sign = dir === 'in' ? 1 : -1;
    // ضغطة واحدة = تغيير بسيط في الحجم (5%)
    scaleReceiptItem(itemId, sign * 0.05);

    receiptMoveStartTimeRef.current = Date.now();
    setIsFastMovingReceiptItem(false);

    // عند الضغط المطول يتغير الحجم بسرعة أكبر
    receiptMoveIntervalRef.current = setInterval(() => {
      const elapsed = Date.now() - receiptMoveStartTimeRef.current;
      if (elapsed < 180) return;

      let step = 0.04;
      if (elapsed >= 500) {
        step = 0.08;
        setIsFastMovingReceiptItem(true);
      }

      scaleReceiptItem(itemId, sign * step);
    }, 50);
  }, [scaleReceiptItem]);

  useEffect(() => {
    const handleGlobalUp = () => {
      if (receiptMoveIntervalRef.current) {
        clearInterval(receiptMoveIntervalRef.current);
        receiptMoveIntervalRef.current = null;
        setIsFastMovingReceiptItem(false);
      }
    };
    window.addEventListener('mouseup', handleGlobalUp);
    window.addEventListener('touchend', handleGlobalUp);
    window.addEventListener('pointerup', handleGlobalUp);
    window.addEventListener('pointercancel', handleGlobalUp);
    return () => {
      window.removeEventListener('mouseup', handleGlobalUp);
      window.removeEventListener('touchend', handleGlobalUp);
      window.removeEventListener('pointerup', handleGlobalUp);
      window.removeEventListener('pointercancel', handleGlobalUp);
    };
  }, []);

  const handleMoveReceiptSection = (fromId: ReceiptSectionId, toId: ReceiptSectionId) => {
    const applyOrder = (prev: ReceiptSettings): ReceiptSettings => {
      const currentOrder = normalizeReceiptSectionsOrder(prev.sectionsOrder);
      const fromIndex = currentOrder.indexOf(fromId);
      const toIndex = currentOrder.indexOf(toId);
      if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) return prev;
      const newOrder = [...currentOrder];
      const [moved] = newOrder.splice(fromIndex, 1);
      newOrder.splice(toIndex, 0, moved);
      return { ...prev, sectionsOrder: newOrder };
    };
    setTempReceiptSettings(prev => applyOrder(prev || DEFAULT_RECEIPT_SETTINGS));
    setSettings(prev => ({
      ...prev,
      receiptSettings: applyOrder(prev.receiptSettings || DEFAULT_RECEIPT_SETTINGS)
    }));
  };

  const handleMoveReceiptSectionStep = (id: ReceiptSectionId, direction: 'up' | 'down') => {
    const applyStep = (prev: ReceiptSettings): ReceiptSettings => {
      const currentOrder = normalizeReceiptSectionsOrder(prev.sectionsOrder);
      const index = currentOrder.indexOf(id);
      if (index === -1) return prev;
      const targetIndex = direction === 'up' ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= currentOrder.length) return prev;
      const newOrder = [...currentOrder];
      const [moved] = newOrder.splice(index, 1);
      newOrder.splice(targetIndex, 0, moved);
      return { ...prev, sectionsOrder: newOrder };
    };
    setTempReceiptSettings(prev => applyStep(prev || DEFAULT_RECEIPT_SETTINGS));
    setSettings(prev => ({
      ...prev,
      receiptSettings: applyStep(prev.receiptSettings || DEFAULT_RECEIPT_SETTINGS)
    }));
  };

  useEffect(() => {
    if (showPrinterSettingsModal) {
      setTempReceiptSettings(settings.receiptSettings || DEFAULT_RECEIPT_SETTINGS);
      setActiveMovingReceiptSectionId(null);
      setDraggedReceiptSectionId(null);
      setDragOverReceiptSectionId(null);
    }
  }, [showPrinterSettingsModal, settings.receiptSettings]);

  const currencySymbol = useMemo(() => getCurrencySymbol(settings.countryName), [settings.countryName]);

  const [toast, setToast] = useState<ToastProps>({ message: '', show: false, type: 'success' });
  const [view, setView] = useState<'dashboard' | 'devices' | 'attendance' | 'settings' | 'login' | 'treasury' | 'debts' | 'printer_settings' | 'refunds_log'>(() => {
    const saved = localStorage.getItem('mobifix_view');
    if (saved && saved !== 'login') return saved as any;
    return 'login';
  });
  const [deviceFilter, setDeviceFilter] = useState<DeviceFilter>('all');
  const [showDeviceModal, setShowDeviceModal] = useState(false);
  const [editingDevice, setEditingDevice] = useState<Device | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loginStep, setLoginStep] = useState<'home' | 'admin_pin'>('home');
  const [pinInput, setPinInput] = useState('');
  const [loginError, setLoginError] = useState(false);
  const [attendanceModalOpen, setAttendanceModalOpen] = useState(false);
  const [targetAttendanceEmployee, setTargetAttendanceEmployee] = useState<Employee | null>(null);
  const [attendancePin, setAttendancePin] = useState('');
  const [showDeliveryModal, setShowDeliveryModal] = useState(false);
  const [isCustomerView, setIsCustomerView] = useState(() => {
    return detectAndPersistCustomerMode();
  });
  const [trackingTicketId, setTrackingTicketId] = useState(() => {
    const params = getUrlTrackingParams();
    return params.get('ticket') || '';
  });
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [showCardWarningModal, setShowCardWarningModal] = useState(false);
  const [targetDeliveryDevice, setTargetDeliveryDevice] = useState<Device | null>(null);
  const [targetReturnDevice, setTargetReturnDevice] = useState<Device | null>(null);
  const [deliveryEmployeeName, setDeliveryEmployeeName] = useState('');
  const [deliveryCostPrice, setDeliveryCostPrice] = useState<string>('');
  const [deliveryExpenseReason, setDeliveryExpenseReason] = useState<string>('');
  const [warrantyCenterAmount, setWarrantyCenterAmount] = useState<string>('');
  const [warrantyCustomerAmount, setWarrantyCustomerAmount] = useState<string>('');
  const [deliveryDebtPhone, setDeliveryDebtPhone] = useState<string>('');
  const [deliveryShopName, setDeliveryShopName] = useState<string>('');
  const [debtSearchQuery, setDebtSearchQuery] = useState('');
  const [debtFilterTab, setDebtFilterTab] = useState<'unpaid' | 'paid' | 'all'>('unpaid');
  const [debtShopFilter, setDebtShopFilter] = useState<string>('all');
  const [targetDebtSettleDevice, setTargetDebtSettleDevice] = useState<Device | null>(null);
  const [debtSettleAmount, setDebtSettleAmount] = useState<string>('');
  const [debtSettleMethod, setDebtSettleMethod] = useState<PaymentMethod.CASH | PaymentMethod.CARD>(PaymentMethod.CASH);
  const [debtSettleCostPrice, setDebtSettleCostPrice] = useState<string>('');
  const [debtSettleExpenseReason, setDebtSettleExpenseReason] = useState<string>('');
  const [debtSettleNote, setDebtSettleNote] = useState<string>('');
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  
  const [isPushing, setIsPushing] = useState(false);
  const [isPulling, setIsPulling] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<number>(safeParse('mobifix_last_sync_ts', 0));
  const [lastPingTs, setLastPingTs] = useState<number>(() => safeParse('mobifix_last_ping_ts', 0));

  const keepCloudAlive = useCallback(async () => {
    if (!navigator.onLine || !settings.cloudUrl || !settings.cloudApiKey) return;
    try {
      const targetUrl = settings.cloudUrl.endsWith('/') ? settings.cloudUrl.slice(0, -1) : settings.cloudUrl;
      // Just a simple ping to keep Supabase (or any DB) from pausing due to inactivity
      const res = await fetch(`${targetUrl}/rest/v1/sync_data?limit=1`, {
        headers: { 'apikey': settings.cloudApiKey, 'Authorization': `Bearer ${settings.cloudApiKey}` }
      });
      if (res.ok) {
        const now = Date.now();
        setLastPingTs(now);
        localStorage.setItem('mobifix_last_ping_ts', JSON.stringify(now));
        console.log('Cloud Keep-Alive Heartbeat: Active');
      }
    } catch (e) {
      console.warn('Keep-Alive Ping failed (expected if inactive or offline)', e);
    }
  }, [settings.cloudUrl, settings.cloudApiKey]);

  const lastSyncTimestampRef = useRef<number>(lastSyncTime);
  const [lastLocalChangeTs, setLastLocalChangeTs] = useState<number>(0);
  const [lastSettingsChangeTs, setLastSettingsChangeTs] = useState<number>(() => safeParse('mobifix_settings_change_ts', 0));
  const [lastSettingsSyncTs, setLastSettingsSyncTs] = useState<number>(() => safeParse('mobifix_settings_sync_ts', 0));
  const isUpdatingFromCloudRef = useRef<boolean>(false);
  const [isFSBlocked, setIsFSBlocked] = useState(false);
  const [newOnlineBookingsCount, setNewOnlineBookingsCount] = useState<number>(0);

  const [deletedDeviceIds, setDeletedDeviceIds] = useState<string[]>(() => safeParse('mobifix_deleted_ids', []));
  const isTransitioningRef = useRef<boolean>(false);
  const syncLockRef = useRef<boolean>(false);
  
  const [syncLockUntil, setSyncLockUntil] = useState<number>(() => safeParse('mobifix_lock_until', 0));
  const [remainingLockSeconds, setRemainingLockSeconds] = useState<number>(0);
  const [decryptionCountdown, setDecryptionCountdown] = useState(60);

  const [activationTimer, setActivationTimer] = useState<number | null>(null);
  const [activationType, setActivationType] = useState<'fresh' | 'restore'>('fresh');

  const [showReportsModal, setShowReportsModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [categoryKeywordInputs, setCategoryKeywordInputs] = useState<Record<number, string>>({});
  const [reportRange, setReportRange] = useState<'week' | 'month' | 'all' | 'custom'>('week');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [selectedReportCategory, setSelectedReportCategory] = useState<string | null>(null);

  const [showCloudSettingsModal, setShowCloudSettingsModal] = useState(false);
  const [isRestoreSelectionMode, setIsRestoreSelectionMode] = useState(false);
  const [showCloudVerificationModal, setShowCloudVerificationModal] = useState(false);
  const [showDesignerModal, setShowDesignerModal] = useState(false);
  const [cloudVerificationInput, setCloudVerificationInput] = useState('');
  const [newCloudCodeInput, setNewCloudCodeInput] = useState('');
  const [isChangingCloudCode, setIsChangingCloudCode] = useState(false);

  const [showBackupModal, setShowBackupModal] = useState(false);
  const [isReadingBackup, setIsReadingBackup] = useState(false);
  const [showRestoreVerificationModal, setShowRestoreVerificationModal] = useState(false);
  const [pendingRestoreData, setPendingRestoreData] = useState<any>(null);

  const [showCardTransferModal, setShowCardTransferModal] = useState(false);
  const [showCustomerPortalModal, setShowCustomerPortalModal] = useState(false);
  const [showWithdrawConfirmModal, setShowWithdrawConfirmModal] = useState(false);
  const [showExpenseDeleteConfirm, setShowExpenseDeleteConfirm] = useState<{show: boolean, id: string | null}>({show: false, id: null});
  const [showClearRefundLogConfirm, setShowClearRefundLogConfirm] = useState(false);
  const [showAttendanceAdminConfirm, setShowAttendanceAdminConfirm] = useState<{show: boolean, employee: Employee | null}>({show: false, employee: null});
  const [showEmployeeDeleteConfirm, setShowEmployeeDeleteConfirm] = useState<{show: boolean, id: string | null}>({show: false, id: null});
  const [showPrinterInstructions, setShowPrinterInstructions] = useState(false);
  const [cardTransferAmount, setCardTransferAmount] = useState('');
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutUntil, setLockoutUntil] = useState<number | null>(null);
  const [lockoutCountdown, setLockoutCountdown] = useState(0);
  const logoInputRef = useRef<HTMLInputElement>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const restoreInputRef = useRef<HTMLInputElement>(null);
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseNote, setExpenseNote] = useState('');
  const [currentTime, setCurrentTime] = useState(new Date());

  const [deleteConfirmation, setDeleteConfirmation] = useState<{show: boolean, id: string | null}>({show: false, id: null});
  const [selectedBackupFile, setSelectedBackupFile] = useState<File | null>(null);

  const [cloudVersions, setCloudVersions] = useState<any[]>([]);
  const [isLoadingVersions, setIsLoadingVersions] = useState(false);
  const [isRestoringSlot, setIsRestoringSlot] = useState<string | null>(null);
  const [restoreConfirmData, setRestoreConfirmData] = useState<{show: boolean, slot: string, timestamp?: number} | null>(null);

  const [showActivationRequestModal, setShowActivationRequestModal] = useState(false);
  const [showRestoreOverlay, setShowRestoreOverlay] = useState(false);
  const [restoreOverlayCountdown, setRestoreOverlayCountdown] = useState(20);

  const [isCustomerPortalSaved, setIsCustomerPortalSaved] = useState(false);
  const [generatedPortalUrl, setGeneratedPortalUrl] = useState('');

  const [showShopRevenueModal, setShowShopRevenueModal] = useState(false);
  const [selectedShopForDevices, setSelectedShopForDevices] = useState<string | null>(null);
  const [showEmployeeReportModal, setShowEmployeeReportModal] = useState(false);
  const [showSettlementModal, setShowSettlementModal] = useState(false);
  const [settlementEmployeeId, setSettlementEmployeeId] = useState<string>('');
  const [selectedStatGroup, setSelectedStatGroup] = useState<{ employeeName: string, type: 'received' | 'delivered' } | null>(null);

  const [showExpensePinModal, setShowExpensePinModal] = useState(false);
  const [expensePinInput, setExpensePinInput] = useState('');
  const [pendingExpenseData, setPendingExpenseData] = useState<{ amt: number, note: string, empId: string } | null>(null);

  const [isReady, setIsReady] = useState(true);

  const [showForceReload, setShowForceReload] = useState(false);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        const now = Date.now();
        setCurrentTime(new Date());
        setIsOnline(navigator.onLine);
        
        // Safety: If app was stuck in pulling/pushing state, reset it
        // This is the "internal reload" equivalent
        setIsPulling(false);
        setIsPushing(false);
        setIsLoadingVersions(false);

        // If monitoring is active or we have pending changes, trigger sync immediately
        if (navigator.onLine && user) {
          if (isMonitoringMode) {
            pullAndMergeFromCloud(false).catch(() => {});
          }
          if (lastLocalChangeTs > lastSyncTimestampRef.current) {
            pushToCloud(false).catch(() => {});
          }
        }
      }
    };
    
    const handleGlobalError = (e: ErrorEvent) => {
      if (e.message?.includes('ResizeObserver') || e.message?.includes('Script error') || e.message?.includes('بياناتك المشفرة محمية')) return;
      console.warn('Global Warning caught:', e.message);
    };

    window.addEventListener('error', handleGlobalError);
    window.addEventListener('unhandledrejection', (e) => {
      if (
        e.reason?.message?.includes('fetch') ||
        e.reason?.message?.includes('Network') ||
        e.reason?.message?.includes('بياناتك المشفرة محمية') ||
        e.reason?.name === 'AbortError'
      ) {
        e.preventDefault();
        return;
      }
      console.warn('Promise Rejection:', e.reason);
    });
    const handleFocus = () => {
      setIsOnline(navigator.onLine);
    };
    const handleOnline = () => {
      setIsOnline(true);
    };
    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('focus', handleFocus);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    // System is ready immediately
    setIsReady(true);
    const forceTimer = setTimeout(() => setShowForceReload(true), 15000); // 15s timeout for emergency reload
    
    // Heartbeat to keep the JS engine and platform aware of the app state
    const heartbeat = setInterval(() => {
      const now = Date.now();
      localStorage.setItem('mobifix_keep_alive', now.toString());
      
      // Ping cloud every 6 hours to prevent hibernation
      const sixHours = 6 * 60 * 60 * 1000;
      const lastPing = Number(localStorage.getItem('mobifix_last_ping_ts') || '0');
      
      if (now - lastPing > sixHours && isOnline && user && settings.cloudUrl && settings.cloudApiKey) {
          keepCloudAlive();
      }

      if (isOnline && user && lastLocalChangeTs > lastSyncTimestampRef.current && !isPushing && !showDeviceModal) {
          if (now - lastLocalChangeTs > 30000) {
              pushToCloud(false).catch(() => {});
          }
      }

      if (document.visibilityState === 'visible') {
        setCurrentTime(new Date());
      }
    }, 20000); // 20s heartbeat
    
    return () => {
      window.removeEventListener('error', handleGlobalError);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      clearTimeout(forceTimer);
      clearInterval(heartbeat);
    };
  }, [isOnline, user, lastLocalChangeTs, isPushing, showDeviceModal, settings, keepCloudAlive]);

  useEffect(() => {
    if (user) {
      localStorage.setItem('mobifix_session_user', JSON.stringify(user));
      localStorage.setItem('mobifix_view', view);
    } else {
      localStorage.removeItem('mobifix_session_user');
      if (view !== 'login') setView('login');
    }
  }, [user, view]);

  useEffect(() => {
    setShowSecuritySettings(false);
  }, [view]);

  useEffect(() => {
    let timer: any;
    if (lockoutUntil) {
      timer = setInterval(() => {
        const remaining = Math.ceil((lockoutUntil - Date.now()) / 1000);
        if (remaining <= 0) {
          setLockoutUntil(null);
          setLockoutCountdown(0);
          clearInterval(timer);
        } else {
          setLockoutCountdown(remaining);
        }
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [lockoutUntil]);
  const [undoRestoreData, setUndoRestoreData] = useState<any>(null);
  const [undoTimer, setUndoTimer] = useState<number | null>(null);

  useEffect(() => {
    if (!generatedPortalUrl && settings.cloudUrl && settings.cloudApiKey && settings.cloudSyncId) {
      setGeneratedPortalUrl(generateTrackingUrl());
    }
  }, [settings.cloudUrl, settings.cloudApiKey, settings.cloudSyncId, generatedPortalUrl]);

  // --- Monitoring Mode State ---
  const [isMonitoringMode, setIsMonitoringMode] = useState(() => localStorage.getItem('mobifix_monitoring_mode') === 'true');
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [bookingData, setBookingData] = useState({ customerName: '', phoneNumber: '', deviceModel: '', issueDescription: '' });
  const [bookingTicketId, setBookingTicketId] = useState<string | null>(null);
  const [isBookingSubmitting, setIsBookingSubmitting] = useState(false);
  const [localSnapshot, setLocalSnapshot] = useState<{
    devices: Device[];
    employees: Employee[];
    attendance: AttendanceRecord[];
    expenses: Expense[];
    settings: AppSettings;
  } | null>(null);


  
  const [showRecoveryModal, setShowRecoveryModal] = useState(false);
  const [showSecuritySettings, setShowSecuritySettings] = useState(() => localStorage.getItem('mobifix_show_security') === 'true');
  const [showCustomerPortalSettings, setShowCustomerPortalSettings] = useState(false);
  const [showIOSModal, setShowIOSModal] = useState(false);
  const [showLicenseSettingsModal, setShowLicenseSettingsModal] = useState(false);
  const [currentLicense, setCurrentLicense] = useState<LicenseState | null>(() => getStoredLicense());

  // التحقق دورياً وعند بدء التشغيل من حالة الترخيص والاتصال بملف activations.json في GitHub
  useEffect(() => {
    const lic = getStoredLicense();
    if (lic) {
      verifyRemoteLicenseStatus(lic).then((updated) => {
        setCurrentLicense({ ...updated });
      });
    }
  }, []);

  // التعرف بدقة على ما إذا كان المتصفح يعمل من نظام آبل (iOS / iPhone / iPad / iPod)
  const isIOSDevice = useMemo(() => {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
    const ua = navigator.userAgent || navigator.vendor || (window as any).opera || '';
    // فحص هواتف آيفون وآيباد وكذلك أجهزة iPadOS الحديثة التي تظهر كـ MacIntel مع دعم اللمس متعدد النقاط
    const isIOS = /iPhone|iPod|iPad/i.test(ua);
    const isIPadOS = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
    return isIOS || isIPadOS;
  }, []);

  // التحقق مما إذا كانت المنظومة تعمل كتطبيق مثبت مستقل (Standalone / WebClip PWA)
  const isStandaloneApp = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const isSafariStandalone = (window.navigator as any).standalone === true;
    const isMediaStandalone = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;
    return Boolean(isSafariStandalone || isMediaStandalone);
  }, []);

  // التحقق من أن المستخدم يعمل من تطبيق آيفون مثبت (WebClip أو PWA Standalone)
  const isInstalledIOS = Boolean(isIOSDevice && isStandaloneApp);

  // دالة شاملة لتنزيل وحفظ الملفات (صور الفواتير، النسخ الاحتياطية، ملفات CSV)
  // متوافقة تماماً مع أجهزة آيفون لحفظ الصور بالمعرض والملفات بمجلد التنزيلات
  const exportOrShareFile = async (
    blob: Blob,
    fileName: string,
    mimeType: string,
    title: string = fileName
  ): Promise<boolean> => {
    try {
      if (isIOSDevice && typeof File !== 'undefined' && navigator.canShare) {
        const file = new File([blob], fileName, { type: mimeType });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: title
          });
          return true;
        }
      }
    } catch (err: any) {
      if (err.name === 'AbortError') return true;
      console.warn('Native share fallback:', err);
    }

    try {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        try {
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
        } catch {}
      }, 500);
      return true;
    } catch (e) {
      console.error('File download failed:', e);
      return false;
    }
  };

  // استيقاظ وتنشيط التطبيق فوراً عند العودة من واتساب أو المكالمات في الآيفون لمنع الشاشة البيضاء
  useEffect(() => {
    const wakeUpApp = () => {
      requestAnimationFrame(() => {
        document.body.style.display = 'none';
        document.body.offsetHeight;
        document.body.style.display = '';
        window.dispatchEvent(new Event('resize'));
      });
    };

    window.addEventListener('pageshow', wakeUpApp);
    window.addEventListener('focus', wakeUpApp);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        wakeUpApp();
      }
    });

    return () => {
      window.removeEventListener('pageshow', wakeUpApp);
      window.removeEventListener('focus', wakeUpApp);
    };
  }, []);

  const [showWarrantyRejectConfirm, setShowWarrantyRejectConfirm] = useState<{show: boolean, device: Device | null}>({show: false, device: null});
  const [recoveryStep, setRecoveryStep] = useState<'input' | 'success'>('input');

  // إنشاء وتنزيل ملف تثبيت الآيفون المباشر (Apple WebClip MobileConfig) مع الأيقونة المدمجة والاسم الرسمي
  const handleDownloadIOSConfig = async () => {
    try {
      const appTitle = 'Mobifix PRO';
      // استخدام الرابط الحالي للمنظومة ليعمل تلقائياً سواء كان على الرابط المحلي أو على GitHub
      const appUrl = window.location.href.split('#')[0].split('?')[0];
      const appHost = window.location.hostname || 'mobifix.app';
      const cleanHost = appHost.replace(/[^a-zA-Z0-9.-]/g, '');
      const uniquePayloadUUID = 'C01B4B5B-6CB5-4B89-B3BC-' + Date.now().toString(16).toUpperCase();
      const uniqueProfileUUID = 'D01B4B5B-6CB5-4B89-B3BC-' + (Date.now() + 1).toString(16).toUpperCase();
      
      const officialIconUrl = `./icon-512.png?t=${Date.now()}`;
      const iconUrl = settings.logoUrl && settings.logoUrl.startsWith('http')
        ? settings.logoUrl
        : officialIconUrl;

      // جلب صورة الأيقونة وتحويلها لـ Base64 مدمج داخل ملف تكوين آبل لضمان ظهورها وعدم بقائها بيضاء
      let iconBase64Data = '';
      try {
        const iconRes = await fetch(iconUrl);
        if (iconRes.ok) {
          const blob = await iconRes.blob();
          iconBase64Data = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => {
              const resStr = (reader.result as string) || '';
              resolve(resStr.split(',')[1] || '');
            };
            reader.onerror = () => resolve('');
            reader.readAsDataURL(blob);
          });
        }
      } catch (err) {
        console.warn('Could not read icon for WebClip profile:', err);
      }

      const iconXmlChunk = iconBase64Data ? `
            <key>Icon</key>
            <data>${iconBase64Data}</data>` : '';

      const configXml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>PayloadContent</key>
    <array>
        <dict>
            <key>FullScreen</key>
            <true/>
            <key>IgnoreManifestScope</key>
            <true/>
            <key>IsRemovable</key>
            <true/>
            <key>Label</key>
            <string>Mobifix PRO</string>${iconXmlChunk}
            <key>PayloadDescription</key>
            <string>تطبيق منظومة الصيانة الرسمي Mobifix PRO - تثبيت آمن وملء الشاشة</string>
            <key>PayloadDisplayName</key>
            <string>Mobifix PRO</string>
            <key>PayloadIdentifier</key>
            <string>com.${cleanHost}.webclip.${uniquePayloadUUID}</string>
            <key>PayloadType</key>
            <string>com.apple.webClip.managed</string>
            <key>PayloadUUID</key>
            <string>${uniquePayloadUUID}</string>
            <key>PayloadVersion</key>
            <integer>1</integer>
            <key>Precomposed</key>
            <true/>
            <key>URL</key>
            <string>${appUrl}</string>
        </dict>
    </array>
    <key>PayloadDescription</key>
    <string>تثبيت تطبيق Mobifix PRO على الشاشة الرئيسية للايفون بدون متصفح</string>
    <key>PayloadDisplayName</key>
    <string>Mobifix PRO</string>
    <key>PayloadIdentifier</key>
    <string>com.${cleanHost}.profile.${uniqueProfileUUID}</string>
    <key>PayloadOrganization</key>
    <string>Mobifix PRO</string>
    <key>PayloadRemovalDisallowed</key>
    <false/>
    <key>PayloadType</key>
    <string>Configuration</string>
    <key>PayloadUUID</key>
    <string>${uniqueProfileUUID}</string>
    <key>PayloadVersion</key>
    <integer>1</integer>
</dict>
</plist>`;

      const blob = new Blob([configXml], { type: 'application/x-apple-aspen-config;charset=utf-8' });
      const downloadUrl = URL.createObjectURL(blob);
      const downloadLink = document.createElement('a');
      downloadLink.href = downloadUrl;
      downloadLink.download = `Mobifix_PRO.mobileconfig`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
      URL.revokeObjectURL(downloadUrl);
      showToast('تم تنزيل ملف تطبيق Mobifix PRO بنجاح', 'success', 6000);
    } catch (e: any) {
      console.error('Error generating iOS config:', e);
      showToast('تعذر تنزيل الملف، يمكنك الإضافة للشاشة الرئيسية من سفاري مباشرة', 'error');
    }
  };
  const [recoveryInputs, setRecoveryInputs] = useState({
    phone: '',
    name: '',
    school: '',
    birthPlace: ''
  });

  const handleRecoverPassword = () => {
    const { phone, name, school, birthPlace } = recoveryInputs;
    
    if (!phone || !name || !school || !birthPlace) {
      showToast('الرجاء الإجابة على جميع الأسئلة', 'error');
      return;
    }
    
    const isPhoneMatch = settings.recoveryPhone && phone === settings.recoveryPhone;
    const isNameMatch = settings.recoveryName && name.trim().toLowerCase() === settings.recoveryName.trim().toLowerCase();
    const isSchoolMatch = settings.recoverySchool && school.trim().toLowerCase() === settings.recoverySchool.trim().toLowerCase();
    const isBirthPlaceMatch = settings.recoveryBirthPlace && birthPlace.trim().toLowerCase() === settings.recoveryBirthPlace.trim().toLowerCase();

    if (isPhoneMatch && isNameMatch && isSchoolMatch && isBirthPlaceMatch) {
      setRecoveryStep('success');
    } else {
      showToast('إحدى الإجابات غير صحيحة، يرجى التأكد والمحاولة مرة أخرى', 'error');
    }
  };

  useEffect(() => {
    localStorage.setItem('mobifix_show_security', showSecuritySettings.toString());
  }, [showSecuritySettings]);

  useEffect(() => {
    localStorage.setItem('mobifix_view', view);
  }, [view]);

  useEffect(() => {
    const updateTimer = () => {
      const now = Date.now();
      if (syncLockUntil > now) {
        const diff = Math.ceil((syncLockUntil - now) / 1000);
        setRemainingLockSeconds(diff);
      } else {
        setRemainingLockSeconds(0);
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [syncLockUntil]);

  useEffect(() => {
    if (activationTimer === null) return;

    if (activationTimer > 0) {
      if (activationTimer === 175 && activationTimer > 60) {
        const triggerBackgroundSync = async () => {
          if (activationType === 'fresh') {
            const success = await pushToCloud(true, true);
            if (success) {
              setActivationTimer(0); // Jump to end of timer on success
              showToast('تستطيع الآن مراقبة مركزك من أي مكان!', 'success', 10000);
              setView('dashboard');
              setShowCloudSettingsModal(false);
            }
          } else {
            const success = await pullAndMergeFromCloud(true);
            if (success) {
              showToast('بياناتك المشفرة محمية', 'success', 10000);
              setActivationTimer(0);
            }
          }
        };
        triggerBackgroundSync();
      }

      const t = setTimeout(() => setActivationTimer(activationTimer - 1), 1000);
      return () => clearTimeout(t);
    } else {
      setActivationTimer(null);
      if (activationType === 'restore') {
        if (settings.cloudUrl && settings.cloudApiKey) {
          setShowCloudSettingsModal(true);
          setIsRestoreSelectionMode(true);
          fetchCloudVersions();
        } else {
          setShowCloudSettingsModal(false); 
        }
      }
    }
  }, [activationTimer, activationType, settings.cloudUrl, settings.cloudApiKey]);

  useEffect(() => {
    if (!showRestoreOverlay) return;
    if (restoreOverlayCountdown > 0) {
      const timer = setTimeout(() => setRestoreOverlayCountdown(restoreOverlayCountdown - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      setShowRestoreOverlay(false);
      showToast('تم استعادة بياناتك بنجاح المنظومة جاهزة', 'success', 8000);
      setShowCloudSettingsModal(false);
      setIsRestoreSelectionMode(false);
    }
  }, [showRestoreOverlay, restoreOverlayCountdown]);



  useEffect(() => {
    if (!showBackupModal) {
      setSelectedBackupFile(null);
      setPendingRestoreData(null);
      setIsReadingBackup(false);
    }
  }, [showBackupModal]);

  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [attachedImage, setAttachedImage] = useState<string | null>(null);

  const [showPrintModal, setShowPrintModal] = useState(false);
  const [selectedPrintDevice, setSelectedPrintDevice] = useState<Device | null>(null);
  const [selectedPrintDevicesGroup, setSelectedPrintDevicesGroup] = useState<Device[] | null>(null);
  const [isCopyingImage, setIsCopyingImage] = useState(false);

  const [attendanceFilterStart, setAttendanceFilterStart] = useState<string>('');
  const [attendanceFilterEnd, setAttendanceFilterEnd] = useState<string>('');
  const [selectedAttendanceEmployeeId, setSelectedAttendanceEmployeeId] = useState<string>('');
  const [performanceFilterStart, setPerformanceFilterStart] = useState<string>('');
  const [performanceFilterEnd, setPerformanceFilterEnd] = useState<string>('');
  const [expenseFilterStart, setExpenseFilterStart] = useState<string>('');
  const [expenseFilterEnd, setExpenseFilterEnd] = useState<string>('');
  const [expenseFilterEmployeeId, setExpenseFilterEmployeeId] = useState<string>('');
  const [expenseSearchQuery, setExpenseSearchQuery] = useState<string>('');
  const [expenseEmployeeId, setExpenseEmployeeId] = useState<string>('');
  const [empPasswordForms, setEmpPasswordForms] = useState<Record<string, { oldPin: string; newPin: string }>>({});
  const [returnAuthEmpId, setReturnAuthEmpId] = useState<string>('');
  const [returnAuthPin, setReturnAuthPin] = useState<string>('');
  const [returnAuthReason, setReturnAuthReason] = useState<string>('');

  const filteredExpenses = useMemo(() => {
    let result = expenses;
    if (expenseFilterStart || expenseFilterEnd) {
      const start = expenseFilterStart ? new Date(expenseFilterStart).getTime() : 0;
      const end = expenseFilterEnd ? new Date(expenseFilterEnd).setHours(23, 59, 59, 999) : Infinity;
      result = result.filter(e => e.date >= start && e.date <= end);
    }
    if (expenseFilterEmployeeId === 'ADMIN_ONLY') {
      result = result.filter(e => {
        if (e.isEmployeeExpense) return false;
        if (!e.relatedEmployeeId || e.relatedEmployeeId === '') return true;
        const relatedEmp = employees.find(emp => emp.id === e.relatedEmployeeId);
        return relatedEmp?.role === UserRole.ADMIN;
      });
    } else if (expenseFilterEmployeeId) {
      result = result.filter(e => e.relatedEmployeeId === expenseFilterEmployeeId);
    }
    if (expenseSearchQuery.trim()) {
      const q = expenseSearchQuery.trim().toLowerCase();
      result = result.filter(e =>
        (e.note && e.note.toLowerCase().includes(q)) ||
        (e.type && e.type.toLowerCase().includes(q)) ||
        (e.recordedBy && e.recordedBy.toLowerCase().includes(q)) ||
        String(e.amount || '').includes(q)
      );
    }
    return result.slice().sort((a, b) => (b.date || 0) - (a.date || 0));
  }, [expenses, expenseFilterStart, expenseFilterEnd, expenseFilterEmployeeId, expenseSearchQuery, employees]);

  const shopRevenueStats = useMemo(() => {
    const shopDevices = devices.filter(d => {
      if (d.status !== DeviceStatus.DELIVERED && !d.isWarrantyReturn) return false;
      const hasShop = Boolean((d.shopName && d.shopName.trim()) || d.paymentMethod === PaymentMethod.SHOP);
      if (!hasShop) return false;

      // إذا كان الجهاز مسلماً بالدين، يتم تسجيله فقط عندما يتم تحصيل المبلغ بالكامل
      if (d.paymentMethod === PaymentMethod.DEBT) {
        const remaining = typeof d.debtRemainingAmount === 'number'
          ? d.debtRemainingAmount
          : Math.max(0, (Number(d.price) || 0) - (Number(d.debtPaidAmount) || 0));
        return remaining <= 0;
      }
      return true;
    });
    const total = shopDevices.reduce((sum, d) => sum + (Number(d.price) || 0), 0);
    const shops: Record<string, { count: number, amount: number, devices: Device[] }> = {};
    shopDevices.forEach(d => {
      const shopName = (d.shopName && d.shopName.trim()) ? d.shopName.trim() : (d.customerName || 'محل غير محدد');
      if (shopName) {
        if (!shops[shopName]) shops[shopName] = { count: 0, amount: 0, devices: [] };
        shops[shopName].count += 1;
        shops[shopName].amount += (Number(d.price) || 0);
        shops[shopName].devices.push(d);
      }
    });
    Object.values(shops).forEach(shopEntry => {
      shopEntry.devices.sort((a, b) => (b.deliveredDate || b.updatedDate || b.receivedDate || 0) - (a.deliveredDate || a.updatedDate || a.receivedDate || 0));
    });
    return { total, shops, totalCount: shopDevices.length };
  }, [devices]);

  const handleFullBackup = () => {
    const backupData = {
      devices,
      employees,
      attendance,
      expenses,
      settings,
      deletedDeviceIds,
      lastLocalChangeTs,
      lastSyncTimestamp: lastSyncTimestampRef.current,
      version: '2.0-full',
      backupTimestamp: Date.now()
    };
    
    const downloadFile = async (data: any, filename: string) => {
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      await exportOrShareFile(blob, filename, 'application/json', 'نسخة احتياطية للمنظومة');
    };

    // Download Full Backup (Now includes Cloud Monitoring data)
    const now = new Date();
    const dateStr = now.toLocaleDateString('en-GB').replace(/\//g, '-');
    const timeStr = now.toLocaleTimeString('en-US', { 
      hour12: true, 
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit' 
    }).replace(/:/g, '-');
    const formattedFilename = `${settings.centerName} - ${dateStr} - ${timeStr}`;

    downloadFile(backupData, `${formattedFilename}.json`);
    showToast('تم حفظ النسخة الاحتياطية الشاملة بنجاح', 'success');
  };

  const handleUndoRestore = () => {
    if (undoRestoreData) {
      setDevices(undoRestoreData.devices);
      setEmployees(undoRestoreData.employees);
      setAttendance(undoRestoreData.attendance);
      setExpenses(undoRestoreData.expenses);
      setSettings(undoRestoreData.settings);
      setDeletedDeviceIds(undoRestoreData.deletedDeviceIds);
      lastSyncTimestampRef.current = undoRestoreData.lastSyncTimestamp;
      setLastSyncTime(undoRestoreData.lastSyncTimestamp);
      
      setUndoRestoreData(null);
      setUndoTimer(null);
      setView('settings');
      showToast('تم التراجع عن استعادة البيانات', 'info');
    }
  };

  useEffect(() => {
    if (undoTimer === null) return;
    if (undoTimer > 0) {
      const t = setTimeout(() => setUndoTimer(undoTimer - 1), 1000);
      return () => clearTimeout(t);
    } else {
      setUndoRestoreData(null);
      setUndoTimer(null);
    }
  }, [undoTimer]);

  const isSystemActive = useMemo(() => {
    if (user?.role === UserRole.ADMIN) return true;
    return attendance.some(a => {
        if (!a.checkIn || a.checkOut) return false;
        const emp = employees.find(e => e.id === a.employeeId);
        return emp?.role !== UserRole.ADMIN;
    });
  }, [attendance, user, employees]);

  const activeEmployees = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    const activeIds = new Set(
      attendance
        .filter(a => a.checkIn && !a.checkOut && a.date === today)
        .map(a => a.employeeId)
    );
    const active = employees.filter(e => activeIds.has(e.id));
    return active.length > 0 ? active : employees;
  }, [employees, attendance]);

  useEffect(() => {
    const handleFullscreenChange = () => {};
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const enforceFullscreen = () => {
    if (isFSBlocked || showBackupModal || showPrinterSettingsModal || showPrintModal || showPrinterInstructions) return;
    const elem = document.documentElement;
    if (!document.fullscreenEnabled) {
      setIsFSBlocked(true);
      return;
    }
    if (!document.fullscreenElement) {
        if (elem.requestFullscreen) {
            elem.requestFullscreen().catch(err => {
                const msg = (err?.message || '').toLowerCase();
                if (msg.includes("permission") || msg.includes("not allowed") || err?.name === "NotAllowedError" || err?.name === "SecurityError") {
                   setIsFSBlocked(true);
                }
            });
        }
    }
  };

  useEffect(() => {
    const handleGlobalInteraction = (e: Event) => {
      if (isFSBlocked || showBackupModal || showPrinterSettingsModal || showPrintModal || showPrinterInstructions) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'LABEL' || target.closest('label') || target.closest('[data-no-fullscreen="true"]'))) {
        return;
      }
      if (!document.fullscreenElement && document.fullscreenEnabled && user) {
        enforceFullscreen();
      }
    };
    window.addEventListener('click', handleGlobalInteraction);
    return () => {
      window.removeEventListener('click', handleGlobalInteraction);
    };
  }, [isFSBlocked, user, showBackupModal, showPrinterSettingsModal, showPrintModal, showPrinterInstructions]);

  const handleLoginSuccess = async (employee: Employee) => {
    enforceFullscreen();
    setUser(employee);
    setView('dashboard');
  };

  const handleAdminPinDigit = (digit: string) => {
    if (pinInput.length < 4) {
      setPinInput(pinInput + digit);
    }
  };

  const handleAdminLogin = () => {
    if (lockoutUntil && Date.now() < lockoutUntil) {
      showToast(`الرجاء المحاولة بعد ${lockoutCountdown} ثانية`, 'error');
      return;
    }

    const admin = employees.find(e => e.role === UserRole.ADMIN && e.password === pinInput);
    if (admin) {
      handleLoginSuccess(admin);
      setFailedAttempts(0);
      setLockoutUntil(null);
    } else {
      const newFailedAttempts = failedAttempts + 1;
      setFailedAttempts(newFailedAttempts);
      setLoginError(true);
      
      if (newFailedAttempts >= 7) {
        setShowRecoveryModal(true);
        setRecoveryStep('input');
        setFailedAttempts(0);
        showToast('تم تحويلك لصفحة استرداد الرقم السري', 'info');
      } else if (newFailedAttempts === 6) {
        setLockoutUntil(Date.now() + 5 * 60 * 1000); // 5 minutes
        showToast('الرمز خطأ! الرجاء المحاولة بعد 5 دقائق', 'error');
      } else if (newFailedAttempts === 5) {
        setLockoutUntil(Date.now() + 30 * 1000); // 30 seconds
        showToast('الرمز خطأ! الرجاء المحاولة بعد 30 ثانية', 'error');
      } else {
        showToast(`الرمز السري غير صحيح (محاولة ${newFailedAttempts} من 5)`, 'error');
      }

      setTimeout(() => {
        setPinInput('');
        setLoginError(false);
      }, 500);
    }
  };

  const fetchCloudVersions = async () => {
    if (!navigator.onLine || !settings.cloudUrl || !settings.cloudApiKey) return;
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000);

    try {
      setIsLoadingVersions(true);
      setDecryptionCountdown(60);
      
      const intervalId = setInterval(() => {
        setDecryptionCountdown(c => (c > 0 ? c - 1 : 0));
      }, 1000);
      
      await new Promise(resolve => setTimeout(resolve, 2000));
      clearInterval(intervalId);
      
      const slots = ['v1', 'v2', 'v3', 'v4', 'v5'];
      const results = [];
      const baseUrl = settings.cloudUrl.endsWith('/') ? settings.cloudUrl.slice(0, -1) : settings.cloudUrl;
      
      for (const v of slots) {
        const centerName = `${settings.cloudSyncId}_${v}`;
        const res = await fetch(`${baseUrl}/rest/v1/sync_data?center_name=eq.${encodeURIComponent(centerName)}&select=*`, {
          headers: { 'apikey': settings.cloudApiKey, 'Authorization': `Bearer ${settings.cloudApiKey}` },
          signal: controller.signal
        }).catch(() => null);
        if (res && res.ok) {
          const contentType = res.headers.get("content-type");
          if (contentType && contentType.includes("application/json")) {
            try {
              const data = await res.json();
              if (data && data.length > 0) results.push({ slot: v, ...data[0] });
              else results.push({ slot: v, empty: true });
            } catch(e) {
              console.warn("fetchCloudVersions json warning:", e);
              results.push({ slot: v, empty: true, error: true });
            }
          } else {
            results.push({ slot: v, empty: true, error: true });
          }
        } else if (res === null) {
          results.push({ slot: v, empty: true, error: true });
        }
      }
      setCloudVersions(results);
    } catch (err: any) { 
      console.warn(err);
    }
    finally { 
      clearTimeout(timeoutId);
      setIsLoadingVersions(false); 
    }
  };

  // دالة مخصصة لرفع شعار المركز في سجل سحابي دائم ومستقل (logo_<cloudSyncId>) مرة واحدة فقط عند تحديد الشعار أو تغييره
  const uploadLogoToCloud = useCallback(async (logoDataUrl?: string, customSettings?: AppSettings): Promise<boolean> => {
    const activeSettings = customSettings || settings;
    const logoToUpload = logoDataUrl || activeSettings.logoUrl;
    if (!navigator.onLine || !logoToUpload || !activeSettings.cloudUrl || !activeSettings.cloudApiKey || !activeSettings.cloudSyncId) {
      return false;
    }
    const targetUrl = activeSettings.cloudUrl.endsWith('/') ? activeSettings.cloudUrl.slice(0, -1) : activeSettings.cloudUrl;
    const logoSlotName = `logo_${activeSettings.cloudSyncId}`;
    try {
      const payload = {
        center_name: logoSlotName,
        devices: [],
        employees: [],
        attendance: [],
        expenses: [],
        settings: {
          logoUrl: logoToUpload,
          centerName: activeSettings.centerName
        },
        last_updated: Date.now(),
        metadata: { device_count: 0, employee_count: 0 }
      };
      const res = await fetch(`${targetUrl}/rest/v1/sync_data?on_conflict=center_name`, {
        method: 'POST',
        headers: {
          'apikey': activeSettings.cloudApiKey,
          'Authorization': `Bearer ${activeSettings.cloudApiKey}`,
          'Content-Type': 'application/json',
          'Prefer': 'resolution=merge-duplicates'
        },
        body: JSON.stringify([payload])
      });
      if (res.ok) {
        const sig = `${activeSettings.cloudSyncId}:${logoToUpload.length}:${logoToUpload.slice(-32)}`;
        localStorage.setItem('mobifix_cloud_logo_sig', sig);
        return true;
      }
      return false;
    } catch (e) {
      console.warn('Failed to upload permanent logo to cloud:', e);
      return false;
    }
  }, [settings]);

  const pushToCloud = useCallback(async (manual = false, isActivation = false): Promise<boolean> => {
    if (!navigator.onLine || isPushing || showDeviceModal || isTransitioningRef.current) return false;
    if (Date.now() < syncLockUntil && !isActivation) {
      if (manual) showToast('بياناتك المشفرة محمية', 'warning');
      return false;
    }
    if (!manual && lastLocalChangeTs <= lastSyncTimestampRef.current) return false;

    const targetUrl = settings.cloudUrl.endsWith('/') ? settings.cloudUrl.slice(0, -1) : settings.cloudUrl;
    const targetKey = settings.cloudApiKey;
    if (!targetUrl || !targetKey) {
      return false;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000); // 20s timeout for push

    try {
      setIsPushing(true);

      // إذا كان هناك شعار محدد لم يتم رفعه بعد إلى خانته الدائمة المستقلة في السحابة، يتم رفعه مرة واحدة فقط
      if (settings.logoUrl && settings.cloudSyncId) {
        const currentLogoSig = `${settings.cloudSyncId}:${settings.logoUrl.length}:${settings.logoUrl.slice(-32)}`;
        const syncedLogoSig = localStorage.getItem('mobifix_cloud_logo_sig');
        if (syncedLogoSig !== currentLogoSig) {
          uploadLogoToCloud(settings.logoUrl, settings).catch(() => {});
        }
      }

      const slots = ['v1', 'v2', 'v3', 'v4', 'v5'];
      let targetSlot = 'v1';
      let newestCloudSlotName = '';
      let newestCloudTs = 0;
      const metaRes = await fetch(`${targetUrl}/rest/v1/sync_data?center_name=like.${encodeURIComponent(settings.cloudSyncId)}_*&select=center_name,last_updated`, {
        headers: { 'apikey': targetKey, 'Authorization': `Bearer ${targetKey}` },
        signal: controller.signal
      }).catch(() => null);
      
      if (metaRes && metaRes.ok) {
        const contentType = metaRes.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
          try {
            const existingRaw = await metaRes.json();
            const existing = Array.isArray(existingRaw)
              ? existingRaw.filter((e: any) => slots.includes(String(e.center_name || '').split('_').pop() || ''))
              : [];
            if (existing.length > 0) {
              const sortedByNewest = [...existing].sort((a: any, b: any) => (b.last_updated || 0) - (a.last_updated || 0));
              newestCloudSlotName = sortedByNewest[0]?.center_name || '';
              newestCloudTs = sortedByNewest[0]?.last_updated || 0;
            }
            if (existing.length < 5) {
              const usedSlots = existing.map((e: any) => e.center_name.split('_').pop());
              const next = slots.find(s => !usedSlots.includes(s));
              if (next) targetSlot = next;
            } else {
              const oldest = [...existing].sort((a: any, b: any) => (a.last_updated || 0) - (b.last_updated || 0))[0];
              targetSlot = oldest.center_name.split('_').pop();
            }
          } catch(e) {
            console.warn("pushToCloud meta json warning:", e);
          }
        }
      }

      // حماية ذكية لحجوزات الأونلاين أثناء الرفع:
      // إذا قام زبون بعمل حجز أونلاين في السحابة قبل لحظات من رفع بيانات المحل، نسحبه فوراً وندمجه قبل الرفع لكي لا يضيع أبداً
      let mergedDevicesList = devices;
      if (newestCloudSlotName && newestCloudTs > lastSyncTimestampRef.current) {
        try {
          const latestSlotRes = await fetch(
            `${targetUrl}/rest/v1/sync_data?center_name=eq.${encodeURIComponent(newestCloudSlotName)}&select=devices`,
            {
              headers: { 'apikey': targetKey, 'Authorization': `Bearer ${targetKey}` },
              signal: controller.signal
            }
          ).catch(() => null);

          if (latestSlotRes && latestSlotRes.ok) {
            const latestSlotRows = await latestSlotRes.json();
            const latestCloudDevices = Array.isArray(latestSlotRows?.[0]?.devices) ? latestSlotRows[0].devices : [];
            const unseenOnlineBookings = latestCloudDevices.filter(
              (d: any) =>
                d &&
                d.status === DeviceStatus.ONLINE_BOOKING &&
                !deletedDeviceIds.includes(d.id) &&
                !devices.some(localD => localD.id === d.id)
            );

            if (unseenOnlineBookings.length > 0) {
              mergedDevicesList = [...unseenOnlineBookings, ...devices];
              isUpdatingFromCloudRef.current = true;
              setDevices(current => {
                const trulyNew = unseenOnlineBookings.filter(
                  (b: any) => !current.some(localD => localD.id === b.id) && !deletedDeviceIds.includes(b.id)
                );
                if (trulyNew.length > 0) {
                  setNewOnlineBookingsCount(prev => prev + trulyNew.length);
                  return [...trulyNew, ...current];
                }
                return current;
              });
              setTimeout(() => { isUpdatingFromCloudRef.current = false; }, 200);
            }
          }
        } catch (e) {
          console.warn("Smart online booking pre-push merge warning:", e);
        }
      }

      const snapshotTs = Math.max(lastLocalChangeTs, newestCloudTs > lastSyncTimestampRef.current ? newestCloudTs + 1 : lastLocalChangeTs);
      const finalCenterName = `${settings.cloudSyncId}_${targetSlot}`;

      const settingsNeedSync = lastSettingsChangeTs > lastSettingsSyncTs;
      // عدم رفع الشعار في كل مرة ترفع فيها البيانات لأن الشعار محفوظ بشكل دائم في خانته المستقلة (logo_<cloudSyncId>)
      const settingsToUpload = { ...settings, logoUrl: undefined };

      // تنظيف بيانات السجل الفارغة قبل الرفع للسحابة للاستفادة من مساحة السحابة وعدم رفع سجل المرتجعات عندما يكون فارغاً
      const cleanedDevicesForCloud = mergedDevicesList.map(d => {
        const copy: Record<string, any> = { ...d };
        if (!copy.refundedBy) {
          delete copy.refundedBy;
          delete copy.refundedDate;
          delete copy.refundReason;
          delete copy.refundedAmount;
          delete copy.droppedDebtAmount;
          delete copy.cardRefundPending;
        }
        if (!copy.warrantyReturnedBy) {
          delete copy.warrantyReturnedBy;
          delete copy.warrantyReturnReason;
        }
        if (!copy.internalNotes) delete copy.internalNotes;
        if (!copy.shopName) delete copy.shopName;
        if (!copy.serialNumber) delete copy.serialNumber;
        if (!copy.priceChangedBy) {
          delete copy.priceChangedBy;
          delete copy.previousPrice;
        }
        return copy;
      });

      const state = { 
        devices: cleanedDevicesForCloud, employees, attendance, expenses, settings: settingsToUpload, 
        last_updated: snapshotTs, 
        center_name: finalCenterName,
        metadata: { device_count: cleanedDevicesForCloud.length, employee_count: employees.length } 
      };

      const pushRes = await fetch(`${targetUrl}/rest/v1/sync_data?on_conflict=center_name`, {
        method: 'POST',
        headers: {
          'apikey': targetKey,
          'Authorization': `Bearer ${targetKey}`,
          'Content-Type': 'application/json',
          'Prefer': 'resolution=merge-duplicates'
        },
        body: JSON.stringify([state]),
        signal: controller.signal
      }).catch(() => null);

      if (!pushRes || !pushRes.ok) {
        if (manual) showToast('بياناتك المشفرة محمية', 'warning');
        return false;
      }

      if (pushRes) {
        if (settingsNeedSync) {
          const now = Date.now();
          setLastSettingsSyncTs(now);
          localStorage.setItem('mobifix_settings_sync_ts', JSON.stringify(now));
        }
        const hadChanges = lastLocalChangeTs > lastSyncTimestampRef.current;
        lastSyncTimestampRef.current = snapshotTs;
        setLastSyncTime(snapshotTs);
        localStorage.setItem('mobifix_last_sync_ts', JSON.stringify(snapshotTs));
        // Show success only if we actually had unsynced local changes
        if (hadChanges) {
          showToast('بياناتك المشفرة محمية بالكامل', 'success', 6000);
        }
      }

      if (manual && pushRes) {
        fetchCloudVersions(); 
      }
      return !!pushRes;
    } catch (err: any) {
      if (manual && err.name !== 'AbortError') {
        showToast(err.message || 'بياناتك المشفرة محمية', 'error');
      }
      return false;
    } finally {
      clearTimeout(timeoutId);
      setIsPushing(false);
    }
  }, [devices, employees, attendance, expenses, settings, isOnline, lastLocalChangeTs, isPushing, deletedDeviceIds]);

  const pullAndMergeFromCloud = useCallback(async (manual = false, specificSlot?: string, isMonitoringToggle = false): Promise<boolean> => {
    if (!navigator.onLine || isPulling || syncLockRef.current || showDeviceModal || isTransitioningRef.current) return false;
    if (!manual && !specificSlot && !isMonitoringMode && !isMonitoringToggle && (isPushing || lastLocalChangeTs > lastSyncTimestampRef.current)) {
      return false;
    }
    const targetUrl = settings.cloudUrl ? (settings.cloudUrl.endsWith('/') ? settings.cloudUrl.slice(0, -1) : settings.cloudUrl) : '';
    const targetKey = settings.cloudApiKey;
    if (!targetUrl || !targetKey) return false;
    if (!settings.cloudSyncId) {
      if (manual) showToast('يرجى إعداد معرف المزامنة أولاً في إعدادات النسخ الاحتياطي', 'warning');
      return false;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000); // 20s timeout for better responsiveness

    try {
      if (specificSlot) setIsRestoringSlot(specificSlot);
      else setIsPulling(true);

      let queryUrl = `${targetUrl}/rest/v1/sync_data?center_name=like.${encodeURIComponent(settings.cloudSyncId)}_*&order=last_updated.desc&limit=1`;
      if (specificSlot) {
        queryUrl = `${targetUrl}/rest/v1/sync_data?center_name=eq.${encodeURIComponent(`${settings.cloudSyncId}_${specificSlot}`)}&select=*`;
      }

      const pullRes = await fetch(queryUrl, {
        headers: { 'apikey': settings.cloudApiKey, 'Authorization': `Bearer ${settings.cloudApiKey}` },
        signal: controller.signal
      }).catch(() => null);
      
      clearTimeout(timeoutId);
      
      if (!pullRes || !pullRes.ok) {
        if (manual) showToast('بياناتك المشفرة محمية', 'warning');
        setIsPulling(false);
        setIsRestoringSlot(null);
        return false;
      }

      let cloudDataArray = null;
      if (pullRes) {
        const contentType = pullRes.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
           try {
             cloudDataArray = await pullRes.json();
           } catch(e) {
             console.warn("Cloud JSON Parse Warning:", e);
             cloudDataArray = null;
           }
        } else {
           console.warn("Cloud Sync returned non-JSON response:", contentType);
           // If we're manually syncing and get wrong type, show error
           if (manual) showToast('حدث خطأ في استجابة السيرفر، يرجى التحقق من الرابط والمفتاح', 'error');
           cloudDataArray = null;
        }
      }
      
      if (cloudDataArray && cloudDataArray.length > 0) {
        const cloud = cloudDataArray[0];
        const cloudTs = cloud.last_updated || 0;
        
        if (cloudTs <= lastSyncTimestampRef.current && !manual) {
           setIsPulling(false);
           setIsRestoringSlot(null);
           return false;
        }
        
        if (specificSlot) {
            const lockDuration = 20 * 1000;
            const newLockUntil = Date.now() + lockDuration;
            setSyncLockUntil(newLockUntil);
            localStorage.setItem('mobifix_lock_until', JSON.stringify(newLockUntil));
            setRestoreOverlayCountdown(20);
            setShowRestoreOverlay(true);
        }

        isUpdatingFromCloudRef.current = true;
        
        // Selective Merge Logic: 
        // If Monitoring is OFF (and not manual/restore), ONLY merge ONLINE_BOOKING devices.
        const shouldFullSync = isMonitoringMode || manual || !!specificSlot || isMonitoringToggle;

        if (cloud.devices && Array.isArray(cloud.devices)) {
          if (shouldFullSync) {
            if (isMonitoringToggle || isMonitoringMode) {
              setDevices(cloud.devices);
            } else {
              const filteredCloudDevices = specificSlot
                ? cloud.devices
                : cloud.devices.filter((d: any) => d && !deletedDeviceIds.includes(d.id));
              setDevices(current => mergeCollections(current, filteredCloudDevices));
            }
          } else {
            // Partial Sync: Only take ONLINE_BOOKING devices from cloud
            const onlineBookings = cloud.devices.filter((d: any) => d.status === DeviceStatus.ONLINE_BOOKING);
            if (onlineBookings.length > 0) {
              setDevices(current => mergeCollections(current, onlineBookings));
            }
          }
        }
        
        // Only sync other collections if in full sync mode
        if (shouldFullSync) {
          if (cloud.employees && Array.isArray(cloud.employees)) {
            if (isMonitoringToggle || isMonitoringMode) {
              setEmployees(cloud.employees);
            } else {
              setEmployees(current => mergeCollections(current, cloud.employees));
            }
          }
          if (cloud.attendance && Array.isArray(cloud.attendance)) {
            if (isMonitoringToggle || isMonitoringMode) {
              setAttendance(cloud.attendance);
            } else {
              setAttendance(current => mergeCollections(current, cloud.attendance));
            }
          }
          if (cloud.expenses && Array.isArray(cloud.expenses)) {
            if (isMonitoringToggle || isMonitoringMode) {
              setExpenses(cloud.expenses);
            } else {
              setExpenses(current => mergeCollections(current, cloud.expenses));
            }
          }

          if (cloud.settings) {
            let permanentLogoFromCloud = cloud.settings.logoUrl || '';
            if (!permanentLogoFromCloud) {
              try {
                const logoRes = await fetch(`${targetUrl}/rest/v1/sync_data?center_name=eq.${encodeURIComponent(`logo_${settings.cloudSyncId}`)}&select=settings`, {
                  headers: { 'apikey': settings.cloudApiKey, 'Authorization': `Bearer ${settings.cloudApiKey}` }
                });
                if (logoRes.ok) {
                  const logoRows = await logoRes.json();
                  if (Array.isArray(logoRows) && logoRows.length > 0 && logoRows[0]?.settings?.logoUrl) {
                    permanentLogoFromCloud = logoRows[0].settings.logoUrl;
                  }
                }
              } catch {}
            }
            setSettings(prev => ({ 
              ...prev, 
              ...cloud.settings, 
              logoUrl: permanentLogoFromCloud || prev.logoUrl || MOBIFFIX_LOGO_BASE64,
              centerName: cloud.settings.centerName || prev.centerName,
              cloudSyncId: prev.cloudSyncId,
              cloudUrl: prev.cloudUrl,
              cloudApiKey: prev.cloudApiKey,
              cloudAccessCode: prev.cloudAccessCode,
              maintenanceCategories: cloud.settings.maintenanceCategories || prev.maintenanceCategories || DEFAULT_CATEGORIES
            }));
          }
        }

        lastSyncTimestampRef.current = cloudTs;
        setLastSyncTime(cloudTs);
        localStorage.setItem('mobifix_last_sync_ts', JSON.stringify(cloudTs));
        if (shouldFullSync) {
          setLastLocalChangeTs(0);
        }
        setTimeout(() => { isUpdatingFromCloudRef.current = false; }, 200);
        
        if (manual && !activationTimer && !specificSlot) {
          if (isRestoreSelectionMode) {
             showToast('تم استعادة بياناتك بنجاح المنظومة جاهزة', 'success', 10000);
             setShowCloudSettingsModal(false);
             setIsRestoreSelectionMode(false);
          } else {
             showToast(`بياناتك المشفرة محمية`);
          }
        }
        setIsPulling(false);
        setIsRestoringSlot(null);
        return true;
      }
      
      setIsPulling(false);
      setIsRestoringSlot(null);
      if (manual) showToast('بياناتك المشفرة محمية', 'warning');
      return false;
    } catch (err: any) {
      clearTimeout(timeoutId);
      setIsPulling(false);
      setIsRestoringSlot(null);
      console.warn(err);
      if (manual && err.name !== 'AbortError') {
        showToast(err.message || 'فشل جلب البيانات من السحابة', 'error');
      }
      return false;
    } finally {
      setIsPulling(false);
      setIsRestoringSlot(null);
    }
  }, [devices, employees, attendance, expenses, settings, isOnline, isPulling, isMonitoringMode, isPushing, lastLocalChangeTs]);

  const handleToggleAttendance = useCallback((employee: Employee) => {
    const cur = attendance.find(a => a.employeeId === employee.id && !a.checkOut); 
    const now = Date.now();
    if(cur) {
      setAttendance(p => p.map(x => x.id === cur.id ? {...x, checkOut: now, updatedAt: now} : x)); 
    } else {
      setAttendance(p => [...p, {
        id: generateId(), 
        employeeId: employee.id, 
        employeeName: employee.name, 
        date: new Date().toISOString().split('T')[0], 
        checkIn: now,
        updatedAt: now
      }]); 
    }
    setLastLocalChangeTs(now); 
    showToast('تم تحديث حالة الحضور');
  }, [attendance]);

  const handleActivateCloudSync = async () => {
    if (!isOnline) {
      showToast('يرجى التأكد من الاتصال بالإنترنت أولاً', 'error');
      return;
    }
    if (!settings.cloudUrl || !settings.cloudApiKey) {
      showToast('يرجى تعبئة بيانات الاتصال أولاً', 'warning');
      return;
    }

    // Normalize URL
    let url = settings.cloudUrl.trim();
    if (url.endsWith('/')) url = url.slice(0, -1);
    if (!url.startsWith('http')) url = 'https://' + url;
    
    try {
      new URL(url);
    } catch (e) {
      showToast('رابط السحابة غير معترف به', 'error');
      return;
    }

    // TWEAK 1: Generate unique Cloud ID
    const now = new Date();
    const pad = (n: number) => n.toString().padStart(2, '0');
    const datePart = `${now.getFullYear()}${pad(now.getMonth()+1)}${pad(now.getDate())}`;
    const timePart = `${pad(now.getHours())}${pad(now.getMinutes())}`;
    const namePart = settings.centerName
      .replace(/\s+/g, '')
      .replace(/[^a-zA-Z0-9\u0600-\u06FF]/g, '')
      .substring(0, 10);
    const newSyncId = `${namePart}_${datePart}_${timePart}`;
    
    if (!settings.cloudSyncId || settings.cloudSyncId === 'mobifix_shared_key_v1') {
      setSettings(s => ({ ...s, cloudSyncId: newSyncId, cloudUrl: url }));
    } else {
      setSettings(s => ({ ...s, cloudUrl: url }));
    }

    setActivationType('fresh');
    setActivationTimer(180); 
    showToast('جاري البدء وتأسيس الاتصال.. الرجاء الانتظار', 'info', 6000);
  };

  const fullSyncWithCloud = async (manual = false, priority: 'push' | 'pull' = 'pull') => {
    if (priority === 'push') {
        const pushed = await pushToCloud(manual);
        if (pushed) {
           await new Promise(r => setTimeout(r, 2000));
           await pullAndMergeFromCloud(false);
           setDeletedDeviceIds([]);
        }
    } else {
        if (lastLocalChangeTs > lastSyncTimestampRef.current) await pushToCloud(true);
        await pullAndMergeFromCloud(true);
    }
  };

  const startMonitoring = async () => {
    if (!isOnline) {
      showToast('يرجى التأكد من الاتصال بالإنترنت أولاً', 'error');
      return;
    }
    
    // Backup local data before monitoring
    setLocalSnapshot({
      devices: [...devices],
      employees: [...employees],
      attendance: [...attendance],
      expenses: [...expenses],
      settings: {...settings}
    });

    // 1. Force Reset any lingering loading states
    setIsPulling(false);
    setIsPushing(false);
    setIsLoadingVersions(false);

    try {
      // 2. Short Delay to allow state reset to propagate
      await new Promise(r => setTimeout(r, 100));
      
      setIsPulling(true);
      // 3. Perform the fetch - use true as third param for "overwrite/full sync" mode
      const success = await pullAndMergeFromCloud(true, undefined, true);
      
      // 4. Force monitoring mode if connection didn't crash
      setIsMonitoringMode(true);
      localStorage.setItem('mobifix_monitoring_mode', 'true');
      setView('dashboard'); 
      
      if (success) {
        showToast('تم تفعيل وضع مراقبة المركز بنجاح', 'success', 6000);
      } else {
        showToast('أنت الآن في وضع المراقبة (لا توجد تحديثات جديدة)', 'info');
      }
    } catch (err: any) {
      console.error("Monitoring Error:", err);
      showToast(err.message || 'فشل الاتصال بالسحابة', 'error');
      // Reset backup if failed
      setLocalSnapshot(null);
      setIsPulling(false);
    } finally {
      // 5. Final safety cleanup
      setIsPulling(false);
      setTimeout(() => setIsPulling(false), 300);
    }
  };

  const stopMonitoring = () => {
    if (localSnapshot) {
      setDevices(localSnapshot.devices);
      setEmployees(localSnapshot.employees);
      setAttendance(localSnapshot.attendance);
      setExpenses(localSnapshot.expenses);
      setSettings(localSnapshot.settings);
      setLocalSnapshot(null);
      showToast('تم الخروج من المراقبة واستعادة بيانات ما قبل المراقبة');
    }
    setIsMonitoringMode(false);
    localStorage.setItem('mobifix_monitoring_mode', 'false');
  };

  const saveMonitoringData = () => {
    setLocalSnapshot(null);
    setIsMonitoringMode(false);
    localStorage.setItem('mobifix_monitoring_mode', 'false');
    showToast('تم حفظ بيانات السحابة بنجاح في المنظومة', 'success');
  };

  const lastAttendanceStateRef = useRef<Record<string, boolean>>({});

  useEffect(() => {
    const handleBackgroundCheck = async () => {
      if (!isOnline || !settings.cloudUrl || !settings.cloudApiKey || isPulling) return;
      
      // Allow background check regardless of monitoring mode to receive customer bookings
      // but only if cloud settings are configured
      if (!settings.cloudSyncId) return;
      
      const targetUrl = settings.cloudUrl ? (settings.cloudUrl.endsWith('/') ? settings.cloudUrl.slice(0, -1) : settings.cloudUrl) : '';
      const targetKey = settings.cloudApiKey;
      if (!targetUrl || !targetKey || !settings.cloudSyncId) return;

      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 15000);

        // TWEAK 3: Lightweight check first
        const checkUrl = `${targetUrl}/rest/v1/sync_data?center_name=like.${encodeURIComponent(settings.cloudSyncId)}_*&select=center_name,last_updated&order=last_updated.desc&limit=1`;
        const checkRes = await fetch(checkUrl, {
          headers: { 'apikey': targetKey, 'Authorization': `Bearer ${targetKey}` },
          signal: controller.signal
        }).catch(() => null);

        if (!checkRes || !checkRes.ok) {
           clearTimeout(timeoutId);
           return;
        }

        const checkData = await checkRes.json();
        const latestCloudTs = checkData[0]?.last_updated || 0;
        
        if (latestCloudTs <= lastSyncTimestampRef.current) {
          clearTimeout(timeoutId);
          return;
        }

        const queryUrl = `${targetUrl}/rest/v1/sync_data?center_name=like.${encodeURIComponent(settings.cloudSyncId)}_*&order=last_updated.desc&limit=5`;
        const res = await fetch(queryUrl, {
          headers: { 'apikey': targetKey, 'Authorization': `Bearer ${targetKey}` },
          signal: controller.signal
        }).catch(() => null);
        
        clearTimeout(timeoutId);

        if (res && res.ok) {
          const cloudDataArray = await res.json();
          if (cloudDataArray && cloudDataArray.length > 0) {
            // Merge all slots to get a consistent global state
            let globalAttendance: any[] = [];
            let globalDevices: any[] = [];
            let latestTs = 0;

            cloudDataArray.forEach((slot: any) => {
               const slotTs = slot.last_updated || 0;
               if (slotTs > latestTs) latestTs = slotTs;
               if (Array.isArray(slot.attendance)) {
                  globalAttendance = mergeCollections(globalAttendance, slot.attendance);
               }
               if (Array.isArray(slot.devices)) {
                  globalDevices = mergeCollections(globalDevices, slot.devices);
               }
            });
            
            // 1. Check for Online Bookings
            const onlineBookingsFromCloud = globalDevices.filter((d: any) => d.status === DeviceStatus.ONLINE_BOOKING);
            setDevices(currentDevices => {
              const newOnly = onlineBookingsFromCloud.filter(b => 
                !currentDevices.some(local => local.id === b.id) && 
                !deletedDeviceIds.includes(b.id)
              );
              if (newOnly.length > 0) {
                setNewOnlineBookingsCount(prev => prev + newOnly.length);
                return [...newOnly, ...currentDevices];
              }
              return currentDevices;
            });

            // 2. Attendance Sensor for Admin
            if (user?.role === UserRole.ADMIN) {
               const currentCloudStatus: Record<string, boolean> = {};
               
               // Find latest record per employee in the merged global attendance
               const latestRecords: Record<string, any> = {};
               globalAttendance.forEach((rec: any) => {
                  const empId = rec.employeeId;
                  if (!latestRecords[empId] || (rec.checkIn || 0) > (latestRecords[empId].checkIn || 0)) {
                     latestRecords[empId] = rec;
                  }
               });

               Object.keys(latestRecords).forEach(empId => {
                  currentCloudStatus[empId] = !latestRecords[empId].checkOut;
               });

               // Initialize baseline if empty
               const isInitialized = Object.keys(lastAttendanceStateRef.current).length > 0;
               if (!isInitialized && employees.length > 0) {
                  lastAttendanceStateRef.current = currentCloudStatus;
               }
               
               // Use the latestTs found across all slots
               if (isInitialized && latestTs > lastSyncTimestampRef.current) {
                  employees.forEach(emp => {
                     if (emp.role === UserRole.ADMIN) return;
                     const isPresentNow = !!currentCloudStatus[emp.id];
                     const wasPresent = !!lastAttendanceStateRef.current[emp.id];

                     if (wasPresent === false && isPresentNow === true) {
                        showToast(`🔔 تنبيه: سجل ${emp.name} حضور الآن`, 'success', 5000);
                     } else if (wasPresent === true && isPresentNow === false) {
                        showToast(`🔔 تنبيه: سجل ${emp.name} انصراف الآن`, 'info', 5000);
                     }
                  });
               }

               lastAttendanceStateRef.current = currentCloudStatus;

               // New Logic: 
               // 1. If in monitoring mode, ALWAYS pull and merge to keep UI live (Full Sync)
               // 2. If NOT in monitoring mode, only pull and merge IF there is an online booking update
               //    (We check this by examining if the latest cloud update likely contains new bookings or if manual fetch is needed)
               
               if (isMonitoringMode) {
                  await pullAndMergeFromCloud(false);
               } else if (latestTs > lastSyncTimestampRef.current) {
                  // If monitoring is OFF but cloud has newer data, we pull but we need to ensure online bookings are reflected.
                  // We'll call pullAndMergeFromCloud which will handle the merge logic.
                  // We'll modify pullAndMergeFromCloud to be more selective if not in monitoring mode? 
                  // Actually, the user wants the bookings fetched. 
                  await pullAndMergeFromCloud(false);
               }
            }
          }
        }
      } catch (err) {
        // Silent background fail
      }
    };

    // Frequency: 5s if monitoring, 15s otherwise
    const interval = isMonitoringMode ? 5000 : 15000;
    const timer = setInterval(handleBackgroundCheck, interval);
    return () => clearInterval(timer);
  }, [isOnline, settings.cloudUrl, settings.cloudApiKey, settings.cloudSyncId, isPulling, isMonitoringMode, view, user, employees]);

  // --- طابور الانتظار الذكي للمزامنة السحابية (5 ثوانٍ) ---
  // ينتظر 5 ثوانٍ كاملة بعد آخر تعديل (أو بعد إغلاق نافذة استلام/تعديل جهاز أو بعد انتهاء رفع جاري)
  // ليجمع كافة التعديلات المتتالية ويرفع آخر تحديث نهائي كامل في دفعة واحدة.
  useEffect(() => {
    if (!user || !settings.cloudUrl || !settings.cloudApiKey || !settings.cloudSyncId) return;
    if (showDeviceModal || isTransitioningRef.current || syncLockRef.current) return;

    if (lastLocalChangeTs > lastSyncTimestampRef.current) {
      if (!isOnline || isPushing) {
        // في حالة الأوفلاين أو وجود عملية رفع جارية حالياً، يبقى التحديث في طابور الانتظار
        // وبمجرد عودة الإنترنت أو انتهاء الرفع الحالي (isPushing === false) يبدأ عداد الـ 5 ثوانٍ تلقائياً
        return;
      }

      const timer = setTimeout(async () => {
        if (navigator.onLine && !isPushing && !showDeviceModal && !isTransitioningRef.current) {
          await pushToCloud(false);
        }
      }, 5000);

      return () => clearTimeout(timer);
    }
  }, [lastLocalChangeTs, isOnline, user, showDeviceModal, settings.cloudUrl, settings.cloudApiKey, settings.cloudSyncId, isPushing, pushToCloud]);

  // --- Persistence Optimization ---
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        localStorage.setItem('mobifix_employees', JSON.stringify(employees)); 
        localStorage.setItem('mobifix_devices', JSON.stringify(devices)); 
        localStorage.setItem('mobifix_attendance', JSON.stringify(attendance)); 
        localStorage.setItem('mobifix_expenses', JSON.stringify(expenses)); 
        localStorage.setItem('mobifix_settings', JSON.stringify(settings)); 
        localStorage.setItem('mobifix_settings_change_ts', JSON.stringify(lastSettingsChangeTs));
        localStorage.setItem('mobifix_settings_sync_ts', JSON.stringify(lastSettingsSyncTs));
        localStorage.setItem('mobifix_deleted_ids', JSON.stringify(deletedDeviceIds));
        localStorage.setItem('mobifix_lock_until', JSON.stringify(syncLockUntil));
      } catch (e) {
        console.error('Persistence Error:', e);
      }
    }, 1000); // Debounce save to prevent main thread blocking
    return () => clearTimeout(timer);
  }, [employees, devices, attendance, expenses, settings, deletedDeviceIds, syncLockUntil, lastSettingsChangeTs, lastSettingsSyncTs]);

  // --- Automatic Rejection for Overdue Online Bookings ---
  useEffect(() => {
    const checkOverdueBookings = () => {
      const now = Date.now();
      let hasChanges = false;
      
      const updatedDevices = devices.map(device => {
        if (device.status === DeviceStatus.ONLINE_BOOKING && !device.isDeliveryPickup && device.bookingDate && device.bookingTime) {
          try {
            // ISO format: YYYY-MM-DDTHH:mm:00
            const bookingDateTimeStr = `${device.bookingDate}T${device.bookingTime}:00`;
            const bookingTimestamp = new Date(bookingDateTimeStr).getTime();
            
            // If booking time was more than 1 hour ago (3600000ms), reject it
            if (!isNaN(bookingTimestamp) && (now - bookingTimestamp) > 3600000) {
              hasChanges = true;
              return {
                ...device,
                status: DeviceStatus.REJECTED,
                notes: (device.notes ? device.notes + '\n' : '') + 'رفض تلقائي لتجاوز موعد الحضور أكثر من ساعة',
                updatedAt: now,
                lastLocalChangeTs: now,
                updatedDate: now
              };
            }
          } catch (e) {
            // Ignore parse errors
          }
        }
        return device;
      });

      if (hasChanges) {
        setDevices(updatedDevices);
        setLastLocalChangeTs(now);
      }
    };

    // Run check periodically
    const timer = setTimeout(checkOverdueBookings, 1000); // Small initial delay
    const interval = setInterval(checkOverdueBookings, 5 * 60 * 1000); // Every 5 minutes
    return () => {
      clearTimeout(timer);
      clearInterval(interval);
    };
  }, [devices]);

  // --- App Resilience & Wake Up ---
  useEffect(() => {
    const handleWakeUp = () => {
      if (document.visibilityState === 'visible') {
        setCurrentTime(new Date());
        setIsOnline(navigator.onLine);
        // Force a sync if monitoring is on and we were away
        if (isMonitoringMode && isOnline && !isPulling) {
            pullAndMergeFromCloud(false).catch(() => {});
        }
        setIsReady(prev => prev); 
      }
    };

    // Hot Refresh Logic: Triggered when internet returns (Simulates App Reload)
    const handleOnline = async () => {
        setIsOnline(true);
        
        // 1. Force kill any stale/hung states
        setIsPulling(false);
        setIsPushing(false);
        setIsLoadingVersions(false);
        
        // 2. Process Sync Queue immediately
        if (lastLocalChangeTs > lastSyncTimestampRef.current && user) {
            pushToCloud(false).catch(() => {});
        }

        // 3. Force Monitoring Refresh
        if (isMonitoringMode && user) {
            pullAndMergeFromCloud(false).catch(() => {});
        }
    };

    const handleOffline = () => {
        setIsOnline(false);
    };
    
    const handleBeforeUnload = () => {
      // Final emergency save
      localStorage.setItem('mobifix_employees', JSON.stringify(employees)); 
      localStorage.setItem('mobifix_devices', JSON.stringify(devices)); 
      localStorage.setItem('mobifix_settings', JSON.stringify(settings)); 
    };

    document.addEventListener('visibilitychange', handleWakeUp);
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('focus', handleWakeUp);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    return () => {
      document.removeEventListener('visibilitychange', handleWakeUp);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('focus', handleWakeUp);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [employees, devices, settings, isMonitoringMode, isPulling, user, lastLocalChangeTs]);



  useEffect(() => {
    const syncTrackingStateFromUrl = () => {
      if (detectAndPersistCustomerMode()) {
        setIsCustomerView(true);
        const params = getUrlTrackingParams();
        const ticket = params.get('ticket');
        if (ticket) setTrackingTicketId(ticket);
      }
    };
    syncTrackingStateFromUrl();
    window.addEventListener('hashchange', syncTrackingStateFromUrl);
    window.addEventListener('popstate', syncTrackingStateFromUrl);
    return () => {
      window.removeEventListener('hashchange', syncTrackingStateFromUrl);
      window.removeEventListener('popstate', syncTrackingStateFromUrl);
    };
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000 * 60);
    return () => clearInterval(timer);
  }, []);

  const showToast = (message: string, type: 'success' | 'error' | 'info' | 'warning' = 'success', duration = 4000) => { 
    setToast({ message, show: true, type }); 
    setTimeout(() => setToast(prev => ({ ...prev, show: false })), duration); 
  };

  const previewSampleData = useMemo(() => ({
    ticketId: '1085',
    date: formatDisplayDate(Date.now()),
    customerName: 'أحمد محمد الشريف',
    customerPhone: '0912345678',
    deviceModel: 'iPhone 13 Pro Max',
    shopName: 'فرع المركز الرئيسي',
    receivedBy: 'محمد المهندس',
    costPrice: '250',
    issueDesc: 'استبدال شاشة أصلية + تنظيف منافذ الشحن والسماعات',
    totalAmount: '250',
    currency: currencySymbol
  }), [currencySymbol]);

  const handleArrowPointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    itemId: ReceiptItemId,
    dir: 'up' | 'down' | 'left' | 'right'
  ) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    startContinuousReceiptMove(itemId, dir);
  };

  const handleScalePointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    itemId: ReceiptItemId,
    dir: 'in' | 'out'
  ) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    startContinuousReceiptScale(itemId, dir);
  };

  const handleArrowPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {}
    stopContinuousReceiptMove();
    setLastLocalChangeTs(Date.now());
    setLastSettingsChangeTs(Date.now());
  };

  useEffect(() => {
    if (!selectedReceiptItemId) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      const step = e.shiftKey || e.repeat ? 6 : 2;
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        nudgeReceiptItem(selectedReceiptItemId, 0, -step);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        nudgeReceiptItem(selectedReceiptItemId, 0, step);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        nudgeReceiptItem(selectedReceiptItemId, step, 0);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        nudgeReceiptItem(selectedReceiptItemId, -step, 0);
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        scaleReceiptItem(selectedReceiptItemId, 0.05);
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        scaleReceiptItem(selectedReceiptItemId, -0.05);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedReceiptItemId, nudgeReceiptItem, scaleReceiptItem]);

  const handleControlPadDragStart = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    e.stopPropagation();
    isDraggingControlPadRef.current = true;
    controlPadDragStartRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: controlPadPos.x,
      origY: controlPadPos.y
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
  };

  const handleControlPadDragMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingControlPadRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    const dx = e.clientX - controlPadDragStartRef.current.startX;
    const dy = e.clientY - controlPadDragStartRef.current.startY;
    setControlPadPos({
      x: controlPadDragStartRef.current.origX + dx,
      y: controlPadDragStartRef.current.origY + dy
    });
  };

  const handleControlPadDragEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingControlPadRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    isDraggingControlPadRef.current = false;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {}
  };

  const renderFloatingReceiptControlPad = (cfg: ReceiptSettings) => {
    if (!selectedReceiptItemId) return null;
    const itemId = selectedReceiptItemId;
    const meta = RECEIPT_ITEMS_META[itemId];
    if (!meta) return null;
    const offset = cfg.elementOffsets?.[itemId] || { x: 0, y: 0, scale: 1 };
    const itemScale = offset.scale ?? 1;

    return (
      <div
        onClick={(e) => e.stopPropagation()}
        onPointerDown={handleControlPadDragStart}
        onPointerMove={handleControlPadDragMove}
        onPointerUp={handleControlPadDragEnd}
        onPointerCancel={handleControlPadDragEnd}
        style={{
          transform: `translate3d(${controlPadPos.x}px, ${controlPadPos.y}px, 0)`,
          touchAction: 'none'
        }}
        className="no-print absolute top-14 left-3 w-[215px] bg-slate-900/95 backdrop-blur-xs text-white rounded-2xl p-2.5 shadow-2xl border-2 border-indigo-400 z-80 select-none cursor-grab active:cursor-grabbing"
        dir="rtl"
      >
        {/* مقبض سحب ونقل أداة التحكم لأي مكان */}
        <div className="flex items-center justify-between gap-1 border-b border-slate-700/80 pb-1.5 mb-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="w-5 h-5 rounded-md bg-indigo-500/20 border border-indigo-400/40 text-indigo-300 flex items-center justify-center shrink-0" title="اسحب لنقل أداة التحكم">
              <Move size={11} />
            </span>
            <div className="min-w-0">
              <div className="text-[10px] font-black text-indigo-300 truncate leading-tight">{meta.title}</div>
              <div className="text-[8px] font-bold text-slate-400 leading-none mt-0.5">اسحب الأداة لنقلها من مكانها</div>
            </div>
          </div>
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              setSelectedReceiptItemId(null);
            }}
            className="w-5 h-5 rounded-full bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            title="إغلاق"
          >
            <X size={12} />
          </button>
        </div>

        {/* 1. أسهم التحكم في الحركة (أعلى، أسفل، يمين، يسار + تصفير) */}
        <div className="grid grid-cols-3 gap-1.5 items-center justify-items-center max-w-[170px] mx-auto">
          <div />
          <button
            type="button"
            onPointerDown={(e) => handleArrowPointerDown(e, itemId, 'up')}
            onPointerUp={handleArrowPointerUp}
            onPointerCancel={handleArrowPointerUp}
            onContextMenu={(e) => e.preventDefault()}
            className="w-12 h-9 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:bg-amber-500 text-white flex flex-col items-center justify-center shadow-md active:scale-95 transition-all select-none touch-none cursor-pointer"
          >
            <ArrowUp size={16} />
            <span className="text-[8px] font-black leading-none">أعلى</span>
          </button>
          <div />

          <button
            type="button"
            onPointerDown={(e) => handleArrowPointerDown(e, itemId, 'right')}
            onPointerUp={handleArrowPointerUp}
            onPointerCancel={handleArrowPointerUp}
            onContextMenu={(e) => e.preventDefault()}
            className="w-12 h-9 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:bg-amber-500 text-white flex flex-col items-center justify-center shadow-md active:scale-95 transition-all select-none touch-none cursor-pointer"
          >
            <ArrowRight size={16} />
            <span className="text-[8px] font-black leading-none">يمين</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              resetReceiptItemOffset(itemId);
              setLastLocalChangeTs(Date.now());
              setLastSettingsChangeTs(Date.now());
            }}
            className="w-12 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 flex flex-col items-center justify-center shadow-xs active:scale-95 transition-all text-[8px] font-black cursor-pointer"
            title="إعادة الضبط"
          >
            <RotateCcw size={12} />
            <span className="mt-0.5">تصفير</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => handleArrowPointerDown(e, itemId, 'left')}
            onPointerUp={handleArrowPointerUp}
            onPointerCancel={handleArrowPointerUp}
            onContextMenu={(e) => e.preventDefault()}
            className="w-12 h-9 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:bg-amber-500 text-white flex flex-col items-center justify-center shadow-md active:scale-95 transition-all select-none touch-none cursor-pointer"
          >
            <ArrowLeft size={16} />
            <span className="text-[8px] font-black leading-none">يسار</span>
          </button>

          <div />
          <button
            type="button"
            onPointerDown={(e) => handleArrowPointerDown(e, itemId, 'down')}
            onPointerUp={handleArrowPointerUp}
            onPointerCancel={handleArrowPointerUp}
            onContextMenu={(e) => e.preventDefault()}
            className="w-12 h-9 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:bg-amber-500 text-white flex flex-col items-center justify-center shadow-md active:scale-95 transition-all select-none touch-none cursor-pointer"
          >
            <ArrowDown size={16} />
            <span className="text-[8px] font-black leading-none">أسفل</span>
          </button>
          <div />
        </div>

        {/* 2. التحكم في الحجم فقط (تكبير + / تصغير -) */}
        <div className="flex items-center justify-between gap-1.5 mt-2 pt-2 border-t border-slate-700/80">
          <button
            type="button"
            onPointerDown={(e) => handleScalePointerDown(e, itemId, 'in')}
            onPointerUp={handleArrowPointerUp}
            onPointerCancel={handleArrowPointerUp}
            onContextMenu={(e) => e.preventDefault()}
            className="flex-1 py-1.5 px-2 rounded-xl bg-teal-600 hover:bg-teal-500 active:bg-amber-500 text-white text-[9px] font-black flex items-center justify-center gap-1 shadow-xs select-none touch-none cursor-pointer transition-all"
          >
            <ZoomIn size={13} />
            <span>تكبير</span>
          </button>

          <span className="text-[9px] font-mono font-black bg-slate-800 text-teal-300 px-2 py-1 rounded-lg border border-slate-700 shrink-0" dir="ltr">
            {Math.round(itemScale * 100)}%
          </span>

          <button
            type="button"
            onPointerDown={(e) => handleScalePointerDown(e, itemId, 'out')}
            onPointerUp={handleArrowPointerUp}
            onPointerCancel={handleArrowPointerUp}
            onContextMenu={(e) => e.preventDefault()}
            className="flex-1 py-1.5 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 active:bg-amber-500 text-white border border-slate-600 text-[9px] font-black flex items-center justify-center gap-1 shadow-xs select-none touch-none cursor-pointer transition-all"
          >
            <ZoomOut size={13} />
            <span>تصغير</span>
          </button>
        </div>

        {/* 3. خيارات سريعة لإلغاء المربع أو الألوان عند تحديد عناصر الزبون أو العطل أو الضمان أو الشروط */}
        {(itemId === 'customer_info' || itemId === 'issue_desc') && (
          <div className="mt-2 pt-2 border-t border-slate-700/80 space-y-1">
            <div className="text-[8px] font-bold text-slate-400 text-center">مربع الإطار والخلفية:</div>
            <div className="grid grid-cols-2 gap-1">
              {[
                { id: 'box', label: 'بمربع إطار' },
                { id: 'plain_text', label: 'كتابة فقط بدون مربع' }
              ].map((opt) => {
                const currentVal = (itemId === 'customer_info' ? cfg.customerInfoStyle : cfg.issueDescStyle) || 'box';
                const isActive = currentVal === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      updateReceiptStyleField(itemId === 'customer_info' ? 'customerInfoStyle' : 'issueDescStyle', opt.id as any);
                      setLastLocalChangeTs(Date.now());
                      setLastSettingsChangeTs(Date.now());
                    }}
                    className={`py-1 px-1.5 rounded-lg text-[8px] font-black transition-all cursor-pointer ${
                      isActive
                        ? 'bg-amber-500 text-slate-950 shadow-xs'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {(itemId === 'warranty' || itemId === 'terms') && (
          <div className="mt-2 pt-2 border-t border-slate-700/80 space-y-1">
            <div className="text-[8px] font-bold text-slate-400 text-center">نمط العرض (الألوان والمربع):</div>
            <div className="grid grid-cols-3 gap-1">
              {[
                { id: 'colored_box', label: 'مربع ملون' },
                { id: 'bw_box', label: 'مربع بدون لون' },
                { id: 'plain_text', label: 'كتابة فقط' }
              ].map((opt) => {
                const currentVal = (itemId === 'warranty' ? cfg.warrantyStyle : cfg.termsStyle) || 'colored_box';
                const isActive = currentVal === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      updateReceiptStyleField(itemId === 'warranty' ? 'warrantyStyle' : 'termsStyle', opt.id as any);
                      setLastLocalChangeTs(Date.now());
                      setLastSettingsChangeTs(Date.now());
                    }}
                    className={`py-1 px-1 rounded-lg text-[8px] font-black transition-all cursor-pointer ${
                      isActive
                        ? 'bg-amber-500 text-slate-950 shadow-xs'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderMovableReceiptItem = (
    itemId: ReceiptItemId,
    content: React.ReactNode,
    cfg: ReceiptSettings,
    isInteractive: boolean = false,
    extraClassName: string = ''
  ) => {
    const offset = cfg.elementOffsets?.[itemId] || { x: 0, y: 0, scale: 1 };
    const itemScale = offset.scale ?? 1;

    if (!isInteractive) {
      return (
        <div
          key={itemId}
          style={{
            position: 'relative',
            left: `${offset.x}px`,
            top: `${offset.y}px`,
            transform: itemScale !== 1 ? `scale(${itemScale})` : undefined,
            transformOrigin: 'center center'
          }}
          className={extraClassName}
        >
          {content}
        </div>
      );
    }

    const isSelected = selectedReceiptItemId === itemId;

    return (
      <div
        key={itemId}
        style={{
          position: 'relative',
          zIndex: isSelected ? 35 : 10
        }}
        className={`pointer-events-none ${extraClassName}`}
      >
        <div
          onClick={(e) => {
            e.stopPropagation();
            setSelectedReceiptItemId(itemId);
          }}
          style={{
            position: 'relative',
            left: `${offset.x}px`,
            top: `${offset.y}px`,
            transform: itemScale !== 1 ? `scale(${itemScale})` : undefined,
            transformOrigin: 'center center'
          }}
          className={`pointer-events-auto transition-colors rounded-lg cursor-pointer select-none ${
            isSelected
              ? 'ring-2 ring-indigo-600 bg-indigo-50/85 p-1 shadow-md'
              : 'hover:ring-1 hover:ring-dashed hover:ring-indigo-400 hover:bg-indigo-50/40 p-0.5'
          }`}
        >
          {content}
        </div>
      </div>
    );
  };

  const renderInvoiceSection = (
    sectionId: ReceiptSectionId,
    data: typeof previewSampleData & { multiDevices?: Device[]; deviceTrackingUrl?: string; generalPortalUrl?: string },
    cfg: ReceiptSettings,
    isInteractive: boolean = false
  ) => {
    const isMinimalist = cfg.minimalistMode === true;

    switch (sectionId) {
      case 'logo': {
        if (cfg.showLogo === false) return null;
        const logoSrc = settings.logoUrl || MOBIFFIX_LOGO_BASE64;
        return (
          <div key="logo" className={`flex justify-center ${isMinimalist ? 'my-0.5' : 'my-1.5'} select-none`}>
            {renderMovableReceiptItem(
              'logo',
              isMinimalist ? (
                <div className="flex items-center justify-center mx-auto">
                  <img
                    src={logoSrc}
                    style={{ width: '40px', height: '40px' }}
                    className="w-10 h-10 object-contain block mx-auto"
                    alt="Logo"
                  />
                </div>
              ) : (
                <div className="w-14 h-14 bg-gray-50 rounded-lg border border-slate-200 flex items-center justify-center overflow-hidden p-1 shadow-2xs mx-auto">
                  <img
                    src={logoSrc}
                    style={{ width: '48px', height: '48px' }}
                    className="w-12 h-12 object-contain block mx-auto"
                    alt="Logo"
                  />
                </div>
              ),
              cfg,
              isInteractive
            )}
          </div>
        );
      }
      case 'center_info': {
        return (
          <div key="center_info" className={`text-center ${isMinimalist ? 'my-0.5 space-y-0.5' : 'my-1.5 space-y-1'} select-none`} style={{ letterSpacing: '0px' }}>
            {renderMovableReceiptItem(
              'center_name',
              <h2
                dir="rtl"
                style={{ letterSpacing: '0px', wordSpacing: '0px', fontFeatureSettings: '"liga" 1, "calt" 1' }}
                className={isMinimalist ? 'font-black text-base text-slate-950 leading-tight' : 'font-black text-lg sm:text-xl text-slate-900 leading-tight'}
              >
                {settings.centerName}
              </h2>,
              cfg,
              isInteractive
            )}
            {(cfg.centerPhone || isInteractive) &&
              renderMovableReceiptItem(
                'center_phone',
                <p dir="ltr" style={{ letterSpacing: '0px' }} className={`text-[9px] font-bold ${isMinimalist ? 'text-slate-900' : 'text-slate-500'} font-mono`}>
                  {cfg.centerPhone || '0910000000'}
                </p>,
                cfg,
                isInteractive
              )}
            {(cfg.centerAddress || isInteractive) &&
              renderMovableReceiptItem(
                'center_address',
                <p dir="rtl" style={{ letterSpacing: '0px' }} className={`text-[9px] font-bold ${isMinimalist ? 'text-slate-900' : 'text-slate-500'}`}>
                  {cfg.centerAddress || 'العنوان الرئيسي للمركز'}
                </p>,
                cfg,
                isInteractive
              )}
            {renderMovableReceiptItem(
              'header_divider',
              <div className={isMinimalist ? 'py-0.5' : 'py-1.5'}>
                <div className={isMinimalist ? 'border-b border-slate-900 w-full' : 'border-b-2 border-slate-900 w-full'} />
              </div>,
              cfg,
              isInteractive
            )}
          </div>
        );
      }
      case 'header': {
        const logoSrc = settings.logoUrl || MOBIFFIX_LOGO_BASE64;
        return (
          <div key="header" className={`flex flex-col items-center ${isMinimalist ? 'my-0.5 space-y-0.5' : 'my-1.5 space-y-1'} text-center select-none`} style={{ letterSpacing: '0px' }}>
            {cfg.showLogo !== false &&
              renderMovableReceiptItem(
                'logo',
                isMinimalist ? (
                  <div className="flex items-center justify-center mx-auto">
                    <img
                      src={logoSrc}
                      style={{ width: '36px', height: '36px' }}
                      className="w-9 h-9 object-contain block mx-auto"
                      alt="Logo"
                    />
                  </div>
                ) : (
                  <div className="w-12 h-12 bg-gray-50 rounded-lg border flex items-center justify-center overflow-hidden p-1 shadow-2xs mx-auto">
                    <img
                      src={logoSrc}
                      style={{ width: '40px', height: '40px' }}
                      className="w-10 h-10 object-contain block mx-auto"
                      alt="Logo"
                    />
                  </div>
                ),
                cfg,
                isInteractive
              )}
            {renderMovableReceiptItem(
              'center_name',
              <h2
                dir="rtl"
                style={{ letterSpacing: '0px', wordSpacing: '0px', fontFeatureSettings: '"liga" 1, "calt" 1' }}
                className={isMinimalist ? 'font-black text-base text-slate-950 leading-tight' : 'font-black text-lg sm:text-xl text-slate-900 leading-tight'}
              >
                {settings.centerName}
              </h2>,
              cfg,
              isInteractive
            )}
            {(cfg.centerPhone || isInteractive) &&
              renderMovableReceiptItem(
                'center_phone',
                <p dir="ltr" style={{ letterSpacing: '0px' }} className={`text-[9px] font-bold ${isMinimalist ? 'text-slate-900' : 'text-slate-500'} font-mono`}>
                  {cfg.centerPhone || '0910000000'}
                </p>,
                cfg,
                isInteractive
              )}
            {(cfg.centerAddress || isInteractive) &&
              renderMovableReceiptItem(
                'center_address',
                <p dir="rtl" style={{ letterSpacing: '0px' }} className={`text-[9px] font-bold ${isMinimalist ? 'text-slate-900' : 'text-slate-500'}`}>
                  {cfg.centerAddress || 'العنوان الرئيسي للمركز'}
                </p>,
                cfg,
                isInteractive
              )}
            {renderMovableReceiptItem(
              'header_divider',
              <div className={isMinimalist ? 'py-0.5 w-full' : 'py-1.5 w-full'}>
                <div className={isMinimalist ? 'border-b border-slate-900 w-full' : 'border-b-2 border-slate-900 w-full'} />
              </div>,
              cfg,
              isInteractive,
              'w-full'
            )}
          </div>
        );
      }
      case 'ticket_date': {
        return (
          <div key="ticket_date" className={isMinimalist ? 'my-0.5 space-y-0.5 select-none' : 'my-1.5 space-y-1 select-none'} style={{ letterSpacing: '0px' }}>
            {isMinimalist ? (
              <div className="flex justify-between items-center gap-2 text-[10px] font-black text-slate-950">
                {renderMovableReceiptItem(
                  'ticket_id',
                  <div className="flex items-center gap-1">
                    <span className="font-bold text-slate-700">تذكرة:</span>
                    <span className="font-black font-mono text-slate-950 text-xs">#{data.ticketId}</span>
                  </div>,
                  cfg,
                  isInteractive
                )}
                {renderMovableReceiptItem(
                  'ticket_date',
                  <div className="flex items-center gap-1 text-left">
                    <span className="font-bold text-slate-700">التاريخ:</span>
                    <span className="font-bold font-mono text-slate-950" dir="ltr">{data.date}</span>
                  </div>,
                  cfg,
                  isInteractive
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-x-2 gap-y-1">
                {renderMovableReceiptItem(
                  'ticket_id',
                  <div className="space-y-0.5">
                    <p style={{ letterSpacing: '0px' }} className="text-[8px] font-black text-slate-400">رقم التذكرة</p>
                    <p style={{ letterSpacing: '0px' }} className="text-base sm:text-lg font-black font-mono text-slate-800">#{data.ticketId}</p>
                  </div>,
                  cfg,
                  isInteractive
                )}
                {renderMovableReceiptItem(
                  'ticket_date',
                  <div className="space-y-0.5 text-left">
                    <p style={{ letterSpacing: '0px' }} className="text-[8px] font-black text-slate-400">التاريخ</p>
                    <p style={{ letterSpacing: '0px' }} className="text-[10px] font-bold font-mono" dir="ltr">{data.date}</p>
                  </div>,
                  cfg,
                  isInteractive
                )}
              </div>
            )}
            {renderMovableReceiptItem(
              'ticket_divider',
              <div className={isMinimalist ? 'py-0.5' : 'py-1.5'}>
                <div className="border-b border-dashed border-slate-300 w-full" />
              </div>,
              cfg,
              isInteractive
            )}
          </div>
        );
      }
      case 'customer_info': {
        const isPlainCustomer = isMinimalist || cfg.customerInfoStyle === 'plain_text';
        return (
          <div key="customer_info" className={isMinimalist ? 'my-0.5 select-none' : 'my-1.5 select-none'} style={{ letterSpacing: '0px' }}>
            {renderMovableReceiptItem(
              'customer_info',
              isMinimalist ? (
                <div className="flex justify-between items-center text-[10px] py-0.5">
                  <div className="flex items-center gap-1">
                    <span style={{ letterSpacing: '0px' }} className="font-bold text-slate-700">الزبون:</span>
                    <span style={{ letterSpacing: '0px' }} className="font-black text-slate-950">{data.customerName}</span>
                  </div>
                  <span style={{ letterSpacing: '0px' }} className="font-bold text-slate-900 font-mono" dir="ltr">{data.customerPhone}</span>
                </div>
              ) : (
                <div className={isPlainCustomer ? 'py-0.5' : 'bg-slate-50 p-2.5 rounded-lg border border-slate-200 shadow-2xs'}>
                  <p style={{ letterSpacing: '0px' }} className="text-[8px] font-black text-slate-400 mb-0.5">الزبون</p>
                  <p style={{ letterSpacing: '0px' }} className="text-xs sm:text-sm font-black text-slate-900">{data.customerName}</p>
                  <p style={{ letterSpacing: '0px' }} className="text-[10px] font-bold text-slate-600 font-mono" dir="ltr">{data.customerPhone}</p>
                </div>
              ),
              cfg,
              isInteractive
            )}
          </div>
        );
      }
      case 'device_details': {
        const hasMultiDevices = !isInteractive && Array.isArray(data.multiDevices) && data.multiDevices.length > 1;
        return (
          <div key="device_details" className={isMinimalist ? 'space-y-0.5 text-[10px] my-0.5 select-none' : 'space-y-1.5 text-xs my-1.5 select-none'} dir="rtl">
            {!hasMultiDevices &&
              renderMovableReceiptItem(
                'device_model',
                <div className={`flex justify-between items-center gap-2 ${isMinimalist ? 'py-0.5' : 'border-b border-slate-100 pb-1'}`} dir="rtl">
                  <span className={`text-[10px] font-bold shrink-0 ${isMinimalist ? 'text-slate-700' : 'text-slate-500'}`}>الجهاز:</span>
                  <span dir="rtl" className={`${isMinimalist ? 'text-[11px]' : 'text-xs'} font-bold text-slate-950`}>{data.deviceModel}</span>
                </div>,
                cfg,
                isInteractive
              )}
            {((data.shopName && data.shopName.trim()) || isInteractive) &&
              renderMovableReceiptItem(
                'shop_name',
                <div className={`flex justify-between items-center gap-2 ${isMinimalist ? 'py-0.5' : 'border-b border-slate-100 pb-1'}`} dir="rtl">
                  <span className={`text-[10px] font-bold shrink-0 ${isMinimalist ? 'text-slate-700' : 'text-slate-500'}`}>المحل:</span>
                  <span dir="rtl" className={`${isMinimalist ? 'text-[11px] text-slate-950' : 'text-xs text-blue-700'} font-bold`}>{(data.shopName && data.shopName.trim()) || 'فرع المركز الرئيسي'}</span>
                </div>,
                cfg,
                isInteractive
              )}
            {cfg.showReceivedBy !== false && (data.receivedBy || isInteractive) &&
              renderMovableReceiptItem(
                'received_by',
                <div className={`flex justify-between items-center gap-2 ${isMinimalist ? 'py-0.5' : 'border-b border-slate-100 pb-1'}`} dir="rtl">
                  <span className={`text-[10px] font-bold shrink-0 ${isMinimalist ? 'text-slate-700' : 'text-slate-500'}`}>المستلم:</span>
                  <span dir="rtl" className={`${isMinimalist ? 'text-[11px] text-slate-950' : 'text-[11px] text-slate-700'} font-bold`}>{data.receivedBy || 'محمد المهندس'}</span>
                </div>,
                cfg,
                isInteractive
              )}
            {!hasMultiDevices ? (
              renderMovableReceiptItem(
                'cost_price',
                <div className={`flex justify-between items-center gap-2 ${isMinimalist ? 'py-0.5' : 'border-b border-slate-100 pb-1'}`} dir="rtl">
                  <span className={`text-[10px] font-bold shrink-0 ${isMinimalist ? 'text-slate-700' : 'text-slate-500'}`}>التكلفة:</span>
                  <span dir="rtl" className={`${isMinimalist ? 'text-[11px] text-slate-950' : 'text-xs text-teal-700'} font-bold`}>{data.costPrice} {data.currency}</span>
                </div>,
                cfg,
                isInteractive
              )
            ) : (
              <div className="space-y-1.5 pt-1" dir="rtl">
                <div className={`text-[10px] font-bold ${isMinimalist ? 'text-slate-900' : 'text-slate-600'} flex items-center justify-between border-b border-slate-200 pb-0.5`}>
                  <span>الأجهزة المستلمة ({data.multiDevices!.length}):</span>
                  <span>التكلفة</span>
                </div>
                {data.multiDevices!.map((dev, idx) => (
                  <div
                    key={dev.id || idx}
                    className={
                      isMinimalist
                        ? 'py-1 border-b border-dashed border-slate-300 last:border-b-0 space-y-0.5'
                        : 'bg-slate-50 p-2 rounded-lg border border-slate-200 space-y-1'
                    }
                  >
                    <div className="flex justify-between items-center gap-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-[9px] font-bold bg-slate-800 text-white px-1.5 py-0.5 rounded font-mono shrink-0">
                          #{dev.id}
                        </span>
                        <span dir="rtl" className={`${isMinimalist ? 'text-[11px]' : 'text-xs'} font-bold text-slate-950 truncate`}>
                          {dev.deviceModel}
                        </span>
                      </div>
                      <span dir="rtl" className={`${isMinimalist ? 'text-[11px] text-slate-950' : 'text-xs text-teal-700'} font-bold shrink-0`}>
                        {Number(dev.price || 0).toFixed(0)} {data.currency}
                      </span>
                    </div>
                    {cfg.showIssueDescription !== false && dev.issueDescription && (
                      <p dir="rtl" className="text-[9px] font-bold text-slate-600 leading-snug">
                        العطل: {dev.issueDescription}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      }
      case 'issue_desc': {
        if (!isInteractive && Array.isArray(data.multiDevices) && data.multiDevices.length > 1) return null;
        if (cfg.showIssueDescription === false || (!data.issueDesc && !isInteractive)) return null;
        const isPlainIssue = isMinimalist || cfg.issueDescStyle === 'plain_text';
        return (
          <div key="issue_desc" className={isMinimalist ? 'my-0.5 select-none' : 'my-1.5 select-none'} dir="rtl">
            {renderMovableReceiptItem(
              'issue_desc',
              isMinimalist ? (
                <div className="flex justify-between items-start gap-2 text-[10px] py-0.5 leading-snug" dir="rtl">
                  <span className="font-bold text-slate-700 shrink-0">وصف العطل:</span>
                  <span dir="rtl" className="font-bold text-slate-950 text-left">{data.issueDesc || 'استبدال شاشة أصلية + تنظيف منافذ الشحن'}</span>
                </div>
              ) : (
                <div className="space-y-0.5" dir="rtl">
                  <span className="text-[10px] font-bold text-slate-500 block">وصف العطل:</span>
                  <p dir="rtl" className={
                    isPlainIssue
                      ? 'text-[10px] font-bold text-slate-900 py-0.5 leading-relaxed'
                      : 'text-[10px] font-bold text-slate-700 bg-slate-50 p-2 rounded-lg leading-relaxed border border-slate-100'
                  }>
                    {data.issueDesc || 'استبدال شاشة أصلية + تنظيف منافذ الشحن'}
                  </p>
                </div>
              ),
              cfg,
              isInteractive
            )}
          </div>
        );
      }
      case 'total_price': {
        return (
          <div key="total_price" className={isMinimalist ? 'my-0.5 space-y-0.5 select-none' : 'my-1.5 space-y-1 select-none'} dir="rtl">
            {renderMovableReceiptItem(
              'total_divider',
              <div className={isMinimalist ? 'py-0.5' : 'py-1.5'}>
                <div className={isMinimalist ? 'border-b border-slate-900 w-full' : 'border-b-2 border-slate-900 w-full'} />
              </div>,
              cfg,
              isInteractive
            )}
            {renderMovableReceiptItem(
              'total_price',
              <div className="flex justify-between items-center gap-2" dir="rtl">
                <span className="text-[10px] font-bold text-slate-800 shrink-0">إجمالي الحساب:</span>
                <span dir="rtl" className={isMinimalist ? 'text-sm font-bold text-slate-950' : 'text-base sm:text-xl font-bold text-slate-900'}>
                  {data.totalAmount} {data.currency}
                </span>
              </div>,
              cfg,
              isInteractive
            )}
          </div>
        );
      }
      case 'warranty': {
        if (cfg.showWarranty === false || (!cfg.warrantyPeriodText && !isInteractive)) return null;
        const wStyle = isMinimalist ? 'plain_text' : (cfg.warrantyStyle || 'colored_box');
        return (
          <div key="warranty" className={isMinimalist ? 'my-0.5 select-none' : 'my-1.5 select-none'}>
            {renderMovableReceiptItem(
              'warranty',
              wStyle === 'plain_text' ? (
                <div className="py-0.5 text-center">
                  <p className="text-[9px] font-black text-slate-900 leading-tight">
                    {cfg.warrantyPeriodText || 'ضمان صيانة لمدة 30 يوماً'}
                  </p>
                </div>
              ) : wStyle === 'bw_box' ? (
                <div className="bg-white p-2 rounded-md border border-slate-400 text-center">
                  <p className="text-[9px] font-black text-slate-900 leading-tight">
                    {cfg.warrantyPeriodText || 'ضمان صيانة لمدة 30 يوماً'}
                  </p>
                </div>
              ) : (
                <div className="bg-emerald-50 p-2 rounded-md border border-emerald-200 text-center">
                  <p className="text-[9px] font-black text-emerald-800 leading-tight">
                    🛡️ {cfg.warrantyPeriodText || 'ضمان صيانة لمدة 30 يوماً'}
                  </p>
                </div>
              ),
              cfg,
              isInteractive
            )}
          </div>
        );
      }
      case 'terms': {
        if (cfg.showTerms === false || (!cfg.termsText && !isInteractive)) return null;
        const tStyle = isMinimalist ? 'plain_text' : (cfg.termsStyle || 'colored_box');
        return (
          <div key="terms" className={isMinimalist ? 'my-0.5 select-none' : 'my-1.5 select-none'}>
            {renderMovableReceiptItem(
              'terms',
              tStyle === 'plain_text' ? (
                <div className="py-0.5 text-center">
                  <p className="text-[9px] font-black text-slate-900 leading-tight">
                    {cfg.termsText || 'المركز غير مسؤول عن الجهاز بعد مرور 4 أيام'}
                  </p>
                </div>
              ) : tStyle === 'bw_box' ? (
                <div className="bg-white p-2 rounded-md border border-slate-400 text-center">
                  <p className="text-[9px] font-black text-slate-900 leading-tight">
                    {cfg.termsText || 'المركز غير مسؤول عن الجهاز بعد مرور 4 أيام'}
                  </p>
                </div>
              ) : (
                <div className="bg-red-50 p-2 rounded-md border border-red-200 text-center">
                  <p className="text-[9px] font-black text-red-600 leading-tight">
                    ⚠️ {cfg.termsText || 'المركز غير مسؤول عن الجهاز بعد مرور 4 أيام'}
                  </p>
                </div>
              ),
              cfg,
              isInteractive
            )}
          </div>
        );
      }
      case 'qr_code': {
        if (cfg.showQrCode === false) return null;
        const caption = cfg.qrCaption !== undefined ? cfg.qrCaption : 'امسح الرمز ضوئياً';
        const savedSmartPref = localStorage.getItem('mobifix_use_device_qr');
        const isSmartDeviceQrEnabled = cfg.useDeviceSpecificQr !== undefined
          ? Boolean(cfg.useDeviceSpecificQr)
          : (savedSmartPref !== null ? savedSmartPref === 'true' : true);
        // عند اختيار زر "تتبع" في فاتورة الزبون، يعرض QR تتبع جهاز الزبون الخاص به بدل QR صفحة تتبع الزبائن بالكامل في نفس المكان والأبعاد
        const qrSrc = (!isInteractive && isSmartDeviceQrEnabled && data.deviceTrackingUrl)
          ? generateHighQualityQrDataUrlSync(data.deviceTrackingUrl, 1200, 1, 'L')
          : (cfg.qrCodeUrl || (data.generalPortalUrl ? generateHighQualityQrDataUrlSync(data.generalPortalUrl, 1200, 1, 'L') : DEFAULT_QR_CODE_SVG_DATA_URI));
        return (
          <div key="qr_code" className={`flex flex-col items-center justify-center ${isMinimalist ? 'my-0.5' : 'my-1.5'} select-none`} style={{ letterSpacing: '0px' }}>
            {renderMovableReceiptItem(
              'qr_divider',
              <div className={isMinimalist ? 'py-0.5 w-full' : 'py-1.5 w-full'}>
                <div className="border-b border-dashed border-slate-300 w-full" />
              </div>,
              cfg,
              isInteractive,
              'w-full'
            )}
            {renderMovableReceiptItem(
              'qr_image',
              isMinimalist ? (
                <div className="flex items-center justify-center mx-auto py-0.5 bg-white">
                  <img
                    src={qrSrc}
                    alt="QR Code"
                    data-qr-img="true"
                    style={{ width: '68px', height: '68px', imageRendering: 'pixelated' }}
                    className="w-17 h-17 object-contain block mx-auto"
                  />
                </div>
              ) : (
                <div className="w-24 h-24 rounded-md border border-slate-200 p-0.5 bg-white shadow-2xs flex items-center justify-center mx-auto overflow-hidden">
                  <img
                    src={qrSrc}
                    alt="QR Code"
                    data-qr-img="true"
                    style={{ width: '90px', height: '90px', imageRendering: 'pixelated' }}
                    className="w-[90px] h-[90px] object-contain block mx-auto"
                  />
                </div>
              ),
              cfg,
              isInteractive
            )}
            {((caption && caption.trim()) || isInteractive) &&
              renderMovableReceiptItem(
                'qr_caption',
                <div style={{ letterSpacing: '0px' }} className={`text-[9px] font-black text-slate-800 ${isMinimalist ? 'mt-0.5' : 'mt-1.5'} text-center leading-tight px-1`}>
                  {caption || 'امسح الرمز ضوئياً'}
                </div>,
                cfg,
                isInteractive
              )}
          </div>
        );
      }
      case 'footer_message': {
        if (cfg.showFooterMessage === false || (!cfg.footerMessage && !isInteractive)) return null;
        return (
          <div key="footer_message" className={isMinimalist ? 'my-0.5 select-none' : 'my-1 select-none'}>
            {renderMovableReceiptItem(
              'footer_message',
              <p className={`text-[9px] font-bold ${isMinimalist ? 'text-slate-800 pt-0.5' : 'text-slate-500 pt-1.5 border-t border-slate-100'} text-center leading-tight`}>
                {cfg.footerMessage || 'شكراً لثقتكم بنا ونسعد بخدمتكم دائماً'}
              </p>,
              cfg,
              isInteractive
            )}
          </div>
        );
      }
      default:
        return null;
    }
  };

  const isDeviceTrackingQrActive = useMemo(() => {
    const cfgVal = settings.receiptSettings?.useDeviceSpecificQr;
    if (cfgVal !== undefined) return Boolean(cfgVal);
    const saved = localStorage.getItem('mobifix_use_device_qr');
    return saved !== null ? saved === 'true' : true;
  }, [settings.receiptSettings?.useDeviceSpecificQr]);

  const handleToggleDeviceTrackingQr = useCallback(() => {
    const nextVal = !isDeviceTrackingQrActive;
    try {
      localStorage.setItem('mobifix_use_device_qr', String(nextVal));
    } catch {}
    setSettings(prev => {
      const currentReceipt = prev.receiptSettings || DEFAULT_RECEIPT_SETTINGS;
      const nextSettings: AppSettings = {
        ...prev,
        receiptSettings: {
          ...currentReceipt,
          useDeviceSpecificQr: nextVal,
          showQrCode: nextVal ? true : currentReceipt.showQrCode
        }
      };
      try {
        localStorage.setItem('mobifix_settings', JSON.stringify(nextSettings));
      } catch {}
      return nextSettings;
    });
    setTempReceiptSettings(prev => ({
      ...(prev || DEFAULT_RECEIPT_SETTINGS),
      useDeviceSpecificQr: nextVal,
      showQrCode: nextVal ? true : (prev?.showQrCode ?? true)
    }));
    setLastLocalChangeTs(Date.now());
    setLastSettingsChangeTs(Date.now());
    showToast(
      nextVal
        ? 'تم تفعيل زر التتبع: سيظهر QR خاص بجهاز الزبون في الفاتورة ويبقى مفعلاً تلقائياً'
        : 'تم إلغاء زر التتبع الخاص: سيظهر QR صفحة تتبع الزبائن العامة في الفاتورة',
      'info'
    );
  }, [isDeviceTrackingQrActive]);

  const generateTrackingUrl = (ticketId?: string) => {
    // Use shared URL (ais-pre) instead of private dev container URL (ais-dev) when running in AI Studio,
    // and include parameters in both ?query (so server redirects preserve them) and #hash (so static hosts never 404).
    let originAndPath = (window.location.origin + window.location.pathname).replace('://ais-dev-', '://ais-pre-');
    if (!originAndPath.endsWith('/')) originAndPath += '/';

    const params = new URLSearchParams();
    params.set('view', 'track');
    
    if (ticketId) params.set('ticket', ticketId);
    
    if (settings.cloudUrl && settings.cloudApiKey && settings.cloudSyncId) {
      const configStr = encodeTrackingConfigParam(settings.cloudUrl, settings.cloudApiKey, settings.cloudSyncId);
      if (configStr) {
        params.set('c', configStr);
      }
    }
    
    return `${originAndPath}?${params.toString()}#${params.toString()}`;
  };

  const downloadHighQualityPortalQr = async (customUrl?: string, customTitle?: string) => {
    const targetUrl = customUrl || generatedPortalUrl || generateTrackingUrl();
    const highResQr = generateHighQualityQrDataUrlSync(targetUrl, 1600, 2, 'M');
    const safeCenterName = (settings.centerName || 'Mobifix').replace(/\s+/g, '-');
    const fileName = customTitle || `QR-تتبع-الزبائن-${safeCenterName}.png`;

    try {
      const res = await fetch(highResQr);
      const blob = await res.blob();
      await exportOrShareFile(blob, fileName, 'image/png', 'رمز QR تتبع الزبائن');
      showToast('تم تحميل صورة رمز الـ QR بجودة فائقة الوضوح (HD PNG)', 'success');
    } catch {
      const a = document.createElement('a');
      a.href = highResQr;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast('تم تحميل صورة رمز الـ QR بجودة فائقة الوضوح (HD PNG)', 'success');
    }
  };

  const handleSaveDevice = async (formData: Partial<Device>, options?: { keepOpen?: boolean }): Promise<Device | null> => {
    if (isTransitioningRef.current && !options?.keepOpen) return null;
    try {
      if (!options?.keepOpen) {
        isTransitioningRef.current = true;
      }
      const isNew = !editingDevice || Boolean(options?.keepOpen);
      const finalId = isNew ? generateTicketId(devices) : (editingDevice?.id || generateId());

      const newPrice = Number(formData.price ?? 0);
      const isPriceChanged = !isNew && editingDevice && editingDevice.price !== newPrice;

      const finalDevice: Device = {
        ...(isNew ? {} : editingDevice),
        id: finalId,
        customerName: formData.customerName || '',
        phoneNumber: formData.phoneNumber || '',
        deviceModel: formData.deviceModel || '',
        serialNumber: formData.serialNumber || '',
        issueDescription: formData.issueDescription || '',
        status: !isNew && editingDevice ? (formData.status || editingDevice.status) : DeviceStatus.RECEIVED,
        price: newPrice,
        priceChangedBy: isPriceChanged ? (user?.name || 'Unknown') : (!isNew ? (editingDevice?.priceChangedBy || null) : null),
        previousPrice: isPriceChanged && editingDevice ? editingDevice.price : (!isNew ? (editingDevice?.previousPrice || undefined) : undefined),
        paymentMethod: formData.paymentMethod || PaymentMethod.CASH,
        shopName: formData.shopName || '',
        receivedBy: formData.receivedBy || user?.name || 'Unknown',
        receivedDate: !isNew && editingDevice ? editingDevice.receivedDate : Date.now(),
        updatedDate: Date.now(),
        updatedAt: Date.now(),
        internalNotes: formData.internalNotes || '',
        deliveredDate: (!isNew && (formData.status === DeviceStatus.DELIVERED || (editingDevice && editingDevice.status === DeviceStatus.DELIVERED))) ? (editingDevice?.deliveredDate || Date.now()) : undefined,
        lastLocalChangeTs: Date.now()
      };

      setDevices(currentDevices => {
        if (!Array.isArray(currentDevices)) return [finalDevice];
        if (isNew) return [finalDevice, ...currentDevices];
        return currentDevices.map(d => (d && d.id === finalId) ? finalDevice : d);
      });

      setLastLocalChangeTs(Date.now());
      if (!options?.keepOpen) {
        setShowDeviceModal(false); 
        setEditingDevice(null);
        showToast(`تم الحفظ #${finalId}`, 'success');
      }
      return finalDevice;
    } catch (e) {
      console.error("Save failed:", e);
      showToast('خطأ في الحفظ', 'error');
      return null;
    } finally {
      if (!options?.keepOpen) {
        setTimeout(() => { isTransitioningRef.current = false; }, 300);
      }
    }
  };

  const handleReturnRequest = (type: 'refund' | 'warranty') => {
    if (!targetReturnDevice || isMonitoringMode) return;

    let actorName = 'المدير العام';
    if (user?.role !== UserRole.ADMIN) {
      const selectedEmp = employees.find(e => e.id === returnAuthEmpId);
      if (!selectedEmp) {
        showToast('يرجى اختيار الموظف المسؤول عن عملية الإرجاع', 'error');
        return;
      }
      if ((selectedEmp.password || '').trim() !== returnAuthPin.trim()) {
        showToast('الرمز السري غير صحيح، لا يمكن إتمام الإرجاع', 'error');
        return;
      }
      actorName = selectedEmp.name;
    }

    if (type === 'refund' && !returnAuthReason.trim()) {
      showToast('يرجى كتابة سبب إرجاع المبلغ بشكل واضح', 'error');
      return;
    }
    
    if (type === 'refund') {
      const isDebt = targetReturnDevice.paymentMethod === PaymentMethod.DEBT;
      const totalDevicePrice = Number(targetReturnDevice.price) || 0;
      const paidSoFar = isDebt ? (Number(targetReturnDevice.debtPaidAmount) || 0) : totalDevicePrice;
      const remainingBeforeReturn = isDebt
        ? (typeof targetReturnDevice.debtRemainingAmount === 'number'
            ? targetReturnDevice.debtRemainingAmount
            : Math.max(0, totalDevicePrice - paidSoFar))
        : 0;
      const actualRefundedAmount = isDebt ? paidSoFar : totalDevicePrice;
      const droppedDebt = isDebt ? remainingBeforeReturn : 0;

      let isCardPending = false;
      if (targetReturnDevice.paymentMethod === PaymentMethod.CARD) {
        isCardPending = true;
        setShowCardWarningModal(true);
      }
      const reasonText = returnAuthReason.trim();
      const cleanedDebtPayments = isDebt && Array.isArray(targetReturnDevice.debtPayments)
        ? targetReturnDevice.debtPayments.map(p => ({ ...p, isRefunded: true }))
        : targetReturnDevice.debtPayments;

      const updated: Device = {
        ...targetReturnDevice,
        status: DeviceStatus.REJECTED,
        updatedDate: Date.now(),
        updatedAt: Date.now(),
        isWarrantyReturn: false,
        cardRefundPending: isCardPending,
        refundedBy: actorName,
        refundedDate: Date.now(),
        refundReason: reasonText,
        refundedAmount: actualRefundedAmount,
        droppedDebtAmount: droppedDebt,
        ...(isDebt ? {
          debtRemainingAmount: 0,
          debtPaidAmount: 0,
          isDebtCancelled: true,
          debtPayments: cleanedDebtPayments
        } : {})
      };
      setDevices(prev => prev.map(d => d.id === updated.id ? updated : d));
      if (isDebt) {
        if (actualRefundedAmount > 0 && droppedDebt > 0) {
          showToast(`تم إسقاط الدين المتبقي (${droppedDebt.toFixed(0)} ${currencySymbol}) واسترداد المدفوع سابقاً (${actualRefundedAmount.toFixed(0)} ${currencySymbol}) من الخزينة`, 'success');
        } else if (actualRefundedAmount > 0 && droppedDebt <= 0) {
          showToast(`تم استرداد كامل المبلغ المدفوع (${actualRefundedAmount.toFixed(0)} ${currencySymbol}) من الخزينة وتوثيقه في سجل الرقابة`, 'success');
        } else {
          showToast(`تم إسقاط الدين بالكامل (${droppedDebt.toFixed(0)} ${currencySymbol}) دون خصم أي مبلغ من الخزينة`, 'success');
        }
      } else {
        showToast(`تم تسجيل إرجاع المبلغ بواسطة (${actorName}) وتوثيقه في سجل الرقابة`, 'success');
      }
    } else {
      const updated: Device = {
        ...targetReturnDevice,
        status: DeviceStatus.RECEIVED,
        updatedDate: Date.now(),
        updatedAt: Date.now(),
        isWarrantyReturn: true,
        warrantyReturnedBy: actorName,
        warrantyReturnReason: returnAuthReason.trim() || 'عودة تحت الضمان'
      };
      setDevices(prev => prev.map(d => d.id === updated.id ? updated : d));
      showToast(`تم إرجاع الجهاز للصيانة تحت الضمان بواسطة (${actorName})`, 'info');
    }
    
    setLastLocalChangeTs(Date.now());
    setShowReturnModal(false);
    setTargetReturnDevice(null);
    setReturnAuthEmpId('');
    setReturnAuthPin('');
    setReturnAuthReason('');
  };

  useEffect(() => {
    if (showDeliveryModal && activeEmployees.length === 1) {
      setDeliveryEmployeeName(activeEmployees[0].name);
    }
  }, [showDeliveryModal, activeEmployees]);

  const handleDeliveryConfirm = (finalPrice: number) => {
    if (!deliveryEmployeeName) {
      showToast('يرجى اختيار الموظف المسلم', 'error');
      return;
    }
    if (!targetDeliveryDevice || isMonitoringMode) return;

    const isDebt = targetDeliveryDevice.paymentMethod === PaymentMethod.DEBT;
    if (isDebt) {
      if (!deliveryDebtPhone.trim()) {
        showToast('يرجى إدخال رقم هاتف المدين (حقل إلزامي)', 'error');
        return;
      }
    }
    
    let updatedPrice = finalPrice;
    let updatedDebtRemaining: number | undefined = isDebt
      ? (targetDeliveryDevice.isWarrantyReturn
          ? (targetDeliveryDevice.debtRemainingAmount ?? updatedPrice)
          : Math.max(0, updatedPrice - (Number(targetDeliveryDevice.debtPaidAmount) || 0)))
      : undefined;

    if (targetDeliveryDevice.isWarrantyReturn) {
      const centerAmt = Number(warrantyCenterAmount) || 0;
      const customerAmt = Number(warrantyCustomerAmount) || 0;

      if (customerAmt > 0) {
        if (!returnAuthReason.trim()) {
          showToast('يرجى كتابة سبب إرجاع / خصم المبلغ للزبون', 'error');
          return;
        }
        if (user?.role !== UserRole.ADMIN) {
          const selectedEmp = employees.find(e => e.name === deliveryEmployeeName);
          if (!selectedEmp || (selectedEmp.password || '').trim() !== returnAuthPin.trim()) {
            showToast('الرمز السري للموظف غير صحيح لإتمام إرجاع المبلغ', 'error');
            return;
          }
        }
      }
      
      if (isDebt) {
        const currentDebtRem = typeof targetDeliveryDevice.debtRemainingAmount === 'number'
          ? targetDeliveryDevice.debtRemainingAmount
          : Math.max(0, (Number(targetDeliveryDevice.price) || 0) - (Number(targetDeliveryDevice.debtPaidAmount) || 0));
        updatedPrice = Math.max(0, (Number(targetDeliveryDevice.price) || 0) + centerAmt - customerAmt);
        updatedDebtRemaining = Math.max(0, currentDebtRem + centerAmt - customerAmt);
      } else {
        updatedPrice = targetDeliveryDevice.price + centerAmt;
        
        if (customerAmt > 0) {
          const selectedEmp = employees.find(e => e.name === deliveryEmployeeName);
          const newExpense: Expense = {
            id: `exp-${Date.now()}`,
            amount: customerAmt,
            note: `إرجاع مبلغ للزبون (ضمان) جهاز #${targetDeliveryDevice.id} | بواسطة: ${deliveryEmployeeName} | السبب: ${returnAuthReason.trim()}`,
            date: Date.now(),
            type: ExpenseType.OTHER,
            relatedEmployeeId: selectedEmp?.id,
            recordedBy: deliveryEmployeeName,
            isEmployeeExpense: user?.role !== UserRole.ADMIN
          };
          setExpenses(prev => [...prev, newExpense]);
        }
      }
    } else {
      const cost = Number(deliveryCostPrice) || 0;
      if (cost > 0) {
        const expenseNote = deliveryExpenseReason 
          ? `${deliveryExpenseReason} (جهاز #${targetDeliveryDevice.id})`
          : `تكلفة صيانة جهاز #${targetDeliveryDevice.id}`;
          
        const newExpense: Expense = {
          id: `exp-${Date.now()}`,
          amount: cost,
          note: expenseNote,
          date: Date.now(),
          type: ExpenseType.MAINTENANCE_COST,
          relatedEmployeeId: activeEmployees.find(e => e.name === deliveryEmployeeName)?.id
        };
        setExpenses(prev => [...prev, newExpense]);
      }
    }

    const updated: Device = { 
      ...targetDeliveryDevice, 
      status: DeviceStatus.DELIVERED, 
      price: updatedPrice, 
      paymentMethod: targetDeliveryDevice.paymentMethod || PaymentMethod.CASH,
      shopName: deliveryShopName.trim() || targetDeliveryDevice.shopName || undefined,
      costPrice: !targetDeliveryDevice.isWarrantyReturn ? (Number(deliveryCostPrice) || targetDeliveryDevice.costPrice) : undefined,
      deliveredBy: deliveryEmployeeName || user?.name || 'Unknown',
      updatedDate: Date.now(), 
      deliveredDate: Date.now(),
      isWarrantyReturn: false,
      isDebtCancelled: false,
      debtPhone: isDebt ? deliveryDebtPhone.trim() : (targetDeliveryDevice.debtPhone || targetDeliveryDevice.phoneNumber),
      debtPaidAmount: isDebt ? (targetDeliveryDevice.debtPaidAmount || 0) : undefined,
      debtRemainingAmount: isDebt ? updatedDebtRemaining : undefined,
      debtPayments: isDebt ? (targetDeliveryDevice.debtPayments || []) : undefined,
      ...(targetDeliveryDevice.isWarrantyReturn && Number(warrantyCustomerAmount) > 0 ? {
        refundedBy: deliveryEmployeeName || user?.name || 'المدير العام',
        refundedDate: Date.now(),
        refundReason: returnAuthReason.trim()
      } : {})
    };
    setDevices(prev => prev.map(d => d.id === updated.id ? updated : d));
    setLastLocalChangeTs(Date.now());
    showToast(isDebt ? 'تم تسليم الجهاز بنظام الدين بنجاح' : 'تم تسليم الجهاز', 'success');
    setShowDeliveryModal(false); 
    setTargetDeliveryDevice(null);
    setDeliveryCostPrice('');
    setDeliveryEmployeeName('');
    setDeliveryExpenseReason('');
    setWarrantyCenterAmount('');
    setWarrantyCustomerAmount('');
    setDeliveryDebtPhone('');
    setDeliveryShopName('');
    setReturnAuthPin('');
    setReturnAuthReason('');
  };

  const handleSettleDebt = (
    device: Device, 
    amount: number, 
    method: PaymentMethod.CASH | PaymentMethod.CARD, 
    costPriceInput?: string, 
    expenseReasonInput?: string
  ) => {
    if (isMonitoringMode) return;
    if (amount <= 0) {
      showToast('يرجى إدخال مبلغ سداد صحيح', 'error');
      return;
    }
    const currentRemaining = typeof device.debtRemainingAmount === 'number' 
      ? device.debtRemainingAmount 
      : Math.max(0, (Number(device.price) || 0) - (Number(device.debtPaidAmount) || 0));

    if (amount > currentRemaining) {
      showToast(`مبلغ السداد أكبر من الدين المتبقي (${currentRemaining.toFixed(0)} ${currencySymbol})`, 'error');
      return;
    }

    const newPayment: DebtPayment = {
      id: `debt-pay-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      amount,
      date: Date.now(),
      method,
      receivedBy: user?.name || 'Unknown',
      note: debtSettleNote.trim() || undefined
    };

    const newPaidAmount = (Number(device.debtPaidAmount) || 0) + amount;
    const newRemainingAmount = Math.max(0, (Number(device.price) || 0) - newPaidAmount);

    let updatedCostPrice = device.costPrice;
    if (costPriceInput && Number(costPriceInput) > 0) {
      const parsedCost = Number(costPriceInput);
      updatedCostPrice = parsedCost;
      if (!device.costPrice || device.costPrice <= 0) {
        const expenseNote = expenseReasonInput?.trim() 
          ? `${expenseReasonInput.trim()} (دين جهاز #${device.id})`
          : `رأس مال صيانة دين جهاز #${device.id}`;
        const newExpense: Expense = {
          id: `exp-${Date.now()}`,
          amount: parsedCost,
          note: expenseNote,
          date: Date.now(),
          type: ExpenseType.MAINTENANCE_COST,
          relatedEmployeeId: user?.id
        };
        setExpenses(prev => [...prev, newExpense]);
      }
    }

    const updatedDevice: Device = {
      ...device,
      debtPaidAmount: newPaidAmount,
      debtRemainingAmount: newRemainingAmount,
      debtPayments: [...(device.debtPayments || []), newPayment],
      costPrice: updatedCostPrice,
      updatedDate: Date.now(),
      updatedAt: Date.now()
    };

    setDevices(prev => prev.map(d => d.id === updatedDevice.id ? updatedDevice : d));
    setLastLocalChangeTs(Date.now());
    
    showToast(`تم سداد مبلغ ${amount.toFixed(0)} ${currencySymbol} وإيداعه في (${method === PaymentMethod.CASH ? 'الكاش' : 'البطاقة'}) بنجاح`, 'success');
    
    setTargetDebtSettleDevice(null);
    setDebtSettleAmount('');
    setDebtSettleCostPrice('');
    setDebtSettleExpenseReason('');
    setDebtSettleNote('');
  };

  const confirmDelete = () => {
    if (deleteConfirmation.id && !isMonitoringMode) {
        setDevices(prev => prev.filter(d => d.id !== deleteConfirmation.id));
        setDeletedDeviceIds(prev => {
          const updated = [...prev, deleteConfirmation.id!];
          localStorage.setItem('mobifix_deleted_ids', JSON.stringify(updated));
          return updated;
        });
        setLastLocalChangeTs(Date.now());
        showToast('تم حذف الجهاز نهائياً');
        setDeleteConfirmation({show: false, id: null});
    }
  };

  const confirmExpenseDelete = () => {
    if (showExpenseDeleteConfirm.id && !isMonitoringMode) {
      setExpenses(prev => prev.filter(x => x.id !== showExpenseDeleteConfirm.id));
      setLastLocalChangeTs(Date.now());
      showToast('تم الحذف وارجاع المبلغ للخزينة');
      setShowExpenseDeleteConfirm({show: false, id: null});
    }
  };

  const confirmEmployeeDelete = () => {
    if (showEmployeeDeleteConfirm.id && !isMonitoringMode) {
      setEmployees(prev => prev.filter(e => e.id !== showEmployeeDeleteConfirm.id));
      setLastLocalChangeTs(Date.now());
      showToast('تم حذف الموظف بنجاح');
      setShowEmployeeDeleteConfirm({show: false, id: null});
    }
  };

  const refundedDevices = useMemo(() => {
    if (!Array.isArray(devices)) return [];
    return devices
      .filter(d => d && Boolean(d.refundedBy))
      .sort((a, b) => (b.refundedDate || b.updatedDate || 0) - (a.refundedDate || a.updatedDate || 0));
  }, [devices]);

  const confirmClearRefundLog = () => {
    if (isMonitoringMode) return;
    const now = Date.now();

    setDevices(prev => {
      if (!Array.isArray(prev)) return [];
      return prev.map(d => {
        if (!d || !Boolean(d.refundedBy)) return d;
        const cleaned: Device = { ...d, updatedDate: now, updatedAt: now };
        delete cleaned.refundedBy;
        delete cleaned.refundedDate;
        delete cleaned.refundReason;
        delete cleaned.refundedAmount;
        delete cleaned.droppedDebtAmount;
        return cleaned;
      });
    });

    setLastLocalChangeTs(now);
    setShowClearRefundLogConfirm(false);
    showToast('تم تفريغ بيانات صفحة سجل المرتجعات بالكامل فقط', 'success');
  };

  const filteredDevices = useMemo(() => {
    const TEN_DAYS_MS = 10 * 24 * 60 * 60 * 1000;
    const now = Date.now();
    const normalizePhoneDigits = (p: string) => (p || '').replace(/\D/g, '');
    const stripLeadingZeroOrCountry = (digits: string) => {
      const cc = settings.countryCode || '218';
      if (digits.startsWith(cc) && digits.length > cc.length + 6) return digits.slice(cc.length);
      if (digits.startsWith('0') && digits.length >= 9) return digits.slice(1);
      return digits;
    };

    return devices
      .filter(d => {
        const rawSearch = searchQuery.toLowerCase().trim();
        const ticketSearch = rawSearch.replace(/^#/, '');

        const isDeliveredOrRejected = d.status === DeviceStatus.DELIVERED || d.status === DeviceStatus.REJECTED;
        if (user?.role !== UserRole.ADMIN && isDeliveredOrRejected) {
          const statusTs = d.deliveredDate || d.updatedDate || d.receivedDate || 0;
          const isOlderThan10Days = statusTs > 0 && (now - statusTs) > TEN_DAYS_MS;
          if (isOlderThan10Days) {
            const isTicketMatch = Boolean(
              ticketSearch.length > 0 &&
              d.id &&
              d.id.toLowerCase() === ticketSearch
            );
            const searchDigits = normalizePhoneDigits(rawSearch);
            const devPhoneDigits = normalizePhoneDigits(d.phoneNumber || '');
            const devDebtPhoneDigits = normalizePhoneDigits(d.debtPhone || '');
            const isFullPhoneMatch = Boolean(
              searchDigits.length >= 7 &&
              ((devPhoneDigits && (searchDigits === devPhoneDigits || stripLeadingZeroOrCountry(searchDigits) === stripLeadingZeroOrCountry(devPhoneDigits))) ||
               (devDebtPhoneDigits && (searchDigits === devDebtPhoneDigits || stripLeadingZeroOrCountry(searchDigits) === stripLeadingZeroOrCountry(devDebtPhoneDigits))))
            );
            if (!isTicketMatch && !isFullPhoneMatch) {
              return false;
            }
          }
        }

        const matchesSearch = !rawSearch || (ticketSearch.length > 0 && d.id.toLowerCase().includes(ticketSearch)) || (d.customerName || '').toLowerCase().includes(rawSearch) || (d.phoneNumber || '').toLowerCase().includes(rawSearch) || (d.debtPhone || '').toLowerCase().includes(rawSearch) || (d.deviceModel || '').toLowerCase().includes(rawSearch);
        if (!matchesSearch) return false;
        switch (deviceFilter) {
          case 'online_booking': return d.status === DeviceStatus.ONLINE_BOOKING;
          case 'delivery_pickup': return !!d.isDeliveryPickup;
          case 'maintenance': return d.status === DeviceStatus.RECEIVED || d.status === DeviceStatus.IN_PROGRESS || d.status === DeviceStatus.WAITING;
          case 'ready': return d.status === DeviceStatus.READY;
          case 'delivered': return d.status === DeviceStatus.DELIVERED;
          case 'rejected': return d.status === DeviceStatus.REJECTED;
          default: return true;
        }
      })
      .sort((a, b) => {
        // Prioritize ONLINE_BOOKING then WAITING status
        if (a.status === DeviceStatus.ONLINE_BOOKING && b.status !== DeviceStatus.ONLINE_BOOKING) return -1;
        if (a.status !== DeviceStatus.ONLINE_BOOKING && b.status === DeviceStatus.ONLINE_BOOKING) return 1;

        if (a.status === DeviceStatus.WAITING && b.status !== DeviceStatus.WAITING) return -1;
        if (a.status !== DeviceStatus.WAITING && b.status === DeviceStatus.WAITING) return 1;

        if (deviceFilter === 'delivered') {
          const timeA = a.deliveredDate || a.receivedDate || 0;
          const timeB = b.deliveredDate || b.receivedDate || 0;
          return timeB - timeA;
        }
        return b.receivedDate - a.receivedDate;
      });
  }, [devices, deviceFilter, searchQuery, user?.role, settings.countryCode]);

  const cardBalance = useMemo(() => {
    if (!Array.isArray(devices) || !Array.isArray(expenses)) return 0;
    try {
      const totalCardRevenue = devices
        .filter(d => d && d.paymentMethod === PaymentMethod.CARD && (d.status === DeviceStatus.DELIVERED || d.isWarrantyReturn || (d.status === DeviceStatus.REJECTED && d.cardRefundPending)))
        .reduce((sum, dev) => sum + (Number(dev.price) || 0), 0);
      const totalDebtCardPayments = devices
        .filter(d => d && d.paymentMethod === PaymentMethod.DEBT && Array.isArray(d.debtPayments))
        .reduce((sum, dev) => {
          const pays = dev.debtPayments!.filter(p => p.method === PaymentMethod.CARD && !p.isRefunded).reduce((s, p) => s + (Number(p.amount) || 0), 0);
          return sum + pays;
        }, 0);
      const totalTransfers = expenses
        .filter(e => e && e.type === ExpenseType.CARD_TRANSFER)
        .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
      return totalCardRevenue + totalDebtCardPayments - totalTransfers;
    } catch (e) {
      console.error("Error calculating card balance:", e);
      return 0;
    }
  }, [devices, expenses]);

  const currentBalance = useMemo(() => {
    if (!Array.isArray(devices) || !Array.isArray(expenses)) return 0;
    try {
      const totalCashRevenue = devices
        .filter(d => d && (d.status === DeviceStatus.DELIVERED || d.isWarrantyReturn) && (d.paymentMethod === PaymentMethod.CASH || d.paymentMethod === PaymentMethod.SHOP))
        .reduce((sum, dev) => sum + (Number(dev.price) || 0), 0);
      const totalDebtCashPayments = devices
        .filter(d => d && d.paymentMethod === PaymentMethod.DEBT && Array.isArray(d.debtPayments))
        .reduce((sum, dev) => {
          const pays = dev.debtPayments!.filter(p => p.method === PaymentMethod.CASH && !p.isRefunded).reduce((s, p) => s + (Number(p.amount) || 0), 0);
          return sum + pays;
        }, 0);
      const totalTransfersFromCard = expenses
        .filter(e => e && e.type === ExpenseType.CARD_TRANSFER)
        .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
      const totalOutgoings = expenses
        .filter(e => e && e.type !== ExpenseType.CARD_TRANSFER)
        .reduce((sum, exp) => sum + (Number(exp.amount) || 0), 0);
      return totalCashRevenue + totalDebtCashPayments + totalTransfersFromCard - totalOutgoings;
    } catch (e) {
      console.error("Error calculating current balance:", e);
      return 0;
    }
  }, [devices, expenses]);

  const todayCashBalance = useMemo(() => {
    if (!Array.isArray(devices) || !Array.isArray(expenses)) return 0;
    try {
      const now = new Date();
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      const endOfDay = startOfDay + 24 * 60 * 60 * 1000 - 1;

      const totalCashRevenue = devices
        .filter(d => d && (d.status === DeviceStatus.DELIVERED || d.isWarrantyReturn) && d.deliveredDate && d.deliveredDate >= startOfDay && d.deliveredDate <= endOfDay && (d.paymentMethod === PaymentMethod.CASH || d.paymentMethod === PaymentMethod.SHOP))
        .reduce((sum, dev) => sum + (Number(dev.price) || 0), 0);

      const todayDebtCashPayments = devices
        .filter(d => d && d.paymentMethod === PaymentMethod.DEBT && Array.isArray(d.debtPayments))
        .reduce((sum, dev) => {
          const pays = dev.debtPayments!
            .filter(p => p.method === PaymentMethod.CASH && !p.isRefunded && p.date >= startOfDay && p.date <= endOfDay)
            .reduce((s, p) => s + (Number(p.amount) || 0), 0);
          return sum + pays;
        }, 0);

      const totalTransfersFromCard = expenses
        .filter(e => e && e.type === ExpenseType.CARD_TRANSFER && e.date >= startOfDay && e.date <= endOfDay)
        .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
      const totalOutgoings = expenses
        .filter(e => e && e.type !== ExpenseType.CARD_TRANSFER && e.date >= startOfDay && e.date <= endOfDay)
        .reduce((sum, exp) => sum + (Number(exp.amount) || 0), 0);
      
      return totalCashRevenue + todayDebtCashPayments + totalTransfersFromCard - totalOutgoings;
    } catch (e) {
      console.error("Error calculating today cash balance:", e);
      return 0;
    }
  }, [devices, expenses]);

  const totalRemainingDebts = useMemo(() => {
    if (!Array.isArray(devices)) return 0;
    try {
      return devices
        .filter(d => d && (d.status === DeviceStatus.DELIVERED || d.isWarrantyReturn) && !d.isDebtCancelled && d.paymentMethod === PaymentMethod.DEBT)
        .reduce((sum, d) => {
          const remaining = typeof d.debtRemainingAmount === 'number'
            ? d.debtRemainingAmount
            : Math.max(0, (Number(d.price) || 0) - (Number(d.debtPaidAmount) || 0));
          return sum + remaining;
        }, 0);
    } catch (e) {
      console.error("Error calculating total remaining debts:", e);
      return 0;
    }
  }, [devices]);

  const debtDevices = useMemo(() => {
    if (!Array.isArray(devices)) return [];
    return devices
      .filter(d => d && (d.status === DeviceStatus.DELIVERED || d.isWarrantyReturn || d.isDebtCancelled) && d.paymentMethod === PaymentMethod.DEBT)
      .sort((a, b) => {
        if (Boolean(a.isDebtCancelled) !== Boolean(b.isDebtCancelled)) {
          return a.isDebtCancelled ? 1 : -1;
        }
        const remA = a.isDebtCancelled ? 0 : (typeof a.debtRemainingAmount === 'number' ? a.debtRemainingAmount : Math.max(0, (Number(a.price) || 0) - (Number(a.debtPaidAmount) || 0)));
        const remB = b.isDebtCancelled ? 0 : (typeof b.debtRemainingAmount === 'number' ? b.debtRemainingAmount : Math.max(0, (Number(b.price) || 0) - (Number(b.debtPaidAmount) || 0)));
        if (remA > 0 && remB <= 0) return -1;
        if (remA <= 0 && remB > 0) return 1;
        return (b.deliveredDate || b.updatedDate || 0) - (a.deliveredDate || a.updatedDate || 0);
      });
  }, [devices]);

  const totalPaidDebts = useMemo(() => {
    if (!Array.isArray(debtDevices)) return 0;
    return debtDevices.reduce((sum, d) => {
      if (d.isDebtCancelled) return sum;
      return sum + (Number(d.debtPaidAmount) || 0);
    }, 0);
  }, [debtDevices]);

  const unpaidDebtCount = useMemo(() => {
    if (!Array.isArray(debtDevices)) return 0;
    return debtDevices.filter(d => {
      if (d.isDebtCancelled) return false;
      const remaining = typeof d.debtRemainingAmount === 'number'
        ? d.debtRemainingAmount
        : Math.max(0, (Number(d.price) || 0) - (Number(d.debtPaidAmount) || 0));
      return remaining > 0;
    }).length;
  }, [debtDevices]);

  const paidDebtCount = useMemo(() => {
    if (!Array.isArray(debtDevices)) return 0;
    return debtDevices.filter(d => {
      if (d.isDebtCancelled) return false;
      const remaining = typeof d.debtRemainingAmount === 'number'
        ? d.debtRemainingAmount
        : Math.max(0, (Number(d.price) || 0) - (Number(d.debtPaidAmount) || 0));
      return remaining <= 0;
    }).length;
  }, [debtDevices]);

  const availableDebtShops = useMemo(() => {
    const set = new Set<string>();
    debtDevices.forEach(d => {
      if (d.shopName && d.shopName.trim()) {
        set.add(d.shopName.trim());
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'ar'));
  }, [debtDevices]);

  const filteredDebtDevices = useMemo(() => {
    return debtDevices.filter(d => {
      const remaining = d.isDebtCancelled
        ? 0
        : (typeof d.debtRemainingAmount === 'number'
            ? d.debtRemainingAmount
            : Math.max(0, (Number(d.price) || 0) - (Number(d.debtPaidAmount) || 0)));
      
      // للموظفين: يتم عرض الديون المستحقة فقط دائماً ولا تظهر الديون المسددة أو الملغاة
      if (user?.role !== UserRole.ADMIN) {
        if (remaining <= 0 || d.isDebtCancelled) return false;
      } else {
        if (debtFilterTab === 'unpaid' && (remaining <= 0 || d.isDebtCancelled)) return false;
        if (debtFilterTab === 'paid' && (remaining > 0 || d.isDebtCancelled)) return false;
      }

      // فلترة المحلات
      if (debtShopFilter === 'shops_only') {
        if (!d.shopName || !d.shopName.trim()) return false;
      } else if (debtShopFilter === 'individuals_only') {
        if (d.shopName && d.shopName.trim()) return false;
      } else if (debtShopFilter !== 'all') {
        if (!d.shopName || d.shopName.trim().toLowerCase() !== debtShopFilter.trim().toLowerCase()) return false;
      }

      if (debtSearchQuery.trim()) {
        const q = debtSearchQuery.toLowerCase().trim();
        const matches = 
          (d.customerName && d.customerName.toLowerCase().includes(q)) ||
          (d.id && d.id.toLowerCase().includes(q)) ||
          (d.phoneNumber && d.phoneNumber.includes(q)) ||
          (d.debtPhone && d.debtPhone.includes(q)) ||
          (d.shopName && d.shopName.toLowerCase().includes(q)) ||
          (d.deviceModel && d.deviceModel.toLowerCase().includes(q));
        if (!matches) return false;
      }
      return true;
    });
  }, [debtDevices, debtFilterTab, debtSearchQuery, debtShopFilter, user?.role]);


  const reportStats = useMemo(() => {
    const now = Date.now();
    let startTs = 0;
    let endTs = now;
    if (reportRange === 'week') startTs = now - (7 * 24 * 60 * 60 * 1000);
    else if (reportRange === 'month') startTs = now - (30 * 24 * 60 * 60 * 1000);
    else if (reportRange === 'custom' && customStartDate) {
      startTs = new Date(customStartDate).getTime();
      endTs = customEndDate ? new Date(customEndDate).getTime() + (24 * 60 * 60 * 1000) : now;
    }

    if (!Array.isArray(devices) || !Array.isArray(expenses)) {
      return { revenue: 0, expenseSum: 0, profit: 0, count: 0, topModels: [], typeAnalysis: {}, cardBalanceGlobal: 0 };
    }

    try {
      const filteredRangeCashDevices = devices.filter(d => d && (d.status === DeviceStatus.DELIVERED || d.isWarrantyReturn) && (d.deliveredDate || 0) >= startTs && (d.deliveredDate || 0) <= endTs && (d.paymentMethod === PaymentMethod.CASH || d.paymentMethod === PaymentMethod.SHOP));
      const filteredRangeTransfers = expenses.filter(e => e && e.type === ExpenseType.CARD_TRANSFER && e.date >= startTs && e.date <= endTs);
      const filteredRangeExpenses = expenses.filter(e => e && e.type !== ExpenseType.CARD_TRANSFER && e.note !== PROFIT_WITHDRAW_NOTE && e.date >= startTs && e.date <= endTs);
      const revenue = filteredRangeCashDevices.reduce((s, d) => s + (Number(d.price) || 0), 0) + filteredRangeTransfers.reduce((s, e) => s + (Number(e.amount) || 0), 0);
      const expenseSum = filteredRangeExpenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
      
      const modelCounts: Record<string, number> = {};
      const rangeDeliveredAll = devices.filter(d => d && (d.status === DeviceStatus.DELIVERED || d.isWarrantyReturn) && (d.deliveredDate || 0) >= startTs && (d.deliveredDate || 0) <= endTs);
      rangeDeliveredAll.forEach(d => { const model = d.deviceModel || 'غير معروف'; modelCounts[model] = (modelCounts[model] || 0) + 1; });
      const topModels = Object.entries(modelCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);
      
      const categories = settings.maintenanceCategories || DEFAULT_CATEGORIES;
      const typeAnalysis: Record<string, Device[]> = {};
      categories.forEach(cat => { typeAnalysis[cat.name] = []; });
      typeAnalysis['أخرى'] = [];

      rangeDeliveredAll.forEach(d => {
        const desc = (d.issueDescription || '').toLowerCase();
        let assigned = false;
        for (const cat of categories) {
          if (cat.keywords.some(kw => desc.includes(kw.toLowerCase()))) {
            typeAnalysis[cat.name].push(d);
            assigned = true;
            break;
          }
        }
        if (!assigned) typeAnalysis['أخرى'].push(d);
      });

      // إحصائيات يومية للرسم البياني
      const dailyMap: Record<string, { date: string, revenue: number }> = {};
      const oneDay = 24 * 60 * 60 * 1000;
      
      // نملأ الأيام حتى لو مفيش فيها شغل عشان الرسم يطلع مظبوط
      for (let t = startTs; t <= endTs; t += oneDay) {
        if (Object.keys(dailyMap).length > 31) break; // بحد أقصى شهر عشان الزحمة
        const d = new Date(t);
        const label = `${d.getDate()}/${d.getMonth() + 1}`;
        dailyMap[label] = { date: label, revenue: 0 };
      }

      rangeDeliveredAll.forEach(d => {
        const date = new Date(d.deliveredDate || 0);
        const label = `${date.getDate()}/${date.getMonth() + 1}`;
        if (dailyMap[label]) {
          dailyMap[label].revenue += Number(d.price) || 0;
        }
      });

      const chartData = Object.values(dailyMap);

      return { revenue, expenseSum, profit: revenue - expenseSum, count: rangeDeliveredAll.length, topModels, typeAnalysis, cardBalanceGlobal: cardBalance || 0, chartData };
    } catch (e) {
      console.error("Error calculating report stats:", e);
      return { revenue: 0, expenseSum: 0, profit: 0, count: 0, topModels: [], typeAnalysis: {}, cardBalanceGlobal: 0, chartData: [] };
    }
  }, [devices, expenses, reportRange, customStartDate, customEndDate, cardBalance, settings.maintenanceCategories]);

  const handleUpdateLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isMonitoringMode) return;
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = async (re) => {
        const rawBase64 = re.target?.result as string;
        const normalizedLogo = await normalizeReceiptImage(rawBase64, 400);
        const nextSettings = { ...settings, logoUrl: normalizedLogo };
        setSettings(prev => {
          const updated = { ...prev, logoUrl: normalizedLogo };
          try {
            localStorage.setItem('mobifix_settings', JSON.stringify(updated));
          } catch {}
          return updated;
        });
        setLastLocalChangeTs(Date.now());
        const now = Date.now();
        setLastSettingsChangeTs(now);
        localStorage.setItem('mobifix_settings_change_ts', JSON.stringify(now));
        // رفع الشعار مباشرة إلى سجله الدائم المستقل في السحابة ليبقى محفوظاً هناك دائماً
        const uploaded = await uploadLogoToCloud(normalizedLogo, nextSettings);
        showToast(uploaded ? 'تم تحديث الشعار وحفظه في السحابة بشكل دائم' : 'تم تحديث الشعار بنجاح');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleWithdrawProfits = () => {
    if (isMonitoringMode) return;
    const balanceToWithdraw = Number(currentBalance);
    if (isNaN(balanceToWithdraw) || balanceToWithdraw <= 0) { 
      showToast('لا توجد أرباح متبقية لسحبها حالياً', 'info'); 
      return; 
    }
    setShowWithdrawConfirmModal(true);
  };

  const executeWithdrawProfits = () => {
    if (isMonitoringMode) return;
    const balanceToWithdraw = Number(currentBalance);
    const withdrawal: Expense = { 
      id: generateId(), 
      type: ExpenseType.OTHER, 
      amount: balanceToWithdraw, 
      date: Date.now(), 
      note: PROFIT_WITHDRAW_NOTE 
    };
    setExpenses(prev => [withdrawal, ...prev]);
    setLastLocalChangeTs(Date.now());
    showToast('تم سحب الأرباح وتصفير الخزينة بنجاح');
    setShowWithdrawConfirmModal(false);
  };

  const handleCardTransfer = () => {
    if (isMonitoringMode) return;
    const amt = Number(cardTransferAmount);
    if (!amt || amt <= 0) return;
    if (amt > cardBalance) {
      showToast('المبلغ المدخل أكبر من رصيد البطاقة المتاح', 'error');
      return;
    }
    const transfer: Expense = { id: generateId(), type: ExpenseType.CARD_TRANSFER, amount: amt, date: Date.now(), note: `سحب مبلغ من رصيد البطاقة وتحويله للكاش` };
    setExpenses(prev => [transfer, ...prev]);
    setLastLocalChangeTs(Date.now());
    setCardTransferAmount('');
    setShowCardTransferModal(false);
    showToast(`تم تحويل ${amt.toFixed(0)} د.ل من البطاقة إلى الكاش`);
  };

  const handleExportCustomersCSV = async () => {
    const uniqueMap = new Map<string, Device>();
    const visitCounts = new Map<string, number>();
    devices.forEach(d => {
      const phone = (d.phoneNumber || '').trim();
      if (!phone) return;
      visitCounts.set(phone, (visitCounts.get(phone) || 0) + 1);
      const existing = uniqueMap.get(phone);
      if (!existing || d.receivedDate > existing.receivedDate) uniqueMap.set(phone, d);
    });
    const headers = ['اسم الزبون', 'رقم الهاتف', 'عدد الزيارات', 'نوع الجهاز', 'الحالة', 'تاريخ آخر صيانة', 'نوع العطل', 'سعر الصيانة'];
    const rows = Array.from(uniqueMap.values()).map(d => {
      const phone = (d.phoneNumber || '').trim();
      return [d.customerName, `'${d.phoneNumber}`, (visitCounts.get(phone) || 0).toString(), d.deviceModel, d.status, formatDisplayDate(d.receivedDate), d.issueDescription.replace(/,/g, ' '), d.price.toFixed(0)];
    });
    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const csvFileName = `Mobifix_Customers_${new Date().toISOString().split('T')[0]}.csv`;
    await exportOrShareFile(blob, csvFileName, 'text/csv', 'سجل الزبائن CSV');
    showToast('تم تصدير سجل الزبائن بنجاح');
  };

  const handleBackupData = async () => {
    const data = {
      cloudUrl: settings.cloudUrl,
      cloudApiKey: settings.cloudApiKey,
      cloudSyncId: settings.cloudSyncId,
      cloudAccessCode: settings.cloudAccessCode,
      backupType: "cloud_config_only",
      timestamp: Date.now()
    };
    
    const now = new Date();
    const dateStr = now.toLocaleDateString('en-GB').replace(/\//g, '-');
    const timeStr = now.toLocaleTimeString('en-US', { hour12: true, hour: '2-digit', minute: '2-digit', second: '2-digit' }).replace(/:/g, '-');
    const formattedTimestamp = `${dateStr} - ${timeStr}`;
    const filename = `مراقبة المركز - ${formattedTimestamp}.json`;

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    await exportOrShareFile(blob, filename, 'application/json', 'ملف مراقبة المركز');
    showToast('تم اخذ نسخة محمية و مشفرة بالكامل', 'success');
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
        const file = e.target.files[0];
        if (file.name.endsWith('.json')) {
          setSelectedBackupFile(file);
        } else if (file.type.startsWith('image/')) {
          const reader = new FileReader();
          reader.onload = async re => {
            const rawBase64 = re.target?.result as string;
            const compressed = await compressImage(rawBase64);
            setAttachedImage(compressed);
          };
          reader.readAsDataURL(file);
        }
        e.target.value = '';
    }
  };

  const executeRestore = () => {
    if (!selectedBackupFile) return;
    enforceFullscreen();
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const data = JSON.parse(ev.target?.result as string);
        if (!data.cloudUrl || !data.cloudApiKey || !data.cloudSyncId) {
           showToast('ملف الإعدادات غير صالح أو ناقص', 'error');
           return;
        }
        setPendingRestoreData(data);
        
        if (!settings.cloudUrl || !settings.cloudApiKey) {
           setShowRestoreVerificationModal(true);
        } else {
           setSettings(prev => ({ ...prev, ...data })); 
           setIsRestoreSelectionMode(true);
           setShowCloudSettingsModal(true);
           fetchCloudVersions(); 
        }
      } catch (err) { showToast('ملف النسخة الاحتياطية غير صالح أو تالف', 'error'); }
    };
    reader.readAsText(selectedBackupFile);
  };

  const startRestoreActivation = () => {
    if (!pendingRestoreData) return;
    const data = pendingRestoreData;
    const newSettings = { 
        ...settings,
        cloudUrl: data.cloudUrl,
        cloudApiKey: data.cloudApiKey,
        cloudSyncId: data.cloudSyncId,
        cloudAccessCode: data.cloudAccessCode
    };
    setSettings(newSettings);
    localStorage.setItem('mobifix_settings', JSON.stringify(newSettings));
    setActivationType('restore');
    setActivationTimer(180);
    setShowRestoreVerificationModal(false);
    showToast('بياناتك المشفرة محمية', 'info', 6000);
  };

  const handleCopyAndWhatsApp = async () => {
    if (!selectedPrintDevice) return;
    setIsCopyingImage(true);
    try {
      const element = document.getElementById('receipt-to-print');
      if (!element) throw new Error("Receipt element not found");
      const canvas = await captureReceiptElementToCanvas(element, 4);
      canvas.toBlob(async (blob: Blob | null) => {
        if (!blob) throw new Error("Blob creation failed");
        try {
          if (isIOSDevice) {
            // على آيفون: فتح نافذة المشاركة النظامية مع خيار "حفظ الصورة" في ألبوم الصور فوراً
            await exportOrShareFile(blob, `فاتورة-${selectedPrintDevice.id}.png`, 'image/png', 'فاتورة الصيانة');
          } else if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
            const item = new ClipboardItem({ "image/png": blob });
            await navigator.clipboard.write([item]);
            showToast('تم نسخ الإيصال كصورة بنجاح');
          } else {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `فاتورة-${selectedPrintDevice.id}.png`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            showToast('تم حفظ صورة الفاتورة بنجاح');
          }
        } catch {
          try {
            await exportOrShareFile(blob, `فاتورة-${selectedPrintDevice.id}.png`, 'image/png', 'فاتورة الصيانة');
          } catch {}
        }

        const phone = (selectedPrintDevice.phoneNumber || '').trim();
        let num = phone.replace(/\D/g, '');
        if (num.startsWith('0')) num = '218' + num.substring(1);

        const isMulti = Array.isArray(selectedPrintDevicesGroup) && selectedPrintDevicesGroup.length > 1;
        const messageText = isMulti
          ? `*━━━━━━━━━━━━━━━━━━*
*إيصال صيانة جديد - ${settings.centerName}*
*━━━━━━━━━━━━━━━━━━*

النوع: فاتورة صيانة (${selectedPrintDevicesGroup!.length} أجهزة)
${selectedPrintDevicesGroup!.map((d, i) => `• جهاز ${i + 1}: ${d.deviceModel} (*#${d.id}*) — ${Number(d.price || 0).toFixed(0)} ${currencySymbol}`).join('\n')}

إجمالي الحساب: *${selectedPrintDevicesGroup!.reduce((s, d) => s + (Number(d.price) || 0), 0).toFixed(0)} ${currencySymbol}*

⚠️ *تنبيه:* المركز غير مسؤول علي الجهاز بعد مرور 4 أيام`
          : `*━━━━━━━━━━━━━━━━━━*
*إيصال صيانة جديد - ${settings.centerName}*
*━━━━━━━━━━━━━━━━━━*

النوع: فاتورة صيانة
رقم التذكرة: *#${selectedPrintDevice.id}*
الجهاز: ${selectedPrintDevice.deviceModel}
الحساب: ${selectedPrintDevice.price} ${currencySymbol}

⚠️ *تنبيه:* المركز غير مسؤول علي الجهاز بعد مرور 4 أيام`;

        openWhatsAppSafely(num, messageText);
      }, 'image/png');
    } catch (error) { showToast('خطأ في تحويل الإيصال لصورة', 'error'); }
    finally { setIsCopyingImage(false); }
  };

  const exitFullscreenSafely = async () => {
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {}
  };

  const buildEscPosBandedPayload = async (element: HTMLElement, paperW: string): Promise<Uint8Array[] | null> => {
    try {
      const targetWidthDots = paperW === '58mm' ? 384 : 576;
      const sourceCanvas = await captureReceiptElementToCanvas(element, 2);

      const scaleFactor = targetWidthDots / sourceCanvas.width;
      const targetHeightDots = Math.max(1, Math.round(sourceCanvas.height * scaleFactor));

      const printCanvas = document.createElement('canvas');
      printCanvas.width = targetWidthDots;
      printCanvas.height = targetHeightDots;
      const ctx = printCanvas.getContext('2d');
      if (!ctx) return null;

      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, targetWidthDots, targetHeightDots);
      ctx.drawImage(sourceCanvas, 0, 0, targetWidthDots, targetHeightDots);

      const imgData = ctx.getImageData(0, 0, targetWidthDots, targetHeightDots).data;
      const bytesPerRow = targetWidthDots / 8;

      const bands: Uint8Array[] = [];
      // تهيئة الطابعة وتوسيط الطباعة
      bands.push(new Uint8Array([0x1b, 0x40, 0x1b, 0x61, 0x01]));

      // تقسيم الصورة إلى شرائح أفقية (96 سطر لكل دفعة) لضمان عدم امتلاء ذاكرة الطابعة الحرارية في جميع الموديلات
      const rowsPerBand = 96;
      for (let startY = 0; startY < targetHeightDots; startY += rowsPerBand) {
        const bandHeight = Math.min(rowsPerBand, targetHeightDots - startY);
        const bandBitmap = new Uint8Array(bytesPerRow * bandHeight);

        for (let y = 0; y < bandHeight; y++) {
          const globalY = startY + y;
          for (let xByte = 0; xByte < bytesPerRow; xByte++) {
            let byteVal = 0;
            for (let bit = 0; bit < 8; bit++) {
              const x = xByte * 8 + bit;
              const idx = (globalY * targetWidthDots + x) * 4;
              const r = imgData[idx];
              const g = imgData[idx + 1];
              const b = imgData[idx + 2];
              const a = imgData[idx + 3];
              const lum = a < 128 ? 255 : 0.299 * r + 0.587 * g + 0.114 * b;
              if (lum < 165) {
                byteVal |= 1 << (7 - bit);
              }
            }
            bandBitmap[y * bytesPerRow + xByte] = byteVal;
          }
        }

        const xL = bytesPerRow & 0xff;
        const xH = (bytesPerRow >> 8) & 0xff;
        const yL = bandHeight & 0xff;
        const yH = (bandHeight >> 8) & 0xff;

        const bandHeader = new Uint8Array([0x1d, 0x76, 0x30, 0x00, xL, xH, yL, yH]);
        const bandPacket = new Uint8Array(bandHeader.length + bandBitmap.length);
        bandPacket.set(bandHeader, 0);
        bandPacket.set(bandBitmap, bandHeader.length);
        bands.push(bandPacket);
      }

      // تغذية الورق وقص الفاتورة
      bands.push(new Uint8Array([0x1b, 0x64, 0x04, 0x1d, 0x56, 0x42, 0x00]));
      return bands;
    } catch {
      return null;
    }
  };

  const connectBluetoothPrinter = async () => {
    await exitFullscreenSafely();

    if (typeof navigator === 'undefined' || !(navigator as any).bluetooth) {
      showToast('متصفحك الحالي يطبع مباشرة عبر نظام الجهاز — اضغط (طباعة) أو (تطبيق الطابعة) مباشرة دون الحاجة لربط البلوتوث هنا', 'info', 6000);
      return;
    }
    try {
      const printerServiceUuids = [
        '000018f0-0000-1000-8000-00805f9b34fb',
        'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
        '49535343-fe7d-4ae5-8fa9-9fafd205e455',
        '0000ff00-0000-1000-8000-00805f9b34fb',
        '0000ffe0-0000-1000-8000-00805f9b34fb',
        '0000ae30-0000-1000-8000-00805f9b34fb',
        '0000fee7-0000-1000-8000-00805f9b34fb',
        '0000fff0-0000-1000-8000-00805f9b34fb',
        '00001101-0000-1000-8000-00805f9b34fb',
        '0000ff10-0000-1000-8000-00805f9b34fb',
        '0000ffe5-0000-1000-8000-00805f9b34fb',
        'generic_access'
      ];
      const dev = await (navigator as any).bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: printerServiceUuids
      });
      bluetoothPrinterDeviceRef.current = dev;
      bluetoothPrinterCharRef.current = null;
      setConnectedBluetoothPrinterName(dev.name || 'طابعة بلوتوث حرارية');

      if (dev.addEventListener) {
        dev.addEventListener('gattserverdisconnected', () => {
          bluetoothPrinterCharRef.current = null;
        });
      }

      if (dev.gatt) {
        try {
          const server = await dev.gatt.connect();
          const services = await server.getPrimaryServices();
          for (const service of services) {
            const chars = await service.getCharacteristics();
            for (const ch of chars) {
              if (ch.properties?.writeWithoutResponse || ch.properties?.write) {
                bluetoothPrinterCharRef.current = ch;
                break;
              }
            }
            if (bluetoothPrinterCharRef.current) break;
          }
        } catch {}
      }
      showToast(`تم ربط طابعة البلوتوث بنجاح: ${dev.name || 'طابعة حرارية'}`, 'success');
    } catch (e: any) {
      if (e?.name === 'NotFoundError' || (e?.message && String(e.message).includes('cancelled'))) {
        return;
      }
      const errMsg = String(e?.message || '').toLowerCase();
      const isInIframe = (() => {
        try { return window.self !== window.top; } catch { return true; }
      })();
      if (e?.name === 'SecurityError' || errMsg.includes('permissions policy') || errMsg.includes('disallowed') || isInIframe) {
        showToast('نافذة المعاينة تمنع فتح البلوتوث المباشر؛ افتح المنظومة في صفحة متصفح مستقلة أو اضغط (طباعة) للطباعة عبر نظام الجهاز', 'info', 7000);
      } else {
        showToast('تأكد من تشغيل البلوتوث، أو اضغط (طباعة) مباشرة إذا كانت الطابعة مقترنة في إعدادات الجهاز', 'warning', 6000);
      }
    }
  };

  const connectUsbOrSerialPrinter = async () => {
    await exitFullscreenSafely();
    const nav = typeof navigator !== 'undefined' ? (navigator as any) : {};

    // 1. محاولة الربط عبر WebUSB للطابعات السلكية المباشرة
    if (nav.usb) {
      try {
        const device = await nav.usb.requestDevice({ filters: [] });
        await device.open();
        if (device.configuration === null) {
          await device.selectConfiguration(1);
        }
        let foundInterface = 0;
        let foundEndpoint = 1;
        const interfaces = device.configuration?.interfaces || [];
        for (const iface of interfaces) {
          for (const alt of iface.alternates || []) {
            const outEp = (alt.endpoints || []).find((ep: any) => ep.direction === 'out');
            if (outEp) {
              foundInterface = iface.interfaceNumber;
              foundEndpoint = outEp.endpointNumber;
              break;
            }
          }
        }
        await device.claimInterface(foundInterface);
        usbPrinterDeviceRef.current = device;
        usbPrinterEndpointRef.current = { interfaceNumber: foundInterface, endpointNumber: foundEndpoint };
        setConnectedUsbPrinterName(device.productName || 'طابعة USB حرارية');
        showToast(`تم ربط طابعة USB بنجاح: ${device.productName || 'طابعة حرارية'}`, 'success');
        return;
      } catch (usbErr: any) {
        const msg = String(usbErr?.message || '').toLowerCase();
        if (usbErr?.name === 'SecurityError' || msg.includes('permissions policy') || msg.includes('disallowed')) {
          showToast('الطابعة السلكية المعرّفة في الكمبيوتر لا تحتاج لربط هنا — اضغط (طباعة تجريبية الآن) أو (طباعة) واختر الطابعة مباشرة', 'info', 7000);
          return;
        }
        // إذا لم يختر من WebUSB وكان Web Serial متاحاً (لمنافذ COM وبلوتوث الويندوز)، نجرب Web Serial
      }
    }

    // 2. محاولة الربط عبر Web Serial (منافذ COM لطابعات البلوتوث الكلاسيكي أو USB Serial في الكمبيوتر)
    if (nav.serial) {
      try {
        const port = await nav.serial.requestPort();
        await port.open({ baudRate: 9600 });
        serialPrinterPortRef.current = port;
        setConnectedUsbPrinterName('طابعة منفذ (USB / COM)');
        showToast('تم ربط طابعة المنفذ التسلسلي (USB / COM) بنجاح', 'success');
        return;
      } catch (serialErr: any) {
        if (serialErr?.name === 'NotFoundError') {
          showToast('إذا كانت الطابعة معرّفة في الويندوز، اضغط (طباعة) مباشرة دون الحاجة لربطها من هنا', 'info', 6000);
          return;
        }
      }
    }

    showToast('طابعات الكمبيوتر (USB أو بلوتوث الويندوز) تعمل تلقائياً عند الضغط على زر (طباعة) واختيار اسم الطابعة', 'info', 6000);
  };

  const printReceiptViaWebBluetooth = async (element: HTMLElement): Promise<boolean> => {
    try {
      let char = bluetoothPrinterCharRef.current;
      const dev = bluetoothPrinterDeviceRef.current;
      if (!dev) return false;

      if ((!char || !dev.gatt?.connected) && dev.gatt) {
        const server = dev.gatt.connected ? dev.gatt : await dev.gatt.connect();
        const services = await server.getPrimaryServices();
        for (const service of services) {
          const chars = await service.getCharacteristics();
          for (const ch of chars) {
            if (ch.properties?.writeWithoutResponse || ch.properties?.write) {
              char = ch;
              bluetoothPrinterCharRef.current = ch;
              break;
            }
          }
          if (char) break;
        }
      }
      if (!char) return false;

      const activeCfg = (showPrinterSettingsModal ? tempReceiptSettings : settings.receiptSettings) || DEFAULT_RECEIPT_SETTINGS;
      const paperW = activeCfg.paperWidth || '75mm';
      const bands = await buildEscPosBandedPayload(element, paperW);
      if (!bands) return false;

      const chunkSize = 100;
      for (const band of bands) {
        for (let i = 0; i < band.length; i += chunkSize) {
          const chunk = band.slice(i, i + chunkSize);
          if (char.properties?.writeWithoutResponse && char.writeValueWithoutResponse) {
            await char.writeValueWithoutResponse(chunk);
          } else {
            await char.writeValue(chunk);
          }
        }
        await new Promise(r => setTimeout(r, 4));
      }

      return true;
    } catch {
      return false;
    }
  };

  const printReceiptViaUsbOrSerial = async (element: HTMLElement): Promise<boolean> => {
    try {
      const activeCfg = (showPrinterSettingsModal ? tempReceiptSettings : settings.receiptSettings) || DEFAULT_RECEIPT_SETTINGS;
      const paperW = activeCfg.paperWidth || '75mm';
      const bands = await buildEscPosBandedPayload(element, paperW);
      if (!bands) return false;

      if (usbPrinterDeviceRef.current) {
        const dev = usbPrinterDeviceRef.current;
        if (!dev.opened) await dev.open();
        const ep = usbPrinterEndpointRef.current.endpointNumber || 1;
        for (const band of bands) {
          await dev.transferOut(ep, band);
        }
        return true;
      }

      if (serialPrinterPortRef.current && serialPrinterPortRef.current.writable) {
        const writer = serialPrinterPortRef.current.writable.getWriter();
        try {
          for (const band of bands) {
            await writer.write(band);
          }
        } finally {
          writer.releaseLock();
        }
        return true;
      }

      return false;
    } catch {
      return false;
    }
  };

  const copyTextToClipboardSafely = (text: string) => {
    if (!text) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).catch(() => {});
      }
    } catch {}
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;pointer-events:none;';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      document.execCommand('copy');
      document.body.removeChild(ta);
    } catch {}
  };

  const getCurrentPrintTicketId = (isPreviewTest: boolean = false): string => {
    if (isPreviewTest || !selectedPrintDevice) return '1085';
    return (selectedPrintDevicesGroup && selectedPrintDevicesGroup.length > 1)
      ? selectedPrintDevicesGroup.map(d => d.id).join(' - ')
      : String(selectedPrintDevice.id);
  };

  const prepareReceiptArtifact = async (isPreviewTest: boolean = false) => {
    const targetEl = isPreviewTest
      ? (document.getElementById('preview-receipt-element') || document.getElementById('dedicated-print-receipt'))
      : (document.getElementById('receipt-to-print') || document.getElementById('dedicated-print-receipt'));
    if (!targetEl) return null;

    const canvas = await captureReceiptElementToCanvas(targetEl, 3);
    const dataUrl = canvas.toDataURL('image/png');
    const blob: Blob | null = await new Promise(resolve => canvas.toBlob(b => resolve(b), 'image/png'));
    if (!blob) return null;

    const ticketId = getCurrentPrintTicketId(isPreviewTest);
    const fileName = !isPreviewTest && selectedPrintDevice ? `فاتورة-${selectedPrintDevice.id}.png` : 'فاتورة-صيانة.png';
    const file = new File([blob], fileName, { type: 'image/png' });
    const artifact = { blob, file, dataUrl, fileName, ticketId };
    preGeneratedReceiptRef.current = artifact;
    return artifact;
  };

  useEffect(() => {
    if (!showPrintModal || !selectedPrintDevice) {
      return;
    }
    preGeneratedReceiptRef.current = null;
    const timer = setTimeout(() => {
      prepareReceiptArtifact(false).catch(() => {});
    }, 120);
    return () => clearTimeout(timer);
  }, [showPrintModal, selectedPrintDevice, selectedPrintDevicesGroup, settings.receiptSettings]);

  const downloadReceiptImageDirectly = async (isPreviewTest: boolean = false) => {
    let artifact = preGeneratedReceiptRef.current;
    if (!artifact) {
      artifact = await prepareReceiptArtifact(isPreviewTest);
    }
    if (!artifact) return false;
    return await exportOrShareFile(artifact.blob, artifact.fileName, 'image/png', 'فاتورة الصيانة');
  };

  const shareReceiptToPrinterApp = async (isPreviewTest: boolean = false) => {
    // 1. نسخ رقم التذكرة فوراً مثل زر الطباعة تماماً
    const idsToCopy = getCurrentPrintTicketId(isPreviewTest);
    copyTextToClipboardSafely(idsToCopy);

    // 2. فتح نافذة تطبيق الطابعة الحرارية (MLabel وغيره) فوراً بدون أي انتظار أو تعطيل
    setPrinterAppModalPreviewMode(isPreviewTest);
    setShowPrinterAppModal(true);
    showToast(`تم نسخ رقم التذكرة (#${idsToCopy}) لتتمكن من لصقه في برنامج الطابعة`, 'success');

    // 3. تجهيز صورة الفاتورة الواضحة في الخلفية إن لم تكن جاهزة
    if (!preGeneratedReceiptRef.current || isPreviewTest) {
      setIsSharingReceiptImg(true);
      try {
        await prepareReceiptArtifact(isPreviewTest);
      } catch {} finally {
        setIsSharingReceiptImg(false);
      }
    }
  };

  const handleNativeSystemShareFromModal = async () => {
    const idsToCopy = getCurrentPrintTicketId(printerAppModalPreviewMode);
    copyTextToClipboardSafely(idsToCopy);

    let artifact = preGeneratedReceiptRef.current;
    if (!artifact) {
      setIsSharingReceiptImg(true);
      try {
        artifact = await prepareReceiptArtifact(printerAppModalPreviewMode);
      } finally {
        setIsSharingReceiptImg(false);
      }
    }
    if (!artifact) {
      showToast('تم نسخ رقم التذكرة بنجاح', 'success');
      return;
    }

    if (typeof navigator !== 'undefined' && (navigator as any).share) {
      try {
        if ((navigator as any).canShare?.({ files: [artifact.file] })) {
          await (navigator as any).share({
            files: [artifact.file],
            title: artifact.fileName,
            text: `#${idsToCopy}`
          });
          return;
        }
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
      }
    }

    await downloadReceiptImageDirectly(printerAppModalPreviewMode);
    showToast(`تم حفظ صورة الفاتورة ونسخ رقم التذكرة (#${idsToCopy})`, 'success');
  };

  const executeActualReceiptPrint = (testMode: boolean = false) => {
    setIsTestPrintMode(testMode);
    setTimeout(async () => {
      await exitFullscreenSafely();

      const receiptEl = document.getElementById('dedicated-print-receipt');
      const activeCfg = (showPrinterSettingsModal || testMode ? tempReceiptSettings : settings.receiptSettings) || DEFAULT_RECEIPT_SETTINGS;
      const paperW = activeCfg.paperWidth === '58mm' ? '58mm' : activeCfg.paperWidth === '80mm' ? '80mm' : '75mm';

      // ضبط مقاس ورق الطابعة الحرارية ديناميكياً لجميع المتصفحات
      let pageStyleEl = document.getElementById('dynamic-thermal-print-style') as HTMLStyleElement | null;
      if (!pageStyleEl) {
        pageStyleEl = document.createElement('style');
        pageStyleEl.id = 'dynamic-thermal-print-style';
        document.head.appendChild(pageStyleEl);
      }
      pageStyleEl.innerHTML = `@media print { @page { size: ${paperW} auto; margin: 0mm; } #dedicated-print-receipt { width: ${paperW} !important; max-width: ${paperW} !important; } }`;

      // 1. الطباعة عبر طابعة البلوتوث المباشرة (إن كانت متصلة)
      if (receiptEl && bluetoothPrinterDeviceRef.current) {
        const printedByBt = await printReceiptViaWebBluetooth(receiptEl);
        if (printedByBt) {
          showToast('تم إرسال الفاتورة وطباعتها عبر طابعة البلوتوث بنجاح', 'success');
          return;
        }
      }

      // 2. الطباعة عبر طابعة USB / COM المباشرة (إن كانت متصلة)
      if (receiptEl && (usbPrinterDeviceRef.current || serialPrinterPortRef.current)) {
        const printedByUsb = await printReceiptViaUsbOrSerial(receiptEl);
        if (printedByUsb) {
          showToast('تم إرسال الفاتورة وطباعتها عبر طابعة USB بنجاح', 'success');
          return;
        }
      }

      // 3. دعم الجسر البرمجي المباشر لتطبيقات Sketchware وأجهزة POS الأندرويد (JavaScriptInterface)
      const w = window as any;
      if (w.Android && typeof w.Android.print === 'function') {
        try {
          w.Android.print();
          return;
        } catch {}
      }
      if (w.Android && typeof w.Android.printReceipt === 'function' && receiptEl) {
        try {
          const canvas = await captureReceiptElementToCanvas(receiptEl, 2);
          w.Android.printReceipt(canvas.toDataURL('image/png'));
          return;
        } catch {}
      }

      // 4. الطباعة الشاملة عبر نظام الجهاز (تعمل على جميع المتصفحات: كروم، سفاري، فايرفوكس، إيدج، للكمبيوتر USB/بلوتوث وللهاتف)
      const originalTitle = document.title;
      document.title = !testMode && selectedPrintDevice ? `فاتورة-${selectedPrintDevice.id}` : 'فاتورة-صيانة';
      try {
        window.focus();
      } catch {}
      window.print();
      document.title = originalTitle;
    }, 200);
  };

  const handlePrintReceipt = () => { 
    if (!selectedPrintDevice) return;
    const idsToCopy = getCurrentPrintTicketId(false);
    copyTextToClipboardSafely(idsToCopy);
    setIsTestPrintMode(false);
    setShowPrintModal(false);

    // على أجهزة آيفون: فتح نافذة الطباعة المباشرة (AirPrint) فوراً بدون نافذة التعليمات الوسيطة
    if (isIOSDevice) {
      executeActualReceiptPrint(false);
      return;
    }

    setShowPrinterInstructions(true);
  };

  const handleDownloadFullGuide = () => {
    const guideHtml = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>دليل مميزات وتشغيل منظومة Mobifix PRO</title>
<link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@300;400;500;700;900&display=swap" rel="stylesheet">
<style>
* { box-sizing: border-box; margin: 0; padding: 0; }

:root {
  --teal: #0d9488;
  --teal-dark: #0f766e;
  --teal-deeper: #134e4a;
  --teal-light: #f0fdfa;
  --teal-mid: #ccfbf1;
  --gold: #f59e0b;
  --gold-light: #fffbeb;
  --red: #ef4444;
  --red-light: #fef2f2;
  --green: #22c55e;
  --green-light: #f0fdf4;
  --slate: #0f172a;
  --slate-mid: #1e293b;
  --slate-light: #f8fafc;
  --border: #e2e8f0;
  --text: #334155;
  --text-light: #64748b;
}

body {
  font-family: 'Tajawal', sans-serif;
  background: #f1f5f9;
  color: var(--text);
  min-height: 100vh;
  padding-bottom: 60px;
}

/* ===== HEADER ===== */
.page-header {
  background: linear-gradient(135deg, var(--slate) 0%, var(--teal-deeper) 100%);
  padding: 60px 20px 50px;
  text-align: center;
  position: relative;
  overflow: hidden;
}
.page-header::before {
  content: '';
  position: absolute;
  inset: 0;
  background: url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.03'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E");
}
.page-header .badge {
  display: inline-block;
  background: rgba(13,148,136,0.2);
  border: 1px solid rgba(13,148,136,0.5);
  color: #2dd4bf;
  padding: 6px 20px;
  border-radius: 30px;
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 0.5px;
  margin-bottom: 20px;
  position: relative;
}
.page-header h1 {
  color: #fff;
  font-size: clamp(24px, 5vw, 36px);
  font-weight: 900;
  margin-bottom: 12px;
  position: relative;
  line-height: 1.3;
}
.page-header p {
  color: rgba(255,255,255,0.7);
  font-size: 15px;
  position: relative;
  max-width: 600px;
  margin: 0 auto;
}

/* ===== NAVIGATION TABS ===== */
.steps-nav {
  background: white;
  box-shadow: 0 2px 12px rgba(0,0,0,0.08);
  position: sticky;
  top: 0;
  z-index: 100;
  overflow-x: auto;
}
.steps-nav-inner {
  display: flex;
  max-width: 960px;
  margin: 0 auto;
  padding: 0 15px;
  justify-content: space-between;
  min-width: 680px;
}
.nav-step {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 18px 24px;
  font-size: 13px;
  font-weight: 800;
  color: #94a3b8;
  white-space: nowrap;
  cursor: pointer;
  border-bottom: 4px solid transparent;
  transition: all 0.2s;
  flex: 1;
  justify-content: center;
}
.nav-step.active {
  color: var(--teal-dark);
  border-bottom-color: var(--teal-dark);
}
.nav-step .num {
  width: 28px; height: 28px;
  border-radius: 50%;
  background: #f1f5f9;
  display: flex; align-items: center; justify-content: center;
  font-size: 12px; font-weight: 900;
  transition: all 0.2s;
}
.nav-step.active .num {
  background: var(--teal-dark);
  color: white;
}

/* ===== CONTAINER ===== */
.container {
  max-width: 960px;
  margin: 0 auto;
  padding: 30px 15px;
}

/* ===== STEP CARD (PANELS) ===== */
.step-card {
  background: white;
  border-radius: 24px;
  overflow: hidden;
  box-shadow: 0 4px 25px rgba(0,0,0,0.06);
  border: 1px solid var(--border);
  margin-bottom: 24px;
  display: none;
}
.step-card.active {
  display: block;
  animation: slideIn 0.3s ease;
}
@keyframes slideIn {
  from { opacity: 0; transform: translateY(16px); }
  to { opacity: 1; transform: translateY(0); }
}

.step-card-header {
  background: linear-gradient(135deg, var(--teal-deeper), var(--teal-dark));
  padding: 30px;
  display: flex;
  align-items: center;
  gap: 20px;
}
.step-num-big {
  width: 56px; height: 56px;
  background: rgba(255,255,255,0.15);
  border: 2px solid rgba(255,255,255,0.3);
  border-radius: 16px;
  display: flex; align-items: center; justify-content: center;
  font-size: 24px; font-weight: 900; color: white;
  flex-shrink: 0;
}
.step-card-header h2 {
  color: white;
  font-size: 22px;
  font-weight: 900;
  margin-bottom: 4px;
}
.step-card-header p {
  color: rgba(255,255,255,0.7);
  font-size: 13.5px;
}

.step-card-body {
  padding: 35px;
}

/* ===== INNER SECTION CARDS ===== */
.inner-step {
  background: var(--slate-light);
  border: 1px solid var(--border);
  border-radius: 18px;
  padding: 24px;
  margin-bottom: 20px;
  transition: all 0.3s;
}
.inner-step:hover {
  border-color: var(--teal-mid);
  box-shadow: 0 4px 15px rgba(13,148,136,0.03);
}
.inner-step-title {
  display: flex;
  align-items: center;
  gap: 12px;
  font-weight: 900;
  font-size: 16px;
  color: var(--slate);
  margin-bottom: 14px;
  border-right: 4px solid var(--teal);
  padding-right: 12px;
}
.inner-step-title .icon {
  width: 36px; height: 36px;
  border-radius: 10px;
  background: var(--teal-light);
  color: var(--teal-dark);
  display: flex; align-items: center; justify-content: center;
  font-size: 18px;
  flex-shrink: 0;
}
.inner-step p {
  font-size: 14px;
  color: var(--text);
  line-height: 1.8;
  margin-bottom: 12px;
}
.inner-step ul {
  padding-right: 20px;
  margin-bottom: 12px;
}
.inner-step li {
  font-size: 14px;
  color: var(--text-light);
  line-height: 1.9;
  margin-bottom: 8px;
}
.inner-step li strong {
  color: var(--slate-mid);
  font-weight: 700;
}

/* ===== ALERTS & BADGES ===== */
.alert {
  padding: 16px 20px;
  border-radius: 14px;
  margin: 20px 0;
  font-size: 14.5px;
  font-weight: 700;
  display: flex;
  align-items: flex-start;
  gap: 14px;
  line-height: 1.7;
}
.alert-icon { font-size: 22px; flex-shrink: 0; }
.alert-info { background: var(--teal-light); border: 1.5px solid var(--teal-mid); color: var(--teal-deeper); }
.alert-success { background: var(--green-light); border: 1.5px solid #bbf7d0; color: #166534; }
.alert-warn { background: var(--gold-light); border: 1.5px solid #fde68a; color: #78350f; }

/* ===== BUTTON STYLE DISPLAY ===== */
.button-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: var(--slate-light);
  border: 1px solid var(--border);
  padding: 6px 14px;
  border-radius: 8px;
  font-size: 12.5px;
  font-weight: 800;
  color: var(--slate-mid);
}
.button-badge.btn-teal { background: #0f766e; color: white; border-color: #0f766e; }
.button-badge.btn-blue { background: #2563eb; color: white; border-color: #2563eb; }
.button-badge.btn-green { background: #16a34a; color: white; border-color: #16a34a; }
.button-badge.btn-red { background: #dc2626; color: white; border-color: #dc2626; }
.button-badge.btn-orange { background: #ea580c; color: white; border-color: #ea580c; }
.button-badge.btn-slate { background: #1e293b; color: white; border-color: #1e293b; }

/* ===== FOOTER BOX ===== */
.footer-box {
  background: var(--slate-mid);
  border-radius: 24px;
  padding: 35px;
  margin-top: 30px;
  text-align: center;
  color: white;
}
.footer-box h3 { font-size: 19px; font-weight: 900; margin-bottom: 12px; }
.footer-box p { font-size: 14px; color: rgba(255,255,255,0.6.5); line-height: 1.8; }

/* ===== NAV BUTTONS ===== */
.nav-btns {
  display: flex;
  gap: 12px;
  margin-top: 30px;
  padding-top: 25px;
  border-top: 2px dashed var(--border);
}
.btn-next {
  flex: 1;
  background: var(--teal-dark);
  color: white;
  border: none;
  padding: 16px;
  border-radius: 14px;
  font-size: 16px; font-weight: 950;
  font-family: 'Tajawal', sans-serif;
  cursor: pointer;
  transition: all 0.2s;
  display: flex; align-items: center; justify-content: center; gap: 8px;
}
.btn-next:hover { background: var(--teal-deeper); transform: translateY(-1px); }
.btn-prev {
  background: white;
  color: var(--text-light);
  border: 2px solid var(--border);
  padding: 16px 28px;
  border-radius: 14px;
  font-size: 15px; font-weight: 800;
  font-family: 'Tajawal', sans-serif;
  cursor: pointer;
  transition: all 0.2s;
}
.btn-prev:hover { border-color: var(--teal-dark); color: var(--teal-dark); }

@media (max-width: 768px) {
  .steps-nav-inner { padding: 0 5px; }
  .nav-step { padding: 14px 10px; font-size: 11px; gap: 6px; }
  .nav-step .num { width: 22px; height: 22px; font-size: 10px; }
  .step-card-body { padding: 20px 15px; }
  .step-card-header { padding: 20px 15px; }
  .inner-step { padding: 18px; }
}
</style>
</head>
<body>

<div class="page-header">
  <div class="badge">✨ دليل رسمي — شرح كافة المميزات وطريقة التشغيل</div>
  <h1>دليل مستخدم منظومة Mobifix PRO الشامل 📱</h1>
  <p>دليلكم المتكامل لفهم شاشات، أزرار، ومميزات المنظومة الاحترافية لإدارة مراكز الصيانة كالمحترفين</p>
</div>

<!-- Navigation Tabs -->
<div class="steps-nav">
  <div class="steps-nav-inner">
    <div class="nav-step active" id="nav1" onclick="goTo(1)">
      <div class="num">1</div> المميزات الكبرى
    </div>
    <div class="nav-step" id="nav2" onclick="goTo(2)">
      <div class="num">2</div> صفحات المنظومة
    </div>
    <div class="nav-step" id="nav3" onclick="goTo(3)">
      <div class="num">3</div> جميع الأزرار
    </div>
    <div class="nav-step" id="nav4" onclick="goTo(4)">
      <div class="num">4</div> دليل تشغيل اليوم
    </div>
    <div class="nav-step" id="nav5" onclick="goTo(5)">
      <div class="num">5</div> تفعيل ومراقبة المركز
    </div>
  </div>
</div>

<div class="container">

  <!-- TAB 1: المميزات الكبرى للمنظومة -->
  <div class="step-card active" id="step1">
    <div class="step-card-header">
      <div class="step-num-big">🌟</div>
      <div>
        <h2>المميزات الكبرى الحالية بالكامل</h2>
        <p>المنظومة مصممة لتغطية جميع جوانب مركز الصيانة بكفاءة ومثالية تامة</p>
      </div>
    </div>
    
    <div class="step-card-body">
      <div class="alert alert-info">
        <span class="alert-icon">💡</span>
        <span>تتمتع منظومة Mobifix PRO بواجهة استخدام عصرية، واستجابة فائقة السرعة، وتأمين تام للمعلومات، مع مرونة تامة للعمل أوفلاين وسحابياً بنفس الكفاءة.</span>
      </div>

      <div class="inner-step">
        <div class="inner-step-title">
          <div class="icon">🔒</div>
          حماية وخصوصية البيانات الكاملة
        </div>
        <p>البيانات مأمنة بالكامل ومحفوظة محلياً على جهازك، وتستطيع تفعيل المزامنة السحابية الذاتية لتتصل بقاعدة بيانات تخصك وحدك دون أي وسيط خارجي.</p>
        <ul>
          <li><strong>النسخ الاحتياطي:</strong> إمكانية تصدير نسخة احتياطية كاملة مخصصة بملف واحد تفاعلي (.json) يحمل تلقائياً باسم مركزك والتاريخ والوقت.</li>
          <li><strong>استيراد البيانات:</strong> استعادة النسخ الاحتياطية في ثوانٍ معدودة عند تغيير المتصفح أو الجهاز دون أي فقدان للمعلومات.</li>
          <li><strong>استدامة الجلسة:</strong> حفظ الصفحة الحالية في الذاكرة لتستأنف عملك فوراً عند إعادة فتح المتصفح.</li>
        </ul>
      </div>

      <div class="inner-step">
        <div class="inner-step-title">
          <div class="icon">👨‍💼</div>
          إدارة شؤون الفنيين والموظفين والرواتب
        </div>
        <p>نظام عبقري يراقب نشاط الفنيين وجدية حضورهم بساعات عمل فعلية، مع تصفية مالية ديناميكية دقيقة.</p>
        <ul>
          <li><strong>جدولة أوتوماتيكية:</strong> احتساب أيام العمل المطلوبة والساعات الكلية، مع دعم الخيارات المتقدمة ليوم الجمعة (راحة، تشغيل، أو عمل متناوب).</li>
          <li><strong>خصم الغياب والتأخر:</strong> حساب سعر ساعة التأخير بناءً على المرتب الفعلي أو تحديد سعر ثابت لخصم الساعات الضائعة.</li>
          <li><strong>إدارة السلفيات والعهد:</strong> تحديد وتتبع العهد والسلف المسحوبة خلال الفترة مع مرونة إقرار خصمها أو استثنائها من المرتب النهائي بضغطة واحدة.</li>
        </ul>
      </div>

      <div class="inner-step">
        <div class="inner-step-title">
          <div class="icon">💵</div>
          النظام المالي ثنائي الحساب الذكي
        </div>
        <p>تم تزويد المنظومة بنظام خزينة يفصل فصلاً تاماً بين النقد الفعلي الحاضر ورصيد البطاقة أو المحلات.</p>
        <ul>
          <li><strong>خزينة الكاش:</strong> تتبع المبالغ السائلة المستلمة والمنصرفة كأجور ومصروفات يومية.</li>
          <li><strong>رصيد البطاقة / المحلات:</strong> تتبع أموال التحويلات البنكية وحسابات الموزعين وتسهيل عمليات سحب وتحويل الرصيد لكاش الخزينة.</li>
          <li><strong>إدارة الأرباح الحقيقية:</strong> عند تسليم الأجهزة، يسمح لك النظام بتسجيل سعر التكلفة للقطع الاستهلاكية ليتم خصمها تلقائياً من الإيرادات لإظهار صافي الربح للمدير فقط.</li>
        </ul>
      </div>

      <div class="nav-btns">
        <button class="btn-next" onclick="nextStep(1)">التالي — جولة في صفحات المنظومة ←</button>
      </div>
    </div>
  </div>

  <!-- TAB 2: صفحات المنظومة -->
  <div class="step-card" id="step2">
    <div class="step-card-header">
      <div class="step-num-big">📺</div>
      <div>
        <h2>شاشات وصفحات المنظومة بالتفصيل</h2>
        <p>كل زاوية وشاشة في التطبيق مُصنَّعة بأفضل جودة وتصميم يسهل الاستخدام الفوري</p>
      </div>
    </div>
    
    <div class="step-card-body">
      
      <div class="inner-step">
        <div class="inner-step-title">
          <div class="icon">🔑</div>
          بوابة تسجيل الدخول (Login Mode)
        </div>
        <p>الشاشة الأولى التي يواجهها الموظفون، وتتميز بـ:</p>
        <ul>
          <li><strong>الرمز السري الفردي:</strong> لكل موظف كود شخصي للدخول لا يمكن استخدام التطبيق بدونه.</li>
          <li><strong>طلب مراقبة المركز:</strong> زر مخصص لربط وإتاحة تتبع السحابة للعمل والمتابعة عن بعد.</li>
          <li><strong>دليل المميزات:</strong> الزر الحالي لتحميل الدليل الكامل وعرضه تفاعلياً.</li>
        </ul>
      </div>

      <div class="inner-step">
        <div class="inner-step-title">
          <div class="icon">📊</div>
          الشاشة الرئيسية ولوحة التحليل (Main Dashboard)
        </div>
        <p>بوابة القيادة والمتابعة اللحظية لمركز الصيانة:</p>
        <ul>
          <li><strong>الإحصائيات السريعة:</strong> عدادات للأجهزة الجاهزة، قيد الصيانة، المستلمة، والمرفوضة.</li>
          <li><strong>لوحة الخزينة السريعة:</strong> تعرض قيمة النقد الفعلي الحالي ورصيد البطاقة للمشرف والمدير.</li>
          <li><strong>قسم إدارة الحضور السريع:</strong> تسجيل حضور وانصراف الموظفين لإقرار وردياتهم اليومية.</li>
          <li><strong>موزع فئات الأجهزة:</strong> رسم بياني تفاعلي يحلل الأعطال الشائعة (شاشات، بوردات، بطاريات، سوفت وير).</li>
        </ul>
      </div>

      <div class="inner-step">
        <div class="inner-step-title">
          <div class="icon">🛠️</div>
          محطة صيانة وإدارة الأجهزة (Devices Station)
        </div>
        <p>المخزن والمستودع التفاعلي للأجهزة النشطة بالمركز:</p>
        <ul>
          <li><strong>فلاتر الحالة:</strong> شريط تصفية سريع (الكل، المستلم، قيد الصيانة، بانتظار قطع غيار، جاهز، تم التسليم، المرفوض، الحجوزات أونلاين).</li>
          <li><strong>محرك البحث الذكي:</strong> بحث فوري باسم الزبون أو رقم هاتفه أو كود التذكرة الفريد.</li>
          <li><strong>بطاقات الأجهزة:</strong> بطاقة أنيقة لكل جهاز تعرض التاريخ، المستلم، السعر، العطل، وملاحظات الفنيين الداخلية المخفية عن الزبون.</li>
        </ul>
      </div>

      <div class="inner-step">
        <div class="inner-step-title">
          <div class="icon">🏦</div>
          بوابة المعاملات وإدارة الخزينة (Treasury Center)
        </div>
        <p>المركز المالي لضبط تداول المال واستقرار مركزك:</p>
        <ul>
          <li><strong>تصفية الخزينة وسحب الأرباح:</strong> نموذج لتدوين السحوبات الإدارية وتصفير أرصدة الكاش للمطابقة.</li>
          <li><strong>نموذج تسجيل المصروفات:</strong> إثبات فوري لكافة التكاليف مثل المصاريف العامة، فواتير تشغيل، ومصاريف الفروع.</li>
          <li><strong>سجل الحركة المالية:</strong> كشف تفصيلي بالعمليات السابقة مع تلوين وتوضيح كل صنف مالي (سحوبات، مصروفات، أتعاب).</li>
        </ul>
      </div>

      <div class="nav-btns">
        <button class="btn-prev" onclick="prevStep(2)">→ السابق</button>
        <button class="btn-next" onclick="nextStep(2)">التالي — جميع الأزرار والعمليات ←</button>
      </div>
    </div>
  </div>

  <!-- TAB 3: أزرار المنظومة ووظائفها -->
  <div class="step-card" id="step3">
    <div class="step-card-header">
      <div class="step-num-big">🕹️</div>
      <div>
        <h2>دليل جميع الأزرار والعمليات التفاعلية</h2>
        <p>قائمة بكل زر تشغيلي في المنظومة وما الذي يفعله تحديداً لراحة موظفيك</p>
      </div>
    </div>
    
    <div class="step-card-body">

      <div class="inner-step">
        <div class="inner-step-title">
          <div class="icon">➕</div>
          زر [ استلام جهاز جديد ]
        </div>
        <p>يقع في صفحة الأجهزة ويقوم بفتح النموذج الفوري لبدء رحلة الصيانة، مجالاته:</p>
        <ul>
          <li>اسم الزبون ورقم الهاتف (يقوم النظام باقتراح الأسماء المسجلة مسبقاً بمجرد تدوين اسم متطابق لتوفير الوقت).</li>
          <li>تفاصيل الجهاز: الموديل، الرمز السري أو كود القفل، وصف المشكلة بدقة.</li>
          <li>الجانب المالي: تدوين السعر المقدر واختيار وسيلة الدفع (كاش، بطاقة، حساب محل).</li>
          <li>كتابة ملاحظات داخلية للفنيين (مخفية بالكامل ولا تتم طباعتها في الإيصال أو تظهر للعميل).</li>
        </ul>
      </div>

      <div class="inner-step">
        <div class="inner-step-title">
          <div class="icon">📟</div>
          زر [ طابعة الإيصال ] في بطاقات الأجهزة
        </div>
        <p>عند الضغط عليه، يقوم النظام بأمرين فوراً:</p>
        <ul>
          <li><strong>نسخ أوتوماتيكي:</strong> نسخ رقم كود التذكرة (مثل #7G4B1) إلى الحافظة تلقائياً للتحميل الفوري وتسهيل إلصاقه في برامج الطباعة الخارجية.</li>
          <li><strong>معاينة حرارية:</strong> يفتح لك معاينة جاهزة لإيصال التسليم الحراري ليتمكن الكشير من تقديمه للزبون مباشرة.</li>
        </ul>
      </div>

      <div class="inner-step">
        <div class="inner-step-title">
          <div class="icon">💬</div>
          أزرار الاتصال بـ [ الواتساب والاتصال الهاتفي ]
        </div>
        <p>أيقونات مدمجة بذكاء في بطاقة كل جهاز بالصيانة تتيح التواصل المباشر مع صاحب الجهاز بنقرة واحدة لطلب الموافقة أو الإبلاغ بالجهوزية دون الحاجة لحفظ رقمه بجهات الاتصال.</p>
      </div>

      <div class="inner-step">
        <div class="inner-step-title">
          <div class="icon">💰</div>
          زر [ سداد مستحقات الموظفين ]
        </div>
        <p>يقع في صفحة الإدارة والرواتب ويقوم بتشغيل المحاسب الآلي للفترة الزمنية المحددة:</p>
        <ul>
          <li><strong>تحديد المدى:</strong> اختيار تاريخ البداية والنهاية لحساب الراتب المستحق بدقة.</li>
          <li><strong>فحص الحضور الفعلي:</strong> جلب الساعات الفعلية من سجل الدخول للتحقق من التزام الفنيين بمواعيد عملهم اليومية المطلوبة.</li>
          <li><strong>خصم المصاريف والسلفيات:</strong> سحب فوري وقراءة للمقادير والعهد المسجلة لهذا الفني، مع زر لتقرير خصم السلفيات أو تجاوز ترحيلها لفترة قادمة.</li>
          <li><strong>إثبات الصرف والبيان:</strong> عند الحفظ يتم تخفيض كاش الخزينة أوتوماتيكياً وتسجيل العملية كـ "مصروف مرتب" رسمي مع تدوين كشف حساب كامل.</li>
        </ul>
      </div>

      <div class="inner-step">
        <div class="inner-step-title">
          <div class="icon">🔄</div>
          زر [ تحويل رصيد البطاقة للكاش ]
        </div>
        <p>يوجد في قسم الخزينة ويستخدم لإثبات سحب وتسييل رصيد البطاقة أو الحسابات البنكية وإدراجها في الخزينة النقدية (الكاش) دون التأثير في مجمل الميزانية بل إعادة تدوير دقيقة لرصيد المنظومة الحقيقي.</p>
      </div>

      <div class="nav-btns">
        <button class="btn-prev" onclick="prevStep(3)">→ السابق</button>
        <button class="btn-next" onclick="nextStep(3)">التالي — دليل التشغيل والعمل اليومي ←</button>
      </div>
    </div>
  </div>

  <!-- TAB 4: دليل الاستخدام والتشغيل اليومي -->
  <div class="step-card" id="step4">
    <div class="step-card-header">
      <div class="step-num-big">📖</div>
      <div>
        <h2>دليل التشغيل والعمل اليومي الشامل</h2>
        <p>طريقة تسلسل العمليات لضمان أقصى استفادة ودقة في الحسابات والتعامل</p>
      </div>
    </div>
    
    <div class="step-card-body">
      
      <div class="alert alert-success">
        <span class="alert-icon">💡</span>
        <span>الخطوات التالية تُمثل دورة حياة الجهاز والتدفق المالي الصحيح لضمان عدم وجود عجز مالي بالخزينة.</span>
      </div>

      <div class="inner-step">
        <div class="inner-step-title">
          <div class="icon">1️⃣</div>
          بداية اليوم (تسجيل الحضور)
        </div>
        <p>يقوم الفنيون والموظفون بتسجيل حضورهم في بداية وردياتهم من الصفحة الرئيسية عن طريق تدوين كود المرور المخصص لهم. تمنع المنظومة العمليات الهامة للموظفين دون تسجيل الحضور لضمان دقة إحصاء وتدوين المسؤوليات والرواتب.</p>
      </div>

      <div class="inner-step">
        <div class="inner-step-title">
          <div class="icon">2️⃣</div>
          استلام وفحص الأجهزة
        </div>
        <p>يقوم موظف الكاونتر باستلام الجهاز، وتدوين كافة البيانات وإسناد الجهاز للمهندس المختص، مع توثيق العيب المبدئي والسعر التقديري. يقوم بطباعة الإيصال وإلصاق تذكرة الكود على الجهاز للحفظ السريع.</p>
      </div>

      <div class="inner-step">
        <div class="inner-step-title">
          <div class="icon">3️⃣</div>
          عملية الصيانة والتحديثات
        </div>
        <p>يقوم الفني بالدخول وتعديل حالة الجهاز تدريجياً إلى "قيد الصيانة" أو "انتظار قطع غيار" حسب المستجدات، ويتأثر العميل بالتحديث لحظياً في حال تفعيل البوابة السحابية.</p>
      </div>

      <div class="inner-step">
        <div class="inner-step-title">
          <div class="icon">4️⃣</div>
          التسليم وحساب التكلفة الحقيقية
        </div>
        <p>بمجرد اكتمال الصيانة، يضغط الفني على زر <span class="button-badge btn-teal">جاهز</span>. وعند تسليم الجهاز للزبون والتحقق من حالته، يضغط الكشير على زر <span class="button-badge btn-green">تسليم</span> ويقوم بتدوين <strong>سعر التكلفة الفعلية</strong> للقطع المستهلكة (مثال: شاشة أو سوكت من المخزن) قبل الحفظ.</p>
        <p><strong>الناتج المحاسبي:</strong> يُسجّل الإيراد الكلي بالخزينة، ويقتطع النظام التكلفة تلقائياً لتُحسب كمصروف، وينتج للمدير الإيراد الصافي الحقيقي ليعرف الأرباح المكتسبة بدقة شديدة.</p>
      </div>

      <div class="inner-step">
        <div class="inner-step-title">
          <div class="icon">5️⃣</div>
          تسجيل المصروفات والرواتب اليومية والشهرية
        </div>
        <p>يتم تدوين كافة النفقات التشغيلية من تبويب الخزينة بشكل فوري من مصاريف عامة أو فروع، لحمايتها من الخلط والنسيان.</p>
        <p>في نهاية الوردية أو الشهر، يستخدم المشرف أداة <span class="button-badge btn-orange">سداد المستحقات</span> لحساب مستحقات الموظف بالكامل بناءً على ساعات عمله الفعلي وخصم التأخيرات، وتأكيد صرف الراتب لخصمه من الخزينة.</p>
      </div>

      <div class="inner-step">
        <div class="inner-step-title">
          <div class="icon">6️⃣</div>
          نهاية اليوم وتسليم عهدة النقدية
        </div>
        <p>يقوم المشرف بمطابقة النقدية الفعلية بالخزينة مع المبلغ المتواجد لوحة تحكم المنظومة، ويستخدم المشرف أو المدير زر <span class="button-badge btn-red">سحب الأرباح / تصفير الخزينة</span> لسحب النقد وتسليم الإيراد وتصفير صندوق الكاش لاستقبال دورة عمل جديدة بكل أمان ونظافة ميزانية.</p>
      </div>

      <div class="nav-btns">
        <button class="btn-prev" onclick="prevStep(4)">→ السابق</button>
        <button class="btn-next" onclick="nextStep(4)">التالي — تفعيل المراقبة والرفع والجلب ←</button>
      </div>
    </div>
  </div>

  <!-- TAB 5: تفعيل المراقبة والرفع والجلب -->
  <div class="step-card" id="step5">
    <div class="step-card-header">
      <div class="step-num-big">📡</div>
      <div>
        <h2>تفعيل المراقبة ودليل الرفع والجلب السحابي الشامل</h2>
        <p>شرح متكامل وشامل لربط قاعدتك السحابية الخاصة وتفعيل المراقبة الآمنة عن بعد</p>
      </div>
    </div>
    
    <div class="step-card-body">
      <div class="alert alert-success">
        <span class="alert-icon">🔒</span>
        <span>الربط السحابي في Mobifix PRO يتميز بكونه اتصالاً مباشراً وآمناً من متصفحك أو جهازك لقاعدتك السحابية الخاصة (Supabase) مباشرة دون وسيط خارجي لضمان الأمان والسرية المطلقة لبياناتك!</span>
      </div>

      <div class="inner-step">
        <div class="inner-step-title">
          <div class="icon">🚀</div>
          خطوات تفعيل مراقبة المركز بالتفصيل لأول مرة
        </div>
        <p>لتفعيل مراقبة المركز التلقائية ومتابعة المركز بشكل حي، يرجى تتبع الخطوات التالية:</p>
        <ol style="padding-right: 20px; line-height: 2; font-size: 14px; margin-bottom: 12px; list-style-type: decimal;">
          <li>قم بالضغط على زر <strong>"طلب ملف مراقبة المركز"</strong> في شاشة تسجيل الدخول بالمنظومة.</li>
          <li>اضغط على زر <strong>"صنع ملف التفعيل"</strong> لتحميل ملف إعدادات الخادم والبرمجة الجاهز، ويحتوي على الكود الذي ستنسخه لقاعدتك.</li>
          <li>أنشئ حساباً مجانياً على موقع <strong>Supabase.com</strong> وقم بإنشاء مشروع جديد لمركزك.</li>
          <li>ادخل على خيار (SQL Editor) في لوحة التحكم الخاصة بمشروعك في Supabase، وقم بلصق الكود الذي تم نسخه، ثم اضغط على <strong>"Run"</strong> لتأهيل الجداول.</li>
          <li>انسخ <strong>رابط المشروع (Project URL)</strong> و <strong>مفتاح الوصول العام (Project API Key / anon public)</strong> من إعدادات مشروعك بـ Supabase.</li>
          <li>ادخل لصفحة <strong>"الإعدادات"</strong> داخل المنظومة تحت تبويب <strong>"الإعدادات السحابية"</strong>، وقم بلصق الرابط والمفتاح مع كتابة اسم معرف المزامنة الخاص بمركزك (الرمز الإداري).</li>
          <li>اضغط على <strong>"حفظ الإعدادات"</strong> لتفعيل الاتصال؛ ستلاحظ تحول مؤشر المزامنة للون الأخضر وعليها كلمة <strong>"سحابي متصل ✓"</strong>.</li>
        </ol>
      </div>

      <!-- الزر المطلوب للرفع والجلب -->
      <div class="inner-step" style="border: 2px solid var(--teal-mid); background: var(--teal-light); text-align: center; padding: 30px 20px;">
        <h3 style="font-weight: 900; color: var(--teal-deeper); font-size: 18px; margin-bottom: 15px;">كتالوج وتفاصيل دورة البيانات الحيوية بالمركز</h3>
        <p style="font-size: 14px; color: var(--text); max-width: 600px; margin: 0 auto 20px; font-weight: 700;">الشرح التفصيلي والموثق للرحلة الكاملة لانتقال البيانات إلى السحابة، متى ترفع، كيف تجلب، والتحكم عند الحفظ والخروج:</p>
        
        <button id="toggleGuideBtn" onclick="toggleCloudGuide()" style="cursor: pointer; background: var(--teal-dark); color: white; border: none; font-family: 'Tajawal', sans-serif; font-weight: 950; font-size: 15px; padding: 14px 28px; border-radius: 14px; box-shadow: 0 4px 14px rgba(15,118,110,0.3); transition: all 0.2s; display: inline-flex; align-items: center; gap: 8px;">
          📂 عرض دليل الرفع والجلب السحابي بالتفصيل
        </button>

        <div id="cloudGuideContent" style="display: none; text-align: right; margin-top: 30px; border-top: 2px dashed var(--teal-mid); padding-top: 25px; direction: rtl;" class="dir-rtl">
          
          <div style="background: white; border: 1px solid var(--border); border-radius: 14px; padding: 20px; margin-bottom: 15px;">
            <p style="font-weight: 900; color: var(--slate); font-size: 15px; margin-bottom: 8px;"><strong style="color: var(--teal-dark);">١. متى يتم الرفع التلقائي للسحابة؟</strong></p>
            <p style="color: var(--text-light); font-size: 13.5px; line-height: 1.7;">
              يتم الرفع بشكل لحظي وخلفي تام بمجرد القيام بأي حدث أو تعديل لبيانات المنظومة لضمان التزامن المباشر، وأبرز هذه الأحداث والمثيرات:
            </p>
            <ul style="padding-right: 20px; margin-top: 8px; font-size: 13px; color: var(--text); list-style-type: square; line-height: 1.7;">
              <li>عند <strong>إضافة أو تأكيد جهاز صيانة جديد</strong> للكاونتر (استلام).</li>
              <li>عند <strong>تعديل حالة الصيانة</strong> (مثال: تغيير الحالة إلى "جاهز" أو "تم التسليم" أو "مرفوض").</li>
              <li>عند <strong>تسجيل الحضور اليومي أو الانصراف</strong> للمشرف أو أي فني بالمحل.</li>
              <li>عند <strong>إصدار مستند مالي بالخزينة</strong> (مثل سداد مرتبات العاملين، دفع فواتير مصروفات الفروع، تصفير الكاش وسحب الأرباح).</li>
              <li>عند <strong>تعديل الإعدادات الكلية</strong> مثل تغيير اسم المحل أو شعار البراند أو نسب وقرابة الرواتب.</li>
            </ul>
          </div>

          <div style="background: white; border: 1px solid var(--border); border-radius: 14px; padding: 20px; margin-bottom: 15px;">
            <p style="font-weight: 900; color: var(--slate); font-size: 15px; margin-bottom: 8px;"><strong style="color: var(--teal-dark);">٢. كيف يتم جلب البيانات؟</strong></p>
            <p style="color: var(--text-light); font-size: 13.5px; line-height: 1.7;">
              تجري عملية جلب البيانات من السحابة في حالتين تشغيليتين منفصلتين تماماً:
            </p>
            <ul style="padding-right: 20px; margin-top: 8px; font-size: 13px; color: var(--text); list-style-type: square; line-height: 1.7;">
              <li><strong>بوابة استعلام الزبائن (Portal):</strong> عندما يقوم العميل بإدخال الكود الفريد لتذكرته (المكون من 5 رموز) في صفحة التتبع، تقوم البوابة بإرسال استعلام آمن مباشر للسحابة لجلب حالة الصيانة والملاحظات العامة الموجهة للجمهور للتحقق من جهوزية الهاتف فوراً.</li>
              <li><strong>قسم مراقبة المدير والمشرف (Monitoring Tool):</strong> عند الرغبة في فتح شريان المتابعة والاطلاع من جهاز آخر بعيد (أي تابلت/تلفاز أو من المنزل)، بمجرد إدخال مفتاح المزامنة للشركة، يقوم الجهاز البعيد بجلب الأرقام والبيانات الإحصائية المتطابقة بالكامل مع المركز ليرسم شاشات الأداء لحظياً.</li>
            </ul>
          </div>

          <div style="background: white; border: 1px solid var(--border); border-radius: 14px; padding: 20px; margin-bottom: 15px;">
            <p style="font-weight: 900; color: var(--slate); font-size: 15px; margin-bottom: 8px;"><strong style="color: var(--teal-dark);">٣. ما هي البيانات الدقيقة التي تقبل الرفع والجلب (التقرير الكامل)؟</strong></p>
            <p style="color: var(--text-light); font-size: 13.5px; line-height: 1.7;">
              المنظومة تفهرس وترفع السجلات والبيانات الهيكلية التالية لحساب السحابة لتنظيمها وتأدية الحساب بدقة:
            </p>
            <ul style="padding-right: 20px; margin-top: 8px; font-size: 13px; color: var(--text); list-style-type: square; line-height: 1.7;">
              <li><strong>بيانات الفاتورة والأجهزة المرفوعة:</strong> الأسماء، أرقام الهواتف، موديل وطراز الجهاز المسلم، كود الأمان، الملاحظات الداخلية والعلنية، فئة وتصنيف الأعطال، الفني المخصص، وقيم المبالغ والأسعار.</li>
              <li><strong>تفاصيل شؤون الموظفين والرواتب:</strong> أسماء الموظفين والأكواد، ساعات وبدايات ونهايات الدوام اليومي المسجل، العهد والسُّلف والمسحوبات المصروفة.</li>
              <li><strong>سجلات حركة المال والخزائن:</strong> جميع السحوبات والمصروفات، تصفية المبالغ، تسييل البطاقة، وعمليات الأرباح وقيد تكلفة قطع الغيار.</li>
            </ul>
          </div>

          <div style="background: white; border: 1px solid var(--border); border-radius: 14px; padding: 20px;">
            <p style="font-weight: 900; color: var(--slate); font-size: 15px; margin-bottom: 8px;"><strong style="color: var(--red);">٤. ماذا يحدث عند الضغط على "حفظ الإعدادات" أو "الخروج من المراقبة"؟</strong></p>
            <p style="color: var(--text-light); font-size: 13.5px; line-height: 1.7;">
              شروط وأثر الحفظ الأوتوماتيكي وقطع المزامنة على بيانات مركزك:
            </p>
            <ul style="padding-right: 20px; margin-top: 8px; font-size: 13px; color: var(--text); list-style-type: square; line-height: 1.7;">
              <li><strong>عند الضغط على "حفظ الإعدادات":</strong> يُنشئ المتصفح اتصالاً مع قاعدة Supabase، ويقوم بمقارنة البيانات المحلية المتواجدة مع البيانات بالسحابة، ومزامنتها على التوالي، ثم يرفع أحدث التغييرات تاريخياً.</li>
              <li><strong>عند الضغط على "الخروج من المراقبة":</strong> يتم إغلاق نافذة وقناة المزامنة فورا مع قطع نقل البيانات السحابة. <strong>وللأمان التام، لا تُمسح أو تُفقد أي معلومات من الذاكرة المحلية لجهازك الأساسي أوفلاين نهائياً!</strong> وستعمل كافة الوظائف، الإحصاءات والعمليات الحسابية داخل المركز باقتدار تام.</li>
            </ul>
          </div>

        </div>
      </div>

      <div class="nav-btns">
        <button class="btn-prev" onclick="prevStep(5)">→ السابق</button>
      </div>
    </div>
  </div>

  <div class="footer-box">
    <h3>🤖 Mobifix PRO — الشريك الذكي لنجاح مركز الصيانة الخاص بك</h3>
    <p>
      نحن نثمن ثقتكم بنا ونسعى دوماً لتقديم أفضل الابتكارات والخدمات المحاسبية والأمنية لتطوير ورعاية أعمالكم باحترافية تامة.<br>
      لطلب الملفات والمساعدة والدعم التقني المباشر تواصلوا معنا: <strong>00218910818866</strong>
    </p>
  </div>

</div>

<script>
var currentStep = 1;

function goTo(step) {
  document.getElementById('step' + currentStep).classList.remove('active');
  document.getElementById('step' + step).classList.add('active');
  
  document.getElementById('nav' + currentStep).classList.remove('active');
  document.getElementById('nav' + step).classList.add('active');
  
  currentStep = step;
  window.scrollTo({ top: document.querySelector('.steps-nav').offsetTop - 10, behavior: 'smooth' });
}

function nextStep(from) { goTo(from + 1); }
function prevStep(from) { goTo(from - 1); }

function toggleCloudGuide() {
  var content = document.getElementById('cloudGuideContent');
  var btn = document.getElementById('toggleGuideBtn');
  if (content.style.display === 'none') {
    content.style.display = 'block';
    btn.innerHTML = '❌ إغلاق دليل الرفع والجلب السحابي التفصيلي';
    btn.style.background = 'linear-gradient(135deg, #dc2626, #b91c1c)';
  } else {
    content.style.display = 'none';
    btn.innerHTML = '📂 عرض دليل الرفع والجلب السحابي بالتفصيل';
    btn.style.background = 'linear-gradient(135deg, #0f766e, #0d9488)';
  }
}
</script>
</body>
</html>`;

    const blob = new Blob([guideHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'دليل_مميزات_وتشغيل_Mobifix_PRO.html';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('تم تحميل دليل الاستخدام والمميزات بنجاح');
  };

  const handleDownloadGuide = () => {
    const guideHtml = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>دليل تفعيل المراقبة السحابية — Mobifix PRO</title>
<link href="https://fonts.googleapis.com/css2?family=Tajawal:wght=300;400;500;700;900&display=swap" rel="stylesheet">
<style>
* { box-sizing: border-box; margin: 0; padding: 0; }

:root {
  --teal: #0d9488;
  --teal-dark: #0f766e;
  --teal-deeper: #134e4a;
  --teal-light: #f0fdfa;
  --teal-mid: #ccfbf1;
  --gold: #f59e0b;
  --gold-light: #fffbeb;
  --red: #ef4444;
  --red-light: #fef2f2;
  --green: #22c55e;
  --green-light: #f0fdf4;
  --slate: #0f172a;
  --slate-mid: #1e293b;
  --slate-light: #f8fafc;
  --border: #e2e8f0;
  --text: #334155;
  --text-light: #64748b;
}

body {
  font-family: 'Tajawal', sans-serif;
  background: #f1f5f9;
  color: var(--text);
  min-height: 100vh;
  padding-bottom: 60px;
}

/* ===== HEADER ===== */
.page-header {
  background: linear-gradient(135deg, var(--slate-deeper, #0f172a) 0%, var(--teal-deeper) 100%);
  padding: 50px 20px 40px;
  text-align: center;
  position: relative;
  overflow: hidden;
}
.page-header::before {
  content: '';
  position: absolute;
  inset: 0;
  background: url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.03'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E");
}
.page-header .badge {
  display: inline-block;
  background: rgba(245,158,11,0.15);
  border: 1px solid rgba(245,158,11,0.4);
  color: var(--gold);
  padding: 5px 18px;
  border-radius: 30px;
  font-size: 12px;
  font-weight: 900;
  letter-spacing: 1px;
  margin-bottom: 18px;
  position: relative;
}
.page-header h1 {
  color: #fff;
  font-size: clamp(22px, 5vw, 32px);
  font-weight: 900;
  margin-bottom: 12px;
  position: relative;
  line-height: 1.3;
}
.page-header p {
  color: rgba(255,255,255,0.6);
  font-size: 14px;
  position: relative;
}

/* ===== STEPS NAV ===== */
.steps-nav {
  background: white;
  box-shadow: 0 2px 12px rgba(0,0,0,0.08);
  position: sticky;
  top: 0;
  z-index: 100;
  overflow-x: auto;
}
.steps-nav-inner {
  display: flex;
  max-width: 860px;
  margin: 0 auto;
  padding: 0 15px;
}
.nav-step {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 16px 20px;
  font-size: 12px;
  font-weight: 700;
  color: #94a3b8;
  white-space: nowrap;
  cursor: pointer;
  border-bottom: 3px solid transparent;
  transition: all 0.2s;
  flex-shrink: 0;
}
.nav-step.active { color: var(--teal-dark); border-bottom-color: var(--teal-dark); }
.nav-step.done { color: var(--green); }
.nav-step .num {
  width: 24px; height: 24px;
  border-radius: 50%;
  background: #f1f5f9;
  display: flex; align-items: center; justify-content: center;
  font-size: 11px; font-weight: 900;
  transition: all 0.2s;
}
.nav-step.active .num { background: var(--teal-dark); color: white; }
.nav-step.done .num { background: var(--green); color: white; }

/* ===== CONTAINER ===== */
.container { max-width: 860px; margin: 0 auto; padding: 30px 15px; }

/* ===== STEP CARD ===== */
.step-card {
  background: white;
  border-radius: 20px;
  overflow: hidden;
  box-shadow: 0 4px 20px rgba(0,0,0,0.08);
  border: 1px solid var(--border);
  margin-bottom: 20px;
  display: none;
}
.step-card.active { display: block; animation: slideIn 0.3s ease; }
@keyframes slideIn {
  from { opacity: 0; transform: translateY(16px); }
  to { opacity: 1; transform: translateY(0); }
}

.step-card-header {
  background: linear-gradient(135deg, var(--teal-deeper), var(--teal-dark));
  padding: 25px 30px;
  display: flex;
  align-items: center;
  gap: 18px;
}
.step-num-big {
  width: 52px; height: 52px;
  background: rgba(255,255,255,0.15);
  border: 2px solid rgba(255,255,255,0.3);
  border-radius: 14px;
  display: flex; align-items: center; justify-content: center;
  font-size: 24px; font-weight: 900; color: white;
  flex-shrink: 0;
}
.step-card-header h2 { color: white; font-size: 20px; font-weight: 900; margin-bottom: 4px; }
.step-card-header p { color: rgba(255,255,255,0.7); font-size: 13px; }

.step-card-body { padding: 30px; }

/* ===== INNER STEP ===== */
.inner-step {
  background: var(--slate-light);
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 20px 24px;
  margin-bottom: 16px;
}
.inner-step-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: 900;
  font-size: 15px;
  color: var(--slate);
  margin-bottom: 12px;
}
.inner-step-title .icon {
  width: 32px; height: 32px;
  border-radius: 8px;
  background: var(--teal-light);
  color: var(--teal-dark);
  display: flex; align-items: center; justify-content: center;
  font-size: 16px;
  flex-shrink: 0;
}
.inner-step p, .inner-step li {
  font-size: 14px;
  color: var(--text-light);
  line-height: 1.9;
}
.inner-step ul { padding-right: 20px; }
.inner-step li { margin-bottom: 4px; }

/* ===== ALERTS ===== */
.alert {
  padding: 14px 18px;
  border-radius: 12px;
  margin: 16px 0;
  font-size: 14px;
  font-weight: 700;
  display: flex;
  align-items: flex-start;
  gap: 12px;
  line-height: 1.6;
}
.alert-icon { font-size: 20px; flex-shrink: 0; }
.alert-warn { background: var(--gold-light); border: 1.5px solid #fde68a; color: #78350f; }
.alert-danger { background: var(--red-light); border: 1.5px solid #fca5a5; color: #991b1b; }
.alert-success { background: var(--green-light); border: 1.5px solid #bbf7d0; color: #166534; }
.alert-info { background: var(--teal-light); border: 1.5px solid var(--teal-mid); color: var(--teal-deeper); }

/* ===== PATH DISPLAY ===== */
.path-display {
  background: var(--slate-mid);
  border-radius: 10px;
  padding: 14px 18px;
  margin: 12px 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}
.path-item {
  background: rgba(255,255,255,0.1);
  color: #e2e8f0;
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 700;
}
.path-arrow { color: #475569; font-size: 14px; }

/* ===== CODE BLOCK ===== */
.code-wrap { position: relative; margin: 16px 0; }
.code-block {
  background: #0f172a;
  color: #e2e8f0;
  padding: 24px 20px;
  border-radius: 14px;
  font-family: 'Courier New', monospace;
  direction: ltr;
  text-align: left;
  overflow-x: auto;
  font-size: 12.5px;
  line-height: 1.8;
  border: 1px solid #1e293b;
}
.code-block .c { color: #475569; }
.code-block .k { color: #7dd3fc; }
.code-block .s { color: #86efac; }
.code-block .f { color: #fde68a; }
.code-block .n { color: #f9a8d4; }

.copy-btn {
  position: absolute;
  top: 12px;
  left: 12px;
  background: var(--teal-dark);
  color: white;
  border: none;
  padding: 7px 16px;
  border-radius: 8px;
  cursor: pointer;
  font-size: 12px;
  font-weight: 900;
  font-family: 'Tajawal', sans-serif;
  transition: all 0.2s;
  display: flex; align-items: center; gap: 5px;
}
.copy-btn:hover { background: var(--teal-deeper); }
.copy-btn.copied { background: #16a34a; }

/* ===== FORM ===== */
.gen-form {
  background: linear-gradient(135deg, var(--teal-light), #ecfdf5);
  border: 2px solid var(--teal-mid);
  border-radius: 18px;
  padding: 28px;
  margin-top: 20px;
}
.gen-form h3 {
  font-size: 16px; font-weight: 900;
  color: var(--teal-deeper);
  margin-bottom: 22px;
  display: flex; align-items: center; gap: 8px;
}
.form-group { margin-bottom: 18px; }
.form-group label {
  display: block;
  font-size: 13px; font-weight: 700;
  color: var(--slate);
  margin-bottom: 8px;
}
.form-group input, .form-group select {
  width: 100%;
  padding: 12px 16px;
  border: 2px solid var(--border);
  border-radius: 12px;
  font-size: 14px;
  font-family: 'Tajawal', sans-serif;
  transition: all 0.2s;
  background: white;
  direction: ltr;
  text-align: left;
  color: var(--slate);
}
.form-group input[data-rtl], .form-group select[data-rtl] {
  direction: rtl; text-align: right;
}
.form-group input:focus, .form-group select:focus {
  outline: none;
  border-color: var(--teal);
  box-shadow: 0 0 0 3px rgba(13,148,136,0.12);
}
.form-group input::placeholder { color: #94a3b8; }
.form-hint { font-size: 11px; color: var(--text-light); margin-top: 5px; display: flex; align-items: center; gap: 4px; }

.btn-generate {
  width: 100%;
  background: linear-gradient(135deg, var(--teal-dark), var(--teal-deeper));
  color: white;
  border: none;
  padding: 18px;
  border-radius: 14px;
  font-size: 18px; font-weight: 900;
  font-family: 'Tajawal', sans-serif;
  cursor: pointer;
  transition: all 0.3s;
  margin-top: 8px;
  display: flex; align-items: center; justify-content: center; gap: 10px;
  box-shadow: 0 8px 20px rgba(15,118,110,0.3);
}
.btn-generate:hover { transform: translateY(-2px); box-shadow: 0 12px 28px rgba(15,118,110,0.4); }

/* ===== SUCCESS BOX ===== */
.success-box {
  display: none;
  background: linear-gradient(135deg, #dcfce7, #d1fae5);
  border: 2px solid #86efac;
  border-radius: 16px;
  padding: 24px;
  margin-top: 18px;
  text-align: center;
  animation: popIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.success-box.show { display: block; }
@keyframes popIn {
  from { opacity: 0; transform: scale(0.9); }
  to { opacity: 1; transform: scale(1); }
}
.success-box h4 { color: #166534; font-size: 18px; font-weight: 900; margin-bottom: 8px; }
.success-box p { color: #166534; font-size: 13px; line-height: 1.8; }
.success-box .filename {
  display: inline-block;
  background: white;
  padding: 6px 14px;
  border-radius: 8px;
  font-family: monospace;
  font-size: 13px;
  font-weight: 700;
  color: var(--teal-dark);
  margin: 8px 0;
  border: 1px solid var(--teal-mid);
}

/* ===== NAV BUTTONS ===== */
.nav-btns {
  display: flex;
  gap: 12px;
  margin-top: 24px;
  padding-top: 24px;
  border-top: 2px dashed var(--border);
}
.btn-next {
  flex: 1;
  background: var(--teal-dark);
  color: white;
  border: none;
  padding: 14px;
  border-radius: 12px;
  font-size: 15px; font-weight: 900;
  font-family: 'Tajawal', sans-serif;
  cursor: pointer;
  transition: all 0.2s;
  display: flex; align-items: center; justify-content: center; gap: 8px;
}
.btn-next:hover { background: var(--teal-deeper); transform: translateY(-1px); }
.btn-prev {
  background: white;
  color: var(--text-light);
  border: 2px solid var(--border);
  padding: 14px 24px;
  border-radius: 12px;
  font-size: 14px; font-weight: 700;
  font-family: 'Tajawal', sans-serif;
  cursor: pointer;
  transition: all 0.2s;
}
.btn-prev:hover { border-color: var(--teal-dark); color: var(--teal-dark); }

/* ===== FINAL STEPS ===== */
.final-step {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 18px;
  background: white;
  border: 1px solid var(--border);
  border-radius: 14px;
  margin-bottom: 12px;
  transition: all 0.2s;
}
.final-step:hover { border-color: var(--teal-dark); background: var(--teal-light); }
.final-step-icon {
  width: 44px; height: 44px;
  border-radius: 12px;
  background: var(--teal-light);
  color: var(--teal-dark);
  display: flex; align-items: center; justify-content: center;
  font-size: 22px; flex-shrink: 0;
}
.final-step h4 { font-size: 14px; font-weight: 900; color: var(--slate); margin-bottom: 4px; }
.final-step p { font-size: 13px; color: var(--text-light); }

/* ===== FOOTER BOX ===== */
.footer-box {
  background: var(--slate-mid);
  border-radius: 18px;
  padding: 28px;
  margin-top: 24px;
  text-align: center;
  color: white;
}
.footer-box h3 { font-size: 17px; font-weight: 900; margin-bottom: 10px; }
.footer-box p { font-size: 13px; color: rgba(255,255,255,0.6); line-height: 1.8; }

/* ===== TOAST ===== */
#toast {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%) translateY(80px);
  background: #16a34a;
  color: white;
  padding: 12px 24px;
  border-radius: 30px;
  font-weight: 900;
  font-size: 14px;
  z-index: 9999;
  transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  box-shadow: 0 8px 24px rgba(0,0,0,0.2);
  font-family: 'Tajawal', sans-serif;
}
#toast.show { transform: translateX(-50%) translateY(0); }
#toast.error { background: var(--red); }

/* ===== RESPONSIVE ===== */
@media (max-width: 600px) {
  .step-card-body { padding: 20px 16px; }
  .step-card-header { padding: 20px 16px; }
  .gen-form { padding: 20px 16px; }
  .nav-step { padding: 12px 14px; font-size: 11px; }
}
</style>
</head>
<body>

<div id="toast"></div>

<div class="page-header">
  <div class="badge">📋 دليل رسمي — اتبع الخطوات بالترتيب</div>
  <h1>تفعيل المراقبة السحابية<br>Mobifix PRO ☁️</h1>
  <p>4 خطوات بسيطة — لا تحتاج أي خبرة تقنية</p>
</div>

<div class="steps-nav">
  <div class="steps-nav-inner">
    <div class="nav-step active" id="nav1" onclick="goTo(1)">
      <div class="num">1</div> إنشاء الحساب
    </div>
    <div class="nav-step" id="nav2" onclick="goTo(2)">
      <div class="num">2</div> برمجة قاعدة البيانات
    </div>
    <div class="nav-step" id="nav3" onclick="goTo(3)">
      <div class="num">3</div> جلب المفاتيح
    </div>
    <div class="nav-step" id="nav4" onclick="goTo(4)">
      <div class="num">4</div> صنع ملف التفعيل
    </div>
  </div>
</div>

<div class="container">

<div class="step-card active" id="step1">
  <div class="step-card-header">
    <div class="step-num-big">1</div>
    <div>
      <h2>إنشاء حساب في Supabase</h2>
      <p>مجاني 100% — لا يحتاج بطاقة بنكية</p>
    </div>
  </div>
  <div class="step-card-body">

    <div class="inner-step">
      <div class="inner-step-title">
        <div class="icon">🌐</div>
        افتح الموقع الرسمي
      </div>
      <p>من هاتفك أو جهازك، افتح متصفحك واذهب لهذا الرابط:</p>
      <div class="path-display" style="margin-top:10px; justify-content:center;">
        <span class="path-item" style="font-size:15px; font-family:monospace;">https://supabase.com</span>
      </div>
      <p style="margin-top:10px;">اضغط زر <strong>"Start your project"</strong> أو <strong>"Sign Up"</strong> الظاهر في الصفحة</p>
    </div>

    <div class="inner-step">
      <div class="inner-step-title">
        <div class="icon">📧</div>
        التسجيل بالإيميل
      </div>
      <ul>
        <li>اختر <strong>"Continue with Email"</strong></li>
        <li>ادخل إيميلك وكلمة مرور قوية</li>
        <li>افتح إيميلك وانقر رابط التأكيد في الرسالة الواصلة</li>
        <li>بعد التأكيد ستجد نفسك في لوحة التحكم تلقائياً</li>
      </ul>
    </div>

    <div class="inner-step">
      <div class="inner-step-title">
        <div class="icon">🆕</div>
        إنشاء مشروع جديد
      </div>
      <ul>
        <li>اضغط <strong>"New project"</strong></li>
        <li>في خانة <strong>Name</strong>: اكتب أي اسم إنجليزي مثل <strong style="color:var(--teal-dark);">MyCenter</strong></li>
        <li>في خانة <strong>Database Password</strong>: اكتب كلمة مرور <span style="color:var(--red);font-weight:900;">احفظها في مكان آمن</span></li>
        <li>في خانة <strong>Region</strong>: اختر أي منطقة، يُفضَّل <strong>West EU (Ireland)</strong></li>
        <li>اضغط <strong>"Create new project"</strong></li>
        <li>انتظر دقيقة أو دقيقتين حتى تكتمل العملية</li>
      </ul>
    </div>

    <div class="alert alert-warn">
      <span class="alert-icon">⚠️</span>
      <span>لا تغلق الصفحة أثناء إنشاء المشروع — انتظر حتى تختفي دوامة التحميل ويظهر لك الداشبورد الكامل</span>
    </div>

    <div class="nav-btns">
      <button class="btn-next" onclick="nextStep(1)">التالي — برمجة قاعدة البيانات ←</button>
    </div>
  </div>
</div>

<div class="step-card" id="step2">
  <div class="step-card-header">
    <div class="step-num-big">2</div>
    <div>
      <h2>برمجة قاعدة البيانات</h2>
      <p>نسخ ولصق فقط — لا تحتاج أي خبرة برمجية</p>
    </div>
  </div>
  <div class="step-card-body">

    <div class="alert alert-success">
      <span class="alert-icon">✅</span>
      <span>هذا الكود يُنشئ الجداول المطلوبة ويُفعّل نظام التنشيط التلقائي كل 5 أيام لمنع توقف السحابة</span>
    </div>

    <div class="inner-step">
      <div class="inner-step-title">
        <div class="icon">📍</div>
        كيف تصل لـ SQL Editor؟
      </div>
      <p style="margin-bottom:10px;">من لوحة تحكم Supabase:</p>
      <div class="path-display">
        <span class="path-item">🏠 Dashboard</span>
        <span class="path-arrow">←</span>
        <span class="path-item">مشروعك</span>
        <span class="path-arrow">←</span>
        <span class="path-item">⚡ SQL Editor</span>
        <span class="path-arrow">←</span>
        <span class="path-item">➕ New query</span>
      </div>
      <p style="margin-top:10px; font-size:13px; color:var(--text-light);">في القائمة الجانبية اليسرى ابحث عن أيقونة تشبه &lt;/&gt; أو كلمة SQL</p>
    </div>

    <div class="inner-step">
      <div class="inner-step-title">
        <div class="icon">💻</div>
        انسخ هذا الكود والصقه كاملاً
      </div>
      <p style="margin-bottom:12px; font-size:13px;">اضغط زر النسخ أدناه، ثم الصق في نافذة SQL Editor واضغط <strong>RUN</strong></p>

      <div class="code-wrap">
        <button class="copy-btn" onclick="copySQL(this)" id="sqlCopyBtn">📋 نسخ الكود</button>
        <pre class="code-block" id="sqlCode"><span class="c">-- =============================================
-- Mobifix PRO — إعداد قاعدة البيانات السحابية
-- انسخ هذا الكود كاملاً والصقه في SQL Editor
-- =============================================</span>

<span class="c">-- 1. إنشاء جدول المزامنة الرئيسي</span>
<span class="k">CREATE TABLE IF NOT EXISTS</span> <span class="n">sync_data</span> (
  <span class="n">center_name</span>  <span class="k">TEXT PRIMARY KEY</span>,
  <span class="n">devices</span>      <span class="k">JSONB NOT NULL DEFAULT</span> <span class="s">'[]'</span>,
  <span class="n">employees</span>    <span class="k">JSONB NOT NULL DEFAULT</span> <span class="s">'[]'</span>,
  <span class="n">attendance</span>   <span class="k">JSONB NOT NULL DEFAULT</span> <span class="s">'[]'</span>,
  <span class="n">expenses</span>     <span class="k">JSONB NOT NULL DEFAULT</span> <span class="s">'[]'</span>,
  <span class="n">settings</span>     <span class="k">JSONB NOT NULL DEFAULT</span> <span class="s">'{}'</span>,
  <span class="n">last_updated</span> <span class="k">BIGINT NOT NULL DEFAULT</span> 0,
  <span class="n">metadata</span>     <span class="k">JSONB DEFAULT</span> <span class="s">'{}'</span>
);

<span class="c">-- 2. تفعيل نظام الأمان (Row Level Security)</span>
<span class="k">ALTER TABLE</span> <span class="n">sync_data</span> <span class="k">ENABLE ROW LEVEL SECURITY</span>;

<span class="c">-- 3. السماح بالوصول العام للمنظومة</span>
<span class="k">DROP POLICY IF EXISTS</span> <span class="s">"mobifix_public_access"</span> <span class="k">ON</span> <span class="n">sync_data</span>;
<span class="k">CREATE POLICY</span> <span class="s">"mobifix_public_access"</span>
  <span class="k">ON</span> <span class="n">sync_data</span>
  <span class="k">FOR ALL</span>
  <span class="k">USING</span> (<span class="k">true</span>)
  <span class="k">WITH CHECK</span> (<span class="k">true</span>);

<span class="c">-- 4. إنشاء دالة التنشيط التلقائي (تمنع توقف السحابة)</span>
<span class="k">CREATE EXTENSION IF NOT EXISTS</span> <span class="n">pg_cron</span>;

<span class="k">CREATE OR REPLACE FUNCTION</span> <span class="f">mobifix_keepalive</span>()
<span class="k">RETURNS void</span>
<span class="k">LANGUAGE plpgsql AS</span> $$
<span class="k">DECLARE</span>
  <span class="n">v_last_sync</span>    <span class="k">BIGINT</span>;
  <span class="n">v_now_ms</span>       <span class="k">BIGINT</span>;
  <span class="n">v_five_days_ms</span> <span class="k">BIGINT</span> := 432000000;
<span class="k">BEGIN</span>
  <span class="n">v_now_ms</span> := (extract(epoch <span class="k">FROM</span> now()) * 1000)::bigint;
  
  <span class="k">SELECT</span> <span class="k">COALESCE</span>(<span class="k">MAX</span>(<span class="n">last_updated</span>), 0)
  <span class="k">INTO</span> <span class="n">v_last_sync</span>
  <span class="k">FROM</span> <span class="n">sync_data</span>
  <span class="k">WHERE</span> <span class="n">center_name</span> != <span class="s">'MOBIFIX_HEARTBEAT'</span>;

  <span class="c">-- لو مر 5 أيام بدون أي نشاط → نكتب سجل heartbeat</span>
  <span class="k">IF</span> (<span class="n">v_now_ms</span> - <span class="n">v_last_sync</span>) > <span class="n">v_five_days_ms</span> <span class="k">THEN</span>
    <span class="k">INSERT INTO</span> <span class="n">sync_data</span> (<span class="n">center_name</span>, <span class="n">last_updated</span>, <span class="n">metadata</span>)
    <span class="k">VALUES</span> (
      <span class="s">'MOBIFIX_HEARTBEAT'</span>,
      <span class="n">v_now_ms</span>,
      <span class="f">jsonb_build_object</span>(
        <span class="s">'source'</span>, <span class="s">'auto_keepalive'</span>,
        <span class="s">'reason'</span>, <span class="s">'5_days_no_activity'</span>,
        <span class="s">'triggered_at'</span>, <span class="f">to_char</span>(now(), <span class="s">'YYYY-MM-DD HH24:MI:SS'</span>)
      )
    )
    <span class="k">ON CONFLICT</span> (<span class="n">center_name</span>) <span class="k">DO UPDATE SET</span>
      <span class="n">last_updated</span> = <span class="k">EXCLUDED</span>.<span class="n">last_updated</span>,
      <span class="n">metadata</span>     = <span class="k">EXCLUDED</span>.<span class="n">metadata</span>;
  <span class="k">END IF;</span>
<span class="k">END;</span>
$$;

<span class="c">-- 5. جدولة التنشيط يومياً الساعة 12 ظهراً</span>
<span class="c">-- تم التعديل لمنع الخطأ عند أول تشغيل</span>
<span class="k">SELECT</span> cron.<span class="f">unschedule</span>(<span class="n">jobid</span>) <span class="k">FROM</span> cron.<span class="n">job</span> <span class="k">WHERE</span> <span class="n">jobname</span> = <span class="s">'mobifix-keepalive'</span>;
<span class="k">SELECT</span> cron.<span class="f">schedule</span>(
  <span class="s">'mobifix-keepalive'</span>,
  <span class="s">'0 12 * * *'</span>,
  <span class="s">$$SELECT mobifix_keepalive()$$</span>
);

<span class="c">-- ✅ اكتمل الإعداد بنجاح</span></pre>
      </div>
    </div>

    <div class="inner-step">
      <div class="inner-step-title">
        <div class="icon">▶️</div>
        تشغيل الكود
      </div>
      <ul>
        <li>بعد لصق الكود، اضغط زر <strong>"Run"</strong> الأخضر في أسفل أو أعلى الصفحة</li>
        <li>انتظر بضع ثوانٍ حتى تظهر النتيجة</li>
        <li>لو ظهرت رسالة باللون الأخضر → <strong style="color:#16a34a;">نجح كل شيء ✅</strong></li>
        <li>لو ظهر خطأ يذكر <strong>pg_cron</strong> فقط → لا تقلق، الجدول الرئيسي نجح وهو الأهم</li>
      </ul>
    </div>

    <div class="alert alert-warn">
      <span class="alert-icon">⚠️</span>
      <span>لو ظهر خطأ باللون الأحمر لا يذكر pg_cron — أعد نسخ الكود ولصقه والتأكد إنه كامل بدون حذف أي سطر، ثم اضغط Run مرة أخرى</span>
    </div>

    <div class="nav-btns">
      <button class="btn-prev" onclick="prevStep(2)">→ السابق</button>
      <button class="btn-next" onclick="nextStep(2)">التالي — جلب المفاتيح ←</button>
    </div>
  </div>
</div>

<div class="step-card" id="step3">
  <div class="step-card-header">
    <div class="step-num-big">3</div>
    <div>
      <h2>الحصول على مفاتيح الربط</h2>
      <p>رابط + مفتاح — كلاهما في نفس المكان</p>
    </div>
  </div>
  <div class="step-card-body">

    <div class="inner-step">
      <div class="inner-step-title">
        <div class="icon">🔍</div>
        How to get to keys?
      </div>
      <p style="margin-bottom:10px;"><strong>الطريقة الأسرع:</strong></p>
      <div class="path-display">
        <span class="path-item">🔍 شريط البحث العلوي</span>
        <span class="path-arrow">←</span>
        <span class="path-item">اكتب: API</span>
        <span class="path-arrow">←</span>
        <span class="path-item">Project API keys</span>
      </div>
      <p style="margin-top:12px; font-size:13px; color:var(--text-light);">أو من القائمة الجانبية: <strong>Settings ⚙️</strong> ← <strong>API</strong></p>
    </div>

    <div class="inner-step">
      <div class="inner-step-title">
        <div class="icon">🔗</div>
        أولاً — رابط المشروع (Project URL)
      </div>
      <ul>
        <li>ابحث عن قسم <strong>"Project URL"</strong> في الصفحة</li>
        <li>الرابط شكله هكذا:<br>
          <span style="font-family:monospace; background:#f1f5f9; padding:4px 10px; border-radius:6px; font-size:13px; display:inline-block; margin-top:6px; direction:ltr;">https://abcdefghijkl.supabase.co</span>
        </li>
        <li>اضغط <strong>Copy</strong> بجانبه أو انسخه يدوياً كاملاً</li>
      </ul>
      <div class="alert alert-warn" style="margin-top:12px;">
        <span class="alert-icon">⚠️</span>
        <span>لا تأخذ الرابط من شريط عنوان المتصفح — خذه فقط من قسم "Project URL" في صفحة API</span>
      </div>
    </div>

    <div class="inner-step">
      <div class="inner-step-title">
        <div class="icon">🔑</div>
        ثانياً — مفتاح الوصول (API Key)
      </div>
      <ul>
        <li>في نفس الصفحة، ابحث عن قسم <strong>"Project API keys"</strong></li>
        <li>ستجد مفتاحين — نريد <strong style="color:var(--teal-dark);">anon</strong> و <strong style="color:var(--teal-dark);">public</strong> فقط</li>
        <li>اضغط <strong>Copy</strong> بجانب المفتاح الذي يكتب عنده <strong>anon</strong> و <strong>public</strong></li>
        <li>المفتاح طويل جداً ويبدأ بـ <span style="font-family:monospace; font-size:12px; direction:ltr;">eyJhbGci...</span></li>
      </ul>
      <div class="alert alert-danger" style="margin-top:12px;">
        <span class="alert-icon">🚫</span>
        <span>لا تأخذ مفتاح <strong>service_role</strong> — هذا مفتاح سري وخطير. خذ فقط <strong>anon / public</strong></span>
      </div>
    </div>

    <div class="alert alert-success">
      <span class="alert-icon">✅</span>
      <span>الآن عندك: <strong>رابط المشروع</strong> + <strong>مفتاح anon</strong> — هذا كل ما تحتاجه للخطوة الأخيرة</span>
    </div>

    <div class="nav-btns">
      <button class="btn-prev" onclick="prevStep(3)">→ السابق</button>
      <button class="btn-next" onclick="nextStep(3)">التالي — صنع ملف التفعيل ←</button>
    </div>
  </div>
</div>

<div class="step-card" id="step4">
  <div class="step-card-header">
    <div class="step-num-big">4</div>
    <div>
      <h2>صنع ملف التفعيل وتفعيل المنظومة</h2>
      <p>الخطوة الأخيرة — أدخل بياناتك واضغط زر واحد</p>
    </div>
  </div>
  <div class="step-card-body">

    <div class="gen-form">
      <h3>📝 أدخل بياناتك هنا</h3>

      <div class="form-group">
        <label>🔗 رابط المشروع (Project URL)</label>
        <input type="text" id="inp_url" placeholder="https://xxxxxxxxxxxxxxxx.supabase.co">
        <div class="form-hint">⚡ من صفحة API ← قسم Project URL</div>
      </div>

      <div class="form-group">
        <label>🔑 مفتاح الوصول (anon public key)</label>
        <input type="text" id="inp_key" placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...">
        <div class="form-hint">⚡ من صفحة API ← قسم Project API keys ← مفتاح anon public</div>
      </div>

      <div class="form-group">
        <label>🏪 اسم مركزك</label>
        <input type="text" id="inp_name" placeholder="مثال: مركز النجوم للصيانة" data-rtl>
        <div class="form-hint">⚡ سيُستخدم لتمييز بياناتك في السحابة — اختر اسماً فريداً لمركزك</div>
      </div>

      <div class="form-group">
        <label>🔒 كلمة سر السحابة</label>
        <input type="text" id="inp_pass" placeholder="مثال: 123456 أو أي رمز تختاره">
        <div class="form-hint">⚡ رمز سري لحماية وصولك للسحابة — احفظه في مكان آمن</div>
      </div>

      <button class="btn-generate" onclick="generateFile()">
        🚀 صنع وتحميل ملف التفعيل (.json)
      </button>

      <div id="successBox" class="success-box">
        <div style="font-size:40px; margin-bottom:10px;">🎉</div>
        <h4>تم صنع ملف التفعيل بنجاح!</h4>
        <div class="filename" id="fileNameDisplay"></div>
        <p>الآن افتح المنظومة ← الإعدادات ← الربط السحابي<br>← اضغط "تفعيل مراقبة المركز" ← اختر الملف الذي حمّلته</p>
      </div>
    </div>

    <div style="margin-top:28px;">
      <h3 style="font-size:16px; font-weight:900; color:var(--slate); margin-bottom:16px;">📲 الخطوات النهائية في المنظومة</h3>

      <div class="final-step">
        <div class="final-step-icon">📱</div>
        <div>
          <h4>افتح تطبيق Mobifix على جهازك</h4>
          <p>تأكد من اتصالك بالإنترنت قبل المتابعة</p>
        </div>
      </div>

      <div class="final-step">
        <div class="final-step-icon">⚙️</div>
        <div>
          <h4>ادخل برمز المدير ← صفحة الإعدادات</h4>
          <p>اضغط على تبويب الإعدادات في أسفل الشاشة</p>
        </div>
      </div>

      <div class="final-step">
        <div class="final-step-icon">☁️</div>
        <div>
          <h4>قسم الربط السحابي ← "تفعيل مراقبة المركز"</h4>
          <p>اختر ملف التفعيل (.json) الذي قمت بتحميله للتو</p>
        </div>
      </div>

      <div class="final-step">
        <div class="final-step-icon">⏳</div>
        <div>
          <h4>انتظر 3 دقائق حتى يكتمل الربط</h4>
          <p>لا تغلق التطبيق — ستظهر رسالة "تم التفعيل بنجاح" عند الاكتمال</p>
        </div>
      </div>

      <div class="final-step" style="border-color:var(--teal-dark); background:var(--teal-light);">
        <div class="final-step-icon" style="background:var(--teal-dark); color:white;">🎉</div>
        <div>
          <h4 style="color:var(--teal-deeper);">مبروك — مركزك متصل بالسحابة!</h4>
          <p>يمكنك الآن مراقبة المركز من أي مكان في العالم</p>
        </div>
      </div>
    </div>

    <div class="nav-btns">
      <button class="btn-prev" onclick="prevStep(4)">→ السابق</button>
    </div>
  </div>
</div>

<div class="footer-box">
  <h3>🔒 بياناتك ملكك وحدك تماماً</h3>
  <p>
    أنت من أنشأ السيرفر بنفسك في Supabase — لا أحد يمتلك كلمة مرورك غيرك.<br>
    حتى فريق Mobifix لا يستطيع الوصول لبيانات مركزك أبداً.
  </p>
  <p style="margin-top:12px; font-size:11px; color:rgba(255,255,255,0.3);">Mobifix PRO — الشريك التقني لنجاح مركز الصيانة</p>
</div>

</div><script>
var currentStep = 1;

function showToast(msg, isError) {
  var t = document.getElementById('toast');
  t.textContent = msg;
  t.className = isError ? 'error' : '';
  t.classList.add('show');
  setTimeout(function() { t.classList.remove('show'); }, 3000);
}

function updateNav(step) {
  for (var i = 1; i <= 4; i++) {
    var nav = document.getElementById('nav' + i);
    nav.className = 'nav-step';
    if (i < step) nav.classList.add('done');
    else if (i === step) nav.classList.add('active');
    var num = nav.querySelector('.num');
    if (i < step) num.textContent = '✓';
    else num.textContent = i;
  }
}

function goTo(step) {
  document.getElementById('step' + currentStep).classList.remove('active');
  document.getElementById('step' + step).classList.add('active');
  currentStep = step;
  updateNav(step);
  window.scrollTo({ top: document.querySelector('.steps-nav').offsetTop - 10, behavior: 'smooth' });
}

function nextStep(from) { goTo(from + 1); }
function prevStep(from) { goTo(from - 1); }

function copySQL(btn) {
  var code = document.getElementById('sqlCode');
  var text = code.innerText || code.textContent;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(function() {
      btn.textContent = '✅ تم النسخ!';
      btn.classList.add('copied');
      showToast('✅ تم نسخ الكود بنجاح!', false);
      setTimeout(function() {
        btn.textContent = '📋 نسخ الكود';
        btn.classList.remove('copied');
      }, 3000);
    });
  } else {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    btn.textContent = '✅ تم النسخ!';
    showToast('✅ تم نسخ الكود بنجاح!', false);
    setTimeout(function() { btn.textContent = '📋 نسخ الكود'; }, 3000);
  }
}

function generateFile() {
  var url  = document.getElementById('inp_url').value.trim();
  var key  = document.getElementById('inp_key').value.trim();
  var name = document.getElementById('inp_name').value.trim();
  var pass = document.getElementById('inp_pass').value.trim();

  if (!url || !key || !name || !pass) {
    showToast('❌ يرجى ملء جميع الخانات أولاً', true);
    return;
  }

  // Clean URL
  if (!url.startsWith('http')) url = 'https://' + url;
  if (url.endsWith('/')) url = url.slice(0, -1);

  // Validate URL format
  if (!url.includes('.supabase.co')) {
    showToast('⚠️ تأكد أن الرابط صحيح وينتهي بـ .supabase.co', true);
    return;
  }

  // Generate unique Cloud ID
  var now = new Date();
  var pad = function(n) { return n.toString().padStart(2, '0'); };
  var date = now.getFullYear().toString() + pad(now.getMonth()+1) + pad(now.getDate());
  var time = pad(now.getHours()) + pad(now.getMinutes());
  var namePart = name
    .replace(/\\s+/g, '')
    .replace(/[^\\u0600-\\u06FFa-zA-Z0-9]/g, '')
    .substring(0, 12);
  var syncId = namePart + '_' + date + '_' + time;

  var config = {
    cloudUrl: url,
    cloudApiKey: key,
    cloudSyncId: syncId,
    cloudAccessCode: pass,
    centerName: name,
    generatedAt: now.toLocaleString('ar-LY'),
    version: 'Mobifix_PRO_v4'
  };

  var json = JSON.stringify(config, null, 2);
  var blob = new Blob([json], { type: 'application/json' });
  var burl = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = burl;
  var fname = 'مراقبة_' + namePart + '_' + date + '.json';
  a.download = fname;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(burl);

  document.getElementById('fileNameDisplay').textContent = fname;
  document.getElementById('successBox').classList.add('show');
  showToast('✅ تم صنع الملف وتحميله!', false);

  // Mark step 4 done
  setTimeout(function() {
    var nav4 = document.getElementById('nav4');
    nav4.classList.add('done');
    nav4.querySelector('.num').textContent = '✓';
  }, 800);
}
</script>
</body>
</html>`;
    const blob = new Blob([guideHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'دليل_برمجة_المراقبة_Mobifix.html';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('تم تحميل الدليل التقني الشامل');
  };


  const attendanceSummary = useMemo(() => {
    let filteredRecords = [...attendance];
    if (selectedAttendanceEmployeeId) filteredRecords = filteredRecords.filter(r => r.employeeId === selectedAttendanceEmployeeId);
    if (attendanceFilterStart || attendanceFilterEnd) {
      const start = attendanceFilterStart ? new Date(attendanceFilterStart).getTime() : 0;
      const end = attendanceFilterEnd ? new Date(attendanceFilterEnd).getTime() + (24 * 60 * 60 * 1000) : Infinity;
      filteredRecords = filteredRecords.filter(r => { const recTime = new Date(r.date).getTime(); return recTime >= start && recTime < end; });
    }
    const summary: Record<string, { name: string, totalMs: number, count: number }> = {};
    filteredRecords.forEach(r => {
      if (r.checkIn && r.checkOut) {
        if (!summary[r.employeeId]) summary[r.employeeId] = { name: r.employeeName, totalMs: 0, count: 0 };
        summary[r.employeeId].totalMs += (r.checkOut - r.checkIn);
        summary[r.employeeId].count += 1;
      }
    });
    return { records: filteredRecords, totals: Object.values(summary) };
  }, [attendance, attendanceFilterStart, attendanceFilterEnd, selectedAttendanceEmployeeId]);

  const employeeStats = useMemo(() => {
    const stats: Record<string, { name: string, receivedCount: number, deliveredCount: number, totalRevenue: number, receivedDevices: Device[], deliveredDevices: Device[] }> = {};
    
    // Initialize stats for all employees
    employees.forEach(emp => {
      stats[emp.name] = { name: emp.name, receivedCount: 0, deliveredCount: 0, totalRevenue: 0, receivedDevices: [], deliveredDevices: [] };
    });

    const filterStart = performanceFilterStart ? new Date(performanceFilterStart).getTime() : 0;
    const filterEnd = performanceFilterEnd ? new Date(performanceFilterEnd).setHours(23, 59, 59, 999) : Infinity;

    devices.forEach(d => {
      // Received stats filtering
      const rDate = d.receivedDate || d.updatedDate || 0;
      if (d.receivedBy && stats[d.receivedBy]) {
        if (rDate >= filterStart && rDate <= filterEnd) {
          stats[d.receivedBy].receivedCount++;
          stats[d.receivedBy].receivedDevices.push(d);
        }
      }
      
      // Delivered stats filtering
      if (d.status === DeviceStatus.DELIVERED && d.deliveredBy && stats[d.deliveredBy]) {
        const dDate = d.deliveredDate || d.updatedDate || 0;
        if (dDate >= filterStart && dDate <= filterEnd) {
          stats[d.deliveredBy].deliveredCount++;
          stats[d.deliveredBy].deliveredDevices.push(d);
          stats[d.deliveredBy].totalRevenue += (Number(d.price) || 0);
        }
      }
    });

    return Object.values(stats).sort((a, b) => b.totalRevenue - a.totalRevenue);
  }, [devices, employees, performanceFilterStart, performanceFilterEnd]);

  const handleVerifyCloudCode = () => {
    if (cloudVerificationInput === (settings.cloudAccessCode || 'Mobifix2026')) {
      setShowCloudVerificationModal(false);
      setShowCloudSettingsModal(true);
      setCloudVerificationInput('');
      fetchCloudVersions(); 
    } else {
      showToast('رمز الوصول غير صحيح', 'error');
      setCloudVerificationInput('');
    }
  };

  const handleUpdateCloudCode = () => {
    if (!newCloudCodeInput.trim()) return;
    setSettings(prev => ({ ...prev, cloudAccessCode: newCloudCodeInput }));
    setLastLocalChangeTs(Date.now());
    setIsChangingCloudCode(false);
    setNewCloudCodeInput('');
    showToast('تم تحديث رمز الوصول بنجاح');
  };

  const formatCountdown = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const toastColors = {
    success: 'bg-green-600 border-green-400',
    error: 'bg-red-600 border-red-400',
    info: 'bg-slate-900 border-primary',
    warning: 'bg-yellow-500 border-yellow-400 text-slate-900'
  };

  const handleRequestActivation = () => {
    const message = `الاسم ...
اسم مركز الصيانة...
الشعار الخاص بالمركز ...
.............
الرجاء ارسال البيانات و انتظار ملف التفعيل الخاص بك`;
    openWhatsAppSafely('218910818866', message);
  };



  if (isCustomerView) {
    return (
      <ErrorBoundary>
        <CustomerPortal 
          settings={settings} 
          devices={devices} 
          isOnline={isOnline} 
          initialTicketId={trackingTicketId}
          onBack={user ? () => {
            clearCustomerModeStorage();
            setIsCustomerView(false);
            setTrackingTicketId('');
            if (window.location.hash.includes('view=track') || window.location.search.includes('view=track')) {
              window.history.replaceState(null, '', window.location.pathname);
            }
          } : undefined}
        />
      </ErrorBoundary>
    );
  }

  // يظهر نظام التفعيل حصرياً وفقط لمستخدمي برنامج iOS بعد تثبيته كبرنامج مستقل (Standalone)
  // باقي المستخدمين (الأندرويد، الكمبيوتر، المتصفح العادي) تفتح لهم المنظومة بشكل طبيعي تماماً كما كانت
  if (isInstalledIOS && (!currentLicense || currentLicense.status !== 'active')) {
    return (
      <ErrorBoundary>
        <LicenseActivationModal 
          currentLicense={currentLicense}
          onActivated={(newLic) => {
            setCurrentLicense(newLic);
            showToast(newLic.unit === 'lifetime' || newLic.duration === 0 ? 'تم تفعيل المنظومة بنجاح مدى الحياة' : `تم التفعيل بنجاح لمدة ${newLic.duration} شهر`, 'success');
          }}
        />
      </ErrorBoundary>
    );
  }

  if (view === 'login') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-900 p-6 relative overflow-hidden" dir="rtl">
        {toast.show && <div className={`fixed bottom-4 right-4 px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-3 z-[99999] border-2 transition-all ${toastColors[toast.type] || toastColors.info} ${toast.type === 'warning' ? 'text-slate-900' : 'text-white'}`}><span className="font-bold">{toast.message}</span></div>}
        {/* زر التحديث في الأعلى (أندرويد) */}
        <a 
          href="app.apk" 
          download 
          className="absolute top-6 left-6 flex items-center gap-2 px-4 py-1.5 bg-teal-600/20 border border-teal-500/50 rounded-full text-teal-400 hover:text-white hover:bg-teal-600 transition-all active:scale-95 group shadow-lg z-50"
        >
          <div className="flex items-center gap-2 font-black text-xs">
            <Download size={14} className="group-hover:animate-bounce"/>
            <span>تحديث البرنامج</span>
          </div>
        </a>

        {/* زر IOS يظهر حصرياً وفقط إذا كانت الصفحة مفتوحة من متصفح سفاري عادي في جهاز آيفون أو آيباد (iOS) ويختفي فوراً عند فتحها كتطبيق مثبت */}
        {isIOSDevice && !isStandaloneApp && (
          <button 
            type="button"
            onClick={() => setShowIOSModal(true)}
            className="absolute top-6 right-6 flex items-center gap-2 px-4 py-1.5 bg-slate-800/80 border border-slate-600 rounded-full text-slate-200 hover:text-white hover:bg-slate-700 hover:border-slate-500 transition-all active:scale-95 shadow-lg z-50 cursor-pointer animate-pulse"
            title="تثبيت المنظومة كتطبيق مستقل على الآيفون والآيباد بدون متصفح"
          >
            <div className="flex items-center gap-2 font-black text-xs">
              {/* أيقونة تفاحة آبل الرسمية SVG الفخمة */}
              <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 170 170">
                <path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.16-1.9-14.42-6.08-3.7-3.04-7.58-7.71-11.65-14-4.79-7.39-8.7-16.14-11.75-26.24-3.04-10.11-4.57-20.08-4.57-29.93 0-14.13 3.63-25.99 10.89-35.58 7.26-9.59 16.59-14.49 27.99-14.71 4.58 0 9.77 1.25 15.58 3.75 5.81 2.5 9.71 3.75 11.7 3.75 1.77 0 5.74-1.34 11.9-4.02 6.17-2.67 11.53-3.88 16.08-3.62 12.39.67 22.42 5.37 30.09 14.12-10.8 6.53-16.1 15.51-15.89 26.96.22 9.13 3.72 16.85 10.51 23.16 6.78 6.32 14.86 10.02 24.23 11.1-2.03 6.09-4.58 12.4-7.66 18.93zM119.22 31.84c0-7.23 2.65-13.97 7.94-20.21 5.3-6.24 11.79-10.37 19.49-12.4-1.12 7.01-3.87 13.59-8.26 19.74-4.39 6.16-10.15 10.45-17.27 12.87-.64-.99-.96-1.99-.96-3z" />
              </svg>
              <span>IOS</span>
            </div>
          </button>
        )}

        <div className="text-center mb-10">
          <div className="w-32 h-32 rounded-full bg-slate-800 border-4 border-slate-600 shadow-2xl mb-6 mx-auto flex items-center justify-center overflow-hidden">
             {settings.logoUrl ? <img src={settings.logoUrl} className="w-full h-full object-cover" /> : <Smartphone className="text-gray-400" size={48}/>}
          </div>
          <h1 className="text-3xl font-black text-white">{settings.centerName}</h1>
        </div>
        {loginStep === 'home' ? (
          <div className="flex flex-col gap-6 w-full max-w-2xl">
            <div className="flex flex-col md:flex-row gap-6">
              <button onClick={() => handleLoginSuccess(employees.find(e => e.role === UserRole.EMPLOYEE) || DEFAULT_EMPLOYEES[1])} className="flex-1 bg-slate-800 hover:bg-teal-600/20 border border-slate-700 p-8 rounded-3xl text-white flex flex-col items-center gap-4 transition-all"><Users size={48}/><h2 className="text-xl font-bold">دخول الموظفين</h2></button>
              <button onClick={() => { setLoginStep('admin_pin'); setPinInput(''); }} className="flex-1 bg-slate-800 hover:bg-red-600/20 border border-slate-700 p-8 rounded-3xl text-white flex flex-col items-center gap-4 transition-all"><ShieldCheck size={48}/><h2 className="text-xl font-bold">دخول الإدارة</h2></button>
            </div>
            {(!settings.cloudUrl || !settings.cloudApiKey) && (
              <button onClick={() => setShowActivationRequestModal(true)} className="mt-4 self-center text-slate-400 hover:text-white font-bold text-sm flex items-center gap-2 border border-slate-700 px-6 py-3 rounded-full hover:bg-white/5 transition-all">
                <Zap size={18} className="text-amber-500"/>طلب ملف مراقبة المركز
              </button>
            )}
          </div>
        ) : (
          <div className={`bg-slate-800 w-full max-xs rounded-3xl p-6 border border-slate-700 shadow-2xl ${loginError ? 'animate-bounce' : ''}`}>
            <div className="flex justify-between items-center mb-6 text-white font-bold"><h3 className="text-sm">رمز دخول الإدارة</h3><button onClick={() => setLoginStep('home')}><X/></button></div>
            
            {lockoutUntil && Date.now() < lockoutUntil ? (
              <div className="bg-red-900/20 border border-red-500/50 p-8 rounded-2xl text-center animate-pulse mb-4">
                <div className="w-12 h-12 bg-red-500/20 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Lock size={24}/>
                </div>
                <p className="text-red-400 font-black text-sm mb-2">تم قفل الدخول مؤقتاً</p>
                <p className="text-white font-black text-3xl tracking-widest">{formatCountdown(lockoutCountdown)}</p>
                <p className="text-slate-500 text-[10px] font-bold mt-4">حاول مرة أخرى بعد انتهاء الوقت</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-3">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
                    <button key={num} onClick={() => handleAdminPinDigit(num.toString())} className="bg-slate-700 hover:bg-slate-600 active:scale-95 text-white font-bold text-2xl py-4 rounded-xl transition-all">
                      {num}
                    </button>
                  ))}
                  <button onClick={() => setPinInput('')} className="bg-red-900/30 text-red-400 rounded-xl py-4 flex justify-center active:scale-95 transition-all"><Trash2/></button>
                  <button onClick={() => handleAdminPinDigit('0')} className="bg-slate-700 hover:bg-slate-600 active:scale-95 text-white font-bold text-2xl py-4 rounded-xl transition-all">0</button>
                  <button onClick={handleAdminLogin} className="bg-teal-600 text-white rounded-xl flex justify-center items-center py-4 active:scale-95 transition-all"><Check size={28}/></button>
                </div>
                <div className="flex justify-center gap-2 mt-4">{[0, 1, 2, 3].map(i => (<div key={i} className={`w-3 h-3 rounded-full border transition-all ${pinInput.length > i ? 'bg-teal-500 border-teal-500' : 'border-slate-500'}`}></div>))}</div>
                {loginError && <p className="text-red-500 text-center font-black text-xs mt-4 animate-pulse">الرمز السري غير صحيح</p>}
              </>
            )}
            <button 
              onClick={() => { 
                setShowRecoveryModal(true); 
                setRecoveryStep('input'); 
                setRecoveryInputs({ phone: '', name: '', school: '', birthPlace: '' }); 
              }}
              className="mt-6 text-xs text-slate-400 hover:text-teal-400 transition-colors font-bold w-full text-center"
            >
              نسيت الرقم السري؟
            </button>
          </div>
        )}
        {showActivationRequestModal && (
          <div className="fixed inset-0 bg-black/80 z-[300] flex items-start justify-center p-4 backdrop-blur-md overflow-y-auto">
            <div className="bg-white rounded-[2.5rem] w-full max-md p-10 text-center shadow-2xl animate-scale-in border-t-8 border-blue-600 my-auto">
               <div className="w-20 h-20 bg-blue-50 text-blue-600 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-sm rotate-3"><ShieldCheck size={40}/></div>
               <h3 className="text-2xl font-black text-slate-800 mb-6 leading-tight">طلب ملف مراقبة المركز</h3>
               <div className="space-y-6 mb-10">
                  <p className="text-sm font-bold text-slate-600 leading-relaxed text-right dir-rtl">لكي تتمكن من مراقبة المركز و تتمتع بالخصوصية في بياناتك بالكامل يجب انشاء ملف التفعيل الخاص بك</p>
                  
                  <div className="grid grid-cols-1 gap-4">
                    <div className="bg-blue-50 p-6 rounded-2xl border border-blue-100 flex flex-col items-center gap-4">
                      <div className="flex items-center gap-2 text-blue-700">
                          <FileQuestion size={20}/>
                          <p className="text-sm font-black">تحميل دليل المراقبة والبرمجة</p>
                      </div>
                      <Button onClick={handleDownloadGuide} className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white font-black text-lg rounded-2xl shadow-lg shadow-blue-100 flex items-center justify-center gap-2">
                          <Download size={20}/> صنع ملف التفعيل
                      </Button>
                    </div>

                    <div className="bg-teal-50 p-6 rounded-2xl border border-teal-100 flex flex-col items-center gap-4">
                      <div className="flex items-center gap-2 text-teal-700">
                          <BookOpen size={20}/>
                          <p className="text-sm font-black">مميزات المنظومة وطريقة الاستخدام</p>
                      </div>
                      <Button onClick={handleDownloadFullGuide} className="w-full py-4 bg-teal-600 hover:bg-teal-700 text-white font-black text-lg rounded-2xl shadow-lg shadow-teal-100 flex items-center justify-center gap-2">
                          <Download size={20}/> تحميل دليل المميزات
                      </Button>
                    </div>
                  </div>

                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex flex-col items-center gap-2">
                    <p className="text-xs font-bold text-slate-500">للمساعدة أو طلب ملف جاهز من الوكيل</p>
                    <button onClick={handleRequestActivation} className="mt-1 text-xl font-black text-green-600 hover:scale-105 transition-transform dir-ltr flex items-center gap-2">00218910818866 <MessageCircle size={24}/></button>
                  </div>
               </div>
               <div className="flex flex-col gap-3">
                  <Button variant="ghost" onClick={() => setShowActivationRequestModal(false)} className="w-full py-4 font-bold rounded-2xl border-slate-200">إغلاق</Button>
               </div>
            </div>
          </div>
        )}

        {showRecoveryModal && (
          <div className="fixed inset-0 bg-black/80 z-[300] flex items-center justify-center p-4 backdrop-blur-md">
            <div className="bg-white rounded-[2.5rem] w-full max-w-md p-8 text-center shadow-2xl animate-scale-in border-t-8 border-teal-600">
              <div className="w-20 h-20 bg-teal-50 text-teal-600 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-sm rotate-3">
                <ShieldQuestion size={40}/>
              </div>
              
              {recoveryStep === 'input' ? (
                <>
                  <h3 className="text-2xl font-black text-slate-800 mb-2">استرداد الرقم السري</h3>
                  <p className="text-xs text-slate-500 font-bold mb-6">أجب على أسئلة الأمان للتحقق من هويتك</p>
                  
                  <div className="space-y-4 mb-8 text-right" dir="rtl">
                    <div>
                      <label className="text-[10px] font-black text-slate-400 block mb-1 mr-1">رقم الهاتف المسجل</label>
                      <Input 
                        type="text"
                        placeholder="أدخل رقم الهاتف" 
                        value={recoveryInputs.phone} 
                        onChange={e => setRecoveryInputs({...recoveryInputs, phone: e.target.value.replace(/\D/g, '')})} 
                        className="text-center font-bold"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-slate-400 block mb-1 mr-1">الاسم الكامل</label>
                      <Input 
                        placeholder="أدخل الاسم" 
                        value={recoveryInputs.name} 
                        onChange={e => setRecoveryInputs({...recoveryInputs, name: e.target.value})} 
                        className="text-center font-bold"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-slate-400 block mb-1 mr-1">اسم أول مدرسة</label>
                      <Input 
                        placeholder="أدخل اسم المدرسة" 
                        value={recoveryInputs.school} 
                        onChange={e => setRecoveryInputs({...recoveryInputs, school: e.target.value})} 
                        className="text-center font-bold"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-slate-400 block mb-1 mr-1">مكان الولادة</label>
                      <Input 
                        placeholder="أدخل المدينة" 
                        value={recoveryInputs.birthPlace} 
                        onChange={e => setRecoveryInputs({...recoveryInputs, birthPlace: e.target.value})} 
                        className="text-center font-bold"
                      />
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <Button onClick={handleRecoverPassword} className="flex-1 bg-teal-600 font-black py-4">تحقق من الإجابات</Button>
                    <Button variant="ghost" onClick={() => setShowRecoveryModal(false)} className="flex-1 font-bold">إلغاء</Button>
                  </div>
                </>
              ) : (
                <>
                  <h3 className="text-2xl font-black text-slate-800 mb-2">تم التحقق بنجاح</h3>
                  <p className="text-xs text-slate-500 font-bold mb-6">الرقم السري الخاص بالإدارة هو:</p>
                  <div className="bg-slate-100 p-6 rounded-2xl mb-8 border-2 border-dashed border-teal-200">
                    <span className="text-4xl font-black text-teal-600 tracking-[0.5em] mr-[-0.5em]">
                      {employees.find(e => e.role === UserRole.ADMIN)?.password || '1'}
                    </span>
                  </div>
                  <Button onClick={() => setShowRecoveryModal(false)} className="w-full bg-slate-900 font-black py-4">فهمت، شكراً</Button>
                </>
              )}
            </div>
          </div>
        )}

        {showIOSModal && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[310] flex items-center justify-center p-4 animate-fade-in" dir="rtl">
            <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl relative overflow-hidden flex flex-col max-h-[92vh]">
              {/* شريط الإغلاق والعنوان */}
              <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-slate-800 to-slate-700 border border-slate-600 flex items-center justify-center text-white shadow-md">
                    <svg className="w-5 h-5 fill-current" viewBox="0 0 170 170">
                      <path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.16-1.9-14.42-6.08-3.7-3.04-7.58-7.71-11.65-14-4.79-7.39-8.7-16.14-11.75-26.24-3.04-10.11-4.57-20.08-4.57-29.93 0-14.13 3.63-25.99 10.89-35.58 7.26-9.59 16.59-14.49 27.99-14.71 4.58 0 9.77 1.25 15.58 3.75 5.81 2.5 9.71 3.75 11.7 3.75 1.77 0 5.74-1.34 11.9-4.02 6.17-2.67 11.53-3.88 16.08-3.62 12.39.67 22.42 5.37 30.09 14.12-10.8 6.53-16.1 15.51-15.89 26.96.22 9.13 3.72 16.85 10.51 23.16 6.78 6.32 14.86 10.02 24.23 11.1-2.03 6.09-4.58 12.4-7.66 18.93zM119.22 31.84c0-7.23 2.65-13.97 7.94-20.21 5.3-6.24 11.79-10.37 19.49-12.4-1.12 7.01-3.87 13.59-8.26 19.74-4.39 6.16-10.15 10.45-17.27 12.87-.64-.99-.96-1.99-.96-3z" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-black text-white">تثبيت المنظومة على أجهزة آيفون (iOS)</h3>
                    <p className="text-[11px] text-teal-400 font-bold">تطبيق مستقل • بدون متصفح • ملء الشاشة • يعمل بدون إنترنت</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSModal(false)}
                  className="w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-all cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* محتوى الشرح والمميزات */}
              <div className="overflow-y-auto no-scrollbar space-y-4 text-right flex-1 pr-1">
                <div className="bg-slate-800/60 p-4 rounded-2xl border border-slate-700/80 space-y-2 text-xs">
                  <div className="flex items-center gap-2 text-amber-400 font-black">
                    <Sparkles size={16} />
                    <span>مميزات تثبيت المنظومة كتطبيق أصلي على آيفون:</span>
                  </div>
                  <ul className="space-y-1.5 text-slate-300 font-bold text-[11px] list-disc list-inside">
                    <li>يختفي شريط روابط المتصفح وأزراره السفلية نهائياً.</li>
                    <li>تشغيل فوري ملء الشاشة (Fullscreen) كأي برنامج تم تنزيله من App Store.</li>
                    <li>ذاكرة تخزين مستقلة تحفظ أجهزتك، إعداداتك، وطابعتك بدون ضياع.</li>
                    <li><strong className="text-teal-400">يعمل بالكامل حتى بدون اتصال بالإنترنت (Offline Mode)</strong>، وتتم المزامنة تلقائياً عند عودة النت.</li>
                  </ul>
                </div>

                {/* الخيار الأول: التثبيت السريع عبر تنزيل ملف التكوين المباشر */}
                <div className="bg-gradient-to-r from-teal-950/40 via-slate-800/80 to-slate-800/80 p-4 rounded-2xl border-2 border-teal-500/40 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-black text-sm text-teal-300 flex items-center gap-1.5">
                      <Download size={16} className="text-teal-400" />
                      الطريقة 1: تنزيل ملف التثبيت المباشر للآيفون (.mobileconfig)
                    </span>
                    <span className="text-[9px] bg-teal-500/20 text-teal-300 font-black px-2 py-0.5 rounded-full border border-teal-500/30">موصى بها</span>
                  </div>
                  <p className="text-[11px] text-slate-300 font-medium leading-relaxed">
                    اضغط الزر أدناه لتنزيل ملف تثبيت التطبيق، ثم افتح <span className="font-black text-white">إعدادات الآيفون (Settings) &gt; تم تنزيل ملف التعريف &gt; اضغط تثبيت</span>. سيظهر التطبيق فوراً على شاشتك الرئيسية!
                  </p>
                  <Button
                    onClick={() => {
                      handleDownloadIOSConfig();
                    }}
                    className="w-full bg-teal-600 hover:bg-teal-500 text-white font-black py-3 rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-teal-900/40 active:scale-98 transition-all"
                  >
                    <Download size={18} />
                    <span>تنزيل وتثبيت ملف تطبيق الآيفون الآن</span>
                  </Button>
                </div>

                {/* الخيار الثاني: الإضافة الفورية من متصفح سفاري (PWA Standalone) */}
                <div className="bg-slate-800/40 p-4 rounded-2xl border border-slate-700/80 space-y-3">
                  <div className="flex items-center gap-1.5 font-black text-sm text-slate-200">
                    <Share2 size={16} className="text-blue-400" />
                    <span>الطريقة 2: الإضافة المباشرة من سفاري (Add to Home Screen)</span>
                  </div>
                  <div className="space-y-2 text-[11px] text-slate-300 font-medium">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-slate-700 text-teal-400 font-black text-[10px] flex items-center justify-center shrink-0">1</span>
                      <span>اضغط على زر <strong className="text-white">المشاركة (Share ⎋)</strong> في أسفل متصفح Safari.</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-slate-700 text-teal-400 font-black text-[10px] flex items-center justify-center shrink-0">2</span>
                      <span>مرر للأسفل واختر <strong className="text-white">"إضافة إلى الشاشة الرئيسية" (Add to Home Screen)</strong>.</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-slate-700 text-teal-400 font-black text-[10px] flex items-center justify-center shrink-0">3</span>
                      <span>اضغط على <strong className="text-teal-400">إضافة (Add)</strong> في الزاوية العلوية.</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(window.location.href);
                      showToast('تم نسخ رابط المنظومة بنجاح', 'success');
                    }}
                    className="w-full py-2 bg-slate-700/60 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all border border-slate-600 cursor-pointer"
                  >
                    <Copy size={14} />
                    <span>نسخ رابط المنظومة</span>
                  </button>
                </div>
              </div>

              {/* زر الإغلاق السفلي */}
              <div className="pt-4 mt-2 border-t border-slate-800">
                <Button
                  onClick={() => setShowIOSModal(false)}
                  variant="ghost"
                  className="w-full text-slate-400 hover:text-white font-bold py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-800"
                >
                  إغلاق النافذة
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <ErrorBoundary>
      {showRestoreOverlay && (
        <div className="fixed inset-0 bg-slate-900 z-[99999] flex items-center justify-center p-6 text-center text-white select-none pointer-events-auto">
          <div className="bg-white/10 backdrop-blur-xl border-4 border-white/20 p-12 rounded-[3rem] shadow-[0_0_100px_rgba(0,0,0,0.5)] max-w-lg w-full space-y-10 animate-scale-in">
             <div className="relative w-32 h-32 mx-auto">
                <div className="absolute inset-0 bg-teal-500/20 rounded-full animate-ping"></div>
                <div className="relative bg-teal-600 w-full h-full rounded-full flex items-center justify-center shadow-2xl border-4 border-white/30">
                   <Database size={64} className="text-white animate-bounce" />
                </div>
             </div>
             <div className="space-y-4">
                <h2 className="text-4xl font-black tracking-tight">جاري استعادة البيانات</h2>
                <p className="text-xl font-bold text-teal-200 opacity-90">الرجاء عدم إغلاق المنظومة أو فصل الطاقة</p>
             </div>
             <div className="relative">
                <div className="text-7xl font-black font-mono tracking-tighter mb-4">{restoreOverlayCountdown}</div>
                <div className="w-full h-4 bg-white/10 rounded-full overflow-hidden border border-white/20">
                   <div className="h-full bg-gradient-to-r from-teal-400 to-teal-600 transition-all duration-1000 ease-linear shadow-[0_0_15px_rgba(45,212,191,0.5)]" style={{ width: `${(restoreOverlayCountdown / 20) * 100}%` }}></div>
                </div>
             </div>
             <div className="flex items-center justify-center gap-3 text-sm font-black text-white/40 uppercase tracking-[0.2em]">
                <ShieldCheck size={16}/> <span>معالجة آمنة مشفرة</span> <ShieldCheck size={16}/>
             </div>
          </div>
        </div>
      )}

      <div className={`min-h-screen bg-gray-50 flex flex-col transition-all duration-300 ${showRestoreOverlay ? 'blur-3xl pointer-events-none grayscale' : ''}`} dir="rtl">
        {toast.show && <div className={`fixed bottom-4 right-4 px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-3 z-[99999] border-2 transition-all ${toastColors[toast.type] || toastColors.info} ${toast.type === 'warning' ? 'text-slate-900' : 'text-white'}`}><span className="font-bold">{toast.message}</span></div>}
        
        {remainingLockSeconds > 0 && activationTimer === null && (
          <div className="bg-slate-900 text-teal-400 py-2 px-4 text-center font-black text-xs md:text-sm animate-pulse sticky top-0 z-[100] shadow-md flex items-center justify-center gap-3 border-b border-teal-500/30">
             <Cpu size={18}/>
             <span>جاري استقرار النسخة المشفرة.. الرجاء الانتظار {formatCountdown(remainingLockSeconds)}</span>
             <Cpu size={18}/>
          </div>
        )}

        {activationTimer !== null && activationTimer > 0 && (
          <div className="fixed inset-0 bg-slate-900 z-[999999] flex items-center justify-center p-6 text-center text-white select-none pointer-events-auto">
            <div className="bg-white/10 backdrop-blur-3xl border-4 border-white/20 p-12 rounded-[3rem] shadow-[0_0_100px_rgba(0,0,0,0.5)] max-xl w-full space-y-12 animate-scale-in">
              <div className="relative w-40 h-40 mx-auto">
                <div className="absolute inset-0 bg-blue-500/30 rounded-full animate-ping"></div>
                <div className="relative bg-blue-600 w-full h-full rounded-full flex items-center justify-center shadow-2xl border-4 border-white/30">
                  <ShieldCheck size={80} className="text-white animate-bounce" />
                </div>
              </div>
              <div className="space-y-6">
                <h2 className="text-4xl font-black tracking-tight leading-tight">
                  {activationType === 'fresh' 
                    ? (activationTimer > 175 ? 'جاري تأسيس الربط' : 'جاري الرفع التأسيسي للسحابة') 
                    : (activationTimer > 60 ? 'جاري توثيق الحساب' : 'جاري فك التشفير')}
                </h2>
                <p className="text-xl font-bold text-blue-200 opacity-90">الرجاء عدم إغلاق المنظومة أو فصل الطاقة حتى اكتمال المعالجة</p>
              </div>
              <div className="relative">
                <div className="text-8xl font-black font-mono tracking-tighter mb-6 text-white">{activationTimer}</div>
                <div className="w-full h-5 bg-white/10 rounded-full overflow-hidden border border-white/20 p-1">
                  <div className="h-full bg-gradient-to-r from-blue-400 to-blue-600 rounded-full transition-all duration-1000 ease-linear shadow-[0_0_20px_rgba(37,99,235,0.5)]" style={{ width: `${((activationTimer || 0) / (activationTimer > 60 ? 180 : 60)) * 100}%` }}></div>
                </div>
              </div>
              <div className="flex items-center justify-center gap-4 text-sm font-black text-white/40 uppercase tracking-[0.3em]">
                <Lock size={18}/> <span>نظام تفعيل آمن ومشفر</span> <Lock size={18}/>
              </div>
            </div>
          </div>
        )}

        <header className={`bg-white shadow-sm border-b sticky top-0 z-30 no-print transition-all ${
          isInstalledIOS ? 'pt-[max(1.75rem,env(safe-area-inset-top,0px))]' : ''
        }`}>
          <div className="container mx-auto px-4 flex justify-between items-center min-h-[4rem] py-1">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full border overflow-hidden bg-gray-50 flex items-center justify-center">
                 {settings.logoUrl ? <img src={settings.logoUrl} className="w-full h-full object-cover" /> : <Smartphone size={16} className="text-gray-300"/>}
              </div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-black text-gray-800 tracking-tight">{settings.centerName}</h1>
                {isInstalledIOS && currentLicense && (
                  <button
                    type="button"
                    onClick={() => setShowLicenseSettingsModal(true)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black border transition-all hover:scale-105 active:scale-95 cursor-pointer shadow-xs"
                    style={{
                      backgroundColor: currentLicense.unit === 'lifetime' || currentLicense.duration === 0 ? 'rgba(251, 191, 36, 0.15)' : 'rgba(20, 184, 166, 0.15)',
                      color: currentLicense.unit === 'lifetime' || currentLicense.duration === 0 ? '#b45309' : '#0f766e',
                      borderColor: currentLicense.unit === 'lifetime' || currentLicense.duration === 0 ? 'rgba(245, 158, 11, 0.4)' : 'rgba(20, 184, 166, 0.4)'
                    }}
                    title="انقر لعرض تفاصيل ترخيص المنظومة أو تجديد الكود"
                  >
                    <KeyRound size={11} />
                    <span>
                      {currentLicense.unit === 'lifetime' || currentLicense.duration === 0
                        ? 'ترخيص دائم'
                        : `ساري (${getDaysRemaining(currentLicense)} يوم)`}
                    </span>
                  </button>
                )}
              </div>
            </div>
            <div className="flex items-center gap-3">
              {isMonitoringMode ? (
                <div className="flex items-center gap-2">
                  <button 
                    onClick={saveMonitoringData}
                    className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-xl text-xs font-black shadow-lg hover:bg-green-700 transition-all border-2 border-white/20"
                  >
                    <Save size={18}/>
                    <span>حفظ البيانات</span>
                  </button>
                  <button 
                    onClick={stopMonitoring} 
                    className="flex items-center gap-2 px-6 py-2 bg-red-600 text-white rounded-xl text-xs font-black shadow-lg hover:bg-red-700 animate-pulse transition-all border-2 border-white/20"
                  >
                    <ShieldX size={18}/>
                    <span>إغلاق المراقبة</span>
                  </button>
                </div>
              ) : null}
              
              {user?.role === UserRole.EMPLOYEE && (
                <button 
                  onClick={() => pullAndMergeFromCloud(true)} 
                  disabled={isPulling || !isOnline}
                  className={`p-2 rounded-full transition-all active:scale-90 ${isPulling ? 'bg-teal-50 text-teal-600' : 'bg-white text-slate-400 hover:text-teal-600 shadow-sm border border-gray-100'}`}
                  title="تحديث البيانات من السحابة"
                >
                  <RefreshCw size={22} className={isPulling ? 'animate-spin' : ''} />
                </button>
              )}

              <button onClick={() => { 
                const regularEmployeePresent = attendance.some(a => { if (!a.checkIn || a.checkOut) return false; const emp = employees.find(e => e.id === a.employeeId); return emp?.role !== UserRole.ADMIN; });
                if (regularEmployeePresent && user?.role !== UserRole.ADMIN) { showToast('تحذير: لا يمكنك تسجيل الخروج، يجب تسجيل انصراف جميع الموظفين أولاً', 'error'); return; }
                
                // Clear all states
                setUser(null); 
                setView('login'); 
                setPinInput(''); 
                setLoginStep('home');
                setIsPulling(false);
                setIsPushing(false);
                setIsLoadingVersions(false);
                setIsMonitoringMode(false);
                localStorage.setItem('mobifix_monitoring_mode', 'false');
              }} className="text-red-500 hover:bg-red-50 p-2 rounded-full transition-colors"><LogOut/></button>
            </div>
          </div>
          <div className="relative group/nav">
            {/* Gradient Indicators for Scroll - More visible with arrows */}
            <div className="absolute left-0 top-0 bottom-0 w-16 bg-gradient-to-r from-gray-50 via-gray-50/90 to-transparent z-10 pointer-events-none flex items-center pl-2">
              <ChevronLeft className="text-teal-600/40 animate-pulse" size={20}/>
            </div>
            <div className="absolute right-0 top-0 bottom-0 w-16 bg-gradient-to-l from-gray-50 via-gray-50/90 to-transparent z-10 pointer-events-none flex items-center justify-end pr-2">
              <ChevronRight className="text-teal-600/40 animate-pulse" size={20}/>
            </div>
            
            <motion.div 
              initial={{ x: 0 }}
              animate={{ x: [0, -150, 150, 0] }}
              transition={{ 
                delay: 1.5, 
                duration: 2.5, 
                ease: "easeInOut",
                times: [0, 0.3, 0.7, 1]
              }}
              className="flex items-center overflow-x-auto no-scrollbar px-12 py-2 gap-1"
            >
              <NavTab icon={<BarChart3 />} label="الرئيسية" active={view === 'dashboard'} onClick={() => setView('dashboard')} />
              <NavTab icon={<Smartphone />} label="الأجهزة" active={view === 'devices'} onClick={() => setView('devices')} disabled={!isSystemActive} />
              {user?.role === UserRole.ADMIN && <NavTab icon={<Clock />} label="سجل الحضور" active={view === 'attendance'} onClick={() => setView('attendance')} disabled={!isSystemActive} /> }
              <NavTab icon={<Wallet />} label="الخزينة" active={view === 'treasury' || view === 'debts' || view === 'refunds_log'} onClick={() => setView('treasury')} disabled={!isSystemActive} />
              <NavTab icon={<Settings />} label="الإعدادات" active={view === 'settings' || view === 'printer_settings'} onClick={() => setView('settings')} disabled={!isSystemActive} />
            </motion.div>
          </div>
        </header>

        {isMonitoringMode && (
          <div className="bg-blue-600 text-white py-2 px-4 shadow-inner flex items-center justify-center gap-3 animate-fade-in relative z-20 overflow-hidden no-print">
             <div className="absolute inset-0 opacity-10 pointer-events-none">
                <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle,white_1px,transparent_1px)] [background-size:20px_20px]"></div>
             </div>
             <div className="flex items-center gap-2 relative z-10">
                <div className="w-2.5 h-2.5 bg-blue-300 rounded-full animate-pulse shadow-[0_0_10px_rgba(147,197,253,0.9)]"></div>
                <span className="text-[10px] md:text-xs font-black uppercase tracking-tight">وضع المراقبة نشط</span>
                <span className="hidden md:inline text-blue-400">|</span>
                <div className="flex items-center gap-2 bg-blue-700/50 px-3 py-1 rounded-full border border-blue-400/20">
                  <span className="text-[10px] font-bold opacity-80">آخر مزامنة للمحل:</span>
                  <DateTimeBadge ts={lastSyncTime} className="text-[11px] font-black text-white" />
                </div>
             </div>
          </div>
        )}

        <main className="flex-1 container mx-auto p-4 flex flex-col relative overflow-y-auto">
          {!isSystemActive && view !== 'dashboard' && (
            <div className="absolute inset-0 bg-white/70 backdrop-blur-md z-40 flex items-center justify-center flex-col text-center p-8">
               <div className="w-24 h-24 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-6 shadow-xl"><Clock size={48}/></div>
               <h2 className="text-3xl font-black text-slate-800 mb-4">المنظومة مقفلة</h2>
               <p className="text-lg font-bold text-slate-500 mb-8 max-w-md">يجب تسجيل حضور موظف واحد على الأقل من الصفحة الرئيسية لتتمكن من استخدام المنظومة.</p>
               <Button onClick={() => setView('dashboard')} className="px-10 py-4 bg-teal-700 font-black text-lg">العودة لتسجيل الحضور</Button>
            </div>
          )}

          {view === 'dashboard' && (
            <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-2">
                  <div className={`lg:col-span-3 bg-gradient-to-r from-teal-700 to-teal-900 rounded-3xl p-8 text-white shadow-lg flex flex-col justify-between transition-all ${!isSystemActive ? 'opacity-40 grayscale' : ''}`}>
                      <div className="text-center md:text-right">
                        <h2 className="text-3xl font-kufi font-bold mb-2 text-orange-400">بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ</h2>
                        <p className="font-bold text-lg">{currentTime.toLocaleDateString('ar-LY', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                      </div>
                      <div className="mt-8 space-y-4">
                        <button disabled={!isSystemActive} onClick={() => { setEditingDevice(null); setShowDeviceModal(true); }} className="w-full bg-white text-teal-800 text-xl py-6 rounded-2xl font-black shadow-lg flex items-center justify-center gap-4 hover:scale-[1.01] transition-all disabled:bg-gray-200 disabled:text-gray-400">
                          <Plus size={32}/><span>استلام جهاز جديد</span>
                        </button>
                        <div className="relative">
                            <div className="absolute right-4 top-1/2 -translate-y-1/2 text-teal-600"><Search size={24}/></div>
                            <input disabled={!isSystemActive} type="text" placeholder="بحث سريع عن اسم أو تذكرة..." className="w-full py-5 pr-14 pl-4 rounded-2xl bg-white/10 border border-white/20 text-white placeholder-white/50 focus:bg-white focus:text-slate-900 outline-none font-bold text-lg disabled:cursor-not-allowed" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} onKeyDown={(e) => { if(e.key === 'Enter' && searchQuery.length > 0) setView('devices'); }} />
                            {searchQuery.length > 0 && (
                              <button onClick={() => setView('devices')} className="absolute left-4 top-1/2 -translate-y-1/2 bg-teal-500 text-white px-4 py-2 rounded-xl text-xs font-black animate-fade-in">عرض النتائج</button>
                            )}
                        </div>
                      </div>
                  </div>
                  <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 flex flex-col">
                      <h3 className="text-gray-400 text-xs font-bold uppercase mb-4 text-center">الحضور والغياب الفعلي</h3>
                      <div className="grid grid-cols-2 gap-3">
                        {employees.filter(e => e.role !== UserRole.ADMIN).map(emp => { 
                          const empRecords = attendance.filter(a => a.employeeId === emp.id);
                          const latestRecord = empRecords.length > 0 
                            ? empRecords.sort((a, b) => (b.checkIn || 0) - (a.checkIn || 0))[0]
                            : null;
                          const present = latestRecord && !latestRecord.checkOut; 
                          return (
                            <button key={emp.id} onClick={() => { 
                              if (user?.role === UserRole.ADMIN) {
                                setShowAttendanceAdminConfirm({show: true, employee: emp});
                              } else if (!isMonitoringMode) {
                                setTargetAttendanceEmployee(emp); 
                                setAttendancePin(''); 
                                setAttendanceModalOpen(true); 
                              }
                            }} className={`p-4 rounded-3xl border-2 flex flex-col items-center gap-2 transition-all group ${present ? 'bg-green-600 border-green-600 text-white shadow-lg scale-[1.02] shadow-green-600/20' : 'bg-white border-gray-100 text-gray-400 hover:border-teal-200'} ${(isMonitoringMode && user?.role !== UserRole.ADMIN) ? 'opacity-40 grayscale cursor-not-allowed' : ''}`}>
                              <div className={`w-14 h-14 rounded-full flex items-center justify-center font-black text-xl transition-all ${present ? 'bg-white text-green-600' : 'bg-gray-100 group-hover:bg-teal-50'}`}>{emp.name.charAt(0)}</div>
                              <span className={`text-sm font-black ${present ? 'text-white' : 'text-slate-700'}`}>{emp.name}</span>
                              <div className="flex items-center gap-1.5 mt-1">
                                <div className={`w-2 h-2 rounded-full ${present ? 'bg-white animate-pulse' : 'bg-gray-300'}`}></div>
                                <span className={`text-[10px] font-black uppercase tracking-tight ${present ? 'text-green-50' : 'text-gray-400'}`}>{present ? 'متواجد الآن' : 'غير متصل'}</span>
                              </div>
                            </button>
                          ); 
                        })}
                      </div>
                      {!isSystemActive && <div className="mt-6 p-3 bg-red-50 text-red-700 text-[10px] font-black rounded-xl border border-red-100 text-center animate-bounce">يجب تسجيل حضور موظف لتفعيل وظائف المنظومة</div>}
                  </div>
                </div>
                <div className={`grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 transition-all ${!isSystemActive ? 'opacity-30 grayscale pointer-events-none' : ''}`}>
                  <StatCard 
                    title="قيد الصيانة" 
                    value={devices.filter(d => d.status === DeviceStatus.RECEIVED || d.status === DeviceStatus.IN_PROGRESS || d.status === DeviceStatus.WAITING || d.status === DeviceStatus.ONLINE_BOOKING).length} 
                    color="bg-blue-600" 
                    icon={<Smartphone />} 
                    onClick={() => { 
                      setView('devices'); 
                      if (newOnlineBookingsCount > 0) {
                        setDeviceFilter('online_booking'); 
                        setNewOnlineBookingsCount(0); 
                      } else {
                        setDeviceFilter('maintenance');
                      }
                    }} 
                    clickable 
                    badge={newOnlineBookingsCount}
                  />
                  <StatCard title="جاهز" value={devices.filter(d => d.status === DeviceStatus.READY).length} color="bg-green-600" icon={<CheckCircle />} onClick={() => { setView('devices'); setDeviceFilter('ready'); }} clickable />
                  <StatCard 
                    title="تم التسليم" 
                    value={user?.role === UserRole.ADMIN ? devices.filter(d => d.status === DeviceStatus.DELIVERED).length : ''} 
                    subtitle={user?.role === UserRole.ADMIN && unpaidDebtCount > 0 ? `${unpaidDebtCount} بالدين قيد التحصيل` : undefined}
                    color="bg-gray-600" 
                    icon={<CheckSquare />} 
                    onClick={() => { setView('devices'); setDeviceFilter('delivered'); }} 
                    clickable 
                    badgeText={user?.role === UserRole.ADMIN && unpaidDebtCount > 0 ? `${unpaidDebtCount} بالدين` : undefined}
                    badgeColor="bg-rose-600 animate-pulse"
                  />
                  <StatCard title="مرفوض" value={user?.role === UserRole.ADMIN ? devices.filter(d => d.status === DeviceStatus.REJECTED).length : ''} color="bg-red-600" icon={<FileWarning />} onClick={() => { setView('devices'); setDeviceFilter('rejected'); }} clickable />
                  <StatCard title={user?.role === UserRole.ADMIN ? "خزينة الكاش" : "كاش اليوم"} value={user?.role === UserRole.ADMIN ? `${(currentBalance || 0).toFixed(0)}` : `${(todayCashBalance || 0).toFixed(0)}`} subtitle={currencySymbol} color="bg-green-600" icon={<Wallet />} onClick={() => setView('treasury')} clickable />
                  {user?.role === UserRole.ADMIN && <StatCard title="رصيد البطاقة" value={`${(cardBalance || 0).toFixed(0)}`} subtitle={currencySymbol} color="bg-amber-500" icon={<CreditCard />} onClick={() => setView('treasury')} clickable />}
                </div>
            </div>
          )}

          {view === 'devices' && isSystemActive && (
            <div className="space-y-4">
              <div className="flex flex-col md:flex-row gap-4 mb-2">
                <div className="flex-1 relative">
                  <Search className="absolute right-3 top-3 text-gray-400" size={18}/>
                  <input type="text" placeholder="بحث في الأجهزة..." className="w-full pr-10 pl-4 py-3 rounded-2xl border bg-white font-bold outline-none focus:ring-2 focus:ring-primary shadow-sm" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
                </div>
                <div className="flex gap-2">
                  <Button onClick={() => setView('dashboard')} variant="ghost" className="px-4"><Home/></Button>
                  <Button onClick={() => { setEditingDevice(null); setShowDeviceModal(true); }} className="px-6 font-black"><Plus/> استلام جهاز</Button>
                </div>
              </div>
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar bg-white p-2 rounded-2xl border border-gray-100 mb-4 shadow-sm" dir="rtl">
                <button onClick={() => setDeviceFilter('all')} className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${deviceFilter === 'all' ? 'bg-slate-900 text-white shadow-md' : 'text-gray-500 hover:bg-gray-50'}`}>الكل {user?.role === UserRole.ADMIN ? `(${devices.length})` : ''}</button>
                <button onClick={() => { setDeviceFilter('online_booking'); setNewOnlineBookingsCount(0); }} className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${deviceFilter === 'online_booking' ? 'bg-orange-500 text-white shadow-md' : 'text-orange-600 hover:bg-orange-50'}`}>حجز أونلاين ({devices.filter(d => d.status === DeviceStatus.ONLINE_BOOKING).length})</button>
                <button onClick={() => setDeviceFilter('delivery_pickup')} className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${deviceFilter === 'delivery_pickup' ? 'bg-amber-600 text-white shadow-md' : 'text-amber-700 hover:bg-amber-50'}`}>
                  <Bike size={14} className="shrink-0" />
                  <span>طلبات المندوب ({devices.filter(d => !!d.isDeliveryPickup).length})</span>
                </button>
                <button onClick={() => setDeviceFilter('maintenance')} className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${deviceFilter === 'maintenance' ? 'bg-blue-600 text-white shadow-md' : 'text-gray-500 hover:bg-gray-50'}`}>قيد الصيانة ({devices.filter(d => d.status === DeviceStatus.RECEIVED || d.status === DeviceStatus.IN_PROGRESS || d.status === DeviceStatus.WAITING).length})</button>
                <button onClick={() => setDeviceFilter('ready')} className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${deviceFilter === 'ready' ? 'bg-green-600 text-white shadow-md' : 'text-gray-500 hover:bg-gray-50'}`}>جاهز ({devices.filter(d => d.status === DeviceStatus.READY).length})</button>
                <button onClick={() => setDeviceFilter('delivered')} className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${deviceFilter === 'delivered' ? 'bg-gray-600 text-white shadow-md' : 'text-gray-500 hover:bg-gray-50'}`}>
                  <span>تم التسليم {user?.role === UserRole.ADMIN ? `(${devices.filter(d => d.status === DeviceStatus.DELIVERED).length})` : ''}</span>
                  {user?.role === UserRole.ADMIN && unpaidDebtCount > 0 && (
                    <span className="bg-rose-600 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full shadow-xs ring-1 ring-white">
                      {unpaidDebtCount} بالدين
                    </span>
                  )}
                </button>
                <button onClick={() => setDeviceFilter('rejected')} className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${deviceFilter === 'rejected' ? 'bg-red-600 text-white shadow-md' : 'text-gray-500 hover:bg-gray-50'}`}>مرفوض {user?.role === UserRole.ADMIN ? `(${devices.filter(d => d.status === DeviceStatus.REJECTED).length})` : ''}</button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                 {filteredDevices.map(device => {
                   const cleanTicketSearch = searchQuery.trim().replace(/^#/, '').toLowerCase();
                   const isSearchedByTicket = Boolean(
                     cleanTicketSearch.length > 0 &&
                     device.id &&
                     device.id.toLowerCase() === cleanTicketSearch
                   );
                   const hideFinancialsForEmployee =
                     user?.role !== UserRole.ADMIN &&
                     (device.status === DeviceStatus.DELIVERED || device.status === DeviceStatus.REJECTED) &&
                     !isSearchedByTicket;

                   return (
                   <DeviceCard key={device.id} device={device} currentUser={user!} isMonitoring={isMonitoringMode} hideFinancials={hideFinancialsForEmployee} settings={settings} onEdit={d => { 
                      isTransitioningRef.current = true;
                      setEditingDevice(d); 
                      setShowDeviceModal(true);
                      setTimeout(() => { isTransitioningRef.current = false; }, 2000);
                    }} onStatusUpdate={(d, s) => { 
                     if(isMonitoringMode && user?.role !== UserRole.ADMIN) return;
                     if(s === DeviceStatus.DELIVERED) { 
                       setTargetDeliveryDevice(d); 
                       setDeliveryDebtPhone(d.debtPhone || d.phoneNumber || '');
                       setDeliveryCostPrice(d.costPrice ? String(d.costPrice) : '');
                       setDeliveryShopName(d.shopName || '');
                       setShowDeliveryModal(true); 
                     } 
                     else if((s as any) === 'RETURN_REQUEST') {
                       setTargetReturnDevice(d);
                       setReturnAuthEmpId('');
                       setReturnAuthPin('');
                       setReturnAuthReason('');
                       setShowReturnModal(true);
                     }
                     else if(s === DeviceStatus.REJECTED && d.isWarrantyReturn) {
                       setReturnAuthEmpId('');
                       setReturnAuthPin('');
                       setReturnAuthReason('');
                       setShowWarrantyRejectConfirm({show: true, device: d});
                     }
                     else { 
                       setDevices(prev => prev.map(x => {
                         if (x.id !== d.id) return x;
                         const resetRejectedDebt = x.isDebtCancelled && s !== DeviceStatus.REJECTED;
                         return {
                           ...x,
                           status: s,
                           updatedDate: Date.now(),
                           updatedAt: Date.now(),
                           deliveredDate: s === DeviceStatus.DELIVERED ? Date.now() : (s === DeviceStatus.READY ? x.deliveredDate : undefined),
                           ...(resetRejectedDebt ? { isDebtCancelled: false } : {})
                         };
                       })); 
                       const statusNames: Record<string, string> = {
                         [DeviceStatus.RECEIVED]: 'استلام',
                         [DeviceStatus.IN_PROGRESS]: 'قيد الصيانة',
                         [DeviceStatus.READY]: 'جاهز للتسليم',
                         [DeviceStatus.WAITING]: 'في الانتظار',
                         [DeviceStatus.REJECTED]: 'مرفوض',
                         [DeviceStatus.DELIVERED]: 'تم التسليم'
                       };
                       showToast(`تم تغيير الحالة إلى: ${statusNames[s] || s}`, 'success');
                       setLastLocalChangeTs(Date.now()); 
                     }
                   }} onDelete={id => setDeleteConfirmation({show: true, id})} onPrintLabel={d => { setSelectedPrintDevicesGroup(null); setSelectedPrintDevice(d); setShowPrintModal(true); }} generateTrackingUrl={generateTrackingUrl} />
                   );
                 })}
              </div>
            </div>
          )}
          {view === 'treasury' && isSystemActive && (
            <div className="space-y-6">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                 <div className="flex flex-col gap-2">
                    <h2 className="text-2xl font-black text-slate-800 flex items-center gap-3"><Wallet className="text-primary" size={32}/> إدارة الخزينة والمصروفات</h2>
                    {user?.role === UserRole.ADMIN && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4 w-full">
                        <Button onClick={() => setShowReportsModal(true)} className="bg-slate-900 text-white border-2 border-slate-800 rounded-2xl font-black flex items-center justify-center gap-3 hover:bg-slate-800 transition-all shadow-lg py-4 px-2 text-xs md:text-sm">
                          <FileBarChart size={18} className="text-teal-400"/> التقارير التحليلية
                        </Button>
                        <Button onClick={() => setShowShopRevenueModal(true)} className="bg-teal-700 text-white border-2 border-teal-800 rounded-2xl font-black flex items-center justify-center gap-3 hover:bg-teal-800 transition-all shadow-lg py-4 px-2 text-xs md:text-sm">
                          <TrendingUp size={18} className="text-white"/> إيرادات المحل
                        </Button>
                        <Button onClick={() => setShowEmployeeReportModal(true)} className="bg-purple-700 text-white border-2 border-purple-800 rounded-2xl font-black flex items-center justify-center gap-3 hover:bg-purple-800 transition-all shadow-lg py-4 px-2 text-xs md:text-sm">
                          <Users size={18} className="text-white"/> تقرير الموظفين
                        </Button>
                        <Button onClick={() => setShowSettlementModal(true)} className="bg-orange-600 text-white border-2 border-orange-700 rounded-2xl font-black flex items-center justify-center gap-3 hover:bg-orange-700 transition-all shadow-lg py-4 px-2 text-xs md:text-sm">
                          <CreditCard size={18} className="text-white"/> سداد الموظفين
                        </Button>
                      </div>
                    )}
                 </div>
              </div>
              {user?.role === UserRole.ADMIN && (
                <div className="space-y-6 mb-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white p-8 rounded-3xl shadow-lg border-b-8 border-green-600 flex flex-col justify-between transition-all hover:shadow-xl">
                       <div> <span className="text-sm font-black text-green-600 block mb-2 uppercase tracking-widest flex items-center gap-2"><DollarSign size={16}/> إجمالي الكاش الفعلي</span> <h3 className="text-5xl font-black text-slate-800 tracking-tighter mb-6">{currentBalance.toFixed(0)} <small className="text-xl">{currencySymbol}</small></h3> </div>
                       {!isMonitoringMode && <Button onClick={handleWithdrawProfits} className="w-full bg-green-600 hover:bg-green-700 py-5 rounded-2xl font-black text-lg flex items-center justify-center gap-3 shadow-lg shadow-green-600/20"> <Banknote size={28}/> سحب الأرباح وتصفير الخزينة </Button>}
                    </div>
                    <div className="bg-white p-8 rounded-3xl shadow-lg border-b-8 border-amber-500 flex flex-col justify-between transition-all hover:shadow-xl">
                       <div> <span className="text-sm font-black text-amber-600 block mb-2 uppercase tracking-widest flex items-center gap-2"><CreditCard size={16}/> إجمالي حساب البطاقة</span> <h3 className="text-5xl font-black text-slate-800 tracking-tighter mb-6">{cardBalance.toFixed(0)} <small className="text-xl">{currencySymbol}</small></h3> </div>
                       {!isMonitoringMode && <Button onClick={() => { setShowCardTransferModal(true); }} className="w-full bg-secondary hover:bg-amber-600 py-5 rounded-2xl font-black text-lg flex items-center justify-center gap-3 shadow-lg shadow-secondary/20"> <ArrowDownLeft size={28}/> سحب رصيد البطاقة للكاش </Button>}
                    </div>
                  </div>

                  {/* زر وبطاقة إجمالي الديون تحت إجمالي حساب البطاقة */}
                  <div className="bg-white p-6 md:p-8 rounded-3xl shadow-lg border-b-8 border-rose-600 flex flex-col md:flex-row justify-between items-center gap-6 transition-all hover:shadow-xl">
                     <div className="flex items-center gap-5 w-full md:w-auto">
                        <div className="w-16 h-16 rounded-2xl bg-rose-50 border-2 border-rose-200 text-rose-600 flex items-center justify-center shrink-0 shadow-sm">
                          <Receipt size={34} />
                        </div>
                        <div> 
                          <span className="text-sm font-black text-rose-600 block mb-1 uppercase tracking-widest flex items-center gap-2">
                            <Receipt size={16}/> إجمالي الديون
                          </span> 
                          <div className="flex items-baseline gap-2">
                            <h3 className="text-4xl md:text-5xl font-black text-slate-800 tracking-tighter">
                              {totalRemainingDebts.toFixed(0)}
                            </h3>
                            <span className="text-xl font-black text-slate-400">{currencySymbol}</span>
                          </div>
                          <p className="text-xs text-slate-400 font-bold mt-1">
                            عدد الأجهزة المستحقة: {unpaidDebtCount} جهاز
                          </p>
                        </div>
                     </div>
                     <Button 
                       onClick={() => setView('debts')} 
                       className="w-full md:w-auto bg-rose-600 hover:bg-rose-700 py-4 px-8 rounded-2xl font-black text-base flex items-center justify-center gap-3 shadow-lg shadow-rose-600/20 text-white transition-all active:scale-95"
                     >
                       <Receipt size={22}/>
                       <span>عرض وإدارة الديون ({unpaidDebtCount})</span>
                     </Button>
                  </div>

                  {/* زر سجل الرقابة على المرتجعات واسترداد المبالغ للمدير */}
                  {refundedDevices.length > 0 && (
                    <div
                      onClick={() => setView('refunds_log')}
                      className="bg-white p-6 md:p-8 rounded-3xl shadow-lg border-b-8 border-red-600 flex flex-col md:flex-row justify-between items-center gap-6 transition-all hover:shadow-xl cursor-pointer group"
                    >
                      <div className="flex items-center gap-5 w-full md:w-auto">
                        <div className="w-16 h-16 rounded-2xl bg-red-50 border-2 border-red-200 text-red-600 flex items-center justify-center shrink-0 shadow-sm group-hover:bg-red-600 group-hover:text-white transition-all">
                          <ShieldAlert size={34} />
                        </div>
                        <div>
                          <span className="text-sm font-black text-red-600 block mb-1 uppercase tracking-widest flex items-center gap-2">
                            <ShieldAlert size={16}/> سجل الرقابة على المرتجعات واسترداد المبالغ
                          </span>
                          <p className="text-xs text-slate-500 font-bold">
                            اضغط هنا لفتح صفحة تفاصيل كل عملية إرجاع جهاز أو استرداد مبلغ مع اسم الموظف والسبب
                          </p>
                          <div className="flex flex-wrap items-center gap-2 mt-2">
                            <span className="bg-red-100 text-red-800 text-xs font-black px-3 py-1 rounded-full border border-red-200">
                              عدد العمليات: {refundedDevices.length} عملية إرجاع
                            </span>
                            <span className="bg-slate-100 text-slate-700 text-xs font-black px-3 py-1 rounded-full border border-slate-200">
                              إجمالي المبالغ المستردة: {refundedDevices.reduce((sum, d) => sum + (typeof d.refundedAmount === 'number' ? d.refundedAmount : (Number(d.price) || 0)), 0).toFixed(0)} {currencySymbol}
                            </span>
                          </div>
                        </div>
                      </div>
                      <Button
                        onClick={(e) => {
                          e.stopPropagation();
                          setView('refunds_log');
                        }}
                        className="w-full md:w-auto bg-red-600 hover:bg-red-700 py-4 px-8 rounded-2xl font-black text-base flex items-center justify-center gap-3 shadow-lg shadow-red-600/20 text-white transition-all active:scale-95 shrink-0"
                      >
                        <ShieldAlert size={22}/>
                        <span>فتح سجل المرتجعات ({refundedDevices.length})</span>
                      </Button>
                    </div>
                  )}
                </div>
              )}
              {user?.role === UserRole.EMPLOYEE && (
                <div className="space-y-6 mb-6">
                  <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 border-b-8 border-b-teal-500 flex flex-col justify-between transition-all">
                     <div> <span className="text-sm font-black text-teal-600 block mb-2 uppercase tracking-widest flex items-center gap-2"><DollarSign size={16}/> كاش درج اليوم</span> <h3 className="text-5xl font-black text-slate-800 tracking-tighter mb-2">{todayCashBalance.toFixed(0)} <small className="text-xl">{currencySymbol}</small></h3> <p className="text-xs text-slate-500 font-bold">يعرض إيرادات الكاش للأجهزة المسلمة والمصروفات المسجلة في اليوم الحالي فقط.</p> </div>
                  </div>
                  <div className="bg-white p-6 md:p-8 rounded-3xl shadow-lg border-b-8 border-rose-600 flex flex-col md:flex-row justify-between items-center gap-6 transition-all hover:shadow-xl">
                     <div className="flex items-center gap-5 w-full md:w-auto">
                        <div className="w-16 h-16 rounded-2xl bg-rose-50 border-2 border-rose-200 text-rose-600 flex items-center justify-center shrink-0 shadow-sm">
                          <Receipt size={34} />
                        </div>
                        <div> 
                          <span className="text-sm font-black text-rose-600 block mb-1 uppercase tracking-widest flex items-center gap-2">
                            <Receipt size={16}/> إجمالي الديون
                          </span> 
                          <div className="flex items-baseline gap-2">
                            <h3 className="text-4xl md:text-5xl font-black text-slate-800 tracking-tighter">
                              {totalRemainingDebts.toFixed(0)}
                            </h3>
                            <span className="text-xl font-black text-slate-400">{currencySymbol}</span>
                          </div>
                        </div>
                     </div>
                     <Button 
                       onClick={() => setView('debts')} 
                       className="w-full md:w-auto bg-rose-600 hover:bg-rose-700 py-4 px-8 rounded-2xl font-black text-base flex items-center justify-center gap-3 shadow-lg shadow-rose-600/20 text-white transition-all active:scale-95"
                     >
                       <Receipt size={22}/>
                       <span>عرض وإدارة الديون</span>
                     </Button>
                  </div>
                </div>
              )}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                 {!isMonitoringMode && (
                   <div className={`${user?.role === UserRole.EMPLOYEE ? 'lg:col-span-12' : 'lg:col-span-4'} bg-white p-8 rounded-3xl shadow-sm border space-y-6 h-fit`}>
                      <h3 className="text-lg font-black text-slate-800 flex items-center gap-2 border-b pb-4"><Plus className="text-teal-600"/> تسجيل مصروف جديد</h3>
                      <div className="space-y-4">
                         <Input label="مبلغ المصروف" type="number" placeholder="0" value={expenseAmount} onChange={(e) => setExpenseAmount(e.target.value)} className="text-center font-black text-2xl h-16 bg-slate-50 border-none rounded-2xl" />
                         <div className="space-y-3">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">الموظف المسئول</label>
                            <div className="flex flex-wrap gap-2">
                               {user?.role === UserRole.ADMIN && (
                                   <button
                                     type="button"
                                     onClick={() => setExpenseEmployeeId('')}
                                     className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all border-2 flex items-center gap-2 ${
                                       expenseEmployeeId === '' 
                                         ? 'bg-teal-600 border-teal-600 text-white shadow-md' 
                                         : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-teal-200'
                                     }`}
                                   >
                                     <div className="w-1.5 h-1.5 bg-current rounded-full" />
                                     المدير
                                   </button>
                               )}
                               {employees.filter(e => e.role !== UserRole.ADMIN).map(emp => {
                                 const isCurrentlyActive = attendance.some(a => a.employeeId === emp.id && !a.checkOut);
                                 return (
                                   <button
                                     key={emp.id}
                                     type="button"
                                     onClick={() => setExpenseEmployeeId(emp.id)}
                                     className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all border-2 flex items-center gap-2 ${
                                       expenseEmployeeId === emp.id 
                                         ? 'bg-teal-600 border-teal-600 text-white shadow-md' 
                                         : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-teal-200'
                                     }`}
                                   >
                                     {emp.id === user?.id && <div className="w-1.5 h-1.5 bg-current rounded-full" />}
                                     {emp.name}
                                     {isCurrentlyActive && <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />}
                                   </button>
                                 );
                               })}
                               {employees.filter(e => e.role !== UserRole.ADMIN).length === 0 && (
                                 <p className="text-[10px] text-slate-400 font-bold italic">لا يوجد موظفين مسجلين</p>
                               )}
                            </div>
                         </div>
                         <Input label="بيان المصروف" placeholder="اكتب سبب الصرف..." value={expenseNote} onChange={e => setExpenseNote(e.target.value)} className="h-14 rounded-2xl" />
                         <div className="bg-teal-50 p-4 rounded-2xl border border-teal-100 flex items-start gap-3"> <Info className="text-teal-600 mt-0.5" size={18}/> <p className="text-xs font-bold text-teal-800 leading-relaxed">سيتم خصم هذا المبلغ فوراً من خزينة الكاش فقط.</p> </div>
                         <Button onClick={() => {
                             const amt = Number(expenseAmount);
                             if (!amt || amt <= 0) {
                               showToast('يرجى إدخال مبلغ المصروف', 'error');
                               return;
                             }
                             if (!expenseNote || !expenseNote.trim()) {
                               showToast('يرجى كتابة بيان المصروف', 'error');
                               return;
                             }
                             if (user?.role === UserRole.EMPLOYEE && !expenseEmployeeId) {
                                showToast('يجب اختيار الموظف المسئول', 'error');
                                return;
                             }
                             if (expenseEmployeeId) {
                               setPendingExpenseData({ amt, note: expenseNote, empId: expenseEmployeeId });
                               setShowExpensePinModal(true);
                               setExpensePinInput('');
                               return;
                             }
                             const emp = employees.find(e => e.id === expenseEmployeeId);
                             setExpenses(p => [{
                               id: generateId(), 
                               type: ExpenseType.OTHER, 
                               amount: amt, 
                               date: Date.now(), 
                               updatedAt: Date.now(), 
                               note: expenseNote,
                               relatedEmployeeId: expenseEmployeeId,
                               recordedBy: emp?.name || (user?.role === UserRole.EMPLOYEE ? user.name : 'المدير'),
                               isEmployeeExpense: user?.role === UserRole.EMPLOYEE || expenseEmployeeId !== ''
                             }, ...p]);
                             setLastLocalChangeTs(Date.now()); setExpenseAmount(''); setExpenseNote(''); setExpenseEmployeeId(''); showToast('تم الحفظ');
                         }} className="w-full py-5 bg-slate-900 hover:bg-slate-800 font-black text-xl rounded-2xl shadow-xl">حفظ المصروف</Button>
                      </div>
                   </div>
                 )}
                 {user?.role === UserRole.ADMIN && (
                 <div className={`${isMonitoringMode ? 'lg:col-span-12' : 'lg:col-span-8'} bg-white p-8 rounded-3xl shadow-sm border space-y-6`}>
                    <div className="flex flex-col gap-3 border-b pb-4">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                        <div className="flex items-center gap-2">
                          <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
                            <HistoryIcon className="text-blue-600"/> سجل العمليات المالية
                          </h3>
                          {(expenseFilterEmployeeId || expenseSearchQuery.trim() || expenseFilterStart || expenseFilterEnd) && (
                            <span className="text-[10px] font-black bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-0.5 rounded-full">
                              {filteredExpenses.length} سجل ({filteredExpenses.reduce((s, e) => s + (Number(e.amount) || 0), 0).toFixed(0)} {currencySymbol})
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 bg-slate-50 p-1.5 rounded-xl border border-slate-200 w-full sm:w-auto">
                          <button
                            type="button"
                            onClick={() => setExpenseFilterEmployeeId(expenseFilterEmployeeId === 'ADMIN_ONLY' ? '' : 'ADMIN_ONLY')}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition-all border cursor-pointer flex items-center gap-1 ${
                              expenseFilterEmployeeId === 'ADMIN_ONLY'
                                ? 'bg-teal-600 text-white border-teal-700 shadow-2xs'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-teal-50 hover:border-teal-200'
                            }`}
                            title="عرض مصروفات المدير فقط"
                          >
                            <User size={11} />
                            <span>مصروفات المدير فقط</span>
                          </button>

                          <div className="flex items-center gap-1">
                            <select
                              value={expenseFilterEmployeeId}
                              onChange={e => setExpenseFilterEmployeeId(e.target.value)}
                              className="bg-white border border-slate-200 text-[10px] rounded-lg px-2 min-w-[95px] py-1 outline-none font-black text-slate-700 cursor-pointer"
                            >
                              <option value="">كل السجلات</option>
                              <option value="ADMIN_ONLY">👤 مصروفات المدير فقط</option>
                              {employees.filter(e => e.role !== UserRole.ADMIN).map(emp => (
                                <option key={emp.id} value={emp.id}>مصروفات: {emp.name}</option>
                              ))}
                            </select>
                          </div>

                          <Calendar size={12} className="text-slate-400"/>
                          <input type="date" value={expenseFilterStart} onChange={e => setExpenseFilterStart(e.target.value)} className="bg-transparent border-none text-[11px] sm:text-xs font-black outline-none min-w-[100px] w-[110px]" />
                          <span className="text-[9px] text-slate-300">|</span>
                          <input type="date" value={expenseFilterEnd} onChange={e => setExpenseFilterEnd(e.target.value)} className="bg-transparent border-none text-[11px] sm:text-xs font-black outline-none min-w-[100px] w-[110px]" />
                          {(expenseFilterStart || expenseFilterEnd || expenseFilterEmployeeId || expenseSearchQuery) && (
                            <button
                              type="button"
                              onClick={() => {
                                setExpenseFilterStart('');
                                setExpenseFilterEnd('');
                                setExpenseFilterEmployeeId('');
                                setExpenseSearchQuery('');
                              }}
                              className="text-red-500 hover:text-red-700 p-1 rounded-md hover:bg-red-50 transition-colors cursor-pointer"
                              title="إعادة ضبط الفلاتر والبحث"
                            >
                              <RotateCcw size={12}/>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* خانة البحث عن مصروف معين */}
                      <div className="relative w-full">
                        <Search size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                        <input
                          type="text"
                          value={expenseSearchQuery}
                          onChange={e => setExpenseSearchQuery(e.target.value)}
                          placeholder="ابحث عن مصروف معين (سبب الصرف، البيان، المبلغ، أو اسم المسجل)..."
                          className="w-full pr-10 pl-9 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
                        />
                        {expenseSearchQuery && (
                          <button
                            type="button"
                            onClick={() => setExpenseSearchQuery('')}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-600 p-0.5 rounded-full transition-colors cursor-pointer"
                            title="مسح البحث"
                          >
                            <X size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="space-y-3 max-h-[600px] overflow-y-auto no-scrollbar pr-1">
                       {filteredExpenses.length === 0 ? ( <div className="text-center py-20 flex flex-col items-center gap-4 text-slate-300"> <FileSearch size={48} className="opacity-20"/> <p className="font-bold italic">لا توجد سجلات مالية حتى الآن</p> </div> ) : (
                         filteredExpenses.map(exp => (
                           <div key={exp.id} className={`p-5 rounded-2xl border-2 flex justify-between items-center transition-all hover:scale-[1.01] ${exp.note === PROFIT_WITHDRAW_NOTE ? 'bg-red-50 border-red-600 shadow-lg' : (exp.type === ExpenseType.CARD_TRANSFER ? 'bg-amber-50 border-amber-100' : (exp.isEmployeeExpense ? 'bg-purple-50 border-purple-100' : 'bg-white border-slate-50 hover:border-slate-200'))}`}>
                             <div className="flex items-center gap-4">
                               <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black ${exp.note === PROFIT_WITHDRAW_NOTE ? 'bg-red-600 text-white' : (exp.type === ExpenseType.CARD_TRANSFER ? 'bg-amber-500 text-white' : (exp.isEmployeeExpense ? 'bg-purple-600 text-white' : 'bg-slate-100 text-slate-600'))}`}>
                                 {exp.note === PROFIT_WITHDRAW_NOTE ? <TrendingDown size={20}/> : (exp.type === ExpenseType.CARD_TRANSFER ? <RefreshCw size={20}/> : <DollarSign size={20}/>)}
                               </div>
                                                               <div> 
                                  <div className="flex items-center gap-3"> 
                                    <span className={`text-lg font-black ${exp.note === PROFIT_WITHDRAW_NOTE ? 'text-red-700' : (exp.type === ExpenseType.CARD_TRANSFER ? 'text-amber-700' : (exp.isEmployeeExpense ? 'text-purple-700' : 'text-slate-800'))}`}>{(exp.amount || 0).toFixed(0)} {currencySymbol}</span> 
                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{exp.type}</span> 
                                    {exp.recordedBy && <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full text-[9px] font-black">{exp.recordedBy}</span>}
                                  </div> 
                                  <p className={`text-sm font-black ${exp.note === PROFIT_WITHDRAW_NOTE ? 'text-red-700 uppercase tracking-widest underline decoration-red-400' : (exp.isEmployeeExpense ? 'text-purple-900 border-r-2 border-purple-400 pr-2' : 'text-slate-600')}`}>{exp.note}</p> 
                                </div>
                             </div>
                             <div className="flex flex-col items-end gap-1.5">
                               <div className="flex flex-col items-end"> 
                                  <DateTimeBadge ts={exp.date} className="text-[10px] text-slate-500" />
                               </div>
                               {!isMonitoringMode && <button onClick={() => setShowExpenseDeleteConfirm({show: true, id: exp.id})} className="p-2 text-slate-200 hover:text-red-600 transition-colors"><Trash2 size={18}/></button>}
                             </div>
                           </div>
                         ))
                       )}
                    </div>
                 </div>
                  )}
              </div>
            </div>
           )}

          {view === 'attendance' && user?.role === UserRole.ADMIN && isSystemActive && (
            <div className="space-y-6">
              <div className="bg-white p-6 rounded-3xl border shadow-sm space-y-6">
                <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 border-b pb-4">
                  <h2 className="text-xl font-bold flex items-center gap-2"><Clock className="text-primary" /> سجل ساعات العمل</h2>
                  <div className="flex flex-wrap items-center gap-3 bg-gray-50 p-3 rounded-2xl border w-full lg:w-auto">
                    <div className="flex items-center gap-2 flex-1 lg:flex-none">
                      <span className="text-xs font-bold text-gray-500 whitespace-nowrap">الموظف:</span>
                      <select value={selectedAttendanceEmployeeId} onChange={e => setSelectedAttendanceEmployeeId(e.target.value)} className="bg-white border rounded-lg px-2 py-1 text-sm outline-none focus:ring-2 focus:ring-primary flex-1 lg:flex-none font-bold">
                        <option value="">الكل</option>
                        {employees.filter(e => e.role !== UserRole.ADMIN).map(emp => ( <option key={emp.id} value={emp.id}>{emp.name}</option> ))}
                      </select>
                    </div>
                    <div className="flex items-center gap-2 flex-1 lg:flex-none"> <span className="text-xs font-bold text-gray-500">من:</span> <input type="date" value={attendanceFilterStart} onChange={e => setAttendanceFilterStart(e.target.value)} className="bg-white border rounded-lg px-2 py-1 text-sm outline-none focus:ring-2 focus:ring-primary w-full min-w-[120px]" /> </div>
                    <div className="flex items-center gap-2 flex-1 lg:flex-none"> <span className="text-xs font-bold text-gray-500">إلى:</span> <input type="date" value={attendanceFilterEnd} onChange={e => setAttendanceFilterEnd(e.target.value)} className="bg-white border rounded-lg px-2 py-1 text-sm outline-none focus:ring-2 focus:ring-primary w-full min-w-[120px]" /> </div>
                    {(selectedAttendanceEmployeeId || attendanceFilterStart || attendanceFilterEnd) && ( <button onClick={() => { setSelectedAttendanceEmployeeId(''); setAttendanceFilterStart(''); setAttendanceFilterEnd(''); }} className="p-1.5 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition-colors" title="إعادة تعيين الفلاتر"><RotateCcw size={16}/></button> )}
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {attendanceSummary.totals.length === 0 ? ( <div className="md:col-span-3 text-center py-6 text-gray-400 font-bold">لا توجد بيانات للفلاتر المختارة</div> ) : attendanceSummary.totals.map(sum => (
                    <div key={sum.name} className="bg-teal-50 p-5 rounded-2xl border border-teal-100 flex items-center justify-between">
                      <div> <p className="text-[10px] font-black text-teal-600 uppercase mb-1">{sum.name}</p> <h4 className="text-2xl font-black text-teal-900"> {Math.floor(sum.totalMs / 3600000)} س و {Math.floor((sum.totalMs % 3600000) / 60000)} د </h4> <p className="text-[10px] text-teal-600 font-bold mt-1">إجمالي {sum.count} نوبات عمل</p> </div>
                      <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center text-teal-600 shadow-sm"><Timer size={24}/></div>
                    </div>
                  ))}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-right">
                    <thead><tr className="bg-gray-50 text-gray-500 text-xs font-bold uppercase"><th className="p-3">الموظف</th><th className="p-3">التاريخ</th><th className="p-3 text-center">الحضور</th><th className="p-3 text-center">الانصراف</th><th className="p-3 text-center">المدة</th></tr></thead>
                    <tbody>{attendanceSummary.records.slice().reverse().map(rec => (<tr key={rec.id} className="border-b text-sm hover:bg-gray-50 transition-colors"><td className="p-3 font-bold">{rec.employeeName}</td><td className="p-3 font-medium text-gray-600">{rec.date.split('-').reverse().join(' / ')}</td><td className="p-3 text-center text-green-600 font-bold" dir="ltr">{rec.checkIn ? formatDisplayTime(rec.checkIn) : '-'}</td><td className="p-3 text-center text-red-500 font-bold" dir="ltr">{rec.checkOut ? formatDisplayTime(rec.checkOut) : '-'}</td><td className="p-3 text-center">{rec.checkOut ? (<span className="text-[11px] font-black bg-gray-100 px-2 py-1 rounded-md">{formatDuration(rec.checkIn, rec.checkOut)}</span>) : (<span className="text-[11px] font-black text-amber-600 animate-pulse">على رأس العمل</span>)}</td></tr>))}</tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {view === 'settings' && user?.role === UserRole.ADMIN && isSystemActive && (
              <div className="space-y-6 max-w-5xl mx-auto w-full">
                <div className="bg-white p-8 rounded-2xl border shadow-sm border-gray-100">
                    <h2 className="font-bold text-xl mb-6 border-b pb-4 flex justify-between items-center">إعدادات النظام</h2>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                      <div className="space-y-6">
                          <div className="bg-gray-50 p-6 rounded-2xl border border-gray-100 flex flex-col items-center gap-4">
                            <h3 className="text-sm font-bold text-gray-500 uppercase tracking-widest self-start">شعار المركز</h3>
                            <div className="w-24 h-24 rounded-2xl border-4 border-white shadow-md overflow-hidden bg-white flex items-center justify-center"> {settings.logoUrl ? <img src={settings.logoUrl} className="w-full h-full object-cover" /> : <Smartphone size={32} className="text-gray-300"/>} </div>
                            <input type="file" ref={logoInputRef} className="hidden" accept="image/*" onChange={handleUpdateLogo} />
                            <Button disabled={isMonitoringMode} onClick={() => logoInputRef.current?.click()} variant="ghost" className="w-full font-bold bg-white"><ImageIconLucide size={18}/> تغيير شعار المركز</Button>
                          </div>
                          <Input disabled={isMonitoringMode} label="اسم المركز" value={settings.centerName} onChange={e => { setSettings({...settings, centerName: e.target.value}); setLastLocalChangeTs(Date.now()); setLastSettingsChangeTs(Date.now()); }} />
                          
                          <div className="space-y-2">
                             <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">دولة المركز (لمفاتيح الاتصال الدولية)</label>
                             <select 
                               disabled={isMonitoringMode} 
                               className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-teal-500 outline-none bg-white font-sans"
                               value={settings.countryCode}
                               onChange={e => {
                                 const country = COUNTRIES.find(c => c.code === e.target.value);
                                 setSettings({...settings, countryCode: e.target.value, countryName: country?.name || ''});
                                 setLastLocalChangeTs(Date.now());
                                 setLastSettingsChangeTs(Date.now());
                               }}
                             >
                               {COUNTRIES.map(c => (
                                 <option key={c.code} value={c.code}>{c.name} (+{c.code})</option>
                               ))}
                             </select>
                           </div>
                          
                          {/* خيار معاينة الطابعة وتصميم الفاتورة */}
                          <div className="bg-gradient-to-r from-indigo-50 to-blue-50 p-4 sm:p-5 rounded-2xl border-2 border-indigo-200/80 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <div className="w-11 h-11 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                                <Printer size={22} />
                              </div>
                              <div>
                                <h4 className="text-xs sm:text-sm font-black text-slate-800">معاينة الطابعة وتصميم الفاتورة</h4>
                                <p className="text-[10px] sm:text-xs text-slate-500 font-bold mt-0.5">صفحة كاملة لربط الطابعة وتخصيص الفاتورة والضمان والـ QR مع معاينة حية</p>
                              </div>
                            </div>
                            <Button 
                              disabled={isMonitoringMode} 
                              onClick={() => setView('printer_settings')} 
                              className="bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs px-4 py-2.5 rounded-xl shadow-xs shrink-0 flex items-center gap-1.5 w-full sm:w-auto justify-center"
                            >
                              <span>فتح صفحة المعاينة والتصميم</span>
                              <ChevronLeft size={16} />
                            </Button>
                          </div>

                          <Button 
                            disabled={isMonitoringMode} 
                            onClick={() => setShowSecuritySettings(!showSecuritySettings)} 
                            variant="ghost" 
                            className="w-full font-black bg-slate-100 text-slate-700 hover:bg-teal-50 hover:text-teal-700 border-2 border-dashed border-slate-200 hover:border-teal-200 py-4 rounded-2xl transition-all"
                          >
                            <ShieldCheck size={20}/>
                            نسيت كلمة السر
                          </Button>

                           {showSecuritySettings && (
                             <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 space-y-4 animate-scale-in">
                              <h3 className="text-sm font-black text-slate-700 flex items-center gap-2"><ShieldCheck size={18} className="text-teal-600"/> إعدادات استرداد الرقم السري</h3>
                              <p className="text-[10px] font-bold text-slate-500">قم بتعبئة هذه البيانات لاستخدامها في حال نسيان رمز دخول الإدارة.</p>
                                 <Input disabled={isMonitoringMode} label="رقم الهاتف (للاسترداد)" placeholder="09XXXXXXXX" value={settings.recoveryPhone || ''} onChange={e => { setSettings({...settings, recoveryPhone: e.target.value.replace(/\D/g, '')}); setLastLocalChangeTs(Date.now()); setLastSettingsChangeTs(Date.now()); }} />
                                <Input disabled={isMonitoringMode} label="الاسم الكامل (للاسترداد)" placeholder="أدخل اسمك" value={settings.recoveryName || ''} onChange={e => { setSettings({...settings, recoveryName: e.target.value}); setLastLocalChangeTs(Date.now()); setLastSettingsChangeTs(Date.now()); }} />
                                <Input disabled={isMonitoringMode} label="اسم أول مدرسة" placeholder="أدخل اسم المدرسة" value={settings.recoverySchool || ''} onChange={e => { setSettings({...settings, recoverySchool: e.target.value}); setLastLocalChangeTs(Date.now()); setLastSettingsChangeTs(Date.now()); }} />
                                <Input disabled={isMonitoringMode} label="مكان الولادة" placeholder="أدخل المدينة" value={settings.recoveryBirthPlace || ''} onChange={e => { setSettings({...settings, recoveryBirthPlace: e.target.value}); setLastLocalChangeTs(Date.now()); setLastSettingsChangeTs(Date.now()); }} />
                              </div>
                          )}

                           {settings.cloudUrl && settings.cloudApiKey && (
                             <div className="pt-4 space-y-4">
                               <Button 
                                 disabled={isMonitoringMode} 
                                 onClick={() => setShowCustomerPortalSettings(!showCustomerPortalSettings)} 
                                 variant="ghost" 
                                 className="w-full font-black bg-teal-50 text-teal-700 hover:bg-teal-100 border-2 border-dashed border-teal-200 py-4 rounded-2xl transition-all flex items-center justify-center gap-2"
                               >
                                 <Globe size={20}/>
                                 إعدادات صفحة تتبع الزبائن
                               </Button>

                               {showCustomerPortalSettings && (
                                 <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 space-y-4 animate-scale-in">
                                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                     <Input disabled={isMonitoringMode} label="اسم المركز (للزبائن)" placeholder="مثال: موبيفيكس برو" value={settings.customerPortal?.centerName || ''} onChange={e => { setSettings({...settings, customerPortal: {...(settings.customerPortal || {enabled: true, whatsappNumber: '', centerName: ''}), centerName: e.target.value}}); setLastLocalChangeTs(Date.now()); setLastSettingsChangeTs(Date.now()); }} />
                                     <Input disabled={isMonitoringMode} label="رقم واتساب المركز" placeholder="09XXXXXXXX" value={settings.customerPortal?.whatsappNumber || ''} onChange={e => { setSettings({...settings, customerPortal: {...(settings.customerPortal || {enabled: true, whatsappNumber: '', centerName: ''}), whatsappNumber: e.target.value.replace(/\D/g, '')}}); setLastLocalChangeTs(Date.now()); setLastSettingsChangeTs(Date.now()); }} />
                                   </div>
                                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                     <Input 
                                       disabled={isMonitoringMode} 
                                       type="number" 
                                       label="نسبة الخصم للزيارة القادمة (%)" 
                                       placeholder="15" 
                                       value={settings.customerPortal?.discountPercentage || ''} 
                                       onChange={e => { setSettings({...settings, customerPortal: {...(settings.customerPortal || {enabled: true, whatsappNumber: '', centerName: ''}), discountPercentage: parseInt(e.target.value) || 0}}); setLastLocalChangeTs(Date.now()); setLastSettingsChangeTs(Date.now()); }} 
                                     />
                                   </div>
                                   <div className="bg-amber-50/80 p-4 rounded-xl border border-amber-200 space-y-3">
                                     <div className="flex items-center gap-2">
                                       <Bike className="text-amber-600" size={18} />
                                       <h4 className="text-xs font-black text-amber-900">خدمة مندوب الاستلام والتوصيل (السائق)</h4>
                                     </div>
                                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                       <Input 
                                         disabled={isMonitoringMode} 
                                         label="رقم واتساب المندوب / السائق" 
                                         placeholder="09XXXXXXXX" 
                                         value={settings.driverWhatsAppNumber || ''} 
                                         onChange={e => { 
                                           setSettings({...settings, driverWhatsAppNumber: e.target.value.replace(/\D/g, '')}); 
                                           setLastLocalChangeTs(Date.now()); 
                                           setLastSettingsChangeTs(Date.now()); 
                                         }} 
                                       />
                                       <Input 
                                         disabled={isMonitoringMode} 
                                         type="number" 
                                         label="رسوم التوصيل الافتراضية" 
                                         placeholder="10" 
                                         value={settings.defaultDeliveryFee || ''} 
                                         onChange={e => { 
                                           setSettings({...settings, defaultDeliveryFee: parseFloat(e.target.value) || 0}); 
                                           setLastLocalChangeTs(Date.now()); 
                                           setLastSettingsChangeTs(Date.now()); 
                                         }} 
                                       />
                                     </div>
                                     <p className="text-[10px] text-amber-700 font-bold leading-relaxed">
                                       يستخدم هذا الرقم لإرسال مهام استلام الأجهزة من منازل الزبائن تلقائياً بضغطة زر عبر واتساب، وكذلك مهام التوصيل العكسي بعد اكتمال الصيانة.
                                     </p>
                                   </div>
                                   <div>
                                     <label className="text-[10px] font-bold text-gray-400 block mb-1">رسالة ترحيبية أسفل صفحة التتبع</label>
                                     <textarea 
                                       disabled={isMonitoringMode} 
                                       placeholder="أدخل نصاً يظهر للزبائن في أسفل صفحة التتبع..." 
                                       value={settings.customerPortal?.customFooterText || ''} 
                                       onChange={e => { setSettings({...settings, customerPortal: {...(settings.customerPortal || {enabled: true, whatsappNumber: '', centerName: ''}), customFooterText: e.target.value}}); setLastLocalChangeTs(Date.now()); setLastSettingsChangeTs(Date.now()); }} 
                                       className="w-full border border-gray-200 rounded-xl px-4 py-3 text-xs font-bold focus:ring-2 focus:ring-teal-500 outline-none bg-white min-h-[80px]"
                                     />
                                   </div>
                                   <div className="flex flex-col gap-3 pt-4 border-t border-slate-200">
                                     <button 
                                       disabled={!settings.customerPortal?.centerName || !settings.customerPortal?.whatsappNumber || isPushing}
                                       onClick={async () => {
                                         // 1. Force save to cloud immediately
                                         await pushToCloud(true);
                                         
                                         // 2. Generate and show URL
                                         const url = generateTrackingUrl();
                                         setGeneratedPortalUrl(url);
                                         setIsCustomerPortalSaved(true);
                                         
                                         // 3. Show success
                                         showToast('بياناتك المشفرة محمية', 'success');
                                       }}
                                       className="w-full py-4 bg-teal-600 text-white rounded-2xl font-black flex items-center justify-center gap-2 hover:bg-teal-700 transition-all shadow-lg shadow-teal-900/30 disabled:opacity-50"
                                     >
                                       {isPushing ? <Loader2 size={20} className="animate-spin" /> : <CheckCircle size={20} />}
                                       موافق (حفظ وتنشيط الرابط)
                                     </button>

                                     {generatedPortalUrl && (
                                       <div className="bg-white p-4 sm:p-5 rounded-2xl border-2 border-teal-500/30 animate-scale-in space-y-4">
                                         <div>
                                           <div className="flex items-center justify-between mb-2">
                                             <p className="text-[10px] font-black text-teal-600">رابط تتبع الزبائن الخاص بك:</p>
                                             <button
                                               type="button"
                                               onClick={() => {
                                                 setTrackingTicketId('');
                                                 setIsCustomerView(true);
                                               }}
                                               className="text-[11px] font-black text-white bg-teal-600 hover:bg-teal-700 px-3 py-1.5 rounded-xl flex items-center gap-1.5 shadow-xs transition-all cursor-pointer active:scale-95"
                                             >
                                               <Globe size={13} />
                                               <span>فتح ومعاينة صفحة التتبع الآن</span>
                                             </button>
                                           </div>
                                           <div className="flex items-center gap-2 bg-slate-50 p-3 rounded-xl border border-slate-100 overflow-hidden">
                                             <p
                                               onClick={() => {
                                                 setTrackingTicketId('');
                                                 setIsCustomerView(true);
                                               }}
                                               className="text-[10px] font-mono text-teal-700 hover:underline cursor-pointer truncate flex-1"
                                               dir="ltr"
                                               title="اضغط لفتح ومعاينة صفحة تتبع الزبائن مباشرة"
                                             >
                                               {generatedPortalUrl}
                                             </p>
                                             <button 
                                               type="button"
                                               onClick={() => {
                                                 navigator.clipboard.writeText(generatedPortalUrl);
                                                 showToast('تم نسخ الرابط بنجاح');
                                               }}
                                               className="p-2 bg-teal-100 text-teal-700 rounded-lg hover:bg-teal-200 cursor-pointer"
                                               title="نسخ الرابط"
                                             >
                                               <Copy size={16}/>
                                             </button>
                                           </div>
                                         </div>

                                         {/* قسم توليد وتحميل صورة QR عالية الجودة لرابط تتبع الزبائن */}
                                         <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-center gap-4">
                                           <div className="w-32 h-32 bg-white p-2 rounded-2xl border-2 border-teal-200 shadow-sm flex items-center justify-center shrink-0">
                                             <img
                                               src={generateHighQualityQrDataUrlSync(generatedPortalUrl, 1200, 1, 'M')}
                                               alt="Customer Portal QR Code"
                                               style={{ imageRendering: 'pixelated' }}
                                               className="w-full h-full object-contain"
                                             />
                                           </div>
                                           <div className="flex-1 space-y-2.5 text-center sm:text-right w-full">
                                             <div className="flex items-center justify-center sm:justify-start gap-1.5">
                                               <QrCode size={16} className="text-teal-600" />
                                               <span className="text-xs font-black text-slate-800">رمز QR عالي الجودة لبوابة تتبع الزبائن</span>
                                             </div>
                                             <p className="text-[10px] font-bold text-slate-500 leading-relaxed">
                                               صورة فائقة الوضوح (HD PNG) جاهزة للطباعة أو النشر. كما أنه عند طباعة فاتورة لأي زبون، سيظهر تلقائياً في الفاتورة رمز QR مخصص لجهاز الزبون نفسه في نفس المكان والأبعاد.
                                             </p>
                                             <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                                               <button
                                                 type="button"
                                                 onClick={() => downloadHighQualityPortalQr(generatedPortalUrl)}
                                                 className="px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-black flex items-center gap-2 shadow-sm transition-all active:scale-95 cursor-pointer"
                                               >
                                                 <Download size={15} />
                                                 <span>تحميل صورة QR عالية الجودة</span>
                                               </button>
                                               <button
                                                 type="button"
                                                 onClick={() => {
                                                   const qrImg = generateHighQualityQrDataUrlSync(generatedPortalUrl, 1200, 1, 'L');
                                                   updateReceiptStyleField('qrCodeUrl', qrImg);
                                                   updateReceiptStyleField('showQrCode', true);
                                                   showToast('تم اعتماد رمز QR التتبع في تصميم الفاتورة بنجاح', 'success');
                                                 }}
                                                 className="px-3.5 py-2.5 bg-white hover:bg-teal-50 text-teal-800 border border-teal-200 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer"
                                               >
                                                 <Printer size={14} />
                                                 <span>تعيين في تصميم الفاتورة</span>
                                               </button>
                                             </div>
                                           </div>
                                         </div>

                                         <p className="text-[9px] text-slate-400 font-bold italic text-center">انشر هذا الرابط أو رمز الـ QR لزبائنك لمتابعة حالة أجهزتهم وحجز المواعيد</p>
                                       </div>
                                     )}
                                   </div>
                                 </div>
                               )}
                             </div>
                           )}
                          
      <div className="space-y-4 pt-4">
        {settings.cloudUrl && settings.cloudApiKey && (
          <button 
            onClick={startMonitoring} 
            disabled={isPulling || !isOnline || isMonitoringMode}
            className={`w-full py-4 text-white border-2 rounded-2xl font-black flex items-center justify-center gap-3 transition-all shadow-md 
              ${isOnline ? 'bg-blue-600 border-blue-500 hover:bg-blue-700' : 'bg-gray-300 border-gray-300 cursor-not-allowed'}
              disabled:opacity-70 disabled:grayscale`}
          >
            {isPulling ? <Loader2 size={24} className="animate-spin"/> : <Search size={24}/>}
            {!isOnline ? 'لا يوجد اتصال إنترنت' : (isMonitoringMode ? 'وضع المراقبة نشط' : 'مراقبة المركز')}
          </button>
        )}
                            <div className="w-full h-1"></div>
                            <button onClick={handleExportCustomersCSV} className="w-full py-4 bg-white text-slate-800 border-2 border-slate-100 rounded-2xl font-black flex items-center justify-center gap-3 hover:bg-slate-50 transition-all shadow-sm"><FileSpreadsheet size={24} className="text-green-600"/>تصدير سجل الزبائن (CSV)</button>
                            <button onClick={() => setShowBackupModal(true)} className="w-full py-4 bg-slate-900 text-white border-2 border-slate-800 rounded-2xl font-black flex items-center justify-center gap-3 hover:bg-teal-900 transition-all shadow-xl">
                              <Database size={24} className="text-blue-200"/> 
                              النسخ الاحتياطي
                            </button>
                          </div>
                      </div>
                      <div className="flex flex-col gap-2">
                        <div className="space-y-4 bg-gray-50 p-6 rounded-2xl border border-gray-100">
                          <h3 className="font-bold mb-4 flex items-center gap-2 text-primary"><Users size={18}/> إدارة الموظفين</h3>
                          <div className="space-y-3">
                            {(employees || []).map(emp => (
                                <div key={emp.id} className="bg-white p-4 rounded-xl border border-gray-100 flex flex-col gap-3 shadow-sm">
                                  <div className="flex items-center justify-between"><span className="text-[10px] font-black text-primary bg-teal-50 px-2 py-0.5 rounded-md uppercase">{emp.role === UserRole.ADMIN ? 'مدير النظام' : 'فني صيانة'}</span>{emp.id !== user?.id && !emp.id.includes('admin') && !isMonitoringMode && (<button onClick={() => setShowEmployeeDeleteConfirm({show: true, id: emp.id})} className="text-red-400 hover:text-red-600"><Trash2 size={14}/></button>)}</div>
                                  <div className="grid grid-cols-2 gap-3">
                                      <div><label className="text-[10px] font-bold text-gray-400 block mb-1">الاسم</label><input disabled={isMonitoringMode} className="w-full border-b text-sm font-bold bg-transparent py-1 outline-none" defaultValue={emp.name} onBlur={e => { const val = e.target.value.trim(); if(val) { setEmployees(p => p.map(x => x.id === emp.id ? {...x, name: val, updatedAt: Date.now()} : x)); setLastLocalChangeTs(Date.now()); } }} /></div>
                                      <div><label className="text-[10px] font-bold text-gray-400 block mb-1">الرمز</label><input disabled={isMonitoringMode} className="w-full border-b text-sm font-mono bg-transparent py-1 outline-none" defaultValue={emp.password} onBlur={e => { const val = e.target.value.trim(); if(val) { setEmployees(p => p.map(x => x.id === emp.id ? {...x, password: val, updatedAt: Date.now()} : x)); setLastLocalChangeTs(Date.now()); } }} /></div>
                                  </div>
                                  <div className="grid grid-cols-2 gap-3 mt-1">
                                      <div><label className="text-[10px] font-bold text-slate-400 block mb-1">سعر الساعة ({currencySymbol})</label><input disabled={isMonitoringMode} type="number" className="w-full border-b text-sm font-black bg-transparent py-1 outline-none text-teal-600" defaultValue={emp.hourlyRate} onBlur={e => { const val = Number(e.target.value); setEmployees(p => p.map(x => x.id === emp.id ? {...x, hourlyRate: val, updatedAt: Date.now()} : x)); setLastLocalChangeTs(Date.now()); }} /></div>
                                      <div><label className="text-[10px] font-bold text-slate-400 block mb-1">ساعات العمل اليومية</label><input disabled={isMonitoringMode} type="number" className="w-full border-b text-sm font-black bg-transparent py-1 outline-none text-blue-600" defaultValue={emp.dailyWorkingHours} onBlur={e => { const val = Number(e.target.value); setEmployees(p => p.map(x => x.id === emp.id ? {...x, dailyWorkingHours: val, updatedAt: Date.now()} : x)); setLastLocalChangeTs(Date.now()); }} /></div>
                                  </div>
                                </div>
                            ))}
                            {!isMonitoringMode && <button onClick={() => { setEmployees(p => [...p, { id: 'emp-' + Date.now(), name: 'موظف جديد', role: UserRole.EMPLOYEE, username: 'user-' + Date.now(), password: '1', updatedAt: Date.now() }]); setLastLocalChangeTs(Date.now()); }} className="w-full py-2 border-2 border-dashed border-gray-200 rounded-xl text-gray-400 hover:text-primary transition-all text-xs font-bold flex items-center justify-center gap-2"><Plus size={14}/> إضافة موظف</button>}
                          </div>
                        </div>
                        <button onClick={() => setShowDesignerModal(true)} className="text-xs font-bold text-gray-400 hover:text-blue-600 transition-colors self-center mt-2"> تنفيذ 💙 Mobifix </button>
                      </div>
                    </div>
                </div>
              </div>
          )}

          {view === 'settings' && user?.role !== UserRole.ADMIN && isSystemActive && (
            <div className="space-y-6 max-w-3xl mx-auto w-full">
              <div className="bg-white p-6 md:p-8 rounded-2xl border shadow-sm border-gray-100">
                <div className="flex items-center justify-between border-b pb-4 mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
                      <KeyRound size={20} />
                    </div>
                    <div>
                      <h2 className="font-black text-xl text-slate-800">إعدادات الموظفين</h2>
                      <p className="text-xs font-bold text-slate-400 mt-0.5">تغيير الرمز السري الخاص بكل موظف بعد التحقق من الرمز القديم</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(employees || []).filter(emp => emp.role !== UserRole.ADMIN).map(emp => {
                    const formState = empPasswordForms[emp.id] || { oldPin: '', newPin: '' };
                    return (
                      <div key={emp.id} className="bg-slate-50 p-5 rounded-2xl border border-slate-200/80 flex flex-col gap-4 shadow-xs">
                        <div className="flex items-center justify-between border-b border-slate-200/60 pb-3">
                          <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-full bg-teal-600 text-white font-black text-sm flex items-center justify-center shadow-xs">
                              {emp.name.charAt(0)}
                            </div>
                            <div>
                              <h3 className="font-black text-slate-800 text-sm">{emp.name}</h3>
                              <span className="text-[10px] font-bold text-teal-600 bg-teal-50 px-2 py-0.5 rounded-md">فني صيانة</span>
                            </div>
                          </div>
                          <Lock size={16} className="text-slate-400" />
                        </div>

                        <div className="space-y-3">
                          <div>
                            <label className="text-xs font-black text-slate-600 block mb-1.5">الرمز السري القديم</label>
                            <input
                              type="password"
                              disabled={isMonitoringMode}
                              placeholder="أدخل الرمز القديم..."
                              value={formState.oldPin}
                              onChange={e => setEmpPasswordForms(prev => ({
                                ...prev,
                                [emp.id]: { ...formState, oldPin: e.target.value }
                              }))}
                              className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-mono bg-white outline-none focus:ring-2 focus:ring-teal-500"
                            />
                          </div>

                          <div>
                            <label className="text-xs font-black text-slate-600 block mb-1.5">الرمز السري الجديد</label>
                            <input
                              type="password"
                              disabled={isMonitoringMode}
                              placeholder="أدخل الرمز الجديد..."
                              value={formState.newPin}
                              onChange={e => setEmpPasswordForms(prev => ({
                                ...prev,
                                [emp.id]: { ...formState, newPin: e.target.value }
                              }))}
                              className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-mono bg-white outline-none focus:ring-2 focus:ring-teal-500"
                            />
                          </div>

                          <Button
                            disabled={isMonitoringMode || !formState.oldPin.trim() || !formState.newPin.trim()}
                            onClick={() => {
                              const enteredOld = formState.oldPin.trim();
                              const enteredNew = formState.newPin.trim();
                              if (enteredOld !== (emp.password || '').trim()) {
                                showToast(`الرمز السري القديم للموظف ${emp.name} غير صحيح`, 'error');
                                return;
                              }
                              if (!enteredNew) {
                                showToast('يرجى إدخال الرمز السري الجديد', 'error');
                                return;
                              }
                              setEmployees(prev => prev.map(x => x.id === emp.id ? { ...x, password: enteredNew, updatedAt: Date.now() } : x));
                              if (user?.id === emp.id) {
                                const updatedUser = { ...user, password: enteredNew, updatedAt: Date.now() };
                                setUser(updatedUser);
                                try {
                                  localStorage.setItem('mobifix_session_user', JSON.stringify(updatedUser));
                                } catch {}
                              }
                              setEmpPasswordForms(prev => ({
                                ...prev,
                                [emp.id]: { oldPin: '', newPin: '' }
                              }));
                              setLastLocalChangeTs(Date.now());
                              showToast(`تم تغيير الرمز السري للموظف ${emp.name} بنجاح`, 'success');
                            }}
                            className="w-full py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-black text-xs rounded-xl shadow-xs"
                          >
                            <Save size={15} />
                            <span>تغيير وحفظ الرمز الجديد</span>
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {view === 'printer_settings' && isSystemActive && (() => {
            const activeReceiptSettings = settings.receiptSettings || DEFAULT_RECEIPT_SETTINGS;

            const updateReceipt = <K extends keyof ReceiptSettings>(key: K, value: ReceiptSettings[K]) => {
              setSettings(prev => {
                const nextReceipt = {
                  ...(prev.receiptSettings || DEFAULT_RECEIPT_SETTINGS),
                  [key]: value
                };
                const nextSettings = {
                  ...prev,
                  receiptSettings: nextReceipt
                };
                try {
                  localStorage.setItem('mobifix_settings', JSON.stringify(nextSettings));
                } catch (e) {}
                return nextSettings;
              });
              setLastLocalChangeTs(Date.now());
              setLastSettingsChangeTs(Date.now());
            };

            const handlePrintTest = () => {
              executeActualReceiptPrint(true);
            };

            return (
              <div className="space-y-6 w-full animate-fade-in pb-16 max-w-7xl mx-auto" dir="rtl">
                {/* ترويسة الصفحة مع زر العودة للإعدادات وزر الحفظ والطباعة */}
                <div className="bg-white p-4 sm:p-6 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div className="flex items-center gap-3.5">
                    <button 
                      onClick={() => setView('settings')}
                      className="w-11 h-11 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-all shadow-xs active:scale-95 group shrink-0"
                      title="العودة للإعدادات"
                    >
                      <ChevronRight size={24} className="group-hover:-translate-x-0.5 transition-transform" />
                    </button>
                    <div className="w-12 h-12 rounded-2xl bg-indigo-50 border-2 border-indigo-200 text-indigo-600 flex items-center justify-center shrink-0 shadow-xs">
                      <Printer size={26} />
                    </div>
                    <div>
                      <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                        معاينة الطابعة وتصميم الفاتورة
                      </h2>
                      <p className="text-xs text-slate-500 font-bold mt-0.5">
                        تحكم كامل بشكل ومحتوى الفاتورة المعتمدة لجميع أجهزة المنظومة مع معاينة حية ومباشرة
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
                    <Button 
                      onClick={() => setView('settings')}
                      variant="ghost"
                      className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 font-black text-xs sm:text-sm transition-all"
                    >
                      <ChevronRight size={18} />
                      <span>العودة للإعدادات</span>
                    </Button>

                    <Button 
                      onClick={handlePrintTest}
                      variant="ghost"
                      className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-black text-xs sm:text-sm transition-all shadow-2xs"
                    >
                      <Printer size={18} />
                      <span>طباعة تجريبية</span>
                    </Button>

                    <Button 
                      onClick={() => {
                        setLastLocalChangeTs(Date.now());
                        setLastSettingsChangeTs(Date.now());
                        showToast('تم اعتماد إعدادات وتصميم الفاتورة بنجاح على كافة الفواتير 💙', 'success');
                      }}
                      className="w-full md:w-auto flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs sm:text-sm shadow-md shadow-indigo-600/20 transition-all active:scale-95"
                    >
                      <Save size={18} />
                      <span>حفظ واعتماد التنسيق</span>
                    </Button>
                  </div>
                </div>

                {/* تخطيط الصفحة: عمود التعديل والأدوات (اليمين) + عمود المعاينة الحية المباشرة (اليسار) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  
                  {/* عمود خيارات وأدوات التعديل (7 من 12) */}
                  <div className="lg:col-span-7 space-y-5">
                    
                    {/* 1. بطاقة ربط وفحص الطابعة الحرارية */}
                    <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-2xs space-y-4">
                      <div className="flex items-center justify-between border-b pb-3">
                        <div className="flex items-center gap-2.5 text-indigo-700 font-black text-sm sm:text-base">
                          <Printer size={20} />
                          <span>1. ربط الطابعة الحرارية واختبار الطباعة</span>
                        </div>
                        <span className="text-[11px] font-black bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-full border border-indigo-100">
                          Bluetooth / USB / LAN
                        </span>
                      </div>

                      <p className="text-xs text-slate-500 font-bold leading-relaxed">
                        المنظومة تدعم كافة طابعات الإيصالات والفواتير الحرارية مباشرة، يمكنك الاقتران عبر البلوتوث أو استخدام الطباعة المباشرة عبر الكابل أو الشبكة.
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        <button
                          type="button"
                          onClick={connectBluetoothPrinter}
                          className="py-3 px-4 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 font-black rounded-2xl border-2 border-indigo-200 text-xs sm:text-sm flex items-center justify-center gap-2.5 transition-all active:scale-98 shadow-xs cursor-pointer"
                        >
                          <Smartphone size={18} />
                          <span>{connectedBluetoothPrinterName ? `متصل: ${connectedBluetoothPrinterName}` : 'ربط طابعة بلوتوث (Bluetooth)'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={handlePrintTest}
                          className="py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white font-black rounded-2xl text-xs sm:text-sm flex items-center justify-center gap-2.5 transition-all active:scale-98 shadow-md"
                        >
                          <Printer size={18} />
                          <span>طباعة تجريبية فورية</span>
                        </button>
                      </div>
                    </div>

                    {/* 2. بطاقة مقاس الورق الحراري */}
                    <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-2xs space-y-3.5">
                      <div className="flex items-center justify-between border-b pb-3">
                        <div className="flex items-center gap-2 text-slate-800 font-black text-sm sm:text-base">
                          <Maximize size={18} className="text-teal-600" />
                          <span>2. عرض ورقة الفاتورة الحرارية</span>
                        </div>
                        <span className="text-[11px] font-black text-slate-400">
                          المحدد حالياً: {activeReceiptSettings.paperWidth || '75mm'}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-3">
                        {[
                          { id: '75mm', label: '75 ملم (الافتراضي)', badge: 'شائع ومثالي', desc: 'مناسب لجميع طابعات الكاونتر' },
                          { id: '80mm', label: '80 ملم (عريض)', badge: 'كبير ومفصل', desc: 'طابعات نقاط البيع الثابتة' },
                          { id: '58mm', label: '58 ملم (مدمج)', badge: 'صغير ومحمول', desc: 'طابعات البلوتوث اليدوية' },
                        ].map(opt => {
                          const isSelected = (activeReceiptSettings.paperWidth || '75mm') === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => updateReceipt('paperWidth', opt.id as any)}
                              className={`p-3.5 rounded-2xl border-2 text-center transition-all cursor-pointer ${
                                isSelected
                                  ? 'border-indigo-600 bg-indigo-50 text-indigo-950 font-black ring-4 ring-indigo-500/10 shadow-xs scale-[1.02]'
                                  : 'border-slate-200 bg-slate-50/60 text-slate-600 hover:bg-slate-100 font-bold'
                              }`}
                            >
                              <div className="text-xs sm:text-sm font-black mb-1">{opt.label}</div>
                              <span className={`inline-block text-[9px] font-black px-2 py-0.5 rounded-md ${
                                isSelected ? 'bg-indigo-200 text-indigo-900' : 'bg-slate-200/70 text-slate-600'
                              }`}>
                                {opt.badge}
                              </span>
                              <div className="text-[10px] text-slate-400 mt-1.5 hidden sm:block">{opt.desc}</div>
                            </button>
                          );
                        })}
                      </div>

                      {/* خيار نمط الحد الأدنى (Minimalist) لتوفير الورق وإزالة كافة الأطر والظلال */}
                      <div className="pt-3 mt-2 border-t border-slate-100 space-y-2.5">
                        <div className="flex items-center justify-between gap-3 bg-teal-50/60 p-3.5 rounded-2xl border-2 border-teal-200/80">
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2">
                              <span className="text-xs sm:text-sm font-black text-teal-950">
                                نمط الحد الأدنى (Minimalist) — توفير الورق
                              </span>
                              <span className="text-[9px] font-black bg-teal-200 text-teal-900 px-2 py-0.5 rounded-md">
                                اقتصادي وسريع
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-600 font-bold leading-relaxed">
                              إزالة كافة الأطر والظلال والخلفيات الملونة وتنسيق الفاتورة كنصوص بسيطة جداً ومرتبة مع دعم صورة الـ QR لتوفير الورق الحراري.
                            </p>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer shrink-0">
                            <input
                              type="checkbox"
                              checked={activeReceiptSettings.minimalistMode === true}
                              onChange={e => updateReceipt('minimalistMode', e.target.checked)}
                              className="sr-only peer"
                            />
                            <div className="w-12 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-600"></div>
                          </label>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() => updateReceipt('minimalistMode', false)}
                            className={`p-3 rounded-2xl border-2 text-center transition-all cursor-pointer ${
                              !activeReceiptSettings.minimalistMode
                                ? 'border-indigo-600 bg-indigo-50 text-indigo-950 font-black shadow-2xs'
                                : 'border-slate-200 bg-slate-50/70 text-slate-600 hover:bg-slate-100 font-bold'
                            }`}
                          >
                            <div className="text-xs font-black">النمط القياسي (الكامل)</div>
                            <div className="text-[10px] text-slate-400 mt-0.5">بأطر وصناديق وتنسيق مفصل</div>
                          </button>

                          <button
                            type="button"
                            onClick={() => updateReceipt('minimalistMode', true)}
                            className={`p-3 rounded-2xl border-2 text-center transition-all cursor-pointer ${
                              activeReceiptSettings.minimalistMode === true
                                ? 'border-teal-600 bg-teal-50 text-teal-950 font-black shadow-2xs'
                                : 'border-slate-200 bg-slate-50/70 text-slate-600 hover:bg-slate-100 font-bold'
                            }`}
                          >
                            <div className="text-xs font-black">نمط الحد الأدنى (Minimalist)</div>
                            <div className="text-[10px] text-slate-400 mt-0.5">نصوص بسيطة بدون أطر + QR لتوفير الورق</div>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* 3. بطاقة رمز الاستجابة السريعة (QR Code) وتعديل الجملة أسفله */}
                    <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-2xs space-y-4">
                      <div className="flex items-center justify-between border-b pb-3">
                        <div className="flex items-center gap-2.5 text-slate-800 font-black text-sm sm:text-base">
                          <QrCode size={20} className="text-teal-600" />
                          <span>3. رمز الاستجابة السريعة (QR Code) والجملة أسفله</span>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input 
                            type="checkbox" 
                            checked={activeReceiptSettings.showQrCode !== false} 
                            onChange={e => updateReceipt('showQrCode', e.target.checked)} 
                            className="sr-only peer" 
                          />
                          <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-600"></div>
                        </label>
                      </div>

                      <p className="text-xs text-slate-500 font-bold leading-relaxed">
                        ارفع صورة QR لعرضها في الفاتورة، مثل كود تتبع الأجهزة، أو باركود الحساب المصرفي لتحويل القيمة، أو رابط واتساب المركز، واكتب الجملة التوضيحية التي تريد ظهورها تحتها.
                      </p>

                      <div className="flex flex-wrap items-center gap-4 pt-1">
                        <input 
                          type="file" 
                          id="qr-fullpage-upload-input" 
                          accept="image/*" 
                          className="hidden" 
                          onChange={e => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            if (file.size > 3 * 1024 * 1024) {
                              showToast('حجم الصورة كبير، يرجى اختيار صورة أقل من 3 ميغابايت', 'warning');
                              return;
                            }
                            const reader = new FileReader();
                            reader.onloadend = async () => {
                              const normalizedQr = await normalizeReceiptImage(reader.result as string, 450);
                              updateReceipt('qrCodeUrl', normalizedQr);
                              updateReceipt('showQrCode', true);
                              showToast('تم تحميل صورة رمز الـ QR وتضمينها بالفاتورة بنجاح', 'success');
                            };
                            reader.readAsDataURL(file);
                          }} 
                        />

                        <button
                          type="button"
                          onClick={() => document.getElementById('qr-fullpage-upload-input')?.click()}
                          className="px-5 py-3 bg-teal-50 hover:bg-teal-100 text-teal-800 font-black rounded-2xl border-2 border-teal-200 text-xs sm:text-sm flex items-center gap-2 transition-all active:scale-98 shadow-xs cursor-pointer"
                        >
                          <Upload size={17} />
                          <span>{activeReceiptSettings.qrCodeUrl ? 'تغيير صورة الـ QR الحالية' : 'رفع صورة رمز QR'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            const portalUrl = generateTrackingUrl();
                            const crispQr = generateHighQualityQrDataUrlSync(portalUrl, 1200, 1, 'L');
                            updateReceipt('qrCodeUrl', crispQr);
                            updateReceipt('showQrCode', true);
                            showToast('تم توليد واعتماد رمز QR عالي الجودة لرابط تتبع الزبائن', 'success');
                          }}
                          className="px-4 py-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 font-black rounded-2xl border-2 border-indigo-200 text-xs sm:text-sm flex items-center gap-2 transition-all active:scale-98 shadow-xs cursor-pointer"
                        >
                          <QrCode size={17} />
                          <span>توليد QR رابط تتبع الزبائن</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => downloadHighQualityPortalQr()}
                          className="px-4 py-3 bg-slate-900 hover:bg-slate-800 text-white font-black rounded-2xl text-xs sm:text-sm flex items-center gap-2 transition-all active:scale-98 shadow-xs cursor-pointer"
                        >
                          <Download size={17} />
                          <span>تحميل صورة QR التتبع (HD)</span>
                        </button>

                        {activeReceiptSettings.qrCodeUrl && (
                          <div className="flex items-center gap-3 bg-slate-50 p-2 rounded-2xl border border-slate-200">
                            <img src={activeReceiptSettings.qrCodeUrl} alt="QR Thumbnail" className="w-12 h-12 object-contain rounded-xl bg-white border p-1 shadow-2xs" />
                            <button
                              type="button"
                              onClick={() => {
                                updateReceipt('qrCodeUrl', '');
                                showToast('تم حذف رمز الـ QR من الفاتورة', 'info');
                              }}
                              className="px-3 py-1.5 text-xs font-black text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
                            >
                              <Trash2 size={14} />
                              <span>حذف الـ QR</span>
                            </button>
                          </div>
                        )}
                      </div>

                      {/* حقل تغيير الجملة التي أسفل صورة الـ QR */}
                      <div className="space-y-2 pt-3 border-t border-slate-100">
                        <div className="flex items-center justify-between">
                          <label className="text-xs sm:text-sm font-black text-slate-800 flex items-center gap-1.5">
                            <span>✏️ الجملة أو النص أسفل صورة الـ QR:</span>
                          </label>
                          {activeReceiptSettings.qrCaption !== undefined && activeReceiptSettings.qrCaption !== 'امسح الرمز ضوئياً' && (
                            <button
                              type="button"
                              onClick={() => updateReceipt('qrCaption', 'امسح الرمز ضوئياً')}
                              className="text-[10px] font-black text-teal-700 hover:underline cursor-pointer"
                            >
                              استعادة الافتراضي
                            </button>
                          )}
                        </div>

                        <input
                          type="text"
                          value={activeReceiptSettings.qrCaption !== undefined ? activeReceiptSettings.qrCaption : 'امسح الرمز ضوئياً'}
                          onChange={e => updateReceipt('qrCaption', e.target.value)}
                          placeholder="مثال: امسح الرمز ضوئياً، أو امسح الكود لتتبع حالة جهازك، أو امسح للدفع الإلكتروني"
                          className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-3 text-xs sm:text-sm font-bold outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white transition-all"
                        />

                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          <span className="text-[10px] font-black text-slate-400">جمل جاهزة سريعة:</span>
                          {[
                            'امسح الرمز ضوئياً',
                            'امسح الكود لتتبع حالة جهازك مباشرة',
                            'امسح الرمز للدفع والتحويل السريع',
                            'تواصل معنا مباشرة عبر مسح الكود'
                          ].map((sampleTxt, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() => updateReceipt('qrCaption', sampleTxt)}
                              className="text-[10px] font-black px-2.5 py-1 rounded-lg bg-teal-50 text-teal-800 hover:bg-teal-100 border border-teal-200 transition-all cursor-pointer"
                            >
                              {sampleTxt}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* زر إعادة ضبط كل الأماكن فقط */}
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          resetAllReceiptOffsets();
                          setLastLocalChangeTs(Date.now());
                          setLastSettingsChangeTs(Date.now());
                          showToast('تمت استعادة الأماكن والأحجام الافتراضية لجميع عناصر الفاتورة', 'info');
                        }}
                        className="w-full sm:w-auto text-xs sm:text-sm font-black bg-rose-50 hover:bg-rose-100 text-rose-700 border-2 border-rose-200 px-5 py-3 rounded-2xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-2xs"
                      >
                        <RotateCcw size={16} />
                        <span>إعادة ضبط كل الأماكن</span>
                      </button>
                    </div>

                    {/* 4. بطاقة فترة وشروط الضمان */}
                    <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-2xs space-y-4">
                      <div className="flex items-center justify-between border-b pb-3">
                        <div className="flex items-center gap-2.5 text-slate-800 font-black text-sm sm:text-base">
                          <ShieldCheck size={20} className="text-emerald-600" />
                          <span>4. فترة وشروط الضمان</span>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input 
                            type="checkbox" 
                            checked={activeReceiptSettings.showWarranty !== false} 
                            onChange={e => updateReceipt('showWarranty', e.target.checked)} 
                            className="sr-only peer" 
                          />
                          <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                        </label>
                      </div>

                      <p className="text-xs text-slate-500 font-bold leading-relaxed">
                        اكتب نص الضمان الذي يظهر في شريط بارز مميز باللون الأخضر داخل الفاتورة.
                      </p>

                      <div className="space-y-2">
                        <input
                          type="text"
                          value={activeReceiptSettings.warrantyPeriodText || ''}
                          onChange={e => updateReceipt('warrantyPeriodText', e.target.value)}
                          placeholder="مثال: ضمان صيانة لمدة 30 يوماً ضد عيوب الصيانة والقطع المستبدلة"
                          className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-3 text-xs sm:text-sm font-bold outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                        />

                        {/* اختصارات سريعة لفترة الضمان */}
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <span className="text-[10px] font-black text-slate-400">اختيارات سريعة:</span>
                          {[
                            'ضمان صيانة لمدة 30 يوماً ضد عيوب القطع المُستبدلة',
                            'ضمان صيانة لمدة 15 يوماً ضد عيوب الصيانة',
                            'ضمان صيانة لمدة 3 أشهر على القطع الأصلية',
                            'ضمان لمدة أسبوع واحد من تاريخ الاستلام'
                          ].map((txt, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => updateReceipt('warrantyPeriodText', txt)}
                              className="text-[10px] font-black px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200 transition-all cursor-pointer"
                            >
                              {txt.split(' ')[2]} {txt.split(' ')[3]}
                            </button>
                          ))}
                        </div>

                        {/* نمط عرض الضمان (مربع ملون / إطار بدون ألوان / كتابة فقط بدون مربع) */}
                        <div className="pt-3 mt-2 border-t border-slate-100 space-y-2">
                          <label className="text-xs font-black text-slate-700 block">
                            شكل عرض الضمان في الفاتورة:
                          </label>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            {[
                              { id: 'colored_box', label: 'مربع ملون (أخضر)', desc: 'إطار وخلفية ملونة' },
                              { id: 'bw_box', label: 'مربع بدون ألوان', desc: 'إطار عادي أبيض وأسود' },
                              { id: 'plain_text', label: 'كتابة فقط بدون مربع', desc: 'نص فقط بدون إطار أو ألوان' }
                            ].map(opt => {
                              const currentStyle = activeReceiptSettings.warrantyStyle || 'colored_box';
                              const isSelected = currentStyle === opt.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => updateReceipt('warrantyStyle', opt.id as any)}
                                  className={`p-2.5 rounded-xl border-2 text-center transition-all cursor-pointer ${
                                    isSelected
                                      ? 'border-emerald-600 bg-emerald-50 text-emerald-950 font-black shadow-2xs'
                                      : 'border-slate-200 bg-slate-50/70 text-slate-600 hover:bg-slate-100 font-bold'
                                  }`}
                                >
                                  <div className="text-xs font-black">{opt.label}</div>
                                  <div className="text-[10px] text-slate-400 mt-0.5">{opt.desc}</div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* 5. بطاقة شروط وسياسة المركز والتنبيهات */}
                    <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-2xs space-y-4">
                      <div className="flex items-center justify-between border-b pb-3">
                        <div className="flex items-center gap-2.5 text-slate-800 font-black text-sm sm:text-base">
                          <AlertTriangle size={20} className="text-rose-600" />
                          <span>5. شروط وسياسة وتنبيهات المركز (النص التحذيري)</span>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input 
                            type="checkbox" 
                            checked={activeReceiptSettings.showTerms !== false} 
                            onChange={e => updateReceipt('showTerms', e.target.checked)} 
                            className="sr-only peer" 
                          />
                          <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-rose-600"></div>
                        </label>
                      </div>

                      <p className="text-xs text-slate-500 font-bold leading-relaxed">
                        يظهر هذا التنبيه في شريط أحمر أسفل الفاتورة لتنبيه الزبائن بمهلة الاستلام أو إخلاء المسؤولية.
                      </p>

                      <div className="space-y-2">
                        <textarea
                          rows={2}
                          value={activeReceiptSettings.termsText || ''}
                          onChange={e => updateReceipt('termsText', e.target.value)}
                          placeholder="مثال: المركز غير مسؤول عن الجهاز بعد مرور 4 أيام من تاريخ الإشعار بالجاهزية"
                          className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-3 text-xs sm:text-sm font-bold outline-none focus:ring-2 focus:ring-rose-500 focus:bg-white transition-all resize-none"
                        />

                        {/* اختصارات سريعة للشروط */}
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <span className="text-[10px] font-black text-slate-400">اختيارات شائعة:</span>
                          {[
                            'المركز غير مسؤول عن الجهاز بعد مرور 4 أيام من تاريخ الإشعار بالجاهزية',
                            'المركز غير مسؤول عن الجهاز بعد مرور 7 أيام من تاريخ التسليم',
                            'لا يتم تسليم الجهاز إلا بإبراز هذا الإيصال أو إثبات الشخصية',
                            'المركز غير مسؤول عن البيانات والملفات الشخصية داخل الجهاز'
                          ].map((txt, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => updateReceipt('termsText', txt)}
                              className="text-[10px] font-black px-2.5 py-1 rounded-lg bg-rose-50 text-rose-800 hover:bg-rose-100 border border-rose-200 transition-all cursor-pointer"
                            >
                              {txt.length > 32 ? txt.substring(0, 32) + '...' : txt}
                            </button>
                          ))}
                        </div>

                        {/* نمط عرض الشروط والسياسة (مربع ملون / إطار بدون ألوان / كتابة فقط بدون مربع) */}
                        <div className="pt-3 mt-2 border-t border-slate-100 space-y-2">
                          <label className="text-xs font-black text-slate-700 block">
                            شكل عرض الشروط والسياسة في الفاتورة:
                          </label>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            {[
                              { id: 'colored_box', label: 'مربع ملون (أحمر)', desc: 'إطار وخلفية ملونة' },
                              { id: 'bw_box', label: 'مربع بدون ألوان', desc: 'إطار عادي أبيض وأسود' },
                              { id: 'plain_text', label: 'كتابة فقط بدون مربع', desc: 'نص فقط بدون إطار أو ألوان' }
                            ].map(opt => {
                              const currentStyle = activeReceiptSettings.termsStyle || 'colored_box';
                              const isSelected = currentStyle === opt.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => updateReceipt('termsStyle', opt.id as any)}
                                  className={`p-2.5 rounded-xl border-2 text-center transition-all cursor-pointer ${
                                    isSelected
                                      ? 'border-rose-600 bg-rose-50 text-rose-950 font-black shadow-2xs'
                                      : 'border-slate-200 bg-slate-50/70 text-slate-600 hover:bg-slate-100 font-bold'
                                  }`}
                                >
                                  <div className="text-xs font-black">{opt.label}</div>
                                  <div className="text-[10px] text-slate-400 mt-0.5">{opt.desc}</div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* 6. بطاقة رسالة الشكر والختام */}
                    <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-2xs space-y-4">
                      <div className="flex items-center justify-between border-b pb-3">
                        <div className="flex items-center gap-2.5 text-slate-800 font-black text-sm sm:text-base">
                          <MessageSquare size={20} className="text-indigo-600" />
                          <span>6. رسالة الشكر والختام أسفل الفاتورة</span>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input 
                            type="checkbox" 
                            checked={activeReceiptSettings.showFooterMessage !== false} 
                            onChange={e => updateReceipt('showFooterMessage', e.target.checked)} 
                            className="sr-only peer" 
                          />
                          <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                        </label>
                      </div>

                      <input
                        type="text"
                        value={activeReceiptSettings.footerMessage || ''}
                        onChange={e => updateReceipt('footerMessage', e.target.value)}
                        placeholder="مثال: شكراً لثقتكم بنا ونسعد بخدمتكم دائماً"
                        className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-3 text-xs sm:text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
                      />
                    </div>

                    {/* 7. بطاقة بيانات المركز وعناصر العرض */}
                    <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-2xs space-y-4">
                      <div className="flex items-center gap-2.5 text-slate-800 font-black text-sm sm:text-base border-b pb-3">
                        <Store size={20} className="text-blue-600" />
                        <span>7. بيانات المركز وعناصر العرض الإضافية</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="text-xs font-bold text-slate-500 block mb-1">هاتف المركز (المطبوع في أعلى الفاتورة):</label>
                          <input
                            type="text"
                            value={activeReceiptSettings.centerPhone || ''}
                            onChange={e => updateReceipt('centerPhone', e.target.value)}
                            placeholder="09XXXXXXXX"
                            dir="ltr"
                            className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-2.5 text-xs sm:text-sm font-bold outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>

                        <div>
                          <label className="text-xs font-bold text-slate-500 block mb-1">عنوان / فرع المركز (المطبوع):</label>
                          <input
                            type="text"
                            value={activeReceiptSettings.centerAddress || ''}
                            onChange={e => updateReceipt('centerAddress', e.target.value)}
                            placeholder="مثال: طرابلس - شارع الجمهورية"
                            className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-2.5 text-xs sm:text-sm font-bold outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
                        <label className="flex items-center gap-2.5 cursor-pointer bg-slate-50 p-3 rounded-2xl border border-slate-200 text-xs font-bold text-slate-700">
                          <input 
                            type="checkbox" 
                            checked={activeReceiptSettings.showLogo !== false} 
                            onChange={e => updateReceipt('showLogo', e.target.checked)}
                            className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                          />
                          <span>إظهار شعار المركز</span>
                        </label>

                        <label className="flex items-center gap-2.5 cursor-pointer bg-slate-50 p-3 rounded-2xl border border-slate-200 text-xs font-bold text-slate-700">
                          <input 
                            type="checkbox" 
                            checked={activeReceiptSettings.showReceivedBy !== false} 
                            onChange={e => updateReceipt('showReceivedBy', e.target.checked)}
                            className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                          />
                          <span>إظهار المستلم</span>
                        </label>

                        <label className="flex items-center gap-2.5 cursor-pointer bg-slate-50 p-3 rounded-2xl border border-slate-200 text-xs font-bold text-slate-700">
                          <input 
                            type="checkbox" 
                            checked={activeReceiptSettings.showIssueDescription !== false} 
                            onChange={e => updateReceipt('showIssueDescription', e.target.checked)}
                            className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                          />
                          <span>إظهار وصف العطل</span>
                        </label>
                      </div>

                      {/* التحكم في مربع الإطار لاسم الزبون ووصف العطل */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
                        <div className="space-y-2 bg-slate-50/70 p-3.5 rounded-2xl border border-slate-200/80">
                          <label className="text-xs font-black text-slate-800 block">
                            👤 شكل عرض اسم وبيانات الزبون:
                          </label>
                          <div className="grid grid-cols-2 gap-2">
                            {[
                              { id: 'box', label: 'بمربع إطار' },
                              { id: 'plain_text', label: 'كتابة فقط بدون مربع' }
                            ].map(opt => {
                              const currentStyle = activeReceiptSettings.customerInfoStyle || 'box';
                              const isSelected = currentStyle === opt.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => updateReceipt('customerInfoStyle', opt.id as any)}
                                  className={`py-2 px-3 rounded-xl border-2 text-xs transition-all cursor-pointer ${
                                    isSelected
                                      ? 'border-indigo-600 bg-indigo-50 text-indigo-950 font-black shadow-2xs'
                                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 font-bold'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="space-y-2 bg-slate-50/70 p-3.5 rounded-2xl border border-slate-200/80">
                          <label className="text-xs font-black text-slate-800 block">
                            🛠️ شكل عرض وصف العطل:
                          </label>
                          <div className="grid grid-cols-2 gap-2">
                            {[
                              { id: 'box', label: 'بمربع إطار' },
                              { id: 'plain_text', label: 'كتابة فقط بدون مربع' }
                            ].map(opt => {
                              const currentStyle = activeReceiptSettings.issueDescStyle || 'box';
                              const isSelected = currentStyle === opt.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => updateReceipt('issueDescStyle', opt.id as any)}
                                  className={`py-2 px-3 rounded-xl border-2 text-xs transition-all cursor-pointer ${
                                    isSelected
                                      ? 'border-indigo-600 bg-indigo-50 text-indigo-950 font-black shadow-2xs'
                                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 font-bold'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>

                  </div>

                  {/* عمود المعاينة الحية التفاعلية (5 من 12) - Sticky */}
                  <div className="lg:col-span-5 lg:sticky lg:top-20 space-y-4">
                    <div className="relative bg-white p-4 sm:p-5 rounded-3xl border border-slate-200/80 shadow-sm flex flex-col items-center space-y-3">
                      <div className="flex items-center justify-between w-full pb-2 border-b gap-2">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                          <span className="text-xs sm:text-sm font-black text-slate-800">
                            المعاينة التفاعلية الحية للفاتورة
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateReceipt('minimalistMode', !activeReceiptSettings.minimalistMode)}
                            className={`text-[10px] font-black px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                              activeReceiptSettings.minimalistMode
                                ? 'bg-teal-600 text-white border-teal-700 shadow-2xs'
                                : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
                            }`}
                            title="تفعيل أو إيقاف نمط الحد الأدنى لتوفير الورق"
                          >
                            {activeReceiptSettings.minimalistMode ? '✓ نمط الحد الأدنى مفعل' : 'نمط الحد الأدنى'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              resetAllReceiptOffsets();
                              setLastLocalChangeTs(Date.now());
                              setLastSettingsChangeTs(Date.now());
                              showToast('تمت استعادة الأماكن والأحجام الافتراضية لجميع عناصر الفاتورة', 'info');
                            }}
                            className="text-[10px] font-black bg-rose-50 hover:bg-rose-100 text-rose-700 px-2.5 py-1 rounded-lg border border-rose-200 flex items-center gap-1 transition-all cursor-pointer"
                          >
                            <RotateCcw size={11} />
                            <span>إعادة ضبط كل الأماكن</span>
                          </button>
                          <span className="text-[11px] font-black text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-md border border-indigo-100">
                            {activeReceiptSettings.paperWidth || '75mm'}
                          </span>
                        </div>
                      </div>

                      {renderFloatingReceiptControlPad(activeReceiptSettings)}

                      {/* حاوية الفاتورة التفاعلية بمظهر ورقي حراري حقيقي */}
                      <div 
                        onClick={() => setSelectedReceiptItemId(null)}
                        className="w-full flex justify-center overflow-y-auto max-h-[68vh] p-3 sm:p-4 bg-slate-100 rounded-2xl border-2 border-dashed border-slate-300 shadow-inner"
                      >
                        <div 
                          id="receipt-live-fullpage-preview" 
                          className={`bg-white ${
                            activeReceiptSettings.paperWidth === '58mm' ? 'w-[58mm]' : activeReceiptSettings.paperWidth === '80mm' ? 'w-[80mm]' : 'w-[75mm]'
                          } ${activeReceiptSettings.minimalistMode ? 'px-3 py-2.5 border border-slate-200' : 'p-4 sm:p-5 shadow-2xl border border-slate-200'} rounded-sm text-slate-900 flex flex-col transition-all select-none overflow-visible`}
                          dir="rtl"
                        >
                          {normalizeReceiptSectionsOrder(activeReceiptSettings.sectionsOrder).map(secId =>
                            renderInvoiceSection(secId, previewSampleData, activeReceiptSettings, true)
                          )}
                        </div>
                      </div>

                      {/* أزرار التحكم السريعة أسفل المعاينة */}
                      <div className="flex items-center gap-2.5 w-full pt-2">
                        <Button 
                          onClick={handlePrintTest} 
                          variant="ghost" 
                          className="flex-1 py-3 text-xs font-black border border-slate-200 hover:bg-slate-100 flex items-center justify-center gap-2 rounded-xl"
                        >
                          <Printer size={16} />
                          <span>تجربة الطباعة</span>
                        </Button>

                        <Button 
                          onClick={() => {
                            setLastLocalChangeTs(Date.now());
                            setLastSettingsChangeTs(Date.now());
                            showToast('تم اعتماد إعدادات وتصميم الفاتورة بنجاح على كافة الفواتير 💙', 'success');
                          }} 
                          className="flex-1 py-3 text-xs font-black bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center gap-2 rounded-xl shadow-md"
                        >
                          <Save size={16} />
                          <span>اعتماد التنسيق</span>
                        </Button>
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            );
          })()}

          {view === 'debts' && isSystemActive && (
            <div className="space-y-6 w-full animate-fade-in pb-12" dir="rtl">
              {/* ترويسة الصفحة مع زر العودة للخزينة */}
              <div className="bg-white p-4 sm:p-6 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-3.5">
                  <button 
                    onClick={() => setView('treasury')}
                    className="w-11 h-11 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-all shadow-xs active:scale-95 group shrink-0"
                    title="العودة إلى الخزينة"
                  >
                    <ChevronRight size={24} className="group-hover:-translate-x-0.5 transition-transform" />
                  </button>
                  <div className="w-12 h-12 rounded-2xl bg-rose-50 border-2 border-rose-200 text-rose-600 flex items-center justify-center shrink-0 shadow-xs">
                    <Receipt size={26} />
                  </div>
                  <div>
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                      سجل الديون بالكامل
                    </h2>
                  </div>
                </div>

                <Button 
                  onClick={() => setView('treasury')}
                  variant="ghost"
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 font-black text-sm transition-all"
                >
                  <ChevronRight size={18} />
                  <span>العودة إلى الخزينة</span>
                </Button>
              </div>

              {/* خيارات إجمالي الديون: للإدارة تظهر الخيارات الثلاثة، وللموظفين يظهر إجمالي الديون فقط */}
              {user?.role === UserRole.ADMIN ? (
                <div className="grid grid-cols-3 gap-2 sm:gap-4 w-full">
                  {/* 1. خيار إجمالي الديون المستحقة */}
                  <button
                    type="button"
                    onClick={() => setDebtFilterTab('unpaid')}
                    className={`p-2 sm:p-4 rounded-2xl sm:rounded-3xl border-2 flex flex-col items-center justify-between text-center transition-all duration-200 cursor-pointer select-none active:scale-[0.97] min-h-[110px] sm:min-h-[140px] relative ${
                      debtFilterTab === 'unpaid'
                        ? 'bg-rose-50/90 border-rose-500 text-rose-950 shadow-md ring-2 sm:ring-4 ring-rose-500/20 scale-[1.01]'
                        : 'bg-white border-slate-200 hover:border-rose-300 text-slate-700 hover:bg-rose-50/30 shadow-2xs'
                    }`}
                  >
                    {debtFilterTab === 'unpaid' && (
                      <span className="absolute top-2 left-2 w-2 h-2 rounded-full bg-rose-600 animate-pulse" />
                    )}
                    <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0 mb-1 ${
                      debtFilterTab === 'unpaid' ? 'bg-rose-200 text-rose-800' : 'bg-rose-100 text-rose-600'
                    }`}>
                      <Receipt className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                    <div className="w-full">
                      <span className="text-[10px] sm:text-xs font-black block leading-tight text-rose-700 mb-0.5 truncate">
                        إجمالي الديون المستحقة
                      </span>
                      <h4 className="text-sm sm:text-2xl font-black text-rose-900 tracking-tight leading-none mb-1">
                        {totalRemainingDebts.toFixed(0)} <small className="text-[10px] sm:text-xs font-bold text-rose-700">{currencySymbol}</small>
                      </h4>
                    </div>
                    <span className={`text-[9px] sm:text-[11px] font-bold px-2 py-0.5 rounded-full ${
                      debtFilterTab === 'unpaid' ? 'bg-rose-200/80 text-rose-900' : 'text-slate-500 bg-slate-100'
                    }`}>
                      {unpaidDebtCount} جهاز مستحق
                    </span>
                  </button>

                  {/* 2. خيار إجمالي المبالغ المسددة */}
                  <button
                    type="button"
                    onClick={() => setDebtFilterTab('paid')}
                    className={`p-2 sm:p-4 rounded-2xl sm:rounded-3xl border-2 flex flex-col items-center justify-between text-center transition-all duration-200 cursor-pointer select-none active:scale-[0.97] min-h-[110px] sm:min-h-[140px] relative ${
                      debtFilterTab === 'paid'
                        ? 'bg-emerald-50/90 border-emerald-500 text-emerald-950 shadow-md ring-2 sm:ring-4 ring-emerald-500/20 scale-[1.01]'
                        : 'bg-white border-slate-200 hover:border-emerald-300 text-slate-700 hover:bg-emerald-50/30 shadow-2xs'
                    }`}
                  >
                    {debtFilterTab === 'paid' && (
                      <span className="absolute top-2 left-2 w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
                    )}
                    <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0 mb-1 ${
                      debtFilterTab === 'paid' ? 'bg-emerald-200 text-emerald-800' : 'bg-emerald-100 text-emerald-600'
                    }`}>
                      <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                    <div className="w-full">
                      <span className="text-[10px] sm:text-xs font-black block leading-tight text-emerald-700 mb-0.5 truncate">
                        إجمالي المبالغ المسددة
                      </span>
                      <h4 className="text-sm sm:text-2xl font-black text-emerald-900 tracking-tight leading-none mb-1">
                        {totalPaidDebts.toFixed(0)} <small className="text-[10px] sm:text-xs font-bold text-emerald-700">{currencySymbol}</small>
                      </h4>
                    </div>
                    <span className={`text-[9px] sm:text-[11px] font-bold px-2 py-0.5 rounded-full ${
                      debtFilterTab === 'paid' ? 'bg-emerald-200/80 text-emerald-900' : 'text-slate-500 bg-slate-100'
                    }`}>
                      {paidDebtCount} جهاز مسدد
                    </span>
                  </button>

                  {/* 3. خيار الأجهزة المطلوبة للتحصيل */}
                  <button
                    type="button"
                    onClick={() => setDebtFilterTab('all')}
                    className={`p-2 sm:p-4 rounded-2xl sm:rounded-3xl border-2 flex flex-col items-center justify-between text-center transition-all duration-200 cursor-pointer select-none active:scale-[0.97] min-h-[110px] sm:min-h-[140px] relative ${
                      debtFilterTab === 'all'
                        ? 'bg-blue-50/90 border-blue-500 text-blue-950 shadow-md ring-2 sm:ring-4 ring-blue-500/20 scale-[1.01]'
                        : 'bg-white border-slate-200 hover:border-blue-300 text-slate-700 hover:bg-blue-50/30 shadow-2xs'
                    }`}
                  >
                    {debtFilterTab === 'all' && (
                      <span className="absolute top-2 left-2 w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
                    )}
                    <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0 mb-1 ${
                      debtFilterTab === 'all' ? 'bg-blue-200 text-blue-800' : 'bg-blue-100 text-blue-600'
                    }`}>
                      <Smartphone className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                    <div className="w-full">
                      <span className="text-[10px] sm:text-xs font-black block leading-tight text-blue-700 mb-0.5 truncate">
                        الأجهزة المطلوبة للتحصيل
                      </span>
                      <h4 className="text-sm sm:text-2xl font-black text-blue-900 tracking-tight leading-none mb-1">
                        {unpaidDebtCount} <small className="text-[10px] sm:text-xs font-bold text-blue-700">من {debtDevices.length}</small>
                      </h4>
                    </div>
                    <span className={`text-[9px] sm:text-[11px] font-bold px-2 py-0.5 rounded-full ${
                      debtFilterTab === 'all' ? 'bg-blue-200/80 text-blue-900' : 'text-slate-500 bg-slate-100'
                    }`}>
                      عرض كافة الأجهزة ({debtDevices.length})
                    </span>
                  </button>
                </div>
              ) : (
                <div className="w-full">
                  {/* عرض إجمالي الديون فقط للموظفين */}
                  <div className="bg-rose-50/90 border-2 border-rose-500 p-4 sm:p-5 rounded-2xl sm:rounded-3xl shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      <div className="w-12 h-12 rounded-2xl bg-rose-200 text-rose-800 flex items-center justify-center shrink-0 shadow-xs">
                        <Receipt size={24} />
                      </div>
                      <div>
                        <span className="text-xs font-black block text-rose-700 mb-0.5">
                          إجمالي الديون المستحقة
                        </span>
                        <h4 className="text-2xl sm:text-3xl font-black text-rose-900 tracking-tight leading-none">
                          {totalRemainingDebts.toFixed(0)} <small className="text-sm font-bold text-rose-700">{currencySymbol}</small>
                        </h4>
                      </div>
                    </div>
                    <span className="text-xs font-black px-3 py-1.5 rounded-xl bg-rose-200 text-rose-900 border border-rose-300">
                      {unpaidDebtCount} أجهزة مستحقة للتحصيل
                    </span>
                  </div>
                </div>
              )}

              {/* شريط البحث وفلترة المحلات وتوضيح الفلتر النشط */}
              <div className="p-3.5 sm:p-4 bg-white rounded-2xl border border-slate-200 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between shadow-2xs">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 max-w-3xl">
                  {/* حقل البحث */}
                  <div className="relative flex-1">
                    <Search className="absolute right-3.5 top-3 text-slate-400" size={18} />
                    <input 
                      type="text" 
                      placeholder="بحث باسم الزبون، الهاتف، الموديل، #الكود، اسم المحل..." 
                      value={debtSearchQuery} 
                      onChange={e => setDebtSearchQuery(e.target.value)}
                      className="w-full pr-10 pl-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-sm outline-none focus:ring-2 focus:ring-rose-500 focus:bg-white shadow-2xs"
                    />
                    {debtSearchQuery && (
                      <button 
                        onClick={() => setDebtSearchQuery('')}
                        className="absolute left-3.5 top-3 text-slate-400 hover:text-slate-600"
                      >
                        <X size={16} />
                      </button>
                    )}
                  </div>

                  {/* قائمة فلترة المحلات */}
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm font-bold focus-within:ring-2 focus-within:ring-blue-500 focus-within:bg-white shadow-2xs">
                      <Store size={16} className="text-blue-600 shrink-0" />
                      <span className="text-slate-400 text-xs shrink-0">المحلات:</span>
                      <select 
                        value={debtShopFilter} 
                        onChange={e => setDebtShopFilter(e.target.value)}
                        className="bg-transparent font-black text-slate-800 text-xs sm:text-sm outline-none cursor-pointer pr-1"
                      >
                        <option value="all">كافة الديون (محلات وأفراد)</option>
                        <option value="shops_only">🏪 أجهزة المحلات فقط ({debtDevices.filter(d => d.shopName && d.shopName.trim()).length})</option>
                        {availableDebtShops.map(shop => {
                          const count = debtDevices.filter(d => d.shopName && d.shopName.trim() === shop).length;
                          return (
                            <option key={shop} value={shop}>
                              محل: {shop} ({count})
                            </option>
                          );
                        })}
                        <option value="individuals_only">👤 أفراد فقط (بدون محل)</option>
                      </select>
                    </div>

                    {debtShopFilter !== 'all' && (
                      <button 
                        onClick={() => setDebtShopFilter('all')}
                        className="p-2 text-slate-400 hover:text-rose-600 rounded-xl hover:bg-rose-50 transition-colors shrink-0"
                        title="إلغاء فلتر المحلات"
                      >
                        <X size={16} />
                      </button>
                    )}
                  </div>
                </div>

                {/* مؤشر ما يتم عرضه */}
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-500 shrink-0 bg-slate-50/80 px-3 py-2 rounded-xl border border-slate-100">
                  <span>يعرض الآن:</span>
                  <span className="font-black text-slate-800">
                    {user?.role === UserRole.ADMIN 
                      ? (debtFilterTab === 'unpaid' ? 'الديون المستحقة' : debtFilterTab === 'paid' ? 'المسددة بالكامل' : 'جميع أجهزة الدين')
                      : 'الديون المستحقة'
                    }
                  </span>
                  {debtShopFilter !== 'all' && (
                    <span className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded-md text-[11px] font-black">
                      {debtShopFilter === 'shops_only' ? '🏪 المحلات' : debtShopFilter === 'individuals_only' ? '👤 أفراد فقط' : `🏪 ${debtShopFilter}`}
                    </span>
                  )}
                  <span className="text-slate-400">({filteredDebtDevices.length} جهاز)</span>
                </div>
              </div>

              {/* قائمة بطاقات أجهزة الدين */}
              <div className="space-y-4">
                {filteredDebtDevices.length === 0 ? (
                  <div className="text-center py-20 px-4 bg-white rounded-3xl border border-slate-200/80 shadow-2xs">
                    <div className="w-20 h-20 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-4">
                      <Receipt size={40} />
                    </div>
                    <h3 className="text-lg font-black text-slate-700 mb-1">لا توجد أجهزة مطابقة</h3>
                    <p className="text-xs text-slate-400 font-bold max-w-sm mx-auto">
                      {debtDevices.length === 0 
                        ? 'لم يتم تسليم أي أجهزة بنظام الدين حتى الآن' 
                        : 'لا توجد أجهزة تطابق معايير الفلترة أو كلمة البحث الحالية'}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {filteredDebtDevices.map(device => {
                      const isCancelledDebt = Boolean(device.isDebtCancelled);
                      const remaining = isCancelledDebt
                        ? 0
                        : (typeof device.debtRemainingAmount === 'number'
                            ? device.debtRemainingAmount
                            : Math.max(0, (Number(device.price) || 0) - (Number(device.debtPaidAmount) || 0)));
                      const isFullyPaid = !isCancelledDebt && remaining <= 0;
                      const paidAmt = isCancelledDebt ? 0 : (Number(device.debtPaidAmount) || 0);
                      const totalAmt = Number(device.price) || 0;
                      const percentPaid = isCancelledDebt ? 0 : (totalAmt > 0 ? Math.min(100, Math.round((paidAmt / totalAmt) * 100)) : 100);
                      const contactPhone = device.debtPhone || device.phoneNumber;

                      const handleContact = (type: 'call' | 'whatsapp') => {
                        if (!contactPhone) return;
                        let num = contactPhone.replace(/\D/g, '');
                        const prefix = settings.countryCode || '218';
                        if (num.startsWith('0') && prefix) num = prefix + num.substring(1);
                        else if (!num.startsWith(prefix) && prefix) num = prefix + num;
                        if (type === 'call') openCallSafely(num.startsWith('+') ? num : '+' + num);
                        if (type === 'whatsapp') {
                          // تنظيف الرقم للمطابقة مع الأجهزة الأخرى
                          const cleanDigits = (p?: string) => {
                            if (!p) return '';
                            let d = p.replace(/\D/g, '');
                            const pfx = (settings.countryCode || '218').replace(/\D/g, '');
                            if (pfx && d.startsWith(pfx)) d = d.slice(pfx.length);
                            if (d.startsWith('0')) d = d.slice(1);
                            return d;
                          };
                          const targetPhoneClean = cleanDigits(contactPhone);

                          // فحص كافة الأجهزة الأخرى المتبقية بالدين لنفس رقم الهاتف
                          const otherUnpaidDevices = debtDevices.filter(d => {
                            if (d.id === device.id) return false;
                            const dPhoneClean = cleanDigits(d.debtPhone || d.phoneNumber);
                            if (!dPhoneClean || dPhoneClean !== targetPhoneClean) return false;
                            const dRemaining = typeof d.debtRemainingAmount === 'number'
                              ? d.debtRemainingAmount
                              : Math.max(0, (Number(d.price) || 0) - (Number(d.debtPaidAmount) || 0));
                            return dRemaining > 0;
                          });

                          const totalDebtAllDevices = remaining + otherUnpaidDevices.reduce((sum, d) => {
                            const dRemaining = typeof d.debtRemainingAmount === 'number'
                              ? d.debtRemainingAmount
                              : Math.max(0, (Number(d.price) || 0) - (Number(d.debtPaidAmount) || 0));
                            return sum + dRemaining;
                          }, 0);
                          const totalDevicesCount = 1 + otherUnpaidDevices.length;

                          const deliveryDateStr = formatDisplayDate(device.deliveredDate || device.updatedDate);
                          const sendDateStr = `${formatDisplayDate(Date.now())} - ${formatDisplayTime(Date.now())}`;

                          let msg = `السلام عليكم ورحمة الله وبركاته،\n`;
                          msg += `مرحباً بك عزيزنا الزبون لدى *${settings.centerName || 'مركز الصيانة'}* 💙\n\n`;
                          msg += `بخصوص صيانة جهازكم: *${device.deviceModel}* (رقم التذكرة: *#${device.id}*)\n\n`;
                          msg += `💰 *المبلغ المتبقي المستحق لهذا الجهاز:* *${remaining.toFixed(0)} ${currencySymbol}*\n`;

                          if (otherUnpaidDevices.length > 0) {
                            msg += `📋 *إجمالي الديون المتبقية على حسابكم (لكافة الأجهزة):* *${totalDebtAllDevices.toFixed(0)} ${currencySymbol}* (عدد ${totalDevicesCount} أجهزة)\n`;
                          }

                          msg += `\n🤝 *نرجو من سيادتكم التكرم بسداد القيمة المستحقة شاكرين حسن تعاونكم وثقتكم بنا.*\n\n`;
                          msg += `━━━━━━━━━━━━━━━━━━\n`;
                          msg += `📅 *تاريخ تسليم الجهاز:* ${deliveryDateStr}\n`;
                          msg += `⏱️ *تاريخ إرسال المطالبة:* ${sendDateStr}`;

                          openWhatsAppSafely(num, msg);
                        }
                      };

                      return (
                        <div 
                          key={device.id} 
                          className={`bg-white rounded-xl shadow-sm border-2 transition-all flex flex-col justify-between h-full relative overflow-hidden hover:shadow-md ${
                            isCancelledDebt
                              ? 'border-slate-300 bg-slate-50/40'
                              : isFullyPaid
                                ? 'border-emerald-200'
                                : 'border-rose-300 ring-2 ring-rose-500/10'
                          }`}
                        >
                          {/* الشريط العلوي الملوّن */}
                          <div className={`h-1 w-full ${isCancelledDebt ? 'bg-slate-600' : isFullyPaid ? 'bg-emerald-500' : 'bg-rose-500'}`} />

                          {/* رأس البطاقة: الموديل + الكود + شارة الحالة */}
                          <div className="p-3 sm:p-3.5 border-b flex justify-between items-center bg-gray-50/60">
                            <div className="flex items-center gap-1.5 overflow-hidden">
                              <h3 className="font-bold text-gray-900 truncate max-w-[125px]" title={device.deviceModel}>
                                {device.deviceModel}
                              </h3>
                              <div 
                                onClick={() => { 
                                  navigator.clipboard.writeText(device.id); 
                                  showToast(`تم نسخ كود الجهاز #${device.id}`, 'info'); 
                                }} 
                                className="flex items-center gap-1 cursor-pointer shrink-0" 
                                title="نسخ كود الجهاز"
                              >
                                <span className="text-[10px] font-black text-white bg-slate-700 px-1.5 py-0.5 rounded shadow-xs">
                                  #{device.id}
                                </span>
                              </div>
                            </div>

                            <span className={`text-[10px] px-2 py-0.5 rounded-md font-black border shrink-0 ${
                              isCancelledDebt
                                ? 'bg-slate-200 text-slate-800 border-slate-300'
                                : isFullyPaid 
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                                  : 'bg-rose-50 text-rose-700 border-rose-200'
                            }`}>
                              {isCancelledDebt ? 'ملغي / مرفوض ❌' : isFullyPaid ? 'دين مسدد ✅' : `متبقي: ${remaining.toFixed(0)} ${currencySymbol}`}
                            </span>
                          </div>

                          {/* محتوى البطاقة: مرتب، مدمج ومختصر */}
                          <div className="p-3 sm:p-3.5 flex-1 space-y-2.5">
                            {/* صف الزبون واسم المحل والهاتف */}
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between text-xs">
                                <div className="truncate max-w-[135px]" title={device.customerName}>
                                  <User size={13} className="inline ml-1 text-gray-400" />
                                  <span className="font-bold text-slate-800">{device.customerName}</span>
                                </div>
                                <span className="font-mono text-[11px] text-slate-500 font-bold shrink-0" dir="ltr">
                                  {contactPhone || 'بدون هاتف'}
                                </span>
                              </div>

                              {device.shopName && device.shopName.trim() && (
                                <div className="flex items-center gap-1.5 text-[11px] font-black text-blue-700 bg-blue-50 px-2 py-1 rounded-lg border border-blue-200">
                                  <Store size={13} className="text-blue-600 shrink-0" />
                                  <span className="truncate">محل: {device.shopName.trim()}</span>
                                </div>
                              )}
                            </div>

                            {/* المبالغ المالية بشكل مختصر ومنظم */}
                            {isCancelledDebt ? (
                              <div className="bg-slate-100 p-2 rounded-xl border border-slate-200 flex items-center justify-between text-[11px] font-bold">
                                <div>
                                  <span className="text-[9px] text-slate-500 block font-normal">سعر الجهاز</span>
                                  <span className="text-slate-800">{totalAmt.toFixed(0)}</span>
                                </div>
                                <div className="text-center">
                                  <span className="text-[9px] text-amber-700 block font-normal">دين ساقط</span>
                                  <span className="text-amber-800 font-black">
                                    {(typeof device.droppedDebtAmount === 'number' ? device.droppedDebtAmount : totalAmt).toFixed(0)}
                                  </span>
                                </div>
                                <div className="text-left">
                                  <span className="text-[9px] text-red-600 block font-normal">مسترد للزبون</span>
                                  <span className="text-red-700 font-black">
                                    {(typeof device.refundedAmount === 'number' ? device.refundedAmount : 0).toFixed(0)} {currencySymbol}
                                  </span>
                                </div>
                              </div>
                            ) : (
                              <div className="bg-slate-50 p-2 rounded-xl border border-slate-100 flex items-center justify-between text-[11px] font-bold">
                                <div>
                                  <span className="text-[9px] text-slate-400 block font-normal">{isFullyPaid ? 'المبلغ المسدد' : 'المبلغ'}</span>
                                  <span className="text-slate-800">{totalAmt.toFixed(0)}</span>
                                </div>
                                <div className="text-center">
                                  <span className="text-[9px] text-emerald-600 block font-normal">المسدد</span>
                                  <span className="text-emerald-700 font-black">{paidAmt.toFixed(0)}</span>
                                </div>
                                <div className="text-left">
                                  <span className="text-[9px] text-rose-600 block font-normal">المتبقي</span>
                                  <span className="text-rose-700 font-black">{remaining.toFixed(0)} {currencySymbol}</span>
                                </div>
                              </div>
                            )}

                            {/* رأس مال الصيانة (إن وجد للمدير) */}
                            {user?.role === UserRole.ADMIN && device.costPrice !== undefined && device.costPrice > 0 && (
                              <div className="text-[10px] text-amber-800 font-bold bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-100 flex items-center justify-between">
                                <span className="flex items-center gap-1"><Banknote size={11}/> التكلفة:</span>
                                <span className="font-black">{device.costPrice.toFixed(0)} {currencySymbol}</span>
                              </div>
                            )}

                            {/* شريط نسبة السداد المدمج */}
                            <div className="space-y-0.5">
                              <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                                <div 
                                  className={`h-full transition-all duration-300 rounded-full ${isFullyPaid ? 'bg-emerald-500' : 'bg-rose-500'}`} 
                                  style={{ width: `${percentPaid}%` }}
                                />
                              </div>
                              <div className="flex justify-between text-[9px] font-bold text-slate-400">
                                <span>التحصيل: {percentPaid}%</span>
                                {device.debtPayments && device.debtPayments.length > 0 && (
                                  <span className="text-teal-600">{device.debtPayments.length} دفعات سابقة</span>
                                )}
                              </div>
                            </div>

                            {/* العطل */}
                            <div className="bg-gray-50 p-1.5 rounded-lg text-[11px] text-gray-600 line-clamp-1" title={device.issueDescription}>
                              <span className="text-gray-400 font-bold ml-1">العطل:</span>
                              {device.issueDescription || 'غير محدد'}
                            </div>

                            {/* أزرار الاتصال السريع */}
                            <div className="flex justify-between gap-2 pt-0.5">
                              <button 
                                type="button"
                                onClick={() => handleContact('call')} 
                                className="flex-1 py-1.5 bg-green-50 hover:bg-green-100 text-green-700 rounded-lg flex items-center justify-center gap-1 text-xs font-bold transition-colors"
                              >
                                <Phone size={13} />
                                <span>اتصال</span>
                              </button>
                              <button 
                                type="button"
                                onClick={() => handleContact('whatsapp')} 
                                className="flex-1 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg flex items-center justify-center gap-1 text-xs font-bold transition-colors"
                              >
                                <MessageCircle size={13} />
                                <span>واتساب</span>
                              </button>
                            </div>

                            {/* موظف التسليم والتاريخ */}
                            <div className="text-[9px] font-bold text-gray-400 flex items-center justify-between px-0.5 pt-0.5 border-t border-gray-100">
                              <span>سُلّم: {device.deliveredBy || '-'}</span>
                              <span>{formatDisplayDate(device.deliveredDate || device.updatedDate)}</span>
                            </div>
                          </div>

                          {/* أسفل البطاقة: زر سداد الدين */}
                          <div className="p-3 pt-0">
                            {isCancelledDebt ? (
                              <div className="w-full h-10 rounded-xl bg-slate-100 border border-slate-300 text-center text-slate-700 font-black text-xs flex items-center justify-center gap-1.5">
                                <XCircle size={15} className="text-red-600" />
                                <span>تم إلغاء الدين (مرفوض)</span>
                              </div>
                            ) : !isFullyPaid ? (
                              <Button 
                                onClick={() => {
                                  setTargetDebtSettleDevice(device);
                                  setDebtSettleAmount(remaining.toString());
                                  setDebtSettleCostPrice(device.costPrice ? String(device.costPrice) : '');
                                  setDebtSettleExpenseReason('');
                                  setDebtSettleMethod(PaymentMethod.CASH);
                                  setDebtSettleNote('');
                                }} 
                                className="w-full h-10 bg-rose-600 hover:bg-rose-700 py-0 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 shadow-xs text-white transition-all active:scale-[0.98]"
                              >
                                <HandCoins size={15} />
                                <span>سداد الدين ({remaining.toFixed(0)} {currencySymbol})</span>
                              </Button>
                            ) : (
                              <div className="w-full h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-center text-emerald-700 font-black text-xs flex items-center justify-center gap-1.5">
                                <CheckCircle size={15} className="text-emerald-600" />
                                <span>دين مسدد بالكامل ✅</span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {view === 'refunds_log' && user?.role === UserRole.ADMIN && isSystemActive && (
            <div className="space-y-6 w-full animate-fade-in pb-12" dir="rtl">
              {/* ترويسة الصفحة مع زر حذف الأجهزة في الأعلى وزر العودة للخزينة */}
              <div className="bg-white p-4 sm:p-6 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div className="flex items-center gap-3.5">
                  <button 
                    onClick={() => setView('treasury')}
                    className="w-11 h-11 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-all shadow-xs active:scale-95 group shrink-0"
                    title="العودة إلى الخزينة"
                  >
                    <ChevronRight size={24} className="group-hover:-translate-x-0.5 transition-transform" />
                  </button>
                  <div className="w-12 h-12 rounded-2xl bg-red-50 border-2 border-red-200 text-red-600 flex items-center justify-center shrink-0 shadow-xs">
                    <ShieldAlert size={26} />
                  </div>
                  <div>
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                      سجل الرقابة على المرتجعات واسترداد المبالغ
                    </h2>
                    <p className="text-xs text-slate-500 font-bold mt-0.5">
                      تفاصيل كاملة لكل عملية إرجاع جهاز أو استرداد مبلغ مع الموظف المسؤول والسبب والتاريخ
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
                  {!isMonitoringMode && refundedDevices.length > 0 && (
                    <Button 
                      onClick={() => setShowClearRefundLogConfirm(true)}
                      className="flex-1 md:flex-none flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-black text-xs sm:text-sm shadow-lg shadow-red-600/20 transition-all active:scale-95"
                    >
                      <Trash2 size={18} />
                      <span>حذف الأجهزة</span>
                    </Button>
                  )}

                  <Button 
                    onClick={() => setView('treasury')}
                    variant="ghost"
                    className="flex-1 md:flex-none flex items-center justify-center gap-2 px-5 py-3 rounded-2xl border border-slate-200 hover:bg-slate-100 text-slate-700 font-black text-xs sm:text-sm transition-all"
                  >
                    <ChevronRight size={18} />
                    <span>العودة إلى الخزينة</span>
                  </Button>
                </div>
              </div>

              {/* شريط ملخص العمليات */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-red-50/90 border-2 border-red-200 p-5 rounded-3xl flex items-center justify-between shadow-2xs">
                  <div>
                    <span className="text-xs font-black text-red-700 block mb-1">إجمالي عمليات الإرجاع المسجلة</span>
                    <h4 className="text-3xl font-black text-red-950">{refundedDevices.length} <small className="text-sm font-bold text-red-700">عملية</small></h4>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-red-600 text-white flex items-center justify-center shadow-sm">
                    <ShieldAlert size={24} />
                  </div>
                </div>

                <div className="bg-slate-900 text-white p-5 rounded-3xl flex items-center justify-between shadow-2xs">
                  <div>
                    <span className="text-xs font-black text-teal-400 block mb-1">إجمالي المبالغ المستردة فعلياً</span>
                    <h4 className="text-3xl font-black text-white">
                      {refundedDevices.reduce((sum, d) => sum + (typeof d.refundedAmount === 'number' ? d.refundedAmount : (Number(d.price) || 0)), 0).toFixed(0)} <small className="text-sm font-bold text-slate-300">{currencySymbol}</small>
                    </h4>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-white/10 text-teal-400 flex items-center justify-center">
                    <RotateCcw size={24} />
                  </div>
                </div>
              </div>

              {/* قائمة بيانات كل عملية */}
              {refundedDevices.length === 0 ? (
                <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center space-y-4 shadow-2xs">
                  <div className="w-20 h-20 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
                    <ShieldCheck size={42} />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-xl font-black text-slate-800">السجل فارغ حالياً</h3>
                    <p className="text-xs sm:text-sm text-slate-500 font-bold max-w-md mx-auto leading-relaxed">
                      تم تفريغ بيانات الصفحة بالكامل. عندما يكون السجل فارغاً لا يتم رفعه إلى السحابة نهائياً لتوفير المساحة التخزينية.
                    </p>
                  </div>
                  <div className="pt-2">
                    <Button
                      onClick={() => setView('treasury')}
                      className="px-8 py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-black text-sm inline-flex items-center gap-2"
                    >
                      <ChevronRight size={18} />
                      <span>العودة إلى صفحة الخزينة</span>
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {refundedDevices.map(d => (
                    <div key={d.id} className="bg-white p-5 rounded-3xl border-2 border-red-200/90 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-4">
                      <div className="space-y-3.5">
                        {/* رأس البطاقة: الكود + الموديل + المبلغ وطريقة الدفع */}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                          <div className="flex items-center gap-2">
                            <span
                              onClick={() => {
                                navigator.clipboard.writeText(d.id);
                                showToast(`تم نسخ رقم التذكرة #${d.id}`, 'info');
                              }}
                              className="text-xs font-black bg-slate-900 text-white px-2.5 py-1 rounded-lg cursor-pointer hover:bg-slate-700 transition-colors"
                              title="نسخ رقم التذكرة"
                            >
                              #{d.id}
                            </span>
                            <h3 className="text-base font-black text-slate-900">{d.deviceModel}</h3>
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-red-100 text-red-800 border border-red-200">
                              {d.status}
                            </span>
                          </div>
                          <div className="bg-red-50 border border-red-200 px-3 py-1 rounded-xl text-sm font-black text-red-700">
                            المسترد: {(typeof d.refundedAmount === 'number' ? d.refundedAmount : (Number(d.price) || 0)).toFixed(0)} {currencySymbol} <span className="text-xs font-bold">({d.paymentMethod || PaymentMethod.CASH})</span>
                          </div>
                        </div>

                        {(typeof d.droppedDebtAmount === 'number' && d.droppedDebtAmount > 0) && (
                          <div className="bg-amber-50 p-2.5 rounded-xl border border-amber-200 text-xs font-black text-amber-900 flex flex-wrap items-center justify-between gap-2">
                            <span>إجمالي الجهاز: {(Number(d.price) || 0).toFixed(0)} {currencySymbol}</span>
                            <span>دين تم إسقاطه: {d.droppedDebtAmount.toFixed(0)} {currencySymbol}</span>
                            <span className="text-red-700">مسترد للزبون: {(typeof d.refundedAmount === 'number' ? d.refundedAmount : 0).toFixed(0)} {currencySymbol}</span>
                          </div>
                        )}

                        {/* تفاصيل الزبون والموظفين */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 bg-slate-50 p-3.5 rounded-2xl border border-slate-100 text-xs font-bold text-slate-700">
                          <div className="flex items-center justify-between sm:justify-start gap-1.5">
                            <span className="text-slate-400">اسم الزبون:</span>
                            <span className="font-black text-slate-900">{d.customerName || 'غير محدد'}</span>
                          </div>
                          <div className="flex items-center justify-between sm:justify-start gap-1.5">
                            <span className="text-slate-400">رقم الهاتف:</span>
                            <span className="font-mono font-black text-slate-800" dir="ltr">{d.phoneNumber || 'غير مسجل'}</span>
                          </div>
                          {d.shopName && d.shopName.trim() && (
                            <div className="flex items-center justify-between sm:justify-start gap-1.5 sm:col-span-2">
                              <span className="text-slate-400">اسم المحل:</span>
                              <span className="font-black text-blue-700">{d.shopName}</span>
                            </div>
                          )}
                          <div className="flex items-center justify-between sm:justify-start gap-1.5">
                            <span className="text-slate-400">موظف الاستلام:</span>
                            <span className="font-black text-slate-800">{d.receivedBy || '-'}</span>
                          </div>
                          <div className="flex items-center justify-between sm:justify-start gap-1.5">
                            <span className="text-slate-400">تم الإرجاع بواسطة:</span>
                            <span className="font-black text-red-700 bg-red-100/80 px-2 py-0.5 rounded-md">{d.refundedBy}</span>
                          </div>
                        </div>

                        {/* العطل الأساسي */}
                        {d.issueDescription && (
                          <div className="text-xs font-bold text-slate-600 bg-slate-50/70 px-3.5 py-2 rounded-xl border border-slate-100">
                            <span className="text-slate-400 ml-1">العطل المسجل:</span>
                            <span>{d.issueDescription}</span>
                          </div>
                        )}

                        {/* سبب الإرجاع واسترداد المبلغ */}
                        <div className="bg-red-50/90 border-r-4 border-red-600 p-3.5 rounded-xl space-y-1">
                          <span className="text-[11px] font-black text-red-900 block">سبب الإرجاع واسترداد المبلغ:</span>
                          <p className="text-xs font-bold text-red-800 leading-relaxed">
                            {d.refundReason || 'لم يتم تدوين سبب إضافي'}
                          </p>
                        </div>
                      </div>

                      {/* التواريخ في أسفل البطاقة */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-100 text-[11px] font-bold text-slate-400">
                        <div className="flex items-center gap-1">
                          <span>تاريخ الاستلام:</span>
                          <DateTimeBadge ts={d.receivedDate} />
                        </div>
                        {d.refundedDate && (
                          <div className="flex items-center gap-1 text-red-600 font-black">
                            <span>تاريخ ووقت الإرجاع:</span>
                            <DateTimeBadge ts={d.refundedDate} />
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        </main>

        <DeviceFormModal
          showToast={showToast}
          employees={activeEmployees}
          isOpen={showDeviceModal}
          onClose={() => setShowDeviceModal(false)}
          onSave={handleSaveDevice}
          onPrintDevices={(devicesToPrint) => {
            if (!devicesToPrint || devicesToPrint.length === 0) return;
            setSelectedPrintDevice(devicesToPrint[0]);
            setSelectedPrintDevicesGroup(devicesToPrint.length > 1 ? devicesToPrint : null);
            setShowPrintModal(true);
          }}
          initialData={editingDevice || {}}
          existingDevices={devices}
          isOnline={isOnline}
        />
        <EmployeeSettlementModal isOpen={showSettlementModal} onClose={() => setShowSettlementModal(false)} employees={employees} attendance={attendance} expenses={expenses} setExpenses={setExpenses} showToast={showToast} setLastLocalChangeTs={setLastLocalChangeTs} settings={settings} />
        
        {attendanceModalOpen && (
          <div className="fixed inset-0 bg-black/70 z-[120] flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white p-8 rounded-3xl w-full max-xs text-center shadow-2xl animate-scale-in">
              <h3 className="font-bold text-lg mb-6">رمز دخول {targetAttendanceEmployee?.name}</h3>
              <Input type="password" value={attendancePin} onChange={e => setAttendancePin(e.target.value)} className="text-center text-3xl font-black tracking-widest border-gray-200 h-16" autoFocus maxLength={4} />
              <div className="flex gap-2 mt-8">
                <Button onClick={() => { 
                  if(targetAttendanceEmployee?.password === attendancePin) { 
                    handleToggleAttendance(targetAttendanceEmployee);
                    setAttendanceModalOpen(false); 
                  } else { showToast('الرمز غير صحيح', 'error'); setAttendancePin(''); } 
                }} className="flex-1 font-black py-4">تأكيد</Button>
                <Button variant="ghost" onClick={() => setAttendanceModalOpen(false)} className="flex-1 font-bold py-4">إلغاء</Button>
              </div>
            </div>
          </div>
        )}

        {showCloudVerificationModal && (
          <div className="fixed inset-0 bg-black/80 z-[110] flex items-center justify-center p-4 backdrop-blur-md">
            <div className="bg-white rounded-3xl w-full max-xs p-8 text-center shadow-2xl animate-scale-in">
              <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4"><Lock size={32}/></div>
              <h3 className="text-xl font-black mb-2">التحقق من الهوية</h3>
              <p className="text-xs text-gray-500 font-bold mb-6">يرجى إدخال رمز الوصول للمتابعة</p>
              <Input placeholder="أدخل الرمز هنا..." value={cloudVerificationInput} onChange={e => setCloudVerificationInput(e.target.value)} className="text-center font-bold h-12 mb-6" autoFocus />
              <div className="flex gap-2">
                <Button onClick={handleVerifyCloudCode} className="flex-1 bg-blue-600 font-black py-4">دخول</Button>
                <Button variant="ghost" onClick={() => setShowCloudVerificationModal(false)} className="flex-1 font-bold py-4">إلغاء</Button>
              </div>
            </div>
          </div>
        )}

        {showRestoreVerificationModal && (
          <div className="fixed inset-0 bg-black/80 z-[110] flex items-center justify-center p-4 backdrop-blur-md">
            <div className="bg-white rounded-3xl w-full max-sm p-8 text-center shadow-2xl animate-scale-in border-t-8 border-blue-600">
              <div className="w-20 h-20 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm"><ShieldCheck size={40}/></div>
              <h3 className="text-xl font-black mb-4 text-slate-800 leading-relaxed">سوف يتم التواصل مع الإدارة والتحقق من التفعيل</h3>
              <p className="text-sm text-slate-500 font-bold mb-8">الرجاء الانتظار</p>
              <div className="flex gap-2">
                <Button onClick={startRestoreActivation} className="flex-1 bg-blue-600 font-black py-4 text-lg shadow-lg shadow-blue-200">إرسال</Button>
                <Button variant="ghost" onClick={() => { setShowRestoreVerificationModal(false); setPendingRestoreData(null); }} className="flex-1 font-bold py-4">إلغاء</Button>
              </div>
            </div>
          </div>
        )}

        {showDesignerModal && (
          <div className="fixed inset-0 bg-black/80 z-[160] flex items-center justify-center p-4 backdrop-blur-md">
            <div className="bg-white rounded-3xl w-full max-md p-8 text-center shadow-2xl animate-scale-in relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-2 bg-blue-500"></div>
              <div className="mb-6 flex justify-center"> <div className="w-20 h-20 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center shadow-sm border-4 border-white ring-4 ring-blue-50"> <Code size={40} /> </div> </div>
              <h3 className="text-2xl font-black text-slate-800 mb-2">تفاصيل المبرمج</h3>
              <div className="text-sm font-bold text-gray-400 mb-8 space-y-1"> <p>الوكيل الحصري</p> <p>مركز عزو / غوط الشعال</p> </div>
              <a href="https://wa.me/218910818866" target="_blank" className="bg-[#25D366] hover:bg-[#128C7E] active:scale-95 transition-all rounded-2xl p-4 mb-8 border border-white/20 shadow-lg flex items-center justify-center gap-3 group"> 
                <p className="font-mono text-2xl font-black text-white tracking-wider">00218910818866</p> 
                <MessageCircle size={28} className="text-white group-hover:rotate-12 transition-transform"/>
              </a>
              <div className="text-center relative"> <span className="font-kufi text-lg font-bold text-slate-600">إدارة Mobifix </span> <span onClick={() => { setShowDesignerModal(false); setShowCloudVerificationModal(true); }} className="cursor-default opacity-0 absolute top-0 bottom-0 -left-6 w-8 text-red-500 select-none" >❤️</span> </div>
              <button onClick={() => setShowDesignerModal(false)} className="absolute top-4 right-4 text-gray-300 hover:text-gray-500 transition-colors"> <X size={24}/> </button>
            </div>
          </div>
        )}




        {showBackupModal && (
          <div
            data-no-fullscreen="true"
            className="fixed inset-0 bg-black/80 z-[110] flex items-center justify-center p-4 backdrop-blur-md"
          >
            <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl animate-scale-in overflow-hidden">
               <div className="p-6 bg-slate-900 text-white flex justify-between items-center"> 
                  <h2 className="font-black text-xl flex items-center gap-2">النسخ الاحتياطي والاستعادة <Database/></h2> 
                  <button
                    type="button"
                    onClick={() => { setShowBackupModal(false); setSelectedBackupFile(null); setPendingRestoreData(null); }}
                    className="hover:bg-white/10 p-1.5 rounded-full transition-colors cursor-pointer"
                  >
                    <X/>
                  </button> 
               </div>
               <div className="p-6 sm:p-8 space-y-5 text-right" dir="rtl">
                  <div className="grid gap-4">
                    {/* Option 1: Cloud Monitoring File */}
                    <label
                      htmlFor="monitoring-file-input"
                      onClick={(e) => e.stopPropagation()}
                      className={`relative w-full bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white py-4 px-5 rounded-2xl font-black flex items-center justify-center gap-3 text-lg shadow-lg shadow-blue-600/20 transition-all select-none overflow-hidden ${
                        isReadingBackup ? 'opacity-70 cursor-not-allowed pointer-events-none' : 'cursor-pointer'
                      }`}
                    >
                      <input 
                        id="monitoring-file-input"
                        type="file" 
                        ref={fileInputRef}
                        accept=".json,application/json,text/plain,*/*" 
                        disabled={isReadingBackup}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                        onClick={(e) => {
                          e.stopPropagation();
                          (e.target as HTMLInputElement).value = '';
                        }}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          setIsReadingBackup(true);
                          const reader = new FileReader();
                          reader.onload = (event) => {
                            setTimeout(() => {
                              try {
                                const result = event.target?.result;
                                if (typeof result !== 'string') throw new Error('Invalid file content');
                                const data = JSON.parse(result.replace(/^\uFEFF/, '').trim());
                                if (
                                  data.version === 'cloud-activation' ||
                                  data.version === 'Mobifix_PRO_v4' ||
                                  (data.cloudUrl && data.cloudApiKey) ||
                                  (data.settings?.cloudUrl && data.settings?.cloudApiKey)
                                ) {
                                  setSelectedBackupFile(file);
                                  setPendingRestoreData(data);
                                  showToast('تم اختيار ملف المراقبة بنجاح، اضغط "موافق" للتفعيل', 'info');
                                } else if (data.version === '2.0-full' || Array.isArray(data.devices)) {
                                  setSelectedBackupFile(file);
                                  setPendingRestoreData({ ...data, version: '2.0-full' });
                                  showToast('تم التعرف على ملف نسخة احتياطية شاملة، اضغط "موافق" للاستعادة', 'info');
                                } else {
                                  showToast('هذا الملف غير صالح لتفعيل المراقبة', 'error');
                                }
                              } catch (err) { 
                                showToast('فشل قراءة الملف أو تنسيق خاطئ', 'error'); 
                              } finally {
                                setIsReadingBackup(false);
                                e.target.value = '';
                              }
                            }, 300);
                          };
                          reader.onerror = () => {
                            setIsReadingBackup(false);
                            showToast('تعذر فتح الملف المختار', 'error');
                          };
                          reader.readAsText(file);
                        }} 
                      />
                      {isReadingBackup ? <Loader2 size={24} className="animate-spin shrink-0" /> : <Cloud size={24} className="shrink-0" />}
                      <span>اختر ملف المراقبة</span>
                    </label>

                    {/* Option 2: Full Backup Download */}
                    <button
                      type="button"
                      onClick={handleFullBackup}
                      className="w-full bg-slate-900 hover:bg-slate-800 active:scale-[0.99] text-white py-4 px-5 rounded-2xl font-black flex items-center justify-center gap-3 text-lg shadow-lg shadow-slate-900/20 transition-all cursor-pointer"
                    > 
                      <Download size={24} className="shrink-0" />
                      <span>نسخ احتياطي للبيانات</span>
                    </button>
                    
                    {/* Option 3: Full Backup Restore */}
                    <label
                      htmlFor="restore-backup-file-input"
                      onClick={(e) => e.stopPropagation()}
                      className={`relative w-full bg-teal-600 hover:bg-teal-700 active:scale-[0.99] text-white border-2 border-teal-500 py-4 px-5 rounded-2xl font-black flex items-center justify-center gap-3 text-lg shadow-lg shadow-teal-600/20 transition-all select-none overflow-hidden ${
                        isReadingBackup ? 'opacity-70 cursor-not-allowed pointer-events-none' : 'cursor-pointer'
                      }`}
                    >
                      <input 
                        id="restore-backup-file-input"
                        type="file" 
                        ref={restoreInputRef}
                        accept=".json,application/json,text/plain,*/*" 
                        disabled={isReadingBackup}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                        onClick={(e) => {
                          e.stopPropagation();
                          (e.target as HTMLInputElement).value = '';
                        }}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          setIsReadingBackup(true);
                          const reader = new FileReader();
                          reader.onload = (event) => {
                            setTimeout(() => {
                              try {
                                const result = event.target?.result;
                                if (typeof result !== 'string') throw new Error('Invalid file content');
                                const data = JSON.parse(result.replace(/^\uFEFF/, '').trim());
                                if (data.version === '2.0-full' || Array.isArray(data.devices) || Array.isArray(data.employees)) {
                                  setSelectedBackupFile(file);
                                  setPendingRestoreData({ ...data, version: '2.0-full' });
                                  showToast('تم تجهيز النسخة المحفوظة، اضغط "موافق" لاستعادة البيانات', 'info');
                                } else if (
                                  data.version === 'cloud-activation' ||
                                  data.version === 'Mobifix_PRO_v4' ||
                                  (data.cloudUrl && data.cloudApiKey) ||
                                  (data.settings?.cloudUrl && data.settings?.cloudApiKey)
                                ) {
                                  setSelectedBackupFile(file);
                                  setPendingRestoreData(data);
                                  showToast('تم التعرف على ملف المراقبة، اضغط "موافق" للتفعيل', 'info');
                                } else {
                                  showToast('هذا الملف غير صالح للاستعادة الكاملة. يرجى اختيار ملف النسخة الاحتياطية الصحيح.', 'error');
                                }
                              } catch (err) { 
                                showToast('فشل قراءة الملف أو الملف تالف', 'error'); 
                              } finally {
                                setIsReadingBackup(false);
                                e.target.value = '';
                              }
                            }, 300);
                          };
                          reader.onerror = () => {
                            setIsReadingBackup(false);
                            showToast('تعذر فتح الملف المختار', 'error');
                          };
                          reader.readAsText(file);
                        }} 
                      />
                      {isReadingBackup ? <Loader2 size={24} className="animate-spin shrink-0" /> : <HistoryIcon size={24} className="shrink-0" />}
                      <span>استرداد نسخة محفوظة</span>
                    </label>

                    {selectedBackupFile && pendingRestoreData && (
                       <div className="mt-2 p-4 bg-teal-50 border-2 border-teal-200 rounded-2xl flex items-center justify-between gap-3 animate-scale-in shadow-sm">
                           <div className="flex items-center gap-2 overflow-hidden"> 
                             <FileText size={20} className="text-teal-600 flex-shrink-0"/> 
                             <span className="text-xs font-bold text-teal-900 truncate dir-ltr text-right max-w-[170px]">{selectedBackupFile.name}</span> 
                           </div>
                           <button
                             type="button"
                             onClick={() => {
                               try {
                                 if (pendingRestoreData.version === '2.0-full') {
                                   setUndoRestoreData({ devices, employees, attendance, expenses, settings, deletedDeviceIds, lastSyncTimestamp: lastSyncTimestampRef.current });
                                   setUndoTimer(60);
                                   setDevices(pendingRestoreData.devices || []);
                                   setEmployees(pendingRestoreData.employees || []);
                                   setAttendance(pendingRestoreData.attendance || []);
                                   setExpenses(pendingRestoreData.expenses || []);
                                   setSettings(pendingRestoreData.settings || settings);
                                   setDeletedDeviceIds(pendingRestoreData.deletedDeviceIds || []);
                                   setLastLocalChangeTs(pendingRestoreData.lastLocalChangeTs || Date.now());
                                   lastSyncTimestampRef.current = pendingRestoreData.lastSyncTimestamp || 0;
                                   setLastSyncTime(pendingRestoreData.lastSyncTimestamp || 0);
                                   setView('dashboard');
                                   showToast('تمت استعادة البيانات بنجاح. لديك دقيقة واحدة للتراجع.', 'success');
                                 } else if ((pendingRestoreData.cloudUrl && pendingRestoreData.cloudApiKey) || (pendingRestoreData.settings?.cloudUrl && pendingRestoreData.settings?.cloudApiKey)) {
                                   const cloudUrl = pendingRestoreData.cloudUrl || pendingRestoreData.settings?.cloudUrl;
                                   const cloudApiKey = pendingRestoreData.cloudApiKey || pendingRestoreData.settings?.cloudApiKey;
                                   const cloudSyncId = pendingRestoreData.cloudSyncId || pendingRestoreData.settings?.cloudSyncId;
                                   const cloudAccessCode = pendingRestoreData.cloudAccessCode || pendingRestoreData.settings?.cloudAccessCode;
                                   const centerName = pendingRestoreData.centerName || pendingRestoreData.settings?.centerName;
                                   const isAlreadyConfigured = !!settings.cloudUrl;
                                   setSettings(prev => ({
                                     ...prev,
                                     cloudUrl,
                                     cloudApiKey,
                                     ...(cloudSyncId ? { cloudSyncId } : {}),
                                     ...(cloudAccessCode ? { cloudAccessCode } : {}),
                                     ...(centerName ? { centerName } : {})
                                   }));
                                   
                                   if (!isAlreadyConfigured) {
                                     setActivationType('restore');
                                     setActivationTimer(180);
                                     showToast('تم تفعيل المراقبة بنجاح', 'success');
                                   } else {
                                     setActivationType('restore');
                                     setActivationTimer(60);
                                     showToast('تم تحديث بيانات المراقبة', 'success');
                                   }
                                 }
                               } catch (err) {
                                 console.error('Restore Error:', err);
                                 showToast('حدث خطأ أثناء استعادة البيانات', 'error');
                               } finally {
                                 setShowBackupModal(false);
                                 setSelectedBackupFile(null);
                                 setPendingRestoreData(null);
                               }
                             }}
                             className="bg-green-600 hover:bg-green-700 text-white text-xs font-black px-4 py-2.5 rounded-xl shadow-md flex items-center gap-1.5 shrink-0 cursor-pointer transition-all active:scale-95"
                           >
                             <span>موافق</span>
                             <Check size={15}/>
                           </button>
                       </div>
                    )}
                  </div>
               </div>
               <div className="p-4 bg-gray-50 border-t flex justify-center"> <p className="text-[10px] text-gray-500 font-bold flex items-center gap-1"><Info size={12}/> احرص على اختيار نسخة صحيحة (.json)</p> </div>
            </div>
          </div>
        )}

        {showCloudSettingsModal && (
          <div 
            className="fixed inset-0 bg-black/80 z-[110] flex items-center justify-center p-2 sm:p-4 backdrop-blur-md overflow-hidden cursor-pointer"
            onClick={() => { setShowCloudSettingsModal(false); setIsRestoreSelectionMode(false); }}
          >
            <div 
              className="bg-white rounded-[2.5rem] w-full max-lg shadow-2xl animate-scale-in overflow-hidden flex flex-col max-h-[96vh] cursor-default"
              onClick={e => e.stopPropagation()}
            >
              <div className="p-6 bg-blue-900 text-white flex justify-between items-center border-b border-blue-800 shadow-lg shrink-0"> 
                <h2 className="font-black text-xl flex items-center gap-2">
                  {isRestoreSelectionMode ? 'اختار نسخة من بياناتك المشفرة' : 'إعدادات المزامنة السحابية'} 
                  {isRestoreSelectionMode ? <Lock className="text-blue-400"/> : <Cloud/>}
                </h2> 
                <button onClick={() => { setShowCloudSettingsModal(false); setIsRestoreSelectionMode(false); }} className="hover:bg-white/10 p-2 rounded-full transition-all"><X size={24}/></button> 
              </div>
              <div className="p-6 overflow-y-auto no-scrollbar flex-1">
                <div className="mb-8 space-y-4">
                  {!isRestoreSelectionMode && <div className="flex justify-between items-center px-1"> <h3 className="font-black text-sm text-slate-800 flex items-center gap-2"><HistoryIcon size={18} className="text-blue-600"/> نسخ السحابة المتوفرة (5 نسخ)</h3> <button onClick={fetchCloudVersions} className="text-[10px] font-black text-blue-600 hover:bg-blue-50 px-2 py-1 rounded-md transition-colors">تحديث القائمة</button> </div>}
                  <div className="space-y-2">
                    {isLoadingVersions ? ( 
                      <div className="py-12 flex flex-col items-center justify-center gap-4 bg-gray-50 rounded-2xl border-2 border-dashed border-blue-100"> 
                        <div className="relative w-16 h-16 flex items-center justify-center">
                           <Loader2 className="animate-spin text-blue-600 w-full h-full" strokeWidth={1.5} />
                           <span className="absolute text-lg font-black text-blue-800">{decryptionCountdown}</span>
                        </div>
                        <div className="text-center space-y-2">
                           <span className="text-sm font-black text-blue-600 animate-pulse uppercase tracking-wider block">جاري فك تشفير البيانات...</span> 
                           <div className="w-48 h-2 bg-blue-100 rounded-full overflow-hidden mx-auto border border-blue-200">
                              <div className="h-full bg-blue-600 transition-all duration-1000" style={{ width: `${((60 - decryptionCountdown) / 60) * 100}%` }}></div>
                           </div>
                        </div>
                      </div> 
                    ) : (
                      cloudVersions.length === 0 ? ( <div className="py-6 text-center text-xs text-gray-400 font-bold bg-gray-50 rounded-2xl border border-dashed italic">لا توجد نسخ سحابية حالياً، قم برفع نسخة أولاً</div> ) : cloudVersions.map((v, i) => (
                        <div key={i} className={`p-4 rounded-2xl border-2 transition-all flex items-center justify-between group ${v.empty ? 'bg-gray-50 border-gray-100 opacity-60' : 'bg-white border-slate-100 hover:border-blue-300 hover:shadow-sm'}`}>
                          <div className="flex items-center gap-4 overflow-hidden"> 
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black shrink-0 ${v.empty ? 'bg-gray-200 text-gray-400' : 'bg-blue-600 text-white'}`}>{v.slot.toUpperCase()}</div> 
                            <div className="flex flex-col min-w-0"> 
                              {v.empty ? ( <span className="text-xs font-bold text-gray-400 italic">خانة فارغة</span> ) : ( 
                                <> 
                                  <DateTimeBadge ts={v.last_updated} className="text-slate-900" />
                                  <div className="flex gap-2 mt-1"> 
                                    <span className="text-[9px] font-bold bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded-md flex items-center gap-1"><Smartphone size={10}/> {v.metadata?.device_count || 0} جهاز</span> 
                                    <span className="text-[9px] font-bold bg-teal-50 text-teal-600 px-1.5 py-0.5 rounded-md flex items-center gap-1"><Users size={10}/> {v.metadata?.employee_count || 0} موظف</span> 
                                  </div> 
                                </> 
                              )} 
                            </div> 
                          </div>
                          {!v.empty && ( <button onClick={() => setRestoreConfirmData({ show: true, slot: v.slot, timestamp: v.last_updated })} disabled={isRestoringSlot !== null} className="bg-slate-900 text-white px-4 py-2 rounded-xl text-[10px] font-black shadow-md hover:bg-teal-700 active:scale-95 transition-all flex items-center gap-1.5 disabled:bg-gray-300 shrink-0"> {isRestoringSlot === v.slot ? <Loader2 size={14} className="animate-spin" /> : <>استعادة <Download size={14}/></>} </button> )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
                {!isRestoreSelectionMode && (
                  <div className="space-y-6 text-right" dir="rtl">
                    <p className="text-xs text-gray-500 font-bold leading-relaxed">استخدم معرف المزامنة لربط المنظومة بعدة أجهزة. النسخة الأقدم تحذف آلياً عند وجود 5 نسخ.</p>
                    <div className="space-y-2"> <label className="text-[10px] font-black text-blue-600 uppercase tracking-widest">معرف المزامنة الخاص بك (Cloud ID)</label> <div className="flex gap-2"> <input value={settings.cloudSyncId} onChange={e => { setSettings({...settings, cloudSyncId: e.target.value}); setLastLocalChangeTs(Date.now()); }} className="flex-1 border-2 border-blue-100 rounded-xl px-4 py-3 font-mono font-bold text-center bg-blue-50 focus:ring-2 focus:ring-blue-500 outline-none" /> <button onClick={() => { navigator.clipboard.writeText(settings.cloudSyncId); showToast('تم نسخ المعرف بنجاح'); }} className="p-3 bg-blue-100 text-blue-600 rounded-xl hover:bg-blue-200 transition-all"><Copy size={18}/></button> </div> </div>
                    <div className="bg-blue-50 p-4 rounded-2xl border border-blue-100 space-y-4">
                      <h4 className="text-sm font-black text-blue-800 flex items-center gap-2"><Database size={16}/> بيانات الاتصال السحابي (URL & API)</h4>
                      <div className="space-y-3">
                        <div> <label className="text-[10px] font-bold text-blue-600 block mb-1">رابط السحابة (URL)</label> <Input placeholder="https://your-project.supabase.co" value={settings.cloudUrl} onChange={e => { setSettings({...settings, cloudUrl: e.target.value}); setLastLocalChangeTs(Date.now()); }} className="h-10 text-xs font-mono" /> </div>
                        <div> <label className="text-[10px] font-bold text-blue-600 block mb-1">مفتاح الوصول (API Key)</label> <textarea placeholder="أدخل مفتاح الـ API هنا..." value={settings.cloudApiKey} onChange={e => { setSettings({...settings, cloudApiKey: e.target.value}); setLastLocalChangeTs(Date.now()); }} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-xs font-mono focus:ring-2 focus:ring-primary outline-none bg-white" rows={3} /> </div>
                        <Button onClick={handleActivateCloudSync} isLoading={activationTimer !== null} className="w-full bg-slate-900 py-4 mt-2 font-black text-lg shadow-lg hover:scale-[1.01] transition-all"> <CheckCircle size={20}/> موافق وتفعيل الربط </Button>
                      </div>
                    </div>
                    <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100 space-y-4">
                      <div className="flex items-center justify-between"> <h4 className="text-sm font-black text-slate-700">رمز الوصول (حروف وأرقام)</h4> {!isChangingCloudCode && ( <button onClick={() => setIsChangingCloudCode(true)} className="text-[10px] font-black text-blue-600 hover:underline">تغيير الرمز</button> )} </div>
                      {isChangingCloudCode ? (
                        <div className="flex gap-2"> <Input placeholder="الرمز الجديد..." value={newCloudCodeInput} onChange={e => setNewCloudCodeInput(e.target.value)} className="flex-1 h-10 text-xs" autoFocus /> <button onClick={handleUpdateCloudCode} className="px-4 py-2 text-xs bg-green-600 rounded-lg text-white font-bold"><Check size={14}/></button> <button onClick={() => { setIsChangingCloudCode(false); setNewCloudCodeInput(''); }} className="px-4 py-2 text-xs bg-gray-200 rounded-lg text-gray-600 font-bold"><X size={14}/></button> </div>
                      ) : ( <div className="bg-white px-4 py-2 rounded-xl border flex items-center justify-between font-mono font-bold text-slate-400"> <span>••••••••</span> <Key size={14}/> </div> )}
                    </div>
                    <div className="grid grid-cols-2 gap-3 pt-4"> <Button onClick={() => fullSyncWithCloud(true, 'push')} isLoading={isPushing} className="bg-slate-900 py-4 font-black"><Upload size={18}/> الرفع للسحابة </Button> <Button onClick={() => fullSyncWithCloud(true, 'pull')} isLoading={isPulling} className="bg-blue-600 py-4 font-black"><Download size={18}/> جلب الأحدث</Button> </div>
                    <div className="p-4 bg-gray-50 rounded-xl border border-dashed border-gray-300"> <div className="flex items-center justify-between text-[10px] font-bold text-gray-400"> <span>حالة الاتصال:</span> <span className={isOnline ? 'text-green-500 flex items-center gap-1' : 'text-red-500 flex items-center gap-1'}>{isOnline ? <Globe size={12}/> : <WifiOff size={12}/>} {isOnline ? 'متصل بالخادر' : 'غير متصل'}</span> </div> </div>
                  </div>
                )}
              </div>
              <div className="p-4 bg-gray-50 border-t flex shrink-0"> <Button onClick={() => { setShowCloudSettingsModal(false); setIsRestoreSelectionMode(false); }} className="flex-1 bg-slate-900 font-bold py-3">إغلاق</Button> </div>
            </div>
          </div>
        )}

        {restoreConfirmData && restoreConfirmData.show && (
          <div className="fixed inset-0 bg-black/90 z-[300] flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-3xl p-8 max-sm w-full shadow-2xl animate-scale-in text-center border-t-8 border-teal-600">
               <div className="w-20 h-20 bg-teal-50 text-teal-600 rounded-full flex items-center justify-center mx-auto mb-4 border-4 border-white shadow-sm"><RotateCcw size={40} className="animate-pulse" /></div>
               <h3 className="font-black text-2xl text-slate-800 mb-2">استعادة النسخة ({restoreConfirmData.slot.toUpperCase()})؟</h3>
               <p className="text-slate-500 font-bold text-sm mb-6 leading-relaxed"> أنت على وشك استبدال كافة البيانات الحالية ببيانات تاريخ: <br/> <DateTimeBadge ts={restoreConfirmData.timestamp || 0} className="text-teal-700 underline" /> </p>
               <div className="bg-amber-50 p-4 rounded-xl border border-amber-200 mb-6 flex items-start gap-3 text-right"> <ShieldAlert size={20} className="text-amber-600 shrink-0 mt-0.5" /> <p className="text-[10px] font-black text-amber-800 leading-normal">سيتم فك تشفير البيانات الرجاء الانتظار لضمان استقرار النظام</p> </div>
               <div className="flex gap-3"> <Button onClick={() => { pullAndMergeFromCloud(true, restoreConfirmData.slot); setRestoreConfirmData(null); }} className="flex-1 py-4 font-black bg-teal-600 text-white shadow-lg shadow-teal-600/20">نعم، استعادة</Button> <Button onClick={() => setRestoreConfirmData(null)} variant="ghost" className="flex-1 font-bold">إلغاء</Button> </div>
            </div>
          </div>
        )}

        {showCardTransferModal && (
          <div className="fixed inset-0 bg-black/80 z-[120] flex items-center justify-center p-4 backdrop-blur-md">
            <div className="bg-white rounded-3xl w-full max-xs p-8 text-center shadow-2xl animate-scale-in">
              <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-4"><ArrowDownLeft size={32}/></div>
              <h3 className="text-xl font-black mb-2">سحب من البطاقة</h3> <p className="text-xs text-gray-500 font-bold mb-6">المبلغ سيخصم من رصيد البطاقة ويضاف للكاش</p> <Input label="المبلغ المراد تحويله" type="number" placeholder="0" value={cardTransferAmount} onChange={(e) => setCardTransferAmount(e.target.value)} className="text-center font-black text-2xl h-14 mb-6" autoFocus />
              <div className="flex gap-2"> <Button onClick={handleCardTransfer} className="flex-1 bg-amber-600 font-black py-4">موافق</Button> <Button variant="ghost" onClick={() => { setShowCardTransferModal(false); setCardTransferAmount(''); }} className="flex-1 font-bold py-4">إلغاء</Button> </div>
            </div>
          </div>
        )}

        {showWithdrawConfirmModal && (
          <div className="fixed inset-0 bg-black/80 z-[200] flex items-center justify-center p-4 backdrop-blur-md">
            <div className="bg-white rounded-3xl w-full max-sm p-8 text-center shadow-2xl animate-scale-in border-t-8 border-red-600">
               <div className="w-20 h-20 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm"><Banknote size={40}/></div>
               <h3 className="text-2xl font-black text-slate-800 mb-2">تأكيد سحب الأرباح</h3> <p className="text-slate-500 font-bold text-sm mb-6">أنت على وشك سحب كامل مبلغ الكاش المتبقي وتصفير الخزينة:</p>
               <div className="bg-red-50 py-6 rounded-2xl mb-8 border border-red-100"> <span className="text-5xl font-black text-red-600">{currentBalance.toFixed(0)}</span> <span className="text-lg font-bold text-red-400 mr-2">{currencySymbol}</span> </div>
               <div className="flex gap-3"> <Button onClick={executeWithdrawProfits} className="flex-1 py-4 font-black bg-red-600 text-white shadow-lg shadow-red-600/20">موافق (تأكيد السحب)</Button> <Button onClick={() => setShowWithdrawConfirmModal(false)} variant="ghost" className="flex-1 font-bold">إلغاء</Button> </div>
            </div>
          </div>
        )}

        {showReportsModal && (
          <div className="fixed inset-0 bg-slate-900/60 z-[100] flex items-center justify-center p-2 md:p-6 backdrop-blur-sm">
            <div className="bg-[#f8fafc] rounded-3xl w-full max-w-5xl h-[92vh] flex flex-col overflow-hidden shadow-2xl animate-scale-in border border-gray-200">
              <div className="px-6 py-4 bg-white border-b flex justify-between items-center shrink-0">
                <div className="flex items-center gap-3"> <div className="p-2 bg-teal-600 text-white rounded-xl shadow-lg shadow-teal-600/20"> <LayoutDashboard size={20}/> </div> <div> <h2 className="font-bold text-lg text-slate-800 tracking-tight">التقارير التحليلية</h2> <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">موجز الأداء والنتائج</p> </div> </div>
                <button onClick={() => { setShowReportsModal(false); setSelectedReportCategory(null); }} className="hover:bg-slate-100 text-slate-400 p-2 rounded-full transition-all duration-200"> <X size={20}/> </button>
              </div>
              <div className="flex-1 overflow-y-auto p-6 space-y-8" dir="rtl">
                <div className="flex items-center gap-3">
                  <div className="bg-slate-200/50 p-1 rounded-xl flex gap-1 w-full md:w-auto">
                    {[{id: 'week', label: 'أسبوع'}, {id: 'month', label: 'شهر'}, {id: 'all', label: 'الكل'}, {id: 'custom', label: 'مخصص'}].map(r => (
                      <button key={r.id} onClick={() => { setReportRange(r.id as any); setSelectedReportCategory(null); }} className={`flex-1 md:flex-none px-5 py-2 rounded-lg text-xs font-bold transition-all ${reportRange === r.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`} > {r.label} </button>
                    ))}
                  </div>
                  {reportRange === 'custom' && ( <div className="flex flex-col md:flex-row items-center gap-2 animate-fade-in w-full md:w-auto mt-3 md:mt-0"> <Input type="date" value={customStartDate} onChange={e => { setCustomStartDate(e.target.value); setSelectedReportCategory(null); }} className="h-11 text-xs font-bold w-full md:w-auto" /> <span className="text-slate-300 hidden md:block">/</span> <Input type="date" value={customEndDate} onChange={e => { setCustomEndDate(e.target.value); setSelectedReportCategory(null); }} className="h-11 text-xs font-bold w-full md:w-auto" /> </div> )}
                </div>
                
                <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm h-72">
                  <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2 mb-4">
                    <Activity size={16} className="text-teal-600"/> منحنى الإيرادات اليومي
                  </h3>
                  <div className="w-full h-full pb-8">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={reportStats.chartData}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fontSize: 9, fontWeight: 700, fill: '#64748b'}} dy={10} />
                        <YAxis hide={true} />
                        <Tooltip 
                          contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', direction: 'rtl', textAlign: 'right' }} 
                          itemStyle={{ fontWeight: 900, color: '#0f172a' }}
                          labelStyle={{ fontWeight: 700, color: '#64748b', marginBottom: '4px' }}
                          formatter={(value: any) => [`${value} ${currencySymbol}`, 'الإيراد']}
                        />
                        <Line type="monotone" dataKey="revenue" stroke="#0d9488" strokeWidth={3} dot={{ r: 3, fill: '#0d9488', strokeWidth: 1.5, stroke: '#fff' }} activeDot={{ r: 5, strokeWidth: 0 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>


                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col h-full"> <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2 mb-6"> <Trophy className="text-amber-400" size={16}/> الموديلات الأكثر طلباً </h3> <div className="space-y-5 flex-1"> {reportStats.topModels.length > 0 ? reportStats.topModels.map(([model, count], idx) => ( <div key={model} className="flex items-center gap-4"> <span className="text-[10px] font-black text-slate-300 w-4">0{idx+1}</span> <div className="flex-1"> <div className="flex justify-between items-center mb-1.5"> <span className="text-xs font-bold text-slate-700">{ model }</span> <span className="text-[10px] font-black text-slate-400">{count} جهاز</span> </div> <div className="h-1.5 bg-slate-50 rounded-full overflow-hidden"> <div className="h-full bg-teal-500 rounded-full transition-all duration-1000 ease-out" style={{ width: `${(count / Math.max(1, reportStats.count)) * 100}%` }}></div> </div> </div> </div> )) : <div className="text-center py-10 text-slate-300 text-xs italic">لا توجد بيانات</div>} </div> </div>
                  <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm"> 
                    <div className="flex justify-between items-center mb-6">
                       <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2"> <Layers className="text-teal-600" size={16}/> توزيع فئات الصيانة الذكية </h3> 
                       <button onClick={() => setShowCategoryModal(true)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors flex items-center gap-1" title="تعديل الفئات">
                          <span className="text-[10px] font-black uppercase">تعديل</span>
                          <Edit size={14}/>
                       </button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3"> {(Object.entries(reportStats.typeAnalysis) as [string, Device[]][]).map(([type, list]) => ( <button key={type} onClick={() => setSelectedReportCategory(selectedReportCategory === type ? null : type)} className={`p-4 rounded-xl flex flex-col gap-2 transition-all border text-right group ${selectedReportCategory === type ? 'bg-slate-900 border-slate-900 text-white shadow-lg shadow-slate-900/10 scale-[1.03]' : 'bg-slate-50 border-transparent hover:bg-slate-100'}`} > <span className={`text-[10px] font-bold ${selectedReportCategory === type ? 'text-teal-400' : 'text-slate-400'}`}>{type}</span> <div className="flex items-baseline gap-1"> <span className={`text-xl font-black ${selectedReportCategory === type ? 'text-white' : 'text-slate-800'}`}>{list.length}</span> <span className="text-[9px] font-bold opacity-50">وحدة</span> </div> </button> ))} </div> 
                  </div>
                </div>
                {selectedReportCategory && (
                  <div className="bg-white rounded-3xl border border-slate-200 shadow-xl animate-scale-in overflow-hidden relative">
                    <div className="px-6 py-4 bg-slate-50 border-b flex justify-between items-center"> <div className="flex items-center gap-3"> <div className="w-8 h-8 bg-slate-900 text-white rounded-lg flex items-center justify-center"><ListFilter size={16}/></div> <h3 className="font-bold text-slate-800 text-sm">أجهزة صيانة الـ {selectedReportCategory}</h3> </div> <button onClick={() => setSelectedReportCategory(null)} className="text-slate-400 hover:text-red-500 transition-colors"><X size={18}/></button> </div>
                    <div className="overflow-x-auto"><table className="w-full text-right text-xs"><thead className="bg-white"><tr className="text-slate-400 font-bold border-b border-slate-100"><th className="p-4 font-black">#</th><th className="p-4">موديل الجهاز</th><th className="p-4">الزبون</th><th className="p-4">التاريخ</th><th className="p-4 text-left">المبلغ</th></tr></thead><tbody>{reportStats.typeAnalysis[selectedReportCategory]?.length === 0 ? (<tr><td colSpan={5} className="p-12 text-center text-slate-300 italic">لا توجد سجلات متاحة</td></tr>) : (reportStats.typeAnalysis[selectedReportCategory]?.map((dev, idx) => (<tr key={dev.id} className={`border-b border-slate-50 hover:bg-slate-50 transition-colors ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/20'}`}><td className="p-4 font-mono text-[9px] text-slate-400">#{dev.id}</td><td className="p-4 font-bold text-slate-700">{dev.deviceModel}</td><td className="p-4 text-slate-500">{dev.customerName}</td><td className="p-4 text-slate-400" dir="ltr"><DateTimeBadge ts={dev.deliveredDate || 0} /></td><td className="p-4 text-left font-black text-teal-700">{dev.price.toFixed(0)} {currencySymbol}</td></tr>)))}</tbody></table></div>
                    <div className="p-4 bg-slate-50 flex justify-end font-black text-slate-800 text-sm"> إجمالي الفئة: <span className="mr-2 text-teal-600">{reportStats.typeAnalysis[selectedReportCategory]?.reduce((s, d) => s + (d.price || 0), 0).toFixed(0) || "0"} {currencySymbol}</span> </div>
                  </div>
                )}
              </div>
              <div className="p-4 bg-white border-t border-slate-100 flex shrink-0"> <Button onClick={() => { setShowReportsModal(false); setSelectedReportCategory(null); }} className="flex-1 bg-slate-900 py-3.5 font-bold text-sm rounded-xl" > إغلاق التقرير </Button> </div>
            </div>
          </div>
        )}

        {showEmployeeReportModal && (
          <div className="fixed inset-0 bg-slate-900/80 z-[120] flex items-center justify-center p-4 backdrop-blur-md">
            <div className="bg-white rounded-[2rem] w-full max-w-2xl shadow-[0_20px_50px_rgba(0,0,0,0.3)] animate-scale-in flex flex-col max-h-[90vh] border border-slate-200">
              <div className="px-8 py-6 bg-slate-50 border-b flex justify-between items-center shrink-0">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-purple-600 text-white rounded-2xl shadow-lg shadow-purple-600/20">
                    <Users size={24}/>
                  </div>
                  <div>
                    <h2 className="font-black text-xl text-slate-900 tracking-tight">تقرير أداء الموظفين</h2>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">إحصائيات العمل والإنجاز</p>
                  </div>
                </div>
                <button onClick={() => { setShowEmployeeReportModal(false); setSelectedStatGroup(null); }} className="hover:bg-slate-200 text-slate-500 p-2 rounded-full transition-all active:scale-90">
                  <X size={24}/>
                </button>
              </div>
              
              <div className="p-8 overflow-y-auto custom-scrollbar flex-1 text-right" dir="rtl">
                {!selectedStatGroup ? (
                <>
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <div className="flex items-center gap-2">
                    <Calendar size={18} className="text-purple-600"/>
                    <span className="text-sm font-black text-slate-700">تصفية حسب المدة:</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-slate-400">من:</span>
                      <input 
                        type="date" 
                        value={performanceFilterStart} 
                        onChange={e => setPerformanceFilterStart(e.target.value)} 
                        className="bg-white border-2 border-slate-100 rounded-xl px-3 py-1.5 text-xs font-bold outline-none focus:border-purple-300 transition-all min-w-[120px] w-full"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-slate-400">إلى:</span>
                      <input 
                        type="date" 
                        value={performanceFilterEnd} 
                        onChange={e => setPerformanceFilterEnd(e.target.value)} 
                        className="bg-white border-2 border-slate-100 rounded-xl px-3 py-1.5 text-xs font-bold outline-none focus:border-purple-300 transition-all min-w-[120px] w-full"
                      />
                    </div>
                    {(performanceFilterStart || performanceFilterEnd) && (
                      <button 
                        onClick={() => { setPerformanceFilterStart(''); setPerformanceFilterEnd(''); }}
                        className="p-2 bg-red-50 text-red-500 rounded-xl hover:bg-red-100 transition-colors"
                        title="إعادة تعيين"
                      >
                        <RotateCcw size={16}/>
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
                   <div className="bg-gradient-to-br from-blue-50 to-white p-6 rounded-3xl border border-blue-100 text-center shadow-sm">
                      <span className="text-[10px] font-black text-blue-600 uppercase block mb-2 tracking-widest">إجمالي الاستلام</span>
                      <div className="text-4xl font-black text-blue-700">{employeeStats.reduce((s, e) => s + e.receivedCount, 0)}</div>
                   </div>
                   <div className="bg-gradient-to-br from-green-50 to-white p-6 rounded-3xl border border-green-100 text-center shadow-sm">
                      <span className="text-[10px] font-black text-green-600 uppercase block mb-2 tracking-widest">إجمالي التسليم</span>
                      <div className="text-4xl font-black text-green-700">{employeeStats.reduce((s, e) => s + e.deliveredCount, 0)}</div>
                   </div>
                   <div className="bg-gradient-to-br from-purple-50 to-white p-6 rounded-3xl border border-purple-100 text-center shadow-sm">
                      <span className="text-[10px] font-black text-purple-600 uppercase block mb-2 tracking-widest">إجمالي المداخيل</span>
                      <div className="text-3xl font-black text-purple-700">{employeeStats.reduce((s, e) => s + e.totalRevenue, 0).toFixed(0)} <small className="text-sm">{currencySymbol}</small></div>
                   </div>
                </div>

                <div className="space-y-6">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                    <h3 className="text-sm font-black text-slate-700 tracking-tight flex items-center gap-2">
                      <HistoryIcon size={18} className="text-purple-500"/> تفاصيل إنجازات الفريق
                    </h3>
                  </div>
                  
                  <div className="grid grid-cols-1 gap-4">
                    {employeeStats.length === 0 ? (
                      <div className="text-center py-16 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200">
                        <Users size={48} className="mx-auto text-slate-200 mb-4" />
                        <p className="text-slate-400 font-bold italic">لا توجد بيانات موظفين مسجلة حالياً</p>
                      </div>
                    ) : (
                      employeeStats.map(stat => (
                        <div key={stat.name} className="bg-white p-6 rounded-[2rem] border-2 border-slate-50 shadow-sm hover:border-purple-200 hover:shadow-xl hover:shadow-purple-500/5 transition-all group">
                           <div className="flex justify-between items-center mb-6">
                              <div className="flex items-center gap-4">
                                 <div className="w-14 h-14 bg-slate-900 text-white rounded-2xl flex items-center justify-center font-black text-xl shadow-lg group-hover:bg-purple-600 transition-colors">
                                    {stat.name.charAt(0)}
                                 </div>
                                 <div className="flex flex-col">
                                    <span className="font-black text-lg text-slate-800">{stat.name}</span>
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">إحصائيات الأداء الفردي</span>
                                 </div>
                              </div>
                              <div className="text-right">
                                 <div className="text-2xl font-black text-purple-700">{stat.totalRevenue.toFixed(0)} <small className="text-xs">{currencySymbol}</small></div>
                                 <div className="text-[9px] font-black text-slate-300 uppercase tracking-widest">صافي الإيرادات</div>
                              </div>
                           </div>
                           <div className="grid grid-cols-2 gap-4">
                              <button 
                                onClick={() => setSelectedStatGroup({ employeeName: stat.name, type: 'received' })}
                                className="bg-blue-50/50 p-4 rounded-2xl flex flex-col items-center justify-center border border-blue-100/50 hover:bg-blue-100 transition-all cursor-pointer group/stat"
                              >
                                 <span className="text-[9px] font-black text-blue-500 uppercase mb-1">استلم (اضغط للتفاصيل)</span>
                                 <span className="text-2xl font-black text-blue-700">{stat.receivedCount}</span>
                              </button>
                              <button 
                                onClick={() => setSelectedStatGroup({ employeeName: stat.name, type: 'delivered' })}
                                className="bg-green-50/50 p-4 rounded-2xl flex flex-col items-center justify-center border border-green-100/50 hover:bg-green-100 transition-all cursor-pointer group/stat"
                              >
                                 <span className="text-[9px] font-black text-green-500 uppercase mb-1">سلم (اضغط للتفاصيل)</span>
                                 <span className="text-2xl font-black text-green-700">{stat.deliveredCount}</span>
                              </button>
                           </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
                </>
                ) : (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between mb-4">
                      <button 
                        onClick={() => setSelectedStatGroup(null)}
                        className="flex items-center gap-2 text-slate-500 hover:text-slate-800 font-black transition-all bg-slate-100 px-4 py-2 rounded-xl"
                      >
                        <ChevronRight size={20}/> رجوع للإحصائيات
                      </button>
                      <div className="text-right">
                        <h3 className="font-black text-slate-800">أجهزة {selectedStatGroup.type === 'received' ? 'استلمها' : 'سلمها'} الموظف: {selectedStatGroup.employeeName}</h3>
                        <p className="text-[10px] text-slate-400 font-bold">قائمة تفصيلية بالعمليات</p>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {employeeStats.find(s => s.name === selectedStatGroup.employeeName)?.[selectedStatGroup.type === 'received' ? 'receivedDevices' : 'deliveredDevices'].map(dev => (
                        <div key={dev.id} className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex justify-between items-center group hover:bg-white hover:shadow-lg transition-all">
                           <div className="text-left">
                              <div className="text-xs font-black text-teal-700">{dev.price} {currencySymbol}</div>
                              <div className="text-[9px] text-slate-400 font-bold">
                                {selectedStatGroup.type === 'received' ? <DateTimeBadge ts={dev.receivedDate} /> : <DateTimeBadge ts={dev.deliveredDate || 0} />}
                              </div>
                           </div>
                           <div className="flex items-center gap-3">
                              <div className="text-right">
                                 <div className="font-black text-slate-800 text-sm">{dev.deviceModel}</div>
                                 <div className="text-[10px] text-slate-500 font-bold">{dev.customerName}</div>
                              </div>
                              <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center font-mono text-[10px] font-black text-slate-400 border border-slate-100">
                                #{dev.id}
                              </div>
                           </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="p-6 bg-slate-50 border-t flex shrink-0">
                <Button 
                  onClick={() => { setShowEmployeeReportModal(false); setSelectedStatGroup(null); }} 
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white py-5 font-black rounded-2xl shadow-xl shadow-slate-900/20 active:scale-95 transition-all"
                >
                  إغلاق التقرير العودة
                </Button>
              </div>
            </div>
          </div>
        )}

        {showShopRevenueModal && (
          <div className="fixed inset-0 bg-slate-900/60 z-[100] flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl animate-scale-in overflow-hidden border border-gray-200">
              <div className="px-6 py-4 bg-slate-50 border-b flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-teal-600 text-white rounded-xl shadow-lg shadow-teal-600/20">
                    <TrendingUp size={20}/>
                  </div>
                  <h2 className="font-black text-lg text-slate-800 tracking-tight">تقرير إيرادات المحل</h2>
                </div>
                <button onClick={() => { setShowShopRevenueModal(false); setSelectedShopForDevices(null); }} className="hover:bg-slate-100 text-slate-400 p-2 rounded-full transition-all">
                  <X size={20}/>
                </button>
              </div>
              <div className="p-8 space-y-8" dir="rtl">
                <div className="bg-teal-50 p-8 rounded-[2rem] border border-teal-100 text-center relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-teal-200/20 blur-3xl rounded-full"></div>
                  <span className="text-xs font-black text-teal-600 uppercase tracking-widest mb-2 block">إجمالي إيرادات المحل</span>
                  <div className="flex items-baseline justify-center gap-2">
                    <span className="text-6xl font-black text-teal-700 tracking-tighter">{shopRevenueStats.total.toFixed(0)}</span>
                    <span className="text-xl font-bold text-teal-500">{currencySymbol}</span>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <h3 className="text-sm font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
                    <Smartphone size={14} /> تفاصيل المحلات (عدد الصيانات)
                  </h3>
                  <div className="grid grid-cols-1 gap-3 max-h-[40vh] overflow-y-auto no-scrollbar pr-1">
                    {Object.entries(shopRevenueStats.shops).length === 0 ? (
                      <div className="text-center py-12 text-slate-300 italic font-bold">لا توجد بيانات مسجلة للمحل</div>
                    ) : (
                      Object.entries(shopRevenueStats.shops).map(([shop, data]) => {
                        const shopData = data as { count: number, amount: number, devices: Device[] };
                        return (
                          <button
                            key={shop}
                            type="button"
                            onClick={() => setSelectedShopForDevices(shop)}
                            className="w-full text-right bg-slate-50 p-4 rounded-2xl border border-slate-100 flex justify-between items-center hover:bg-white hover:border-teal-300 hover:shadow-md transition-all cursor-pointer group"
                          >
                            <div className="flex flex-col items-start">
                              <div className="flex items-center gap-2">
                                <Store size={16} className="text-teal-600 group-hover:scale-110 transition-transform" />
                                <span className="font-black text-slate-700 group-hover:text-teal-700 underline-offset-4 group-hover:underline transition-colors">{shop}</span>
                                <span className="text-[10px] font-black bg-teal-50 text-teal-700 px-2 py-0.5 rounded-full border border-teal-200 group-hover:bg-teal-600 group-hover:text-white transition-colors">
                                  عرض البطاقات
                                </span>
                              </div>
                              <span className="text-[10px] font-bold text-slate-400 mt-0.5">{shopData.count} صيانة (اضغط لعرض أجهزة المحل)</span>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="font-black text-teal-700">{shopData.amount.toFixed(0)} {currencySymbol}</span>
                              <div className="w-8 h-8 bg-teal-100 text-teal-600 rounded-lg flex items-center justify-center font-black text-xs">
                                {((shopData.amount / (shopRevenueStats.total || 1)) * 100).toFixed(0)}%
                              </div>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
              <div className="p-4 bg-slate-50 border-t flex">
                <Button onClick={() => { setShowShopRevenueModal(false); setSelectedShopForDevices(null); }} className="flex-1 bg-slate-900 py-4 font-black rounded-2xl">إغلاق التقرير</Button>
              </div>
            </div>
          </div>
        )}

        {showShopRevenueModal && selectedShopForDevices && (() => {
          const selectedShopInfo = shopRevenueStats.shops[selectedShopForDevices];
          const shopDevicesList = selectedShopInfo ? selectedShopInfo.devices : [];
          return (
            <div className="fixed inset-0 bg-slate-900/80 z-[130] flex items-center justify-center p-3 sm:p-6 backdrop-blur-md">
              <div className="bg-slate-50 rounded-3xl w-full max-w-6xl max-h-[92vh] shadow-2xl animate-scale-in overflow-hidden border border-slate-200 flex flex-col" dir="rtl">
                <div className="px-6 py-4 bg-white border-b flex justify-between items-center shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-teal-600 text-white rounded-2xl shadow-lg shadow-teal-600/20">
                      <Store size={22}/>
                    </div>
                    <div>
                      <h2 className="font-black text-lg sm:text-xl text-slate-800 tracking-tight flex items-center gap-2">
                        <span>بطاقات أجهزة المحل:</span>
                        <span className="text-teal-700">{selectedShopForDevices}</span>
                      </h2>
                      <div className="flex items-center gap-3 mt-0.5 text-xs font-bold text-slate-500">
                        <span>عدد الصيانات: <strong className="text-slate-800 font-black">{shopDevicesList.length} جهاز</strong></span>
                        <span>•</span>
                        <span>إجمالي الإيرادات: <strong className="text-teal-700 font-black">{(selectedShopInfo?.amount || 0).toFixed(0)} {currencySymbol}</strong></span>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedShopForDevices(null)}
                    className="hover:bg-slate-100 text-slate-400 hover:text-slate-700 p-2 rounded-full transition-all"
                  >
                    <X size={22}/>
                  </button>
                </div>

                <div className="p-4 sm:p-6 overflow-y-auto flex-1">
                  {shopDevicesList.length === 0 ? (
                    <div className="text-center py-16 text-slate-400 font-bold">
                      لا توجد أجهزة مسجلة لهذا المحل
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {shopDevicesList.map(device => (
                        <DeviceCard
                          key={device.id}
                          device={device}
                          currentUser={user!}
                          isMonitoring={isMonitoringMode}
                          hideFinancials={false}
                          settings={settings}
                          onEdit={d => {
                            isTransitioningRef.current = true;
                            setEditingDevice(d);
                            setShowDeviceModal(true);
                            setTimeout(() => { isTransitioningRef.current = false; }, 2000);
                          }}
                          onStatusUpdate={(d, s) => {
                            if (isMonitoringMode && user?.role !== UserRole.ADMIN) return;
                            if (s === DeviceStatus.DELIVERED) {
                              setTargetDeliveryDevice(d);
                              setDeliveryDebtPhone(d.debtPhone || d.phoneNumber || '');
                              setDeliveryCostPrice(d.costPrice ? String(d.costPrice) : '');
                              setDeliveryShopName(d.shopName || '');
                              setShowDeliveryModal(true);
                            } else if ((s as any) === 'RETURN_REQUEST') {
                              setTargetReturnDevice(d);
                              setReturnAuthEmpId('');
                              setReturnAuthPin('');
                              setReturnAuthReason('');
                              setShowReturnModal(true);
                            } else if (s === DeviceStatus.REJECTED && d.isWarrantyReturn) {
                              setReturnAuthEmpId('');
                              setReturnAuthPin('');
                              setReturnAuthReason('');
                              setShowWarrantyRejectConfirm({ show: true, device: d });
                            } else {
                              setDevices(prev => prev.map(x => x.id === d.id ? { ...x, status: s, updatedDate: Date.now(), updatedAt: Date.now(), deliveredDate: s === DeviceStatus.DELIVERED ? Date.now() : (s === DeviceStatus.READY ? x.deliveredDate : undefined) } : x));
                              const statusNames: Record<string, string> = {
                                [DeviceStatus.RECEIVED]: 'استلام',
                                [DeviceStatus.IN_PROGRESS]: 'قيد الصيانة',
                                [DeviceStatus.READY]: 'جاهز للتسليم',
                                [DeviceStatus.WAITING]: 'في الانتظار',
                                [DeviceStatus.REJECTED]: 'مرفوض',
                                [DeviceStatus.DELIVERED]: 'تم التسليم'
                              };
                              showToast(`تم تغيير الحالة إلى: ${statusNames[s] || s}`, 'success');
                              setLastLocalChangeTs(Date.now());
                            }
                          }}
                          onDelete={id => setDeleteConfirmation({ show: true, id })}
                          onPrintLabel={d => { setSelectedPrintDevicesGroup(null); setSelectedPrintDevice(d); setShowPrintModal(true); }}
                          generateTrackingUrl={generateTrackingUrl}
                        />
                      ))}
                    </div>
                  )}
                </div>

                <div className="p-4 bg-white border-t flex shrink-0">
                  <Button
                    onClick={() => setSelectedShopForDevices(null)}
                    className="flex-1 bg-slate-900 hover:bg-slate-800 py-3.5 font-black rounded-2xl text-white"
                  >
                    إغلاق والعودة لتقرير إيرادات المحل
                  </Button>
                </div>
              </div>
            </div>
          );
        })()}

        {undoTimer !== null && (
          <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[200] animate-bounce">
            <div className="bg-slate-900 text-white px-8 py-4 rounded-3xl shadow-2xl border-2 border-teal-500 flex items-center gap-6">
              <div className="flex flex-col">
                <span className="text-xs font-black text-teal-400 uppercase tracking-widest">تم استعادة البيانات</span>
                <span className="text-[10px] font-bold text-slate-400">لديك {undoTimer} ثانية للتراجع</span>
              </div>
              <button 
                onClick={handleUndoRestore}
                className="bg-teal-600 hover:bg-teal-700 text-white px-6 py-2 rounded-xl font-black text-sm shadow-lg shadow-teal-600/20 transition-all active:scale-95"
              >
                تراجع الآن
              </button>
            </div>
          </div>
        )}

        {showCategoryModal && (
          <div className="fixed inset-0 bg-black/80 z-[160] flex items-center justify-center p-4 backdrop-blur-md">
            <div className="bg-white rounded-3xl w-full max-w-3xl shadow-2xl animate-scale-in overflow-hidden flex flex-col max-h-[90vh]">
               <div className="p-6 bg-teal-600 text-white flex justify-between items-center shrink-0"> 
                  <h2 className="font-black text-xl flex items-center gap-2">إدارة أقسام الصيانة الذكية <ListFilter/></h2> 
                  <button onClick={() => setShowCategoryModal(false)} className="hover:bg-white/10 p-1 rounded-full"><X/></button> 
               </div>
               <div className="p-6 sm:p-8 space-y-6 text-right overflow-y-auto flex-1 no-scrollbar" dir="rtl">
                  <div className="bg-teal-50 border border-teal-200 rounded-2xl p-3.5 text-xs text-teal-900 font-bold leading-relaxed">
                    قم بتعديل مسميات الأقسام وإدارة الكلمات المفتاحية التي يستخدمها النظام لتصنيف الأجهزة تلقائياً. يمكنك إضافة كلمة بالضغط على <strong>Enter</strong> أو زر <strong>إضافة</strong>، أو كتابة عدة كلمات مفصولة بفاصلة (<strong>،</strong> أو <strong>-</strong>).
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {(settings.maintenanceCategories || DEFAULT_CATEGORIES).map((cat, idx) => {
                      const currentInput = categoryKeywordInputs[idx] || '';

                      const addKeywordsToCategory = (rawText: string) => {
                        const parts = rawText
                          .split(/[,،\n\r+\-|/]+/)
                          .map(k => k.trim())
                          .filter(Boolean);
                        if (parts.length === 0) return;
                        const newCats = [...(settings.maintenanceCategories || DEFAULT_CATEGORIES)];
                        const existing = newCats[idx].keywords || [];
                        const merged = Array.from(new Set([...existing, ...parts]));
                        newCats[idx] = { ...newCats[idx], keywords: merged };
                        setSettings({ ...settings, maintenanceCategories: newCats });
                        setLastLocalChangeTs(Date.now());
                        setLastSettingsChangeTs(Date.now());
                        setCategoryKeywordInputs(prev => ({ ...prev, [idx]: '' }));
                      };

                      const removeKeywordFromCategory = (kwToRemove: string) => {
                        const newCats = [...(settings.maintenanceCategories || DEFAULT_CATEGORIES)];
                        newCats[idx] = {
                          ...newCats[idx],
                          keywords: (newCats[idx].keywords || []).filter(k => k !== kwToRemove)
                        };
                        setSettings({ ...settings, maintenanceCategories: newCats });
                        setLastLocalChangeTs(Date.now());
                        setLastSettingsChangeTs(Date.now());
                      };

                      return (
                        <div key={idx} className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3.5 shadow-sm flex flex-col justify-between">
                          <div className="space-y-3">
                            <div>
                              <label className="text-[11px] font-black text-teal-700 uppercase mb-1 block">اسم القسم</label>
                              <input 
                                value={cat.name} 
                                onChange={e => {
                                  const newCats = [...(settings.maintenanceCategories || DEFAULT_CATEGORIES)];
                                  newCats[idx] = { ...newCats[idx], name: e.target.value };
                                  setSettings({ ...settings, maintenanceCategories: newCats });
                                  setLastLocalChangeTs(Date.now());
                                  setLastSettingsChangeTs(Date.now());
                                }}
                                className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 font-black text-sm outline-none focus:ring-2 focus:ring-teal-500 text-slate-800"
                                placeholder="مثلاً: صيانة شاشات"
                              />
                            </div>

                            <div>
                              <div className="flex items-center justify-between mb-1.5">
                                <label className="text-[11px] font-black text-slate-500">كلمات البحث المفتاحية</label>
                                <span className="text-[10px] font-black bg-teal-100 text-teal-800 px-2 py-0.5 rounded-full">
                                  {(cat.keywords || []).length} كلمة
                                </span>
                              </div>

                              {/* عرض الكلمات المفتاحية كبطاقات صغيرة قابلة للحذف */}
                              <div className="min-h-[68px] max-h-36 overflow-y-auto bg-white border border-slate-200 rounded-xl p-2.5 flex flex-wrap gap-1.5 items-start content-start">
                                {(cat.keywords || []).length === 0 ? (
                                  <span className="text-[11px] text-slate-400 font-bold italic m-auto">لا توجد كلمات مضافة بعد</span>
                                ) : (
                                  (cat.keywords || []).map((kw, kIdx) => (
                                    <span
                                      key={`${kw}-${kIdx}`}
                                      className="inline-flex items-center gap-1.5 bg-teal-50 text-teal-900 border border-teal-200 px-2.5 py-1 rounded-lg text-xs font-black shadow-2xs group"
                                    >
                                      <span>{kw}</span>
                                      <button
                                        type="button"
                                        onClick={() => removeKeywordFromCategory(kw)}
                                        className="w-4 h-4 rounded-full bg-teal-200/70 hover:bg-red-500 text-teal-800 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                                        title="حذف الكلمة"
                                      >
                                        <X size={10} strokeWidth={3} />
                                      </button>
                                    </span>
                                  ))
                                )}
                              </div>
                            </div>
                          </div>

                          {/* حقل إضافة كلمة جديدة أو عدة كلمات مفصولة بفاصلة أو شرطة */}
                          <div className="flex items-center gap-2 pt-1">
                            <input
                              type="text"
                              value={currentInput}
                              onChange={e => setCategoryKeywordInputs(prev => ({ ...prev, [idx]: e.target.value }))}
                              onKeyDown={e => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  addKeywordsToCategory(currentInput);
                                }
                              }}
                              placeholder="اكتب كلمة (أو عدة كلمات مفصولة بـ ، أو -)..."
                              className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:ring-2 focus:ring-teal-500 text-slate-800"
                            />
                            <button
                              type="button"
                              onClick={() => addKeywordsToCategory(currentInput)}
                              disabled={!currentInput.trim()}
                              className="bg-teal-600 hover:bg-teal-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-black text-xs px-3.5 py-2 rounded-xl flex items-center gap-1 transition-all cursor-pointer shrink-0 shadow-xs"
                            >
                              <Plus size={14} />
                              <span>إضافة</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
               </div>
               <div className="p-4 bg-gray-50 border-t flex gap-3 shrink-0">
                  <Button
                    onClick={() => {
                      // حفظ أي كلمات مكتوبة في الحقول ولم يُضغط لها زر إضافة بعد
                      const pendingEntries = Object.entries(categoryKeywordInputs).filter(([, val]) => String(val || '').trim().length > 0);
                      if (pendingEntries.length > 0) {
                        const newCats = [...(settings.maintenanceCategories || DEFAULT_CATEGORIES)];
                        pendingEntries.forEach(([idxStr, rawVal]) => {
                          const i = Number(idxStr);
                          const parts = String(rawVal)
                            .split(/[,،\n\r+\-|/]+/)
                            .map(k => k.trim())
                            .filter(Boolean);
                          if (parts.length > 0 && newCats[i]) {
                            newCats[i] = {
                              ...newCats[i],
                              keywords: Array.from(new Set([...(newCats[i].keywords || []), ...parts]))
                            };
                          }
                        });
                        setSettings({ ...settings, maintenanceCategories: newCats });
                        setLastLocalChangeTs(Date.now());
                        setLastSettingsChangeTs(Date.now());
                        setCategoryKeywordInputs({});
                      }
                      setShowCategoryModal(false);
                      showToast('تم تحديث الفئات الذكية بنجاح');
                    }}
                    className="flex-1 bg-teal-600 py-3 font-black text-lg"
                  >
                    حفظ وتطبيق
                  </Button>
                  <Button variant="ghost" onClick={() => { setCategoryKeywordInputs({}); setShowCategoryModal(false); }} className="px-6 font-bold">إلغاء</Button>
               </div>
            </div>
          </div>
        )}

        {/* نافذة معاينة الطابعة وتصميم الفاتورة */}
        {(() => {
          return (
            <>
              {/* نافذة معاينة الطابعة وتصميم الفاتورة */}
              {showPrinterSettingsModal && (() => {
                const activeSectionsOrder = normalizeReceiptSectionsOrder(tempReceiptSettings.sectionsOrder);

                return (
                  <div className="fixed inset-0 bg-black/80 z-[160] flex items-center justify-center p-3 sm:p-4 backdrop-blur-md no-print" dir="rtl">
                    <div className="bg-white rounded-3xl w-full max-w-5xl shadow-2xl animate-scale-in overflow-hidden flex flex-col h-[92vh] max-h-[95vh] border border-slate-200">
                      
                      {/* رأس النافذة */}
                      <div className="p-4 sm:p-5 border-b flex justify-between items-center bg-slate-900 text-white shrink-0">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center">
                            <Printer size={22} />
                          </div>
                          <div>
                            <h2 className="text-base sm:text-lg font-black tracking-tight">معاينة الطابعة وتصميم الفاتورة</h2>
                            <p className="text-[11px] text-slate-400 font-bold">تخصيص شكل وترتيب ومحتوى الفاتورة واعتمادها لجميع الفواتير</p>
                          </div>
                        </div>
                        <button 
                          onClick={() => setShowPrinterSettingsModal(false)}
                          className="p-2 hover:bg-white/10 rounded-full text-slate-400 hover:text-white transition-colors"
                        >
                          <X size={20} />
                        </button>
                      </div>

                      {/* جسم النافذة: عمودين (التحكم والتعديل + المعاينة الحية المباشرة) */}
                      <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-50 flex flex-col lg:flex-row gap-6">
                        
                        {/* العمود الأيمن: أدوات وإعدادات الفاتورة */}
                        <div className="flex-1 space-y-5 overflow-y-auto pr-1">
                          
                          {/* قسم ربط وفحص الطابعة */}
                          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 text-indigo-700 font-black text-xs sm:text-sm">
                                <Printer size={18} />
                                <span>ربط وفحص الطابعة الحرارية (جميع الأجهزة والمتصفحات)</span>
                              </div>
                              {(connectedBluetoothPrinterName || connectedUsbPrinterName) && (
                                <span className="text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                                  <CheckCircle size={12} />
                                  <span>طابعة متصلة</span>
                                </span>
                              )}
                            </div>

                            <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 text-[10px] text-slate-600 font-bold space-y-1 leading-relaxed">
                              <div>• <strong className="text-slate-900">طابعة سلكية (USB) أو معرّفة بالكمبيوتر:</strong> لا تحتاج لربط هنا؛ اضغط <strong className="text-indigo-700">«طباعة تجريبية الآن»</strong> أو <strong className="text-indigo-700">«طباعة»</strong> مباشرة واختر طابعتك.</div>
                              <div>• <strong className="text-slate-900">طابعة بلوتوث (نقال أندرويد / كمبيوتر):</strong> شغّل البلوتوث واضغط <strong className="text-indigo-700">«ربط طابعة بلوتوث»</strong> أو استخدم زر <strong className="text-teal-700">«تطبيق الطابعة»</strong>.</div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                              <button
                                type="button"
                                onClick={connectBluetoothPrinter}
                                className={`py-2.5 px-3 font-black rounded-xl border text-xs flex items-center justify-center gap-2 transition-all active:scale-98 cursor-pointer ${
                                  connectedBluetoothPrinterName
                                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                                    : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200'
                                }`}
                              >
                                <Smartphone size={16} />
                                <span>{connectedBluetoothPrinterName ? `بلوتوث: ${connectedBluetoothPrinterName}` : 'ربط طابعة بلوتوث'}</span>
                              </button>

                              <button
                                type="button"
                                onClick={connectUsbOrSerialPrinter}
                                className={`py-2.5 px-3 font-black rounded-xl border text-xs flex items-center justify-center gap-2 transition-all active:scale-98 cursor-pointer ${
                                  connectedUsbPrinterName
                                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                                    : 'bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200'
                                }`}
                              >
                                <Monitor size={16} />
                                <span>{connectedUsbPrinterName ? `متصل: ${connectedUsbPrinterName}` : 'ربط سلكي USB / منفذ كمبيوتر'}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => shareReceiptToPrinterApp(true)}
                                disabled={isSharingReceiptImg}
                                className="py-2.5 px-3 bg-teal-50 hover:bg-teal-100 text-teal-800 font-black rounded-xl border border-teal-200 text-xs flex items-center justify-center gap-2 transition-all active:scale-98 cursor-pointer disabled:opacity-50"
                              >
                                {isSharingReceiptImg ? <Loader2 size={15} className="animate-spin" /> : <Share2 size={15} />}
                                <span>إرسال لتطبيق الطابعة (نقال)</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => executeActualReceiptPrint(true)}
                                className="py-2.5 px-3 bg-slate-900 hover:bg-slate-800 text-white font-black rounded-xl text-xs flex items-center justify-center gap-2 transition-all active:scale-98 shadow-xs cursor-pointer"
                              >
                                <Printer size={16} />
                                <span>طباعة تجريبية الآن</span>
                              </button>
                            </div>
                          </div>

                          {/* مقاس الورق الحراري */}
                          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-2.5">
                            <label className="text-xs font-black text-slate-700 block">عرض ورقة الفاتورة الحرارية:</label>
                            <div className="grid grid-cols-3 gap-2">
                              {[
                                { id: '75mm', label: '75mm (افتراضي)', desc: 'الأكثر شيوعاً' },
                                { id: '80mm', label: '80mm (عريض)', desc: 'طابعات نقاط البيع' },
                                { id: '58mm', label: '58mm (مدمج)', desc: 'طابعات البلوتوث' },
                              ].map(opt => (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => setTempReceiptSettings(prev => ({ ...prev, paperWidth: opt.id as any }))}
                                  className={`p-2.5 rounded-xl border-2 text-center transition-all ${
                                    tempReceiptSettings.paperWidth === opt.id
                                      ? 'border-indigo-600 bg-indigo-50/70 text-indigo-950 font-black ring-2 ring-indigo-500/20'
                                      : 'border-slate-200 bg-slate-50/50 text-slate-600 hover:bg-slate-100 font-bold'
                                  }`}
                                >
                                  <div className="text-xs">{opt.label}</div>
                                  <div className="text-[10px] text-slate-400 mt-0.5">{opt.desc}</div>
                                </button>
                              ))}
                            </div>

                            {/* خيار نمط الحد الأدنى (Minimalist) */}
                            <div className="pt-2.5 mt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                              <div>
                                <div className="text-xs font-black text-teal-900">نمط الحد الأدنى (Minimalist)</div>
                                <div className="text-[10px] text-slate-500 font-bold">إزالة كافة الأطر والظلال وتنسيق نصوص بسيطة مع QR لتوفير الورق</div>
                              </div>
                              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                                <input
                                  type="checkbox"
                                  checked={tempReceiptSettings.minimalistMode === true}
                                  onChange={e => setTempReceiptSettings(prev => ({ ...prev, minimalistMode: e.target.checked }))}
                                  className="sr-only peer"
                                />
                                <div className="w-10 h-5 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-teal-600"></div>
                              </label>
                            </div>
                          </div>

                          {/* قسم رمز الاستجابة السريعة QR Code وتعديل الجملة التوضيحية أسفله */}
                          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-3.5">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2 text-slate-800 font-black text-xs sm:text-sm">
                                <QrCode size={18} className="text-teal-600" />
                                <span>رمز الاستجابة السريعة (QR Code) بالفاتورة</span>
                              </div>
                              <label className="relative inline-flex items-center cursor-pointer">
                                <input 
                                  type="checkbox" 
                                  checked={tempReceiptSettings.showQrCode !== false} 
                                  onChange={e => setTempReceiptSettings(prev => ({ ...prev, showQrCode: e.target.checked }))} 
                                  className="sr-only peer" 
                                />
                                <div className="w-10 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-teal-600"></div>
                              </label>
                            </div>
                            
                            <p className="text-[11px] text-slate-400 font-bold leading-relaxed">
                              ارفع صورة رمز الـ QR (مثل كود الحساب المصرفي سداد، تتبع الجهاز، أو واتساب) لتظهر مباشرة في الفاتورة.
                            </p>

                            <div className="flex items-center gap-3 pt-1">
                              <input 
                                type="file" 
                                id="qr-upload-input" 
                                accept="image/*" 
                                className="hidden" 
                                onChange={e => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
                                  if (file.size > 2 * 1024 * 1024) {
                                    showToast('حجم الصورة كبير، يرجى اختيار صورة أقل من 2 ميغابايت', 'warning');
                                    return;
                                  }
                                  const reader = new FileReader();
                                  reader.onloadend = async () => {
                                    const normalizedQr = await normalizeReceiptImage(reader.result as string, 450);
                                    setTempReceiptSettings(prev => {
                                      const updated = {
                                        ...prev,
                                        qrCodeUrl: normalizedQr,
                                        showQrCode: true
                                      };
                                      setSettings(sPrev => {
                                        const nextSettings = { ...sPrev, receiptSettings: updated };
                                        try {
                                          localStorage.setItem('mobifix_settings', JSON.stringify(nextSettings));
                                        } catch {}
                                        return nextSettings;
                                      });
                                      return updated;
                                    });
                                    showToast('تم تحميل صورة الـ QR بنجاح', 'success');
                                  };
                                  reader.readAsDataURL(file);
                                }} 
                              />
                              
                              <button
                                type="button"
                                onClick={() => document.getElementById('qr-upload-input')?.click()}
                                className="px-4 py-2.5 bg-teal-50 hover:bg-teal-100 text-teal-800 font-black rounded-xl border border-teal-200 text-xs flex items-center gap-2 transition-all active:scale-98"
                              >
                                <Upload size={15} />
                                <span>{tempReceiptSettings.qrCodeUrl ? 'تغيير صورة الـ QR' : 'رفع صورة الـ QR'}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  const portalUrl = generateTrackingUrl();
                                  const crispQr = generateHighQualityQrDataUrlSync(portalUrl, 1200, 1, 'L');
                                  updateReceiptStyleField('qrCodeUrl', crispQr);
                                  updateReceiptStyleField('showQrCode', true);
                                  showToast('تم توليد واعتماد رمز QR عالي الجودة لرابط تتبع الزبائن', 'success');
                                }}
                                className="px-3.5 py-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 font-black rounded-xl border border-indigo-200 text-xs flex items-center gap-1.5 transition-all active:scale-98"
                              >
                                <QrCode size={15} />
                                <span>توليد QR التتبع</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => downloadHighQualityPortalQr()}
                                className="px-3.5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-black rounded-xl text-xs flex items-center gap-1.5 transition-all active:scale-98"
                              >
                                <Download size={15} />
                                <span>تحميل QR</span>
                              </button>

                              {tempReceiptSettings.qrCodeUrl && (
                                <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-xl border border-slate-200">
                                  <img src={tempReceiptSettings.qrCodeUrl} alt="QR Thumbnail" className="w-8 h-8 object-contain rounded-md bg-white border" />
                                  <button
                                    type="button"
                                    onClick={() => setTempReceiptSettings(prev => ({ ...prev, qrCodeUrl: '' }))}
                                    className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                                    title="حذف صورة الـ QR"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              )}
                            </div>

                            {/* حقل تعديل الجملة التي أسفل صورة الـ QR */}
                            <div className="space-y-1.5 pt-2 border-t border-slate-100">
                              <div className="flex items-center justify-between">
                                <label className="text-xs font-black text-slate-800">
                                  الجملة أو النص أسفل صورة الـ QR:
                                </label>
                                {tempReceiptSettings.qrCaption && tempReceiptSettings.qrCaption !== 'امسح الرمز ضوئياً' && (
                                  <button
                                    type="button"
                                    onClick={() => setTempReceiptSettings(prev => ({ ...prev, qrCaption: 'امسح الرمز ضوئياً' }))}
                                    className="text-[10px] text-teal-700 hover:underline font-bold"
                                  >
                                    استعادة الافتراضي
                                  </button>
                                )}
                              </div>
                              <input
                                type="text"
                                value={tempReceiptSettings.qrCaption !== undefined ? tempReceiptSettings.qrCaption : 'امسح الرمز ضوئياً'}
                                onChange={e => setTempReceiptSettings(prev => ({ ...prev, qrCaption: e.target.value }))}
                                placeholder="مثال: امسح الرمز ضوئياً، أو امسح للدفع السريع، أو رابط تتبع الجهاز"
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-bold outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white transition-all"
                              />
                              <p className="text-[10px] text-slate-400 font-bold">
                                هذا النص يظهر تحت صورة رمز الـ QR مباشرة في الفاتورة المطبوعة أو المشاركة.
                              </p>
                            </div>
                          </div>

                          {/* زر إعادة ضبط كل الأماكن فقط */}
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => {
                                resetAllReceiptOffsets();
                                setLastLocalChangeTs(Date.now());
                                setLastSettingsChangeTs(Date.now());
                                showToast('تمت استعادة الأماكن والأحجام الافتراضية لجميع عناصر الفاتورة', 'info');
                              }}
                              className="w-full sm:w-auto text-xs font-black bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 px-4 py-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                            >
                              <RotateCcw size={14} />
                              <span>إعادة ضبط كل الأماكن</span>
                            </button>
                          </div>

                          {/* قسم فترة الضمان والشروط والتنبيهات */}
                          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
                            
                            {/* فترة الضمان */}
                            <div className="space-y-2">
                              <div className="flex items-center justify-between">
                                <label className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                                  <ShieldCheck size={16} className="text-emerald-600" />
                                  <span>فترة وشروط الضمان:</span>
                                </label>
                                <label className="relative inline-flex items-center cursor-pointer">
                                  <input 
                                    type="checkbox" 
                                    checked={tempReceiptSettings.showWarranty !== false} 
                                    onChange={e => setTempReceiptSettings(prev => ({ ...prev, showWarranty: e.target.checked }))} 
                                    className="sr-only peer" 
                                  />
                                  <div className="w-9 h-4.5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:bg-emerald-600"></div>
                                </label>
                              </div>
                              <input
                                type="text"
                                value={tempReceiptSettings.warrantyPeriodText || ''}
                                onChange={e => setTempReceiptSettings(prev => ({ ...prev, warrantyPeriodText: e.target.value }))}
                                placeholder="مثال: ضمان صيانة لمدة 30 يوماً ضد عيوب الصيانة والقطع المستبدلة"
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-bold outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                              />
                              <div className="grid grid-cols-3 gap-1.5 pt-1">
                                {[
                                  { id: 'colored_box', label: 'مربع ملون' },
                                  { id: 'bw_box', label: 'مربع بدون لون' },
                                  { id: 'plain_text', label: 'كتابة فقط بدون مربع' }
                                ].map(opt => {
                                  const isSelected = (tempReceiptSettings.warrantyStyle || 'colored_box') === opt.id;
                                  return (
                                    <button
                                      key={opt.id}
                                      type="button"
                                      onClick={() => setTempReceiptSettings(prev => ({ ...prev, warrantyStyle: opt.id as any }))}
                                      className={`py-1.5 px-2 rounded-lg border text-[10px] transition-all cursor-pointer ${
                                        isSelected
                                          ? 'border-emerald-600 bg-emerald-50 text-emerald-900 font-black'
                                          : 'border-slate-200 bg-slate-50 text-slate-600 font-bold'
                                      }`}
                                    >
                                      {opt.label}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            {/* الشروط والتنبيهات */}
                            <div className="space-y-2 pt-2 border-t border-slate-100">
                              <div className="flex items-center justify-between">
                                <label className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                                  <AlertTriangle size={16} className="text-rose-600" />
                                  <span>تنبيهات وسياسة المركز (نص التحذير):</span>
                                </label>
                                <label className="relative inline-flex items-center cursor-pointer">
                                  <input 
                                    type="checkbox" 
                                    checked={tempReceiptSettings.showTerms !== false} 
                                    onChange={e => setTempReceiptSettings(prev => ({ ...prev, showTerms: e.target.checked }))} 
                                    className="sr-only peer" 
                                  />
                                  <div className="w-9 h-4.5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:bg-rose-600"></div>
                                </label>
                              </div>
                              <textarea
                                value={tempReceiptSettings.termsText || ''}
                                onChange={e => setTempReceiptSettings(prev => ({ ...prev, termsText: e.target.value }))}
                                placeholder="مثال: المركز غير مسؤول عن الجهاز بعد مرور 4 أيام من تاريخ الإشعار بالجاهزية"
                                rows={2}
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-bold outline-none focus:ring-2 focus:ring-rose-500 focus:bg-white transition-all resize-none"
                              />
                              <div className="grid grid-cols-3 gap-1.5 pt-1">
                                {[
                                  { id: 'colored_box', label: 'مربع ملون' },
                                  { id: 'bw_box', label: 'مربع بدون لون' },
                                  { id: 'plain_text', label: 'كتابة فقط بدون مربع' }
                                ].map(opt => {
                                  const isSelected = (tempReceiptSettings.termsStyle || 'colored_box') === opt.id;
                                  return (
                                    <button
                                      key={opt.id}
                                      type="button"
                                      onClick={() => setTempReceiptSettings(prev => ({ ...prev, termsStyle: opt.id as any }))}
                                      className={`py-1.5 px-2 rounded-lg border text-[10px] transition-all cursor-pointer ${
                                        isSelected
                                          ? 'border-rose-600 bg-rose-50 text-rose-900 font-black'
                                          : 'border-slate-200 bg-slate-50 text-slate-600 font-bold'
                                      }`}
                                    >
                                      {opt.label}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            {/* رسالة الشكر الختامية */}
                            <div className="space-y-2 pt-2 border-t border-slate-100">
                              <div className="flex items-center justify-between">
                                <label className="text-xs font-black text-slate-800">رسالة ختامية وشكر أسفل الفاتورة:</label>
                                <label className="relative inline-flex items-center cursor-pointer">
                                  <input 
                                    type="checkbox" 
                                    checked={tempReceiptSettings.showFooterMessage !== false} 
                                    onChange={e => setTempReceiptSettings(prev => ({ ...prev, showFooterMessage: e.target.checked }))} 
                                    className="sr-only peer" 
                                  />
                                  <div className="w-9 h-4.5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:bg-indigo-600"></div>
                                </label>
                              </div>
                              <input
                                type="text"
                                value={tempReceiptSettings.footerMessage || ''}
                                onChange={e => setTempReceiptSettings(prev => ({ ...prev, footerMessage: e.target.value }))}
                                placeholder="مثال: شكراً لثقتكم بنا ونسعد بخدمتكم دائماً"
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
                              />
                            </div>
                          </div>

                          {/* بيانات الاتصال وخيارات العرض */}
                          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
                            <h4 className="text-xs font-black text-slate-800">بيانات المركز وعناصر العرض:</h4>
                            
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="text-[10px] font-bold text-slate-400 block mb-1">هاتف المركز (المطبوع بالفاتورة):</label>
                                <input
                                  type="text"
                                  value={tempReceiptSettings.centerPhone || ''}
                                  onChange={e => setTempReceiptSettings(prev => ({ ...prev, centerPhone: e.target.value }))}
                                  placeholder="09XXXXXXXX"
                                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:ring-2 focus:ring-teal-500"
                                  dir="ltr"
                                />
                              </div>

                              <div>
                                <label className="text-[10px] font-bold text-slate-400 block mb-1">عنوان / فرع المركز (المطبوع):</label>
                                <input
                                  type="text"
                                  value={tempReceiptSettings.centerAddress || ''}
                                  onChange={e => setTempReceiptSettings(prev => ({ ...prev, centerAddress: e.target.value }))}
                                  placeholder="مثال: طرابلس - شارع الجمهورية"
                                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:ring-2 focus:ring-teal-500"
                                />
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-xs font-bold text-slate-700">
                              <label className="flex items-center gap-2 cursor-pointer bg-slate-50 p-2 rounded-xl border border-slate-100">
                                <input 
                                  type="checkbox" 
                                  checked={tempReceiptSettings.showLogo !== false} 
                                  onChange={e => setTempReceiptSettings(prev => ({ ...prev, showLogo: e.target.checked }))}
                                  className="rounded text-indigo-600 focus:ring-indigo-500"
                                />
                                <span>إظهار الشعار</span>
                              </label>

                              <label className="flex items-center gap-2 cursor-pointer bg-slate-50 p-2 rounded-xl border border-slate-100">
                                <input 
                                  type="checkbox" 
                                  checked={tempReceiptSettings.showReceivedBy !== false} 
                                  onChange={e => setTempReceiptSettings(prev => ({ ...prev, showReceivedBy: e.target.checked }))}
                                  className="rounded text-indigo-600 focus:ring-indigo-500"
                                />
                                <span>إظهار المستلم</span>
                              </label>

                              <label className="flex items-center gap-2 cursor-pointer bg-slate-50 p-2 rounded-xl border border-slate-100">
                                <input 
                                  type="checkbox" 
                                  checked={tempReceiptSettings.showIssueDescription !== false} 
                                  onChange={e => setTempReceiptSettings(prev => ({ ...prev, showIssueDescription: e.target.checked }))}
                                  className="rounded text-indigo-600 focus:ring-indigo-500"
                                />
                                <span>إظهار وصف العطل</span>
                              </label>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
                              <div className="space-y-1">
                                <span className="text-[10px] font-black text-slate-600 block">إطار اسم الزبون:</span>
                                <div className="grid grid-cols-2 gap-1.5">
                                  {[
                                    { id: 'box', label: 'بمربع إطار' },
                                    { id: 'plain_text', label: 'كتابة فقط' }
                                  ].map(opt => {
                                    const isSelected = (tempReceiptSettings.customerInfoStyle || 'box') === opt.id;
                                    return (
                                      <button
                                        key={opt.id}
                                        type="button"
                                        onClick={() => setTempReceiptSettings(prev => ({ ...prev, customerInfoStyle: opt.id as any }))}
                                        className={`py-1.5 px-2 rounded-lg border text-[10px] transition-all cursor-pointer ${
                                          isSelected
                                            ? 'border-indigo-600 bg-indigo-50 text-indigo-900 font-black'
                                            : 'border-slate-200 bg-slate-50 text-slate-600 font-bold'
                                        }`}
                                      >
                                        {opt.label}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              <div className="space-y-1">
                                <span className="text-[10px] font-black text-slate-600 block">إطار وصف العطل:</span>
                                <div className="grid grid-cols-2 gap-1.5">
                                  {[
                                    { id: 'box', label: 'بمربع إطار' },
                                    { id: 'plain_text', label: 'كتابة فقط' }
                                  ].map(opt => {
                                    const isSelected = (tempReceiptSettings.issueDescStyle || 'box') === opt.id;
                                    return (
                                      <button
                                        key={opt.id}
                                        type="button"
                                        onClick={() => setTempReceiptSettings(prev => ({ ...prev, issueDescStyle: opt.id as any }))}
                                        className={`py-1.5 px-2 rounded-lg border text-[10px] transition-all cursor-pointer ${
                                          isSelected
                                            ? 'border-indigo-600 bg-indigo-50 text-indigo-900 font-black'
                                            : 'border-slate-200 bg-slate-50 text-slate-600 font-bold'
                                        }`}
                                      >
                                        {opt.label}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* العمود الأيسر: المعاينة الحية التفاعلية */}
                        <div className="relative w-full lg:w-[430px] flex flex-col items-center shrink-0 space-y-2.5">
                          {renderFloatingReceiptControlPad(tempReceiptSettings)}

                          {/* محاكاة الفاتورة الحرارية المباشرة */}
                          <div 
                            onClick={() => setSelectedReceiptItemId(null)}
                            className="w-full flex justify-center overflow-y-auto max-h-[65vh] p-2 bg-slate-200/60 rounded-2xl border border-slate-300 shadow-inner"
                          >
                            <div 
                              id="preview-receipt-element" 
                              className={`bg-white ${
                                tempReceiptSettings.paperWidth === '58mm' ? 'w-[58mm]' : tempReceiptSettings.paperWidth === '80mm' ? 'w-[80mm]' : 'w-[75mm]'
                              } ${tempReceiptSettings.minimalistMode ? 'px-3 py-2.5 border border-slate-200' : 'p-4 sm:p-5 shadow-xl border border-slate-200'} rounded-sm text-slate-900 flex flex-col transition-all select-none overflow-visible`}
                              dir="rtl"
                            >
                              {activeSectionsOrder.map((secId) =>
                                renderInvoiceSection(secId, previewSampleData, tempReceiptSettings, true)
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* أسفل النافذة: أزرار الحفظ والإلغاء */}
                      <div className="p-4 sm:p-5 bg-white border-t flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
                        <p className="text-xs text-slate-500 font-bold hidden sm:block">
                          عند حفظ التنسيق سيتم اعتماده وتطبيقه على كافة الفواتير المطبوعة والمشارَكة تلقائياً.
                        </p>
                        <div className="flex items-center gap-3 w-full sm:w-auto">
                          <Button 
                            variant="ghost" 
                            onClick={() => setShowPrinterSettingsModal(false)} 
                            className="flex-1 sm:flex-none px-6 font-bold"
                          >
                            إلغاء
                          </Button>
                          <Button 
                            onClick={() => {
                              setSettings(prev => ({
                                ...prev,
                                receiptSettings: tempReceiptSettings
                              }));
                              setLastLocalChangeTs(Date.now());
                              setLastSettingsChangeTs(Date.now());
                              showToast('تم حفظ واعتماد إعدادات وترتيب الفاتورة بنجاح على جميع الفواتير', 'success');
                              setShowPrinterSettingsModal(false);
                            }} 
                            className="flex-1 sm:flex-none bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-3 rounded-xl font-black text-sm shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-2"
                          >
                            <Save size={18} />
                            <span>حفظ واعتماد التنسيق على جميع الفواتير</span>
                          </Button>
                        </div>
                      </div>

                    </div>
                  </div>
                );
              })()}

              {/* نافذة طباعة ومشاركة الفاتورة */}
              {showPrintModal && selectedPrintDevice && (() => {
                const activeReceiptSettings = settings.receiptSettings || DEFAULT_RECEIPT_SETTINGS;
                const paperWidthClass = activeReceiptSettings.paperWidth === '58mm' ? 'w-[58mm]' : activeReceiptSettings.paperWidth === '80mm' ? 'w-[80mm]' : 'w-[75mm]';
                const orderedPrintSections = normalizeReceiptSectionsOrder(activeReceiptSettings.sectionsOrder);

                const isMultiPrint = Array.isArray(selectedPrintDevicesGroup) && selectedPrintDevicesGroup.length > 1;
                const totalPrintAmount = isMultiPrint
                  ? selectedPrintDevicesGroup!.reduce((sum, d) => sum + (Number(d.price) || 0), 0).toFixed(0)
                  : selectedPrintDevice.price.toFixed(0);
                const combinedTicketId = isMultiPrint
                  ? selectedPrintDevicesGroup!.map(d => d.id).join(' + #')
                  : String(selectedPrintDevice.id);

                const printDeviceData = {
                  ticketId: combinedTicketId,
                  date: formatDisplayDate(selectedPrintDevice.receivedDate),
                  customerName: selectedPrintDevice.customerName,
                  customerPhone: selectedPrintDevice.phoneNumber,
                  deviceModel: isMultiPrint
                    ? selectedPrintDevicesGroup!.map(d => d.deviceModel).join(' + ')
                    : selectedPrintDevice.deviceModel,
                  shopName: selectedPrintDevice.shopName,
                  receivedBy: selectedPrintDevice.receivedBy,
                  costPrice: totalPrintAmount,
                  issueDesc: selectedPrintDevice.issueDescription,
                  totalAmount: totalPrintAmount,
                  currency: currencySymbol,
                  deviceTrackingUrl: generateTrackingUrl(String(selectedPrintDevice.id)),
                  generalPortalUrl: generateTrackingUrl(),
                  multiDevices: isMultiPrint ? selectedPrintDevicesGroup! : undefined
                };

                return (
                  <div className="fixed inset-0 bg-black/80 z-[150] flex items-center justify-center p-4 backdrop-blur-md no-print">
                    <div className="bg-white rounded-3xl w-full max-lg shadow-2xl animate-scale-in overflow-hidden flex flex-col h-fit max-h-[90vh]">
                      <div className="p-3.5 sm:p-4 border-b flex justify-between items-center gap-2 bg-gray-50" dir="rtl">
                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            type="button"
                            onClick={handleToggleDeviceTrackingQr}
                            className={`py-2 px-3.5 rounded-xl border-2 font-black text-xs sm:text-sm transition-all flex items-center gap-2 cursor-pointer shadow-2xs active:scale-95 ${
                              isDeviceTrackingQrActive
                                ? 'bg-teal-600 border-teal-700 text-white shadow-md shadow-teal-600/20'
                                : 'bg-white border-slate-300 text-slate-700 hover:border-teal-400 hover:bg-teal-50/40'
                            }`}
                            title="عرض QR تتبع الجهاز الخاص بالزبون في الفاتورة بدل QR صفحة التتبع العامة"
                          >
                            <div className={`w-4.5 h-4.5 rounded flex items-center justify-center border-2 transition-all shrink-0 ${
                              isDeviceTrackingQrActive
                                ? 'bg-white border-white text-teal-700'
                                : 'border-slate-400 bg-slate-50 text-transparent'
                            }`}>
                              <Check size={12} strokeWidth={4} />
                            </div>
                            <QrCode size={16} className={`shrink-0 ${isDeviceTrackingQrActive ? 'text-teal-100' : 'text-teal-600'}`} />
                            <span>تتبع</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setShowPrintModal(false);
                              setTrackingTicketId(String(selectedPrintDevice.id));
                              setIsCustomerView(true);
                            }}
                            className="py-2 px-3.5 rounded-xl border-2 border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-black text-xs sm:text-sm flex items-center gap-1.5 shrink-0 transition-all cursor-pointer active:scale-95"
                            title="الذهاب إلى صفحة التتبع"
                          >
                            <Globe size={16} />
                            <span>معاينة التتبع</span>
                          </button>
                        </div>

                        <button onClick={() => setShowPrintModal(false)} className="p-2 hover:bg-gray-200 rounded-full transition-colors shrink-0"><X size={20}/></button>
                      </div>

                      <div className="flex-1 overflow-y-auto p-6 bg-slate-200/50 flex flex-col items-center gap-6">
                        <div id="receipt-to-print" className={`bg-white ${paperWidthClass} ${activeReceiptSettings.minimalistMode ? 'px-3 py-2.5' : 'p-5 shadow-2xl'} rounded-sm text-slate-900 flex flex-col`} dir="rtl">
                          {orderedPrintSections.map(secId => renderInvoiceSection(secId, printDeviceData, activeReceiptSettings))}
                        </div>
                      </div>
                      <div className="p-6 border-t bg-white flex gap-2.5 flex-wrap">
                        <button onClick={handleCopyAndWhatsApp} disabled={isCopyingImage} className="flex-1 min-w-[125px] py-4 font-black bg-green-600 text-white text-base sm:text-lg rounded-2xl shadow-xl hover:bg-green-700 flex items-center justify-center gap-2.5 disabled:opacity-50 active:scale-95 transition-all cursor-pointer" > {isCopyingImage ? <Loader2 size={22} className="animate-spin"/> : <><MessageCircle size={22}/> واتساب</>} </button>
                        <button onClick={handlePrintReceipt} className="flex-1 min-w-[125px] py-4 font-black bg-slate-900 text-white text-base sm:text-lg rounded-2xl shadow-xl hover:bg-slate-800 flex items-center justify-center gap-2.5 active:scale-95 transition-all cursor-pointer" > <Printer size={22}/> طباعة </button>
                        <button onClick={() => shareReceiptToPrinterApp(false)} disabled={isSharingReceiptImg} className="w-full sm:w-auto px-4 py-3.5 font-black bg-teal-50 hover:bg-teal-100 text-teal-800 border-2 border-teal-200 text-xs sm:text-sm rounded-2xl flex items-center justify-center gap-2 disabled:opacity-50 active:scale-95 transition-all cursor-pointer" title="إرسال الفاتورة لتطبيق الطابعة على الهاتف أو حفظها كصورة"> {isSharingReceiptImg ? <Loader2 size={18} className="animate-spin"/> : <><Share2 size={18}/> تطبيق الطابعة</>} </button>
                        <Button variant="ghost" onClick={() => setShowPrintModal(false)} className="px-6 font-bold rounded-2xl w-full">إلغاء</Button>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </>
          );
        })()}

        {showWarrantyRejectConfirm.show && showWarrantyRejectConfirm.device && (
          <div className="fixed inset-0 bg-black/80 z-[250] flex items-center justify-center p-4 backdrop-blur-md overflow-y-auto">
            <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl animate-scale-in text-center border-t-8 border-red-600 my-auto" dir="rtl">
              <div className="w-16 h-16 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto mb-3 shadow-sm"> <ShieldAlert size={36}/> </div>
              <h3 className="font-black text-xl text-slate-800 mb-3">رفض جهاز الضمان؟</h3>
              <div className="bg-red-50 p-3.5 rounded-2xl mb-4 border border-red-100">
                {showWarrantyRejectConfirm.device.paymentMethod === PaymentMethod.DEBT ? (
                  <p className="text-red-700 font-black text-xs leading-relaxed">
                    هل أنت متأكد من رفض جهاز الضمان؟ <br/>
                    {(Number(showWarrantyRejectConfirm.device.debtPaidAmount) || 0) > 0 ? (
                      <>
                        سيتم إسقاط الدين المتبقي <span className="text-lg">({(typeof showWarrantyRejectConfirm.device.debtRemainingAmount === 'number' ? showWarrantyRejectConfirm.device.debtRemainingAmount : Math.max(0, (Number(showWarrantyRejectConfirm.device.price) || 0) - (Number(showWarrantyRejectConfirm.device.debtPaidAmount) || 0))).toFixed(0)} {currencySymbol})</span> واسترداد المبلغ المدفوع سابقاً <span className="text-lg">({(Number(showWarrantyRejectConfirm.device.debtPaidAmount) || 0).toFixed(0)} {currencySymbol})</span> من الخزينة.
                      </>
                    ) : (
                      <>
                        سيتم إسقاط الدين بالكامل <span className="text-lg">({(typeof showWarrantyRejectConfirm.device.debtRemainingAmount === 'number' ? showWarrantyRejectConfirm.device.debtRemainingAmount : (Number(showWarrantyRejectConfirm.device.price) || 0)).toFixed(0)} {currencySymbol})</span> ولن يتم خصم أي مبلغ من الكاش.
                      </>
                    )}
                  </p>
                ) : (
                  <p className="text-red-700 font-black text-xs leading-relaxed">
                    هل أنت متأكد من رفض جهاز الضمان؟ <br/> سيتم إرجاع مبلغ <span className="text-lg">{showWarrantyRejectConfirm.device.price}</span> {currencySymbol} للزبون وخصمه من الخزينة.
                  </p>
                )}
              </div>

              <div className="space-y-3 text-right mb-5">
                {user?.role !== UserRole.ADMIN && (
                  <>
                    <div>
                      <label className="text-xs font-black text-slate-700 block mb-1.5">الموظف المسؤول (أو المدير) *</label>
                      <div className="flex flex-wrap gap-2">
                        {employees.map(emp => (
                          <button
                            key={emp.id}
                            type="button"
                            onClick={() => setReturnAuthEmpId(emp.id)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-black border-2 transition-all ${
                              returnAuthEmpId === emp.id
                                ? 'bg-red-600 border-red-600 text-white shadow-xs'
                                : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-red-200'
                            }`}
                          >
                            {emp.name}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-black text-slate-700 block mb-1">الرمز السري لتأكيد الرفض *</label>
                      <input
                        type="password"
                        placeholder="أدخل الرمز السري..."
                        value={returnAuthPin}
                        onChange={e => setReturnAuthPin(e.target.value)}
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-mono bg-slate-50 outline-none focus:ring-2 focus:ring-red-500 text-center"
                      />
                    </div>
                  </>
                )}
                <div>
                  <label className="text-xs font-black text-slate-700 block mb-1">سبب رفض جهاز الضمان وإرجاع المبلغ *</label>
                  <input
                    type="text"
                    placeholder="اكتب سبب الرفض بوضوح..."
                    value={returnAuthReason}
                    onChange={e => setReturnAuthReason(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-bold bg-slate-50 outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
              </div>

              <div className="flex gap-3">
                <Button onClick={() => {
                  const d = showWarrantyRejectConfirm.device!;
                  let actorName = 'المدير العام';
                  let selectedEmpObj: Employee | undefined = undefined;
                  if (user?.role !== UserRole.ADMIN) {
                    selectedEmpObj = employees.find(e => e.id === returnAuthEmpId);
                    if (!selectedEmpObj) {
                      showToast('يرجى اختيار الموظف المسؤول', 'error');
                      return;
                    }
                    if ((selectedEmpObj.password || '').trim() !== returnAuthPin.trim()) {
                      showToast('الرمز السري غير صحيح', 'error');
                      return;
                    }
                    actorName = selectedEmpObj.name;
                  }
                  if (!returnAuthReason.trim()) {
                    showToast('يرجى كتابة سبب رفض الضمان وإرجاع المبلغ', 'error');
                    return;
                  }
                  const isDebt = d.paymentMethod === PaymentMethod.DEBT;
                  const totalDevicePrice = Number(d.price) || 0;
                  const paidSoFar = isDebt ? (Number(d.debtPaidAmount) || 0) : totalDevicePrice;
                  const remainingBeforeReturn = isDebt
                    ? (typeof d.debtRemainingAmount === 'number'
                        ? d.debtRemainingAmount
                        : Math.max(0, totalDevicePrice - paidSoFar))
                    : 0;
                  const actualRefundedAmount = isDebt ? paidSoFar : totalDevicePrice;
                  const droppedDebt = isDebt ? remainingBeforeReturn : 0;
                  const cleanedDebtPayments = isDebt && Array.isArray(d.debtPayments)
                    ? d.debtPayments.map(p => ({ ...p, isRefunded: true }))
                    : d.debtPayments;

                  setDevices(prev => prev.map(de => de.id === d.id ? {
                    ...de,
                    status: DeviceStatus.REJECTED,
                    updatedDate: Date.now(),
                    updatedAt: Date.now(),
                    isWarrantyReturn: false,
                    refundedBy: actorName,
                    refundedDate: Date.now(),
                    refundReason: returnAuthReason.trim(),
                    refundedAmount: actualRefundedAmount,
                    droppedDebtAmount: droppedDebt,
                    ...(isDebt ? {
                      debtRemainingAmount: 0,
                      debtPaidAmount: 0,
                      isDebtCancelled: true,
                      debtPayments: cleanedDebtPayments
                    } : {})
                  } : de));
                  setLastLocalChangeTs(Date.now());
                  setShowWarrantyRejectConfirm({show: false, device: null});
                  setReturnAuthEmpId('');
                  setReturnAuthPin('');
                  setReturnAuthReason('');
                  if (isDebt) {
                    if (actualRefundedAmount > 0 && droppedDebt > 0) {
                      showToast(`تم إسقاط الدين المتبقي (${droppedDebt.toFixed(0)} ${currencySymbol}) واسترداد المدفوع سابقاً (${actualRefundedAmount.toFixed(0)} ${currencySymbol}) من الخزينة`);
                    } else if (actualRefundedAmount > 0 && droppedDebt <= 0) {
                      showToast(`تم استرداد كامل المبلغ المدفوع (${actualRefundedAmount.toFixed(0)} ${currencySymbol}) من الخزينة`);
                    } else {
                      showToast(`تم إسقاط الدين بالكامل (${droppedDebt.toFixed(0)} ${currencySymbol}) دون التأثير على الكاش`);
                    }
                  } else {
                    showToast(`تم رفض الجهاز وتوثيق إرجاع المبلغ بواسطة (${actorName})`);
                  }
                }} className="flex-1 py-4 font-black bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-600/20">تأكيد الرفض</Button>
                <Button onClick={() => { setShowWarrantyRejectConfirm({show: false, device: null}); setReturnAuthEmpId(''); setReturnAuthPin(''); setReturnAuthReason(''); }} variant="ghost" className="flex-1 font-bold">إلغاء</Button>
              </div>
            </div>
          </div>
        )}
        {showPrinterAppModal && (() => {
          const currentTicketStr = getCurrentPrintTicketId(printerAppModalPreviewMode);
          const fallbackUrl = encodeURIComponent(window.location.href);
          const printerAppsList = [
            {
              id: 'mlabel',
              name: 'برنامج MLabel',
              subtitle: 'طابعات Milestone / MHT الحرارية والملصقات',
              pkg: 'com.mht.mlabel',
              primary: true
            },
            {
              id: 'myxprint',
              name: 'برنامج MYXPrint',
              subtitle: 'طابعات Milestone الحرارية',
              pkg: 'com.mht.myxprint',
              primary: false
            },
            {
              id: 'rawbt',
              name: 'برنامج RawBT',
              subtitle: 'خدمة الطباعة الحرارية المباشرة',
              pkg: 'ru.a402d.rawbtprinter',
              primary: false
            },
            {
              id: 'walkprint',
              name: 'برنامج WalkPrint',
              subtitle: 'طابعات الجيب الحرارية',
              pkg: 'com.yhk.rabbit.print.walkprint',
              primary: false
            },
            {
              id: 'funprint',
              name: 'برنامج FunPrint',
              subtitle: 'طابعات الملصقات والفواتير',
              pkg: 'com.ding.funprint',
              primary: false
            },
            {
              id: 'printmaster',
              name: 'برنامج Print Master',
              subtitle: 'طابعات الباركود والملصقات',
              pkg: 'com.project.aimotech.printmaster',
              primary: false
            }
          ];

          return (
            <div className="fixed inset-0 bg-black/80 z-[230] flex items-center justify-center p-4 backdrop-blur-md animate-in fade-in no-print" dir="rtl">
              <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl animate-scale-in overflow-hidden flex flex-col max-h-[92vh]">
                <div className="bg-slate-900 p-5 text-white flex justify-between items-center shrink-0">
                  <div className="flex items-center gap-2.5">
                    <Smartphone className="text-teal-400" size={22} />
                    <div>
                      <h3 className="font-black text-base sm:text-lg">تطبيق الطابعة الحرارية</h3>
                      <p className="text-[10px] text-slate-400 font-bold">فتح برنامج MLabel أو طباعة الفاتورة والملصق</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPrinterAppModal(false)}
                    className="p-1.5 hover:bg-white/10 rounded-full transition-colors cursor-pointer"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="p-5 overflow-y-auto custom-scrollbar space-y-4 text-right">
                  {/* إشعار نسخ رقم التذكرة تلقائياً */}
                  <div className="bg-teal-50 border-2 border-teal-200 p-3.5 rounded-2xl flex items-center justify-between gap-2 shadow-2xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ClipboardCheck className="text-teal-600 shrink-0" size={24} />
                      <div className="min-w-0">
                        <p className="font-black text-xs sm:text-sm text-teal-950">
                          تم نسخ رقم التذكرة تلقائياً: <span className="font-mono text-teal-700" dir="ltr">#{currentTicketStr}</span>
                        </p>
                        <p className="text-[10px] font-bold text-teal-700">
                          جاهز للصق مباشرة داخل برنامج الطابعة (مثل MLabel)
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        copyTextToClipboardSafely(currentTicketStr);
                        showToast(`تم نسخ رقم التذكرة (#${currentTicketStr}) مرة أخرى`, 'success');
                      }}
                      className="px-2.5 py-1.5 bg-teal-600 hover:bg-teal-700 text-white text-[10px] font-black rounded-xl shrink-0 cursor-pointer active:scale-95 transition-all"
                    >
                      نسخ الكود
                    </button>
                  </div>

                  {/* الزر الرئيسي لفتح برنامج MLabel مباشرة */}
                  <div className="space-y-2">
                    <label className="text-xs font-black text-slate-800 block">
                      1. فتح برنامج الطابعة المثبت على هاتفك مباشرة:
                    </label>
                    {printerAppsList.filter(a => a.primary).map(app => (
                      <a
                        key={app.id}
                        href={`intent:#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;launchFlags=0x10000000;package=${app.pkg};S.browser_fallback_url=${fallbackUrl};end`}
                        onClick={() => {
                          copyTextToClipboardSafely(currentTicketStr);
                          downloadReceiptImageDirectly(printerAppModalPreviewMode);
                          showToast(`تم نسخ التذكرة (#${currentTicketStr}) وحفظ صورة الفاتورة وجاري فتح ${app.name}`, 'success');
                        }}
                        className="w-full py-3.5 px-4 bg-teal-600 hover:bg-teal-700 text-white rounded-2xl font-black text-sm flex items-center justify-between shadow-lg shadow-teal-600/20 transition-all active:scale-98 cursor-pointer no-underline"
                      >
                        <div className="flex items-center gap-2.5">
                          <Printer size={20} className="shrink-0" />
                          <div className="text-right">
                            <span className="block text-sm font-black">فتح {app.name} الآن</span>
                            <span className="block text-[10px] text-teal-100 font-bold">{app.subtitle} (مع حفظ الفاتورة ونسخ الكود)</span>
                          </div>
                        </div>
                        <ArrowLeft size={18} className="shrink-0" />
                      </a>
                    ))}

                    {/* باقي تطبيقات الطابعات الحرارية الشهيرة */}
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      {printerAppsList.filter(a => !a.primary).map(app => (
                        <a
                          key={app.id}
                          href={`intent:#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;launchFlags=0x10000000;package=${app.pkg};S.browser_fallback_url=${fallbackUrl};end`}
                          onClick={() => {
                            copyTextToClipboardSafely(currentTicketStr);
                            downloadReceiptImageDirectly(printerAppModalPreviewMode);
                            showToast(`تم نسخ التذكرة (#${currentTicketStr}) وحفظ الفاتورة وجاري فتح ${app.name}`, 'info');
                          }}
                          className="py-2.5 px-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 rounded-xl font-black text-xs flex items-center justify-between transition-all active:scale-95 cursor-pointer no-underline"
                        >
                          <div className="truncate">
                            <span className="block font-black text-[11px] text-slate-900 truncate">{app.name}</span>
                            <span className="block text-[9px] text-slate-500 font-bold truncate">{app.subtitle}</span>
                          </div>
                          <ArrowLeft size={14} className="text-slate-400 shrink-0" />
                        </a>
                      ))}
                    </div>
                  </div>

                  {/* خيارات حفظ أو مشاركة صورة الفاتورة الواضحة */}
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <label className="text-xs font-black text-slate-800 block">
                      2. حفظ أو إرسال صورة الفاتورة الكاملة (بخط عربي واضح 100%):
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={isSharingReceiptImg}
                        onClick={async () => {
                          copyTextToClipboardSafely(currentTicketStr);
                          const ok = await downloadReceiptImageDirectly(printerAppModalPreviewMode);
                          if (ok) {
                            showToast(`تم تنزيل صورة الفاتورة الواضحة ونسخ التذكرة (#${currentTicketStr}) — يمكنك فتحها من الاستوديو داخل MLabel`, 'success');
                          }
                        }}
                        className="py-3 px-3.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-black text-xs flex items-center justify-center gap-2 shadow-sm transition-all active:scale-95 cursor-pointer disabled:opacity-50"
                      >
                        {isSharingReceiptImg ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                        <span>تنزيل صورة الفاتورة (PNG)</span>
                      </button>

                      <button
                        type="button"
                        disabled={isSharingReceiptImg}
                        onClick={handleNativeSystemShareFromModal}
                        className="py-3 px-3.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200 rounded-xl font-black text-xs flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer disabled:opacity-50"
                      >
                        <Share2 size={16} />
                        <span>مشاركة عبر النظام (Share)</span>
                      </button>
                    </div>
                    <p className="text-[10px] font-bold text-slate-500 leading-relaxed">
                      💡 ملاحظة لبرنامج <span className="font-black text-slate-800">MLabel</span>: رقم التذكرة منسوخ وجاهز للصق مباشرة كملصق، وإذا أردت طباعة الفاتورة كاملة اختر <span className="font-black text-slate-800">«صورة / Picture»</span> من داخل برنامج MLabel واختر صورة الفاتورة التي تم تنزيلها.
                    </p>
                  </div>
                </div>

                <div className="p-4 bg-slate-50 border-t flex">
                  <Button
                    variant="ghost"
                    onClick={() => setShowPrinterAppModal(false)}
                    className="w-full font-bold py-3 rounded-xl"
                  >
                    إغلاق
                  </Button>
                </div>
              </div>
            </div>
          );
        })()}

        {showPrinterInstructions && (
          <div className="fixed inset-0 bg-black/80 z-[200] flex items-center justify-center p-4 backdrop-blur-md animate-in fade-in">
             <div className="bg-white rounded-3xl w-full max-md shadow-2xl animate-scale-in overflow-hidden relative">
                <div className="bg-slate-900 p-6 text-white flex justify-between items-center">
                  <div className="flex items-center gap-3"> <Printer className="text-teal-400" size={24}/> <h3 className="font-black text-xl">تعليمات الطباعة الحرارية</h3> </div>
                  <button onClick={() => setShowPrinterInstructions(false)} className="p-1.5 hover:bg-white/10 rounded-full transition-colors"><X/></button>
                </div>
                <div className="p-8 space-y-6 text-right" dir="rtl">
                   <div className="bg-teal-50 border-2 border-teal-100 p-4 rounded-2xl flex items-center justify-between shadow-sm animate-pulse"> <div className="flex items-center gap-3"> <ClipboardCheck className="text-teal-600" size={28}/> <p className="font-black text-teal-900">لقد تم بالفعل نسخ رقم التذكرة الخاص بالجهاز</p> </div> </div>
                   <div className="space-y-5">
                      <div className="flex items-start gap-4"> <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-black text-slate-600 shrink-0">1</div> <p className="font-bold text-slate-700 pt-1">يجب شراء طابعة حرارية بلوتوث.</p> </div>
                      <div className="flex items-start gap-4"> <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-black text-slate-600 shrink-0">2</div> <p className="font-bold text-slate-700 pt-1">اذهب إلي برنامج الطابعة الخاص بك.</p> </div>
                      <div className="flex items-start gap-4"> <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-black text-slate-600 shrink-0">3</div> <p className="font-bold text-slate-700 pt-1">الصق الكود (رقم التذكرة) في برنامج الطابعة.</p> </div>
                      <div className="flex items-start gap-4"> <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-black text-slate-600 shrink-0">4</div> <p className="font-bold text-slate-700 pt-1">اطبع الكود من برنامج الطابعة.</p> </div>
                      <div className="flex items-start gap-4"> <div className="w-8 h-8 rounded-full bg-teal-600 text-white flex items-center justify-center font-black shrink-0 shadow-lg">5</div> <p className="font-black text-slate-900 pt-1">الورقة المطبوعة تلصق علي الجهاز.</p> </div>
                   </div>
                   <div className="border-t-2 border-dashed border-gray-100 pt-6 mt-6"> 
                     <div className="bg-amber-50 p-4 rounded-2xl border border-amber-100 flex flex-col items-center gap-3 text-center"> 
                       <span className="font-black text-blue-600 underline">تنفيذ 💙 Mobifix</span> 
                       <p className="text-xs font-bold text-gray-700">تواصل مع الوكيل مباشرة</p>
                     </div> 
                   </div>
                </div>
                <div className="p-4 bg-gray-50 flex">
                  <Button
                    onClick={() => {
                      setShowPrinterInstructions(false);
                      executeActualReceiptPrint(false);
                    }}
                    className="flex-1 bg-slate-900 py-4 font-black text-lg"
                  >
                    فهمت، شكراً
                  </Button>
                </div>
             </div>
          </div>
        )}

        {showCardWarningModal && (
          <div className="fixed inset-0 bg-black/80 z-[300] flex items-center justify-center p-4 backdrop-blur-md">
            <div className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl animate-scale-in text-center border-t-8 border-red-600">
              <div className="w-20 h-20 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm">
                <AlertTriangle size={40}/>
              </div>
              <h3 className="font-black text-xl text-red-600 mb-6 leading-relaxed">
                لقد تم الدفع عن طريق البطاقة، لا تسترد كاش اتصل بالإدارة
              </h3>
              <Button onClick={() => setShowCardWarningModal(false)} className="w-full py-4 font-black bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-600/20">
                موافق
              </Button>
            </div>
          </div>
        )}

        {showReturnModal && targetReturnDevice && (
          <div className="fixed inset-0 bg-black/70 z-[220] flex items-center justify-center p-4 backdrop-blur-sm overflow-y-auto">
            <div className="bg-white rounded-3xl w-full max-w-md p-6 sm:p-8 text-center shadow-2xl animate-scale-in my-auto" dir="rtl">
              <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-3"><RotateCcw size={32}/></div>
              <h3 className="text-xl font-black mb-1">إرجاع للصيانة</h3> 
              <p className="text-xs font-bold text-gray-500 mb-4">الجهاز #{targetReturnDevice.id} - {targetReturnDevice.customerName}</p>

              {/* توثيق هوية الموظف والرمز السري والسبب */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-right space-y-3 mb-4">
                {user?.role !== UserRole.ADMIN && (
                  <>
                    <div>
                      <label className="text-xs font-black text-slate-700 block mb-1.5">اختر اسم الموظف المسؤول *</label>
                      <div className="flex flex-wrap gap-1.5">
                        {employees.map(emp => (
                          <button
                            key={emp.id}
                            type="button"
                            onClick={() => setReturnAuthEmpId(emp.id)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-black border-2 transition-all ${
                              returnAuthEmpId === emp.id
                                ? 'bg-teal-600 border-teal-600 text-white shadow-xs'
                                : 'bg-white border-slate-200 text-slate-700 hover:border-teal-200'
                            }`}
                          >
                            {emp.name}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-black text-slate-700 block mb-1">الرمز السري للموظف *</label>
                      <input
                        type="password"
                        placeholder="أدخل الرمز السري لتوثيق العملية..."
                        value={returnAuthPin}
                        onChange={e => setReturnAuthPin(e.target.value)}
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-mono bg-white outline-none focus:ring-2 focus:ring-teal-500 text-center"
                      />
                    </div>
                  </>
                )}
                <div>
                  <label className="text-xs font-black text-slate-700 block mb-1">سبب الإرجاع (إجباري عند إرجاع المبلغ) *</label>
                  <input
                    type="text"
                    placeholder="اكتب سبب إرجاع الجهاز أو استرداد المبلغ..."
                    value={returnAuthReason}
                    onChange={e => setReturnAuthReason(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-bold bg-white outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>
              
              <div className="space-y-3 mb-5 text-right">
                <div className="bg-red-50 p-4 rounded-2xl border border-red-100">
                  <label className="block text-xs font-black text-red-800 mb-1.5">إلغاء التسليم وإرجاع المبلغ (مرفوض)</label>
                  <p className="text-[10px] text-red-600 mb-3 font-bold">
                    {targetReturnDevice.paymentMethod === PaymentMethod.DEBT
                      ? ((Number(targetReturnDevice.debtPaidAmount) || 0) > 0
                          ? `سيتم إسقاط الدين المتبقي (${(typeof targetReturnDevice.debtRemainingAmount === 'number' ? targetReturnDevice.debtRemainingAmount : Math.max(0, (Number(targetReturnDevice.price) || 0) - (Number(targetReturnDevice.debtPaidAmount) || 0))).toFixed(0)} ${currencySymbol}) واسترداد المبلغ المدفوع سابقاً (${(Number(targetReturnDevice.debtPaidAmount) || 0).toFixed(0)} ${currencySymbol}) من الخزينة وتوثيق العملية في سجل رقابة الإدارة.`
                          : `سيتم خصم وإسقاط قيمة الدين بالكامل (${(typeof targetReturnDevice.debtRemainingAmount === 'number' ? targetReturnDevice.debtRemainingAmount : (Number(targetReturnDevice.price) || 0)).toFixed(0)} ${currencySymbol}) من الديون ولن يتم خصم أي مبلغ من الكاش.`)
                      : `سيتم خصم قيمة الجهاز (${targetReturnDevice.price} ${currencySymbol}) من الإيرادات وتوثيق العملية باسم الموظف والسبب في سجل رقابة الإدارة.`}
                  </p>
                  <Button onClick={() => handleReturnRequest('refund')} className="w-full bg-red-600 hover:bg-red-700 font-black py-3 text-white">
                    {targetReturnDevice.paymentMethod === PaymentMethod.DEBT
                      ? ((Number(targetReturnDevice.debtPaidAmount) || 0) > 0
                          ? `إسقاط الدين واسترداد المدفوع (${(Number(targetReturnDevice.debtPaidAmount) || 0).toFixed(0)} ${currencySymbol})`
                          : 'إلغاء الدين ورفض الجهاز (مرفوض)')
                      : 'إرجاع المبلغ وتوثيق العملية (مرفوض)'}
                  </Button>
                </div>
                
                <div className="bg-blue-50 p-4 rounded-2xl border border-blue-100">
                  <p className="text-xs font-black text-blue-800 mb-3 text-center">أو إرجاع الجهاز تحت الضمان (لا يخصم مبلغ)</p>
                  <Button onClick={() => handleReturnRequest('warranty')} className="w-full bg-blue-600 hover:bg-blue-700 font-black py-3 text-white">صيانة / ضمان (تم الاستلام)</Button>
                </div>
              </div>

              <Button variant="ghost" onClick={() => { setShowReturnModal(false); setReturnAuthEmpId(''); setReturnAuthPin(''); setReturnAuthReason(''); }} className="w-full font-bold py-3">إلغاء</Button> 
            </div>
          </div>
        )}

        {showDeliveryModal && targetDeliveryDevice && (
          <div className="fixed inset-0 bg-black/75 z-[220] flex items-center justify-center p-3 sm:p-4 backdrop-blur-sm overflow-y-auto">
            <div className="bg-white rounded-3xl w-full max-w-lg p-6 sm:p-8 text-center shadow-2xl animate-scale-in max-h-[92vh] overflow-y-auto custom-scrollbar my-auto" dir="rtl">
              <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4"><CheckCircle size={32}/></div>
              <h3 className="text-xl font-black mb-2">{targetDeliveryDevice.isWarrantyReturn ? 'تسليم جهاز ضمان' : 'تأكيد السعر النهائي'}</h3> 
              
              {targetDeliveryDevice.isWarrantyReturn ? (
                <div className="space-y-4 mb-8 text-right">
                  <div className="mb-4 text-right">
                    <label className="text-xs font-black text-slate-800 mb-1.5 block">الموظف المسلم *</label>
                    <div className="flex flex-wrap gap-2 justify-end">
                      {activeEmployees.map(emp => (
                        <button
                          key={emp.id}
                          type="button"
                          onClick={() => setDeliveryEmployeeName(emp.name)}
                          className={`px-4 py-2 rounded-xl text-sm font-bold transition-all border-2 ${
                            deliveryEmployeeName === emp.name 
                              ? 'bg-teal-600 border-teal-600 text-white shadow-md' 
                              : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-teal-200'
                          }`}
                        >
                          {emp.name}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="bg-green-50 p-4 rounded-2xl border border-green-100">
                    <label className="block text-xs font-black text-green-800 mb-2">مبلغ إضافي للمركز</label>
                    <Input 
                      type="number" 
                      placeholder="0" 
                      value={warrantyCenterAmount} 
                      onChange={e => setWarrantyCenterAmount(e.target.value)} 
                      className="text-center font-bold bg-white border-green-200 h-12" 
                    />
                  </div>
                  {targetDeliveryDevice.paymentMethod !== PaymentMethod.CARD && (
                    <div className="bg-red-50 p-4 rounded-2xl border border-red-100 space-y-3">
                      <div>
                        <label className="block text-xs font-black text-red-800 mb-2">
                          {targetDeliveryDevice.paymentMethod === PaymentMethod.DEBT
                            ? 'خصم مبلغ من الدين (يخصم من الدين وليس من الكاش)'
                            : 'إرجاع مبلغ للزبون'}
                        </label>
                        <Input 
                          type="number" 
                          placeholder="0" 
                          value={warrantyCustomerAmount} 
                          onChange={e => setWarrantyCustomerAmount(e.target.value)} 
                          className="text-center font-bold bg-white border-red-200 h-12" 
                        />
                      </div>
                      {Number(warrantyCustomerAmount) > 0 && (
                        <div className="space-y-2.5 pt-2 border-t border-red-200/60">
                          {user?.role !== UserRole.ADMIN && (
                            <div>
                              <label className="text-xs font-black text-red-800 block mb-1">الرمز السري للموظف المسلم *</label>
                              <input
                                type="password"
                                placeholder="أدخل الرمز السري لتأكيد إرجاع المبلغ..."
                                value={returnAuthPin}
                                onChange={e => setReturnAuthPin(e.target.value)}
                                className="w-full border border-red-200 rounded-xl px-3.5 py-2.5 text-sm font-mono bg-white outline-none focus:ring-2 focus:ring-red-500 text-center"
                              />
                            </div>
                          )}
                          <div>
                            <label className="text-xs font-black text-red-800 block mb-1">سبب إرجاع / خصم المبلغ للزبون *</label>
                            <input
                              type="text"
                              placeholder="اكتب سبب إرجاع المبلغ..."
                              value={returnAuthReason}
                              onChange={e => setReturnAuthReason(e.target.value)}
                              className="w-full border border-red-200 rounded-xl px-3.5 py-2.5 text-xs font-bold bg-white outline-none focus:ring-2 focus:ring-red-500"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <Input type="number" value={targetDeliveryDevice.price} onChange={e => setTargetDeliveryDevice({...targetDeliveryDevice, price: Number(e.target.value)})} className="text-center text-4xl font-black text-green-700 bg-green-50/50 py-4 h-auto border-none mb-6" />
                  
                  <div className="mb-6 text-right">
                    <label className="text-xs font-black text-slate-800 mb-1.5 block">الموظف المسلم</label>
                    <div className="flex flex-wrap gap-2 justify-end">
                      {activeEmployees.map(emp => (
                        <button
                          key={emp.id}
                          type="button"
                          onClick={() => setDeliveryEmployeeName(emp.name)}
                          className={`px-4 py-2 rounded-xl text-sm font-bold transition-all border-2 ${
                            deliveryEmployeeName === emp.name 
                              ? 'bg-teal-600 border-teal-600 text-white shadow-md' 
                              : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-teal-200'
                          }`}
                        >
                          {emp.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 mb-6">
                    <button 
                      type="button"
                      onClick={() => setTargetDeliveryDevice({...targetDeliveryDevice, paymentMethod: PaymentMethod.CASH})}
                      className={`py-3.5 px-2 rounded-2xl border-2 font-black transition-all flex flex-col items-center gap-1.5 ${targetDeliveryDevice.paymentMethod === PaymentMethod.CASH ? 'bg-green-600 border-green-600 text-white shadow-lg shadow-green-600/20' : 'bg-white border-gray-200 text-gray-500 hover:border-green-200'}`}
                    >
                      <Banknote size={22}/>
                      <span className="text-xs">كاش</span>
                    </button>
                    <button 
                      type="button"
                      onClick={() => setTargetDeliveryDevice({...targetDeliveryDevice, paymentMethod: PaymentMethod.CARD})}
                      className={`py-3.5 px-2 rounded-2xl border-2 font-black transition-all flex flex-col items-center gap-1.5 ${targetDeliveryDevice.paymentMethod === PaymentMethod.CARD ? 'bg-amber-500 border-amber-500 text-white shadow-lg shadow-amber-500/20' : 'bg-white border-gray-200 text-gray-500 hover:border-amber-200'}`}
                    >
                      <CreditCard size={22}/>
                      <span className="text-xs">بطاقة</span>
                    </button>
                    <button 
                      type="button"
                      onClick={() => {
                        setTargetDeliveryDevice({...targetDeliveryDevice, paymentMethod: PaymentMethod.DEBT});
                        if (!deliveryDebtPhone && targetDeliveryDevice.phoneNumber) {
                          setDeliveryDebtPhone(targetDeliveryDevice.phoneNumber);
                        }
                      }}
                      className={`py-3.5 px-2 rounded-2xl border-2 font-black transition-all flex flex-col items-center gap-1.5 ${targetDeliveryDevice.paymentMethod === PaymentMethod.DEBT ? 'bg-rose-600 border-rose-600 text-white shadow-lg shadow-rose-600/20' : 'bg-white border-gray-200 text-gray-500 hover:border-rose-200'}`}
                    >
                      <Receipt size={22}/>
                      <span className="text-xs">دين</span>
                    </button>
                  </div>

                  {targetDeliveryDevice.paymentMethod === PaymentMethod.DEBT && (
                    <div className="text-right mb-6 bg-rose-50/80 p-4 rounded-2xl border-2 border-rose-200 space-y-3">
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="text-xs font-black text-rose-800 flex items-center gap-1.5">
                            <Phone size={14}/> رقم هاتف المدين (إلزامي) *
                          </label>
                          <span className="text-[10px] font-black text-rose-600 bg-rose-100 px-2 py-0.5 rounded-full border border-rose-200">مطلوب</span>
                        </div>
                        <Input 
                          type="tel" 
                          placeholder="أدخل رقم هاتف المدين للتواصل..." 
                          value={deliveryDebtPhone} 
                          onChange={e => setDeliveryDebtPhone(e.target.value)} 
                          className="text-center font-black bg-white border-rose-300 h-12 text-slate-800" 
                          required
                        />
                      </div>

                      <div>
                        <label className="text-xs font-black text-slate-700 mb-1.5 block flex items-center gap-1.5">
                          <Store size={14} className="text-blue-600"/> اسم المحل (إذا كان الزبون محل - اختياري)
                        </label>
                        <Input 
                          placeholder="مثلاً: محل النورس، مركز المستقبل..." 
                          value={deliveryShopName} 
                          onChange={e => setDeliveryShopName(e.target.value)} 
                          className="text-center font-bold bg-white border-slate-300 h-11 text-slate-800" 
                        />
                      </div>

                      <p className="text-[11px] text-rose-700 font-bold leading-relaxed pt-1">
                        ⚠️ تنبيه: تسليم الجهاز كدين لن يحسب المبلغ في الخزينة حتى يتم سداد الدين لاحقاً.
                      </p>
                    </div>
                  )}

                  <div className="space-y-4 mb-8">
                    <div className="text-right">
                      <label className="text-xs font-black text-slate-500 mb-1 block mr-2">سعر التكلفة / رأس مال الصيانة (اختياري)</label>
                      <Input 
                        type="number" 
                        placeholder="0" 
                        value={deliveryCostPrice} 
                        onChange={e => setDeliveryCostPrice(e.target.value)} 
                        className="text-center font-bold bg-slate-50 border-slate-200 h-12" 
                      />
                    </div>
                    <div className="text-right">
                      <label className="text-xs font-black text-slate-500 mb-1 block mr-2">سبب الصرف / النوع</label>
                      <Input 
                        placeholder="مثلاً: سعر الشاشة، آي سي شحن..." 
                        value={deliveryExpenseReason} 
                        onChange={e => setDeliveryExpenseReason(e.target.value)} 
                        className="text-right font-bold bg-slate-50 border-slate-200 h-12" 
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="flex gap-2"> 
                <Button onClick={() => handleDeliveryConfirm(targetDeliveryDevice.price)} className="flex-1 bg-green-600 font-black py-4 text-white">تأكيد التسليم</Button> 
                <Button variant="ghost" onClick={() => { setShowDeliveryModal(false); setDeliveryCostPrice(''); setDeliveryExpenseReason(''); setWarrantyCenterAmount(''); setWarrantyCustomerAmount(''); setDeliveryDebtPhone(''); setDeliveryShopName(''); }} className="flex-1 font-bold py-4">إلغاء</Button> 
              </div>
            </div>
          </div>
        )}

        {showAttendanceAdminConfirm.show && (
            <div className="fixed inset-0 bg-black/80 z-[250] flex items-center justify-center p-4 backdrop-blur-md">
                <div className="bg-white rounded-3xl p-8 max-xs w-full shadow-2xl animate-scale-in text-center border-t-8 border-teal-600">
                    <div className="w-20 h-20 bg-teal-50 text-teal-600 rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm"> <Clock size={40}/> </div>
                    <h3 className="font-black text-2xl text-slate-800 mb-4">تغيير حالة الحضور؟</h3>
                    <div className="bg-slate-50 p-4 rounded-2xl mb-6 border border-slate-200"> 
                      <p className="text-slate-600 font-bold text-sm leading-relaxed">
                        هل تريد تغيير حالة الحضور للموظف <span className="text-teal-700 font-black">{showAttendanceAdminConfirm.employee?.name}</span>؟
                      </p> 
                    </div>
                    <div className="flex gap-3"> 
                      <Button onClick={() => { 
                        if(showAttendanceAdminConfirm.employee) handleToggleAttendance(showAttendanceAdminConfirm.employee);
                        setShowAttendanceAdminConfirm({show: false, employee: null});
                      }} className="flex-1 py-4 font-black bg-teal-600 hover:bg-teal-700 text-white shadow-lg shadow-teal-600/20">موافق</Button> 
                      <Button onClick={() => setShowAttendanceAdminConfirm({show: false, employee: null})} variant="ghost" className="flex-1 font-bold">إلغاء</Button> 
                    </div>
                </div>
            </div>
        )}

        {showExpenseDeleteConfirm.show && (
            <div className="fixed inset-0 bg-black/80 z-[250] flex items-center justify-center p-4 backdrop-blur-md">
                <div className="bg-white rounded-3xl p-8 max-xs w-full shadow-2xl animate-scale-in text-center">
                    <div className="w-20 h-20 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm"> <AlertTriangle size={40}/> </div>
                    <h3 className="font-black text-2xl text-slate-800 mb-4">تأكيد حذف السجل؟</h3>
                    <div className="bg-slate-50 p-4 rounded-2xl mb-6 border border-slate-200"> <p className="text-slate-700 font-black text-lg leading-relaxed">سوف يتم الحذف و ارجاع المبلغ للخزينة</p> </div>
                    <div className="flex gap-3"> <Button onClick={confirmExpenseDelete} className="flex-1 py-4 font-black bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-600/20">موافق</Button> <Button onClick={() => setShowExpenseDeleteConfirm({show: false, id: null})} variant="ghost" className="flex-1 font-bold">إلغاء</Button> </div>
                </div>
            </div>
        )}

        {showClearRefundLogConfirm && (
            <div className="fixed inset-0 bg-black/80 z-[260] flex items-center justify-center p-4 backdrop-blur-md" dir="rtl">
                <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl animate-scale-in text-center border-t-8 border-red-600">
                    <div className="w-20 h-20 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm">
                      <Trash2 size={40} />
                    </div>
                    <h3 className="font-black text-2xl text-slate-800 mb-3">تأكيد الحذف النهائي وتفريغ بيانات الصفحة</h3>
                    <div className="bg-red-50/70 p-4 rounded-2xl mb-6 border border-red-200 space-y-2">
                      <p className="text-slate-800 font-black text-sm leading-relaxed">
                        هل أنت متأكد من حذف الأجهزة وتفريغ سجل الرقابة على المرتجعات واسترداد المبالغ بالكامل؟
                      </p>
                      <p className="text-red-700 font-bold text-xs leading-relaxed">
                        سيتم حذف السجل نهائياً وتفريغ الصفحة بالكامل، ولن يتم رفع السجل إلى السحابة عندما يكون فارغاً للاستفادة من مساحة السحابة.
                      </p>
                    </div>
                    <div className="flex gap-3">
                      <Button onClick={confirmClearRefundLog} className="flex-1 py-4 font-black bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-600/20">
                        موافق
                      </Button>
                      <Button onClick={() => setShowClearRefundLogConfirm(false)} variant="ghost" className="flex-1 py-4 font-bold">
                        إلغاء
                      </Button>
                    </div>
                </div>
            </div>
        )}

        {showEmployeeDeleteConfirm.show && (
            <div className="fixed inset-0 bg-black/80 z-[250] flex items-center justify-center p-4 backdrop-blur-md">
                <div className="bg-white rounded-3xl p-8 max-xs w-full shadow-2xl animate-scale-in text-center border-t-8 border-red-600">
                    <div className="w-20 h-20 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm"> <Trash2 size={40}/> </div>
                    <h3 className="font-black text-2xl text-slate-800 mb-4">تأكيد حذف الموظف؟</h3>
                    <div className="bg-slate-50 p-4 rounded-2xl mb-6 border border-slate-200"> <p className="text-slate-600 font-bold text-sm leading-relaxed">أنت على وشك حذف بيانات هذا الموظف نهائياً من المنظومة. لا يمكن التراجع عن هذا الإجراء.</p> </div>
                    <div className="flex gap-3"> <Button onClick={confirmEmployeeDelete} className="flex-1 py-4 font-black bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-600/20">نعم، حذف</Button> <Button onClick={() => setShowEmployeeDeleteConfirm({show: false, id: null})} variant="ghost" className="flex-1 font-bold">إلغاء</Button> </div>
                </div>
            </div>
        )}

        {showExpensePinModal && pendingExpenseData && (
            <div className="fixed inset-0 bg-black/80 z-[250] flex items-center justify-center p-4 backdrop-blur-md">
                <div className="bg-white rounded-3xl p-8 max-xs w-full shadow-2xl animate-scale-in text-center border-t-8 border-teal-600">
                    <div className="w-20 h-20 bg-teal-50 text-teal-600 rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm"> <HistoryIcon size={40}/> </div>
                    <h3 className="font-black text-2xl text-slate-800 mb-2">تأكيد رمز الموظف</h3>
                    <p className="text-slate-500 font-bold text-sm mb-6">يرجى إدخال الرمز الخاص بالموظف لإتمام تسجيل المصروف.</p>
                    <div className="mb-6 space-y-4">
                        <Input 
                            type="password" 
                            label="رمز الوصول (الرقم السري)" 
                            value={expensePinInput} 
                            onChange={e => setExpensePinInput(e.target.value)} 
                            className="bg-slate-50 border-slate-200 h-14 text-center font-black tracking-widest text-2xl" 
                            dir="ltr"
                            autoFocus
                        />
                    </div>
                    <div className="flex gap-3"> 
                        <Button onClick={() => {
                            const emp = employees.find(e => e.id === pendingExpenseData.empId);
                            if (!emp || emp.password !== expensePinInput) {
                                showToast('الرمز السري غير صحيح', 'error');
                                return;
                            }
                            setExpenses(p => [{
                                id: generateId(), 
                                type: ExpenseType.OTHER, 
                                amount: pendingExpenseData.amt, 
                                date: Date.now(), 
                                updatedAt: Date.now(), 
                                note: pendingExpenseData.note,
                                relatedEmployeeId: pendingExpenseData.empId,
                                recordedBy: emp.name,
                                isEmployeeExpense: true
                            }, ...p]);
                            setLastLocalChangeTs(Date.now()); 
                            setExpenseAmount(''); 
                            setExpenseNote(''); 
                            setExpenseEmployeeId(''); 
                            showToast('تم الحفظ');
                            setShowExpensePinModal(false);
                            setPendingExpenseData(null);
                            setExpensePinInput('');
                        }} className="flex-1 py-4 font-black bg-teal-600 hover:bg-teal-700 text-white shadow-lg shadow-teal-600/20">تأكيد وحفظ</Button> 
                        <Button onClick={() => {
                            setShowExpensePinModal(false);
                            setPendingExpenseData(null);
                            setExpensePinInput('');
                        }} variant="ghost" className="flex-1 font-bold py-4">إلغاء</Button> 
                    </div>
                </div>
            </div>
        )}


        {/* نافذة سداد الدين للجهاز مع سكرول كامل */}
        {targetDebtSettleDevice && (
          <div className="fixed inset-0 bg-black/85 z-[250] flex items-center justify-center p-3 sm:p-4 backdrop-blur-md overflow-y-auto">
            <div className="bg-white rounded-3xl w-full max-w-lg p-6 sm:p-8 text-center shadow-2xl animate-scale-in border border-slate-100 max-h-[92vh] overflow-y-auto custom-scrollbar my-auto" dir="rtl">
              <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-3 shadow-inner">
                <HandCoins size={32} />
              </div>
              <h3 className="text-xl sm:text-2xl font-black text-slate-800 mb-1">سداد دين جهاز</h3>
              <p className="text-xs font-bold text-slate-500 mb-5">
                جهاز #{targetDebtSettleDevice.id} - {targetDebtSettleDevice.customerName} ({targetDebtSettleDevice.deviceModel})
              </p>

              {/* معلومات المبلغ المتبقي الحالي */}
              {(() => {
                const remaining = typeof targetDebtSettleDevice.debtRemainingAmount === 'number'
                  ? targetDebtSettleDevice.debtRemainingAmount
                  : Math.max(0, (Number(targetDebtSettleDevice.price) || 0) - (Number(targetDebtSettleDevice.debtPaidAmount) || 0));

                return (
                  <>
                    <div className="bg-rose-50 border-2 border-rose-200 rounded-2xl p-4 mb-5 text-right flex justify-between items-center shadow-2xs">
                      <div>
                        <span className="text-xs font-black text-rose-800 block">الدين المتبقي للتحصيل</span>
                        <span className="text-3xl font-black text-rose-900 tracking-tight">
                          {remaining.toFixed(0)} <small className="text-sm font-bold text-rose-700">{currencySymbol}</small>
                        </span>
                      </div>
                      <button 
                        type="button"
                        onClick={() => setDebtSettleAmount(remaining.toString())}
                        className="bg-rose-600 hover:bg-rose-700 text-white font-black text-xs px-3.5 py-2 rounded-xl transition-all shadow-sm active:scale-95"
                      >
                        تسديد كامل
                      </button>
                    </div>

                    {/* حقل إدخال مبلغ السداد */}
                    <div className="mb-5 text-right">
                      <label className="text-xs font-black text-slate-700 mb-1.5 block">
                        مبلغ السداد المطلوب دفعه الآن ({currencySymbol}) *
                      </label>
                      <Input 
                        type="number"
                        placeholder="أدخل المبلغ..."
                        value={debtSettleAmount}
                        onChange={e => setDebtSettleAmount(e.target.value)}
                        className="text-center font-black text-3xl h-16 bg-slate-50 border-slate-300 rounded-2xl text-slate-900"
                        autoFocus
                      />
                      {Number(debtSettleAmount) > 0 && (
                        <div className="flex justify-between items-center text-[11px] font-bold mt-1.5 px-1">
                          <span className="text-slate-500">
                            المتبقي بعد هذا السداد: {Math.max(0, remaining - Number(debtSettleAmount)).toFixed(0)} {currencySymbol}
                          </span>
                          {Number(debtSettleAmount) >= remaining && (
                            <span className="text-emerald-600 font-black">سيتم سداد كامل الدين ✅</span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* اختيار طريقة الاستلام (كاش أو بطاقة) */}
                    <div className="mb-5 text-right">
                      <label className="text-xs font-black text-slate-700 mb-2 block">
                        طريقة الاستلام (إيداع المبلغ في):
                      </label>
                      <div className="grid grid-cols-2 gap-3">
                        <button 
                          type="button"
                          onClick={() => setDebtSettleMethod(PaymentMethod.CASH)}
                          className={`py-4 rounded-2xl border-2 font-black transition-all flex flex-col items-center gap-2 ${
                            debtSettleMethod === PaymentMethod.CASH 
                              ? 'bg-green-600 border-green-600 text-white shadow-lg shadow-green-600/20' 
                              : 'bg-white border-slate-200 text-slate-500 hover:border-green-200'
                          }`}
                        >
                          <Banknote size={24} />
                          <span className="text-sm">كاش (الخزينة)</span>
                        </button>
                        <button 
                          type="button"
                          onClick={() => setDebtSettleMethod(PaymentMethod.CARD)}
                          className={`py-4 rounded-2xl border-2 font-black transition-all flex flex-col items-center gap-2 ${
                            debtSettleMethod === PaymentMethod.CARD 
                              ? 'bg-amber-500 border-amber-500 text-white shadow-lg shadow-amber-500/20' 
                              : 'bg-white border-slate-200 text-slate-500 hover:border-amber-200'
                          }`}
                        >
                          <CreditCard size={24} />
                          <span className="text-sm">حساب البطاقة</span>
                        </button>
                      </div>
                    </div>

                    {/* تحديد رأس مال الصيانة (سعر التكلفة) مثل صفحة تأكيد التسليم */}
                    <div className="space-y-3 mb-6 bg-slate-50 p-4 rounded-2xl border border-slate-200 text-right">
                      <div>
                        <label className="text-xs font-black text-slate-600 mb-1 block">
                          سعر التكلفة / رأس مال الصيانة (اختياري)
                        </label>
                        <Input 
                          type="number" 
                          placeholder="0" 
                          value={debtSettleCostPrice} 
                          onChange={e => setDebtSettleCostPrice(e.target.value)} 
                          className="text-center font-bold bg-white border-slate-200 h-11" 
                        />
                      </div>
                      <div>
                        <label className="text-xs font-black text-slate-600 mb-1 block">
                          سبب الصرف / النوع (اختياري)
                        </label>
                        <Input 
                          placeholder="مثلاً: سعر الشاشة، آي سي شحن..." 
                          value={debtSettleExpenseReason} 
                          onChange={e => setDebtSettleExpenseReason(e.target.value)} 
                          className="text-right font-bold bg-white border-slate-200 h-11" 
                        />
                      </div>
                      <p className="text-[10px] text-slate-400 font-bold">
                        * إذا لم يتم تسجيل رأس مال الصيانة عند التسليم، يمكنك تحديده الآن لحساب تكلفة الصيانة بدقة.
                      </p>
                    </div>

                    {/* زر التأكيد والإلغاء */}
                    <div className="flex gap-2">
                      <Button 
                        onClick={() => {
                          const amt = Number(debtSettleAmount);
                          if (!amt || amt <= 0) {
                            showToast('يرجى إدخال مبلغ سداد صحيح أكبر من الصفر', 'error');
                            return;
                          }
                          handleSettleDebt(targetDebtSettleDevice, amt, debtSettleMethod, debtSettleCostPrice, debtSettleExpenseReason);
                        }} 
                        className="flex-1 bg-green-600 hover:bg-green-700 font-black py-4 text-white text-base shadow-lg shadow-green-600/20"
                      >
                        تأكيد السداد وإيداع المبلغ
                      </Button>
                      <Button 
                        variant="ghost" 
                        onClick={() => {
                          setTargetDebtSettleDevice(null);
                          setDebtSettleAmount('');
                          setDebtSettleCostPrice('');
                          setDebtSettleExpenseReason('');
                          setDebtSettleNote('');
                        }} 
                        className="flex-1 font-bold py-4"
                      >
                        إلغاء
                      </Button>
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        )}

        {deleteConfirmation.show && (
            <div className="fixed inset-0 bg-black/70 z-[200] flex items-center justify-center p-4 backdrop-blur-sm">
                <div className="bg-white rounded-2xl p-6 max-xs w-full shadow-2xl animate-scale-in text-center">
                    <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4"> <AlertTriangle size={32}/> </div>
                    <h3 className="font-black text-xl text-gray-900 mb-2">حذف الجهاز نهائياً؟</h3>
                    <p className="text-gray-500 font-bold text-sm mb-6">هل أنت متأكد من حذف هذا الجهاز؟ لا يمكن التراجع عن هذا الإجراء وسيتم مسح البيانات.</p>
                    <div className="flex gap-3"> <Button onClick={confirmDelete} variant="danger" className="flex-1 py-3 font-black">نعم، حذف</Button> <Button onClick={() => setDeleteConfirmation({show: false, id: null})} variant="ghost" className="flex-1 font-bold">إلغاء</Button> </div>
                </div>
            </div>
        )}

        {/* حاوية الفاتورة المعتمدة للطباعة المباشرة عبر الهاتف أو الكمبيوتر */}
        {(() => {
          const activeReceiptSettings = (showPrinterSettingsModal || isTestPrintMode)
            ? (tempReceiptSettings || settings.receiptSettings || DEFAULT_RECEIPT_SETTINGS)
            : (settings.receiptSettings || DEFAULT_RECEIPT_SETTINGS);
          const paperWidthClass =
            activeReceiptSettings.paperWidth === '58mm'
              ? 'w-[58mm]'
              : activeReceiptSettings.paperWidth === '80mm'
              ? 'w-[80mm]'
              : 'w-[75mm]';
          const orderedPrintSections = normalizeReceiptSectionsOrder(activeReceiptSettings.sectionsOrder);
          const isMultiPrint = Array.isArray(selectedPrintDevicesGroup) && selectedPrintDevicesGroup.length > 1;
          const totalPrintAmount = isMultiPrint && selectedPrintDevicesGroup
            ? selectedPrintDevicesGroup.reduce((sum, d) => sum + (Number(d.price) || 0), 0).toFixed(0)
            : (selectedPrintDevice ? selectedPrintDevice.price.toFixed(0) : '0');
          const combinedTicketId = isMultiPrint && selectedPrintDevicesGroup
            ? selectedPrintDevicesGroup.map(d => d.id).join(' + #')
            : (selectedPrintDevice ? String(selectedPrintDevice.id) : '');

          const activePrintData =
            !isTestPrintMode && selectedPrintDevice
              ? {
                  ticketId: combinedTicketId,
                  date: formatDisplayDate(selectedPrintDevice.receivedDate),
                  customerName: selectedPrintDevice.customerName,
                  customerPhone: selectedPrintDevice.phoneNumber,
                  deviceModel: isMultiPrint && selectedPrintDevicesGroup
                    ? selectedPrintDevicesGroup.map(d => d.deviceModel).join(' + ')
                    : selectedPrintDevice.deviceModel,
                  shopName: selectedPrintDevice.shopName,
                  receivedBy: selectedPrintDevice.receivedBy,
                  costPrice: totalPrintAmount,
                  issueDesc: selectedPrintDevice.issueDescription,
                  totalAmount: totalPrintAmount,
                  currency: currencySymbol,
                  deviceTrackingUrl: generateTrackingUrl(String(selectedPrintDevice.id)),
                  generalPortalUrl: generateTrackingUrl(),
                  multiDevices: isMultiPrint && selectedPrintDevicesGroup ? selectedPrintDevicesGroup : undefined
                }
              : {
                  ...previewSampleData,
                  generalPortalUrl: generateTrackingUrl()
                };

          return (
            <div
              id="dedicated-print-receipt"
              className={`bg-white ${paperWidthClass} p-4 text-slate-900 flex flex-col`}
              dir="rtl"
            >
              {orderedPrintSections.map((secId) =>
                renderInvoiceSection(secId, activePrintData, activeReceiptSettings, false)
              )}
            </div>
          );
        })()}

        {showLicenseSettingsModal && (
          <LicenseActivationModal 
            currentLicense={currentLicense}
            canDismiss={true}
            onClose={() => setShowLicenseSettingsModal(false)}
            onActivated={(newLic) => {
              setCurrentLicense(newLic);
              setShowLicenseSettingsModal(false);
              showToast(newLic.unit === 'lifetime' || newLic.duration === 0 ? 'تم تفعيل المنظومة بنجاح مدى الحياة' : `تم التجديد بنجاح لمدة ${newLic.duration} شهر`, 'success');
            }}
          />
        )}
      </div>
    </ErrorBoundary>
  );
};

const formatDuration = (start?: number, end?: number) => {
  if (typeof start !== 'number' || typeof end !== 'number') return null;
  const diffMs = end - start;
  const diffHrs = Math.floor(diffMs / 3600000);
  const diffMins = Math.floor((diffMs % 3600000) / 60000);
  return diffHrs > 0 ? `${diffHrs} س و ${diffMins} د` : `${diffMins} دقيقة`;
};

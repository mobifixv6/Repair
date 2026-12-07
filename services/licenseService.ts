export interface LicenseConfigEntry {
  duration: number; // e.g., 6, 18, or 0 for lifetime
  unit: 'months' | 'lifetime' | 'days';
  client?: string;
  status: 'active' | 'disabled';
}

export interface LicenseState {
  code: string;
  clientName: string;
  duration: number;
  unit: 'months' | 'lifetime' | 'days';
  activatedAt: number;
  expiryAt: number | null; // null if lifetime
  lastVerifiedAt: number;
  status: 'active' | 'expired' | 'disabled' | 'unactivated';
}

// أكواد افتراضية مدمجة تعمل أوفلاين في حال عدم الاتصال بجيت هاب (حروف وأرقام 5 خانات)
export const FALLBACK_ACTIVATIONS: Record<string, LicenseConfigEntry> = {
  "M6B18": { duration: 6, unit: "months", client: "اشتراك 6 أشهر", status: "active" },
  "A7X92": { duration: 18, unit: "months", client: "اشتراك 18 شهراً", status: "active" },
  "GOLD9": { duration: 0, unit: "lifetime", client: "اشتراك ذهبي دائم - مدى الحياة", status: "active" },
  "10001": { duration: 6, unit: "months", client: "اشتراك تجريبي - 6 أشهر", status: "active" },
  "18001": { duration: 18, unit: "months", client: "اشتراك قياسي - 18 شهر", status: "active" },
  "99999": { duration: 0, unit: "lifetime", client: "اشتراك ذهبي دائم - مدى الحياة", status: "active" }
};

const STORAGE_KEY = 'mobifix_license_v1';
const CACHED_ACTIVATIONS_KEY = 'mobifix_cached_activations';

/**
 * تطبيع بيانات ملف التفعيل لدعم أي طريقة كتب بها المستخدم الكود في جيت هاب
 * سواء وضع الكود كعنوان رئيسي Key أو كتبه داخل duration أو داخل code
 */
function normalizeActivationData(raw: any): Record<string, LicenseConfigEntry> {
  const result: Record<string, LicenseConfigEntry> = {};

  if (!raw || typeof raw !== 'object') return result;

  const entries = Array.isArray(raw)
    ? raw.map((item, idx) => [item.code || String(idx), item])
    : Object.entries(raw);

  for (const [key, value] of entries) {
    if (key === '_comment') continue;
    if (!value || typeof value !== 'object') continue;

    const valObj = value as any;
    let code = (key || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    let duration = typeof valObj.duration === 'number' ? valObj.duration : 6;
    let unit: 'months' | 'lifetime' | 'days' = valObj.unit || (duration === 0 ? 'lifetime' : 'months');

    // حالة: إذا وضع المستخدم الكود داخل حقل duration (مثل: "duration": "ABC12")
    if (typeof valObj.duration === 'string') {
      const durStr = valObj.duration.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
      if (durStr.length === 5) {
        let detectedDuration = 6;
        let detectedUnit: 'months' | 'lifetime' | 'days' = 'months';
        if (/18/.test(key) || /18/.test(String(valObj.client || ''))) detectedDuration = 18;
        else if (/lifetime|مدى|دائم|0/i.test(key) || /lifetime|مدى|دائم|0/i.test(String(valObj.client || ''))) {
          detectedDuration = 0;
          detectedUnit = 'lifetime';
        }

        result[durStr] = {
          duration: detectedDuration,
          unit: detectedUnit,
          client: valObj.client || `كود ${detectedDuration} شهر`,
          status: valObj.status === 'disabled' ? 'disabled' : 'active'
        };
      } else {
        const num = parseInt(valObj.duration, 10);
        if (!isNaN(num)) duration = num;
      }
    }

    // حالة: إذا وضع المستخدم حقلاً صريحاً اسمه code
    if (valObj.code && typeof valObj.code === 'string') {
      const explicitCode = valObj.code.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
      if (explicitCode.length === 5) {
        code = explicitCode;
      }
    }

    // إذا كان المفتاح نفسه هو الكود المكون من 5 خانات
    if (code.length === 5) {
      result[code] = {
        duration,
        unit: valObj.unit || (duration === 0 ? 'lifetime' : 'months'),
        client: valObj.client || 'عميل مرخص',
        status: valObj.status === 'disabled' ? 'disabled' : 'active'
      };
    }
  }

  return result;
}

/**
 * جلب قائمة الأكواد من ملف activations.json أو activation.json في جيت هاب أو من الكاش المحلي
 */
export async function fetchActivationCodes(): Promise<Record<string, LicenseConfigEntry>> {
  const candidateUrls = [
    `./activations.json?t=${Date.now()}`,
    `./activation.json?t=${Date.now()}`
  ];

  for (const url of candidateUrls) {
    try {
      const res = await fetch(url, { cache: 'no-cache' });
      if (res.ok) {
        const data = await res.json();
        const parsed = normalizeActivationData(data);
        if (Object.keys(parsed).length > 0) {
          localStorage.setItem(CACHED_ACTIVATIONS_KEY, JSON.stringify(parsed));
          return parsed;
        }
      }
    } catch {}
  }

  // محاولة القراءة من الكاش المحلي المحفوظ مسبقاً
  try {
    const cached = localStorage.getItem(CACHED_ACTIVATIONS_KEY);
    if (cached) {
      return JSON.parse(cached);
    }
  } catch {}

  return FALLBACK_ACTIVATIONS;
}

/**
 * قراءة حالة التفعيل الحالية للجهاز وفحص الانتهاء
 */
export function getStoredLicense(): LicenseState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const license: LicenseState = JSON.parse(raw);

    // فحص انتهاء الصلاحية
    if (license.expiryAt && Date.now() > license.expiryAt) {
      license.status = 'expired';
    }

    // فحص التلاعب بساعة الجهاز (Anti-Clock Tampering)
    if (license.lastVerifiedAt && Date.now() < license.lastVerifiedAt - (24 * 60 * 60 * 1000)) {
      console.warn('Clock rollback detected');
    } else {
      license.lastVerifiedAt = Math.max(license.lastVerifiedAt || 0, Date.now());
      localStorage.setItem(STORAGE_KEY, JSON.stringify(license));
    }

    return license;
  } catch (err) {
    console.error('Error reading stored license:', err);
    return null;
  }
}

/**
 * تفعيل المنظومة باستخدام كود مكون من 5 خانات (حروف وأرقام)
 */
export async function activateWithCode(
  inputCode: string
): Promise<{ success: boolean; message: string; license?: LicenseState }> {
  // تنظيف الكود وتحويله إلى أحرف كبيرة وإزالة المسافات
  const code = (inputCode || '').replace(/\s+/g, '').trim().toUpperCase();

  if (!code || code.length !== 5) {
    return { success: false, message: 'يرجى لصق كود تفعيل صحيح مكوّن من 5 خانات (أرقام وحروف)' };
  }

  const allCodes = await fetchActivationCodes();
  // مطابقة الكود مع تجاهل حالة الأحرف (Case-insensitive)
  const normalizedMap: Record<string, LicenseConfigEntry> = {};
  for (const [k, v] of Object.entries(allCodes)) {
    normalizedMap[k.trim().toUpperCase()] = v;
  }

  const entry = normalizedMap[code];

  if (!entry) {
    return {
      success: false,
      message: 'كود التفعيل الملصق غير مسجل أو غير صحيح، يرجى التأكد من الكود المعتمد في مستودع GitHub'
    };
  }

  if (entry.status === 'disabled') {
    return {
      success: false,
      message: 'تم إيقاف هذا الكود من قبل إدارة المنظومة'
    };
  }

  const now = Date.now();
  let expiryAt: number | null = null;

  if (entry.unit === 'lifetime' || entry.duration === 0) {
    expiryAt = null;
  } else if (entry.unit === 'months') {
    expiryAt = now + (entry.duration * 30 * 24 * 60 * 60 * 1000);
  } else if (entry.unit === 'days') {
    expiryAt = now + (entry.duration * 24 * 60 * 60 * 1000);
  }

  const newLicense: LicenseState = {
    code,
    clientName: entry.client || 'عميل مرخص',
    duration: entry.duration,
    unit: entry.unit,
    activatedAt: now,
    expiryAt,
    lastVerifiedAt: now,
    status: 'active'
  };

  localStorage.setItem(STORAGE_KEY, JSON.stringify(newLicense));

  return {
    success: true,
    message: entry.unit === 'lifetime' || entry.duration === 0
      ? 'تم تفعيل المنظومة بنجاح مدى الحياة!'
      : `تم تفعيل المنظومة بنجاح لمدة ${entry.duration} شهر!`,
    license: newLicense
  };
}

/**
 * فحص الصلاحية عن بُعد من ملف activations.json في جيت هاب
 */
export async function verifyRemoteLicenseStatus(
  currentLicense: LicenseState
): Promise<LicenseState> {
  try {
    const codes = await fetchActivationCodes();
    const entry = codes[currentLicense.code];

    if (!entry || entry.status === 'disabled') {
      currentLicense.status = 'disabled';
      localStorage.setItem(STORAGE_KEY, JSON.stringify(currentLicense));
    } else if (currentLicense.expiryAt && Date.now() > currentLicense.expiryAt) {
      currentLicense.status = 'expired';
      localStorage.setItem(STORAGE_KEY, JSON.stringify(currentLicense));
    }
  } catch {}

  return currentLicense;
}

/**
 * حساب الأيام المتبقية للاشتراك
 */
export function getDaysRemaining(license: LicenseState | null): number | 'lifetime' | 0 {
  if (!license) return 0;
  if (license.unit === 'lifetime' || license.duration === 0 || license.expiryAt === null) {
    return 'lifetime';
  }
  const diff = license.expiryAt - Date.now();
  if (diff <= 0) return 0;
  return Math.ceil(diff / (24 * 60 * 60 * 1000));
}

/**
 * تنسيق التسمية الخاصة بمدة الترخيص
 */
export function formatDurationLabel(duration: number, unit: string): string {
  if (unit === 'lifetime' || duration === 0) return 'ترخيص دائم (مدى الحياة)';
  if (unit === 'months') {
    if (duration === 6) return 'اشتراك 6 أشهر';
    if (duration === 18) return 'اشتراك 18 شهراً (سنة ونصف)';
    if (duration === 12) return 'اشتراك سنوي (12 شهراً)';
    return `اشتراك ${duration} شهر`;
  }
  if (unit === 'days') return `اشتراك ${duration} يوم`;
  return `${duration} ${unit}`;
}

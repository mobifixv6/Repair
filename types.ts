
export enum UserRole {
  ADMIN = 'ADMIN',
  EMPLOYEE = 'EMPLOYEE'
}

export interface Employee {
  id: string;
  name: string;
  role: UserRole;
  username: string;
  password?: string;
  hourlyRate?: number;
  dailyWorkingHours?: number;
  updatedAt?: number;
}

export enum DeviceStatus {
  RECEIVED = 'تم الاستلام',
  WAITING = 'انتظار',
  IN_PROGRESS = 'قيد الصيانة',
  READY = 'جاهز للتسليم',
  DELIVERED = 'تم التسليم',
  REJECTED = 'مرفوض',
  CANCELLED = 'ملغي',
  ONLINE_BOOKING = 'حجز موعد أونلاين'
}

export enum PaymentMethod {
  CASH = 'كاش',
  CARD = 'بطاقة',
  SHOP = 'حساب محل',
  DEBT = 'دين'
}

export interface DebtPayment {
  id: string;
  amount: number;
  date: number;
  method: PaymentMethod.CASH | PaymentMethod.CARD;
  receivedBy: string;
  note?: string;
}

export interface Device {
  id: string;
  customerName: string;
  phoneNumber: string;
  deviceModel: string;
  serialNumber: string;
  issueDescription: string;
  status: DeviceStatus;
  price: number;
  paymentMethod?: PaymentMethod;
  shopName?: string;
  receivedBy: string;
  deliveredBy?: string;
  receivedDate: number;
  updatedDate: number;
  deliveredDate?: number;
  notes?: string;
  internalNotes?: string;
  aiDiagnosis?: string;
  isWarrantyReturn?: boolean;
  cardRefundPending?: boolean;
  isOnlineBooking?: boolean;
  bookingDate?: string;
  bookingTime?: string;
  lastLocalChangeTs?: number;
  updatedAt?: number;
  priceChangedBy?: string | null;
  previousPrice?: number;
  costPrice?: number;
  debtPhone?: string;
  debtPaidAmount?: number;
  debtRemainingAmount?: number;
  debtPayments?: DebtPayment[];
  refundedBy?: string;
  refundedDate?: number;
  refundReason?: string;
  refundedAmount?: number;
  droppedDebtAmount?: number;
  isDebtCancelled?: boolean;
  warrantyReturnedBy?: string;
  warrantyReturnReason?: string;
  isDeliveryPickup?: boolean;
  pickupAddress?: string;
  pickupLandmark?: string;
  pickupLocationCoords?: string;
  pickupMapUrl?: string;
  pickupTimeSlot?: string;
  deliveryFee?: number;
  driverPhone?: string;
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  date: string;
  checkIn?: number;
  checkOut?: number;
  updatedAt?: number;
}

export interface CategoryConfig {
  name: string;
  keywords: string[];
}

export type ReceiptSectionId = 
  | 'header'
  | 'logo'
  | 'center_info'
  | 'ticket_date'
  | 'customer_info'
  | 'device_details'
  | 'issue_desc'
  | 'total_price'
  | 'warranty'
  | 'terms'
  | 'qr_code'
  | 'footer_message';

export type ReceiptItemId =
  | 'logo'
  | 'center_name'
  | 'center_phone'
  | 'center_address'
  | 'header_divider'
  | 'ticket_id'
  | 'ticket_date'
  | 'ticket_divider'
  | 'customer_info'
  | 'device_model'
  | 'shop_name'
  | 'received_by'
  | 'cost_price'
  | 'issue_desc'
  | 'total_divider'
  | 'total_price'
  | 'warranty'
  | 'terms'
  | 'qr_divider'
  | 'qr_image'
  | 'qr_caption'
  | 'footer_message';

export interface ReceiptElementOffset {
  x: number;
  y: number;
  scale?: number;
}

export interface ReceiptSettings {
  minimalistMode?: boolean; // نمط الحد الأدنى (Minimalist) لإزالة كافة الأطر والظلال وتوفير الورق
  useDeviceSpecificQr?: boolean; // زر تتبع ذكي في فاتورة الزبون لعرض QR تتبع الجهاز الخاص به بدلاً من QR صفحة التتبع العامة
  qrCodeUrl?: string;
  showQrCode?: boolean;
  qrCaption?: string; // الجملة التي أسفل صورة الـ QR
  warrantyPeriodText?: string;
  showWarranty?: boolean;
  warrantyStyle?: 'colored_box' | 'bw_box' | 'plain_text'; // نمط عرض الضمان (مربع ملون / إطار بدون ألوان / كتابة فقط بدون مربع)
  termsText?: string;
  showTerms?: boolean;
  termsStyle?: 'colored_box' | 'bw_box' | 'plain_text'; // نمط عرض الشروط والسياسة (مربع ملون / إطار بدون ألوان / كتابة فقط بدون مربع)
  customerInfoStyle?: 'box' | 'plain_text'; // نمط عرض اسم وبيانات الزبون (بمربع إطار / كتابة فقط بدون إطار)
  issueDescStyle?: 'box' | 'plain_text'; // نمط عرض وصف العطل (بمربع إطار / كتابة فقط بدون إطار)
  footerMessage?: string;
  showFooterMessage?: boolean;
  centerPhone?: string;
  centerAddress?: string;
  showLogo?: boolean;
  showReceivedBy?: boolean;
  showIssueDescription?: boolean;
  paperWidth?: '75mm' | '80mm' | '58mm';
  sectionsOrder?: ReceiptSectionId[]; // ترتيب الأقسام والعناصر بالفاتورة
  elementOffsets?: Partial<Record<ReceiptItemId, ReceiptElementOffset>>; // إحداثيات تحريك كل كلمة أو صورة أو سطر (x, y)
}

export interface AppSettings {
  centerName: string;
  logoUrl: string;
  totalDebts?: number;
  aiSystemInstruction?: string;
  aiAssistantName?: string;
  cloudSyncId: string;
  cloudAccessCode?: string;
  cloudUrl?: string; // رابط السحابة المتغير
  cloudApiKey?: string; // مفتاح السحابة المتغير
  maintenanceCategories?: CategoryConfig[];
  recoveryEmail?: string;
  recoveryPhone?: string;
  recoveryName?: string;
  recoverySchool?: string;
  recoveryBirthPlace?: string;
  countryCode?: string;
  countryName?: string;
  receiptSettings?: ReceiptSettings;
  driverWhatsAppNumber?: string; // رقم هاتف / واتساب مندوب التوصيل
  defaultDeliveryFee?: number; // قيمة التوصيل الافتراضية
  customerPortal?: {
    centerName: string;
    whatsappNumber: string;
    logoUrl?: string;
    enabled: boolean;
    customFooterText?: string;
    discountPercentage?: number;
    deliveryServiceEnabled?: boolean;
    deliveryFee?: number;
  };
}

export enum ExpenseType {
  SALARY = 'مرتبات',
  RENT = 'إيجار',
  BILLS = 'فواتير وخدمات',
  OTHER = 'نثريات وأخرى',
  CARD_TRANSFER = 'تحويل من البطاقة',
  MAINTENANCE_COST = 'تكلفة صيانة'
}

export interface Expense {
  id: string;
  type: ExpenseType;
  amount: number;
  date: number;
  note?: string;
  relatedEmployeeId?: string;
  updatedAt?: number;
  recordedBy?: string;
  isEmployeeExpense?: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  image?: string;
  timestamp: number;
  isThinking?: boolean;
}

export interface ToastProps {
  message: string;
  show: boolean;
  type: 'success' | 'error' | 'info' | 'warning';
}

export type DeviceFilter = 'all' | 'maintenance' | 'ready' | 'delivered' | 'rejected' | 'online_booking' | 'delivery_pickup';

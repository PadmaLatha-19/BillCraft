export const SETTINGS_SECTIONS = [
  {
    slug: "business-profile",
    label: "Business Profile",
    description: "Manage your company identity, contact details, and billing address.",
  },
  {
    slug: "invoice-preferences",
    label: "Invoice Preferences",
    description: "Configure numbering, payment terms, and default invoice text.",
  },
  {
    slug: "tax-settings",
    label: "Tax Settings",
    description: "Set up tax calculation mode, default rates, and registration IDs.",
  },
  {
    slug: "payment-settings",
    label: "Payment Settings",
    description: "Add bank account details, UPI ID, and accepted payment methods.",
  },
  {
    slug: "appearance",
    label: "Invoice Appearance",
    description: "Customize your invoice template layout, accent color, and paper format.",
  },
  {
    slug: "notifications",
    label: "Notifications",
    description: "Control email alerts for sent invoices, payments, and overdue reminders.",
  },
  {
    slug: "regional",
    label: "Regional Preferences",
    description: "Choose default currency, timezone, date format, and locale settings.",
  },
  {
    slug: "security",
    label: "Account & Security",
    description: "Manage password updates, two-factor authentication, and session security.",
  },
];

export const DEFAULT_SETTINGS = {
  businessProfile: {
    businessName: "BillCraft Studio",
    email: "billing@billcraft.com",
    phone: "+91 98765 43210",
    website: "https://billcraft.app",
    taxId: "27AABCU9603R1ZM",
    address: "123 Commerce Street, Suite 400",
    city: "Mumbai",
    state: "Maharashtra",
    postalCode: "400001",
  },
  invoicePreferences: {
    prefix: "INV-",
    nextNumber: "1001",
    paymentTerms: "Net 15",
    autoSaveDrafts: true,
    defaultNotes: "Thank you for your business!",
    defaultTerms: "Payment is due within 15 days from the invoice date.",
  },
  taxSettings: {
    enableTax: true,
    taxType: "CGST + SGST",
    defaultRate: "18",
    inclusivePricing: false,
    registrationLabel: "GSTIN",
  },
  paymentSettings: {
    bankName: "HDFC Bank",
    accountHolder: "BillCraft Studio Pvt Ltd",
    accountNumber: "50200012349876",
    ifscCode: "HDFC0000240",
    upiId: "billcraft@hdfcbank",
    acceptBankTransfer: true,
    acceptUpi: true,
    acceptCard: true,
    acceptCash: false,
  },
  appearance: {
    template: "Modern",
    accentColor: "#146c53",
    paperSize: "A4",
    showLogo: true,
    showSignature: true,
  },
  notifications: {
    invoiceSentEmail: true,
    paymentReceivedEmail: true,
    overdueReminderEmail: true,
    weeklyDigestEmail: false,
  },
  regional: {
    currency: "INR",
    country: "India",
    timezone: "Asia/Kolkata (IST)",
    dateFormat: "DD/MM/YYYY",
  },
  security: {
    twoFactorEnabled: false,
    sessionTimeout: "30 minutes",
  },
};

const SETTINGS_STORAGE_KEY = "billcraft_settings";

export function loadSettings(user) {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return {
      businessProfile: {
        ...DEFAULT_SETTINGS.businessProfile,
        ...(user?.businessName ? { businessName: user.businessName } : {}),
        ...(user?.email ? { email: user.email } : {}),
        ...(user?.phone ? { phone: user.phone } : {}),
        ...(user?.address ? { address: user.address } : {}),
        ...(parsed.businessProfile || {}),
      },
      invoicePreferences: {
        ...DEFAULT_SETTINGS.invoicePreferences,
        ...(parsed.invoicePreferences || {}),
      },
      taxSettings: {
        ...DEFAULT_SETTINGS.taxSettings,
        ...(parsed.taxSettings || {}),
      },
      paymentSettings: {
        ...DEFAULT_SETTINGS.paymentSettings,
        ...(parsed.paymentSettings || {}),
      },
      appearance: {
        ...DEFAULT_SETTINGS.appearance,
        ...(parsed.appearance || {}),
      },
      notifications: {
        ...DEFAULT_SETTINGS.notifications,
        ...(parsed.notifications || {}),
      },
      regional: {
        ...DEFAULT_SETTINGS.regional,
        ...(parsed.regional || {}),
      },
      security: {
        ...DEFAULT_SETTINGS.security,
        ...(parsed.security || {}),
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings) {
  localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
}

export type Role = "administrator" | "employee";

export type UserView = {
  id: string;
  email: string;
  fullName: string;
  role: Role;
};

export type LoginResponse = {
  accessToken: string;
  user: UserView;
};

export type CategoryView = {
  id: string;
  name: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type ProductImageView = {
  id: string;
  url: string;
  sortOrder: number;
};

export type ModifierOptionView = {
  id: string;
  name: string;
  priceCents: number;
  price: number;
  sortOrder: number;
};

export type ModifierView = {
  id: string;
  name: string;
  selectionType: "single" | "multiple";
  required: boolean;
  active: boolean;
  options: ModifierOptionView[];
  createdAt: string;
  updatedAt: string;
};

export type ProductModifierView = {
  modifierId: string;
  name: string;
  selectionType: "single" | "multiple";
  required: boolean;
  sortOrder: number;
  options: ModifierOptionView[];
};

export type ProductView = {
  id: string;
  name: string;
  description: string;
  categoryId: string;
  priceCents: number;
  price: number;
  images: ProductImageView[];
  modifiers: ProductModifierView[];
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type PaginatedResult<T> = {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

export type PaymentMethod = "cash" | "card" | "bank_transfer";

export type CartItem = {
  productId: string;
  name: string;
  priceCents: number;
  quantity: number;
  modifierOptionIds: string[];
  notes?: string;
};

export type ConfirmSalePayload = {
  id: string;
  items: {
    productId: string;
    quantity: number;
    modifierOptionIds?: string[];
    notes?: string;
  }[];
  paymentMethod: PaymentMethod;
  amountReceivedCents?: number;
};

export type SaleItemModifierView = {
  modifierId: string;
  modifierName: string;
  optionId: string;
  optionName: string;
  optionPriceCents: number;
};

export type SaleItemView = {
  productId: string;
  productName: string;
  unitPriceCents: number;
  unitPrice: number;
  quantity: number;
  subtotalCents: number;
  subtotal: number;
  modifierSelections: SaleItemModifierView[];
  notes?: string;
};

export type SalePaymentView = {
  method: PaymentMethod;
  amountCents: number;
  amount: number;
  amountReceivedCents: number | null;
  changeCents: number | null;
};

export type SaleView = {
  id: string;
  folio: number;
  status: string;
  totalCents: number;
  total: number;
  items: SaleItemView[];
  payment: SalePaymentView;
  createdByUserId: string;
  createdAt: string;
};

export type SalesHistoryItemView = {
  id: string;
  folio: number;
  total: number;
  paymentMethod: PaymentMethod;
  createdAt: string;
};

export type TicketLineModifierView = {
  modifierName: string;
  optionName: string;
  optionPrice: number;
};

export type TicketView = {
  businessName: string;
  folio: number;
  date: string;
  time: string;
  lines: {
    productName: string;
    quantity: number;
    unitPrice: number;
    subtotal: number;
    modifiers: TicketLineModifierView[];
    notes?: string;
  }[];
  total: number;
  paymentMethod: PaymentMethod;
  amountReceived: number | null;
  change: number | null;
};

export type SalesSummary = {
  from: string | null;
  to: string | null;
  totalCents: number;
  total: number;
  count: number;
  byMethod: {
    method: PaymentMethod;
    count: number;
    totalCents: number;
    total: number;
  }[];
};

export type TopProduct = {
  productId: string;
  productName: string;
  quantitySold: number;
  totalCents: number;
  total: number;
};

export type CreateCategoryPayload = {
  name: string;
};

export type UpdateCategoryPayload = {
  name?: string;
  active?: boolean;
};

export type SetCategoryStatusPayload = {
  active: boolean;
};

export type CreateProductPayload = {
  name: string;
  description: string;
  categoryId: string;
  priceCents: number;
  modifierIds?: string[];
};

export type UpdateProductPayload = CreateProductPayload;

export type UpdateProductModifiersPayload = {
  modifierIds: string[];
};

export type SetProductStatusPayload = {
  active: boolean;
};

export type CreateModifierPayload = {
  name: string;
  selectionType: "single" | "multiple";
  required: boolean;
  active: boolean;
  options: { id?: string; name: string; priceCents: number }[];
};

export type UpdateModifierPayload = CreateModifierPayload;

export type SetModifierStatusPayload = {
  active: boolean;
};

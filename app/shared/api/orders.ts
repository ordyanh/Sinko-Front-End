import { apiRequest, ApiError, getErrorMessage, resolveRequestUrl } from "./http";
import { getClientAuthToken, handleUnauthorizedSession } from "../lib/auth-token";
import type { SoftWareName } from "./auth";

export type BackendOrderStatus =
  | "Draft"
  | "New"
  | "Seen"
  | "Accepted"
  | "Confirmed"
  | "InProgress"
  | "InPreparation"
  | "ReadyForDelivery"
  | "OnTheWay"
  | "Delivered"
  | "Rejected"
  | "Cancelled"
  | "WaitingConfirmation"
  | "Paid"
  | "Finished"
  | "Preparing"
  | "Shipped"
  | "Pending"
  | "Processing"
  | "Shipping"
  | "OfferReceived"
  | "OfferSent"
  | number;

export type OrderProductItem = {
  productId: number;
  count: number;
};

export type CreateOrderRequest = {
  suplierId?: string;
  supplierId?: string;
  deliveryAddressId?: string | null;
  description?: string | null;
  products: OrderProductItem[];
};

export type SupplierOrderGroupRequest = {
  supplierId: string;
  products: OrderProductItem[];
  description?: string | null;
};

export type CreateMultiSupplierOrderRequest = {
  deliveryAddressId?: string | null;
  description?: string | null;
  supplierOrders: SupplierOrderGroupRequest[];
};

export type CheckoutCartRequest = {
  deliveryAddressId?: string | null;
  description?: string | null;
};

export type OrderFilterRequest = {
  suplierId?: string;
  supplierId?: string;
  clientId?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
  status?: number;
  statusName?: string;
  search?: string;
  deliveryAddressId?: string;
  productId?: number;
  pageNumber?: number;
  pageSize?: number;
};

export type UpdateOrderStatusRequest = {
  orderId: string;
  status: BackendOrderStatus | string;
};

export type PriceRequestItemDto = {
  productId: number;
  supplierId?: string;
  requestedQuantity?: number;
  targetPrice?: number;
  quantity?: number;
};

export type PriceRequestDto = {
  restaurantId?: string;
  restaurantName?: string;
  deliveryAddress?: string;
  deliveryDate?: string;
  hvhh?: string;
  comment?: string;
  supplierId?: string;
  items: PriceRequestItemDto[];
};

export type ProductOfferItem = {
  productId: number;
  newPrice?: number;
  newQuantity?: number;
  offeredPrice?: number;
  quantity?: number;
  comment?: string | null;
};

export type PriceOfferRequest = {
  orderId: string;
  savePricesForCustomer?: boolean;
  items: ProductOfferItem[];
  comment?: string;
};

export type BackendOrderLineDto = {
  productId: number | string;
  productName: string;
  productCode?: string;
  quantity: number;
  count?: number;
  unitPrice: number;
  totalPrice: number;
  basePrice?: number;
  finalPrice?: number;
  discountPercent?: number;
  unit?: string | number;
  unitDisplay?: string;
  unitName?: string;
  imageUrl?: string;
  sellingOptionId?: string;
  sellingOptionName?: string;
  appliedPromotionId?: string;
  comment?: string;
};

export type BackendOrderDto = {
  id: string;
  orderId?: string;
  orderNum?: string;
  orderNumber?: string;
  status: BackendOrderStatus;
  statusCode?: number;
  horecaId?: string;
  horecaName?: string;
  clientName?: string;
  restaurantName?: string;
  supplierId?: string;
  suplierId?: string;
  supplierName?: string;
  suplierName?: string;
  deliveryAddress?: string;
  deliveryAddressId?: string;
  contactPerson?: string;
  contactPhone?: string;
  lat?: number | null;
  lon?: number | null;
  clientPhoneNumber?: string;
  clientEmail?: string;
  createdByEmployeeId?: string;
  createdByEmployeeName?: string;
  assignedEmployeeId?: string;
  assignedEmployeeName?: string;
  supplierContactName?: string;
  supplierPhone?: string;
  supplierEmail?: string;
  supplierAddress?: string;
  description?: string;
  lines: BackendOrderLineDto[];
  items?: BackendOrderLineDto[];
  totalAmount: number;
  totalPrice?: number;
  finalPrice?: number;
  totalDiscount?: number;
  currency?: string;
  placedAt: string;
  creationDate?: string;
  updatedAt?: string;
  events?: Array<{
    id?: string;
    type: string;
    description: string;
    createdAt: string;
  }>;
};

export function normalizeBackendOrderStatus(status: BackendOrderStatus | string): string {
  if (typeof status === "number") {
    switch (status) {
      case 0:
        return "Draft";
      case 1:
        return "New";
      case 2:
        return "Seen";
      case 3:
        return "Confirmed";
      case 4:
        return "InProgress";
      case 5:
        return "ReadyForDelivery";
      case 6:
        return "Delivered";
      case 7:
        return "Cancelled";
      case 8:
        return "WaitingConfirmation";
      case 9:
        return "Paid";
      case 10:
        return "Finished";
      default:
        return "New";
    }
  }

  const map: Record<string, string> = {
    Draft: "Draft",
    New: "New",
    Seen: "Seen",
    Accepted: "Confirmed",
    Confirmed: "Confirmed",
    Preparing: "InProgress",
    Processing: "InProgress",
    InProgress: "InProgress",
    InPreparation: "InProgress",
    Shipped: "ReadyForDelivery",
    Shipping: "ReadyForDelivery",
    ReadyForDelivery: "ReadyForDelivery",
    OnTheWay: "ReadyForDelivery",
    Delivered: "Delivered",
    Cancelled: "Cancelled",
    Rejected: "Rejected",
    Pending: "WaitingConfirmation",
    "Waiting for restaurant confirmation": "WaitingConfirmation",
    WaitingConfirmation: "WaitingConfirmation",
    OfferReceived: "WaitingConfirmation",
    OfferSent: "WaitingConfirmation",
    Paid: "Paid",
    Finished: "Finished",
  };

  return map[status] ?? status;
}

export function normalizeBackendOrder(raw: any): BackendOrderDto {
  if (!raw || typeof raw !== "object") {
    return {
      id: "",
      status: "New",
      lines: [],
      items: [],
      totalAmount: 0,
      placedAt: new Date().toISOString(),
    };
  }

  const id = String(raw.orderId ?? raw.OrderId ?? raw.id ?? raw.Id ?? "");
  const placedAt = String(
    raw.creationDate ??
      raw.CreationDate ??
      raw.placedAt ??
      raw.PlacedAt ??
      new Date().toISOString(),
  );

  const rawStatus = raw.status ?? raw.Status ?? "New";
  const statusStr = normalizeBackendOrderStatus(rawStatus);

  const rawItems = Array.isArray(raw.items ?? raw.Items)
    ? (raw.items ?? raw.Items)
    : Array.isArray(raw.lines ?? raw.Lines)
      ? (raw.lines ?? raw.Lines)
      : [];

  const lines: BackendOrderLineDto[] = rawItems.map((item: any) => {
    const qty = Number(
      item.count ??
        item.Count ??
        item.quantity ??
        item.Quantity ??
        item.requestedQuantity ??
        1,
    );
    const rawFinalPrice = item.finalPrice ?? item.FinalPrice;
    const rawBasePrice = item.basePrice ?? item.BasePrice;
    const rawUnitPrice = item.unitPrice ?? item.UnitPrice ?? item.price ?? item.Price;

    let unitPrice = 0;
    if (rawUnitPrice !== undefined && rawUnitPrice !== null) {
      unitPrice = Number(rawUnitPrice);
    } else if (rawFinalPrice !== undefined && rawFinalPrice !== null && qty > 0) {
      unitPrice = Number(rawFinalPrice) / qty;
    } else if (rawBasePrice !== undefined && rawBasePrice !== null) {
      unitPrice = Number(rawBasePrice);
    }

    const basePrice = Number(rawBasePrice ?? rawUnitPrice ?? unitPrice);
    const totalPrice = Number(
      rawFinalPrice ??
        item.totalPrice ??
        item.TotalPrice ??
        unitPrice * qty,
    );
    const finalPrice = Number(rawFinalPrice ?? totalPrice);

    return {
      productId: item.productId ?? item.ProductId ?? "",
      productName: String(
        item.productName ??
          item.ProductName ??
          item.name ??
          item.Name ??
          "Product",
      ),
      productCode: item.productCode ?? item.ProductCode,
      quantity: qty,
      count: qty,
      unitPrice,
      totalPrice,
      basePrice,
      finalPrice,
      discountPercent: item.discountPercent ?? item.DiscountPercent,
      unit:
        item.unitDisplay ??
        item.UnitDisplay ??
        item.unitName ??
        item.UnitName ??
        item.unit ??
        item.Unit ??
        "Piece",
      unitDisplay: item.unitDisplay ?? item.UnitDisplay,
      unitName: item.unitName ?? item.UnitName,
      imageUrl: item.imageUrl ?? item.ImageUrl ?? item.image ?? item.Image,
      sellingOptionId: item.sellingOptionId ?? item.SellingOptionId,
      sellingOptionName: item.sellingOptionName ?? item.SellingOptionName,
      appliedPromotionId: item.appliedPromotionId ?? item.AppliedPromotionId,
      comment: item.comment ?? item.Comment ?? "",
    };
  });

  const totalAmount = Number(
    raw.finalPrice ??
      raw.FinalPrice ??
      raw.totalPrice ??
      raw.TotalPrice ??
      raw.totalAmount ??
      raw.TotalAmount ??
      lines.reduce((sum, l) => sum + l.totalPrice, 0),
  );

  const rawDeliveryPoint =
    raw.deliveryPoint ??
    raw.DeliveryPoint ??
    raw.deliveryAddressSnapshot ??
    raw.DeliveryAddressSnapshot;

  let deliveryAddress =
    raw.deliveryAddress ??
    raw.DeliveryAddress ??
    rawDeliveryPoint?.deliveryAddress ??
    rawDeliveryPoint?.DeliveryAddress ??
    rawDeliveryPoint?.fullAddress ??
    rawDeliveryPoint?.FullAddress ??
    raw.address ??
    raw.Address ??
    raw.clientAddress ??
    raw.ClientAddress ??
    raw.horecaAddress ??
    raw.HorecaAddress ??
    "";

  let contactPerson =
    raw.contactPerson ??
    raw.ContactPerson ??
    rawDeliveryPoint?.contactPerson ??
    rawDeliveryPoint?.ContactPerson ??
    raw.createdByEmployeeName ??
    raw.CreatedByEmployeeName ??
    "";

  let contactPhone =
    raw.contactPhone ??
    raw.ContactPhone ??
    rawDeliveryPoint?.contactPhone ??
    rawDeliveryPoint?.ContactPhone ??
    raw.clientPhoneNumber ??
    raw.ClientPhoneNumber ??
    "";

  let lat: number | null =
    raw.lat !== undefined && raw.lat !== null
      ? Number(raw.lat)
      : raw.Lat !== undefined && raw.Lat !== null
        ? Number(raw.Lat)
        : raw.latitude !== undefined && raw.latitude !== null
          ? Number(raw.latitude)
          : raw.Latitude !== undefined && raw.Latitude !== null
            ? Number(raw.Latitude)
            : rawDeliveryPoint?.lat !== undefined && rawDeliveryPoint?.lat !== null
              ? Number(rawDeliveryPoint.lat)
              : rawDeliveryPoint?.Lat !== undefined && rawDeliveryPoint?.Lat !== null
                ? Number(rawDeliveryPoint.Lat)
                : null;

  let lon: number | null =
    raw.lon !== undefined && raw.lon !== null
      ? Number(raw.lon)
      : raw.Lon !== undefined && raw.Lon !== null
        ? Number(raw.Lon)
        : raw.lng !== undefined && raw.lng !== null
          ? Number(raw.lng)
          : raw.Lng !== undefined && raw.Lng !== null
            ? Number(raw.Lng)
            : raw.longitude !== undefined && raw.longitude !== null
              ? Number(raw.longitude)
              : raw.Longitude !== undefined && raw.Longitude !== null
                ? Number(raw.Longitude)
                : rawDeliveryPoint?.lon !== undefined && rawDeliveryPoint?.lon !== null
                  ? Number(rawDeliveryPoint.lon)
                  : rawDeliveryPoint?.Lon !== undefined && rawDeliveryPoint?.Lon !== null
                    ? Number(rawDeliveryPoint.Lon)
                    : null;

  const rawDescription = String(raw.description ?? raw.Description ?? "");
  const deliveryTagMatch = rawDescription.match(
    /\[Delivery:\s*([^\]|]+)(?:\|\s*Contact:\s*([^\]|]+))?(?:\|\s*Phone:\s*([^\]|]+))?(?:\|\s*Geo:\s*([0-9.-]+),\s*([0-9.-]+))?\]/,
  );
  if (deliveryTagMatch) {
    if (!deliveryAddress || deliveryAddress === "[No Address]") {
      deliveryAddress = deliveryTagMatch[1].trim();
    }
    if (!contactPerson && deliveryTagMatch[2]) {
      contactPerson = deliveryTagMatch[2].trim();
    }
    if (!contactPhone && deliveryTagMatch[3]) {
      contactPhone = deliveryTagMatch[3].trim();
    }
    if ((lat === null || isNaN(lat)) && deliveryTagMatch[4]) {
      lat = parseFloat(deliveryTagMatch[4]);
    }
    if ((lon === null || isNaN(lon)) && deliveryTagMatch[5]) {
      lon = parseFloat(deliveryTagMatch[5]);
    }
  }

  const rawOrderNum = raw.orderNum ?? raw.OrderNum ?? raw.orderNumber ?? raw.OrderNumber;
  const orderNum = rawOrderNum ? String(rawOrderNum) : (id.length <= 16 && !id.includes("-") ? id : generateOrderNum(placedAt));

  return {
    id,
    orderId: id,
    orderNum,
    orderNumber: orderNum,
    status: statusStr as BackendOrderStatus,
    statusCode: typeof rawStatus === "number" ? rawStatus : undefined,
    horecaId: raw.horecaId ?? raw.HorecaId ?? raw.clientId ?? raw.ClientId,
    horecaName:
      raw.horecaName ??
      raw.HorecaName ??
      raw.clientName ??
      raw.ClientName ??
      raw.restaurantName ??
      raw.RestaurantName,
    clientName:
      raw.clientName ?? raw.ClientName ?? raw.horecaName ?? raw.HorecaName,
    restaurantName:
      raw.restaurantName ??
      raw.RestaurantName ??
      raw.clientName ??
      raw.ClientName,
    supplierId:
      raw.supplierId ?? raw.SupplierId ?? raw.suplierId ?? raw.SuplierId,
    supplierName:
      raw.supplierName ??
      raw.SupplierName ??
      raw.suplierName ??
      raw.SuplierName,
    suplierName:
      raw.suplierName ??
      raw.SuplierName ??
      raw.supplierName ??
      raw.SupplierName,
    deliveryAddress: deliveryAddress || undefined,
    deliveryAddressId: String(
      raw.deliveryAddressId ?? raw.DeliveryAddressId ?? raw.deliveryPointId ?? raw.DeliveryPointId ?? "",
    ),
    contactPerson: contactPerson || undefined,
    contactPhone: contactPhone || undefined,
    lat: lat !== null && !isNaN(lat) ? lat : null,
    lon: lon !== null && !isNaN(lon) ? lon : null,
    clientPhoneNumber:
      raw.clientPhoneNumber ?? raw.ClientPhoneNumber ?? contactPhone,
    clientEmail: raw.clientEmail ?? raw.ClientEmail,
    createdByEmployeeId: raw.createdByEmployeeId ?? raw.CreatedByEmployeeId,
    createdByEmployeeName: raw.createdByEmployeeName ?? raw.CreatedByEmployeeName,
    assignedEmployeeId: raw.assignedEmployeeId ?? raw.AssignedEmployeeId,
    assignedEmployeeName:
      raw.assignedEmployeeName ?? raw.AssignedEmployeeName,
    supplierContactName:
      raw.supplierContactName ??
      raw.SupplierContactName ??
      raw.assignedEmployeeName ??
      raw.AssignedEmployeeName,
    supplierPhone:
      raw.supplierPhone ??
      raw.SupplierPhone ??
      raw.supplierPhoneNumber ??
      raw.SupplierPhoneNumber ??
      raw.suplierPhoneNumber ??
      raw.SuplierPhoneNumber,
    supplierEmail:
      raw.supplierEmail ??
      raw.SupplierEmail ??
      raw.suplierEmail ??
      raw.SuplierEmail,
    supplierAddress:
      raw.supplierAddress ??
      raw.SupplierAddress ??
      raw.suplierAddress ??
      raw.SuplierAddress,
    description: raw.description ?? raw.Description,
    lines,
    items: lines,
    totalAmount,
    totalPrice: Number(raw.totalPrice ?? raw.TotalPrice ?? totalAmount),
    finalPrice: Number(raw.finalPrice ?? raw.FinalPrice ?? totalAmount),
    totalDiscount: Number(
      raw.totalDiscount ??
        raw.TotalDiscount ??
        raw.discount ??
        raw.Discount ??
        0,
    ),
    currency: raw.currency ?? raw.Currency ?? "AMD",
    placedAt,
    creationDate: placedAt,
    updatedAt: raw.updatedAt ?? raw.UpdatedAt,
    events: raw.events ?? raw.Events,
  };
}

function buildQueryString(filter?: OrderFilterRequest): string {
  if (!filter) return "";
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filter)) {
    if (value !== undefined && value !== null && value !== "") {
      params.append(key, String(value));
    }
  }
  const q = params.toString();
  return q ? `?${q}` : "";
}

export async function getHorecaOrders(filter?: OrderFilterRequest): Promise<BackendOrderDto[]> {
  const query = buildQueryString(filter);
  const res = await apiRequest<unknown>(`/api/Orders/get-orders${query}`, {
    method: "GET",
  });
  if (Array.isArray(res)) return res.map(normalizeBackendOrder);
  if (res && typeof res === "object" && Array.isArray((res as any).items)) {
    return (res as any).items.map(normalizeBackendOrder);
  }
  return [];
}

export async function getSupplierOrders(filter?: OrderFilterRequest): Promise<BackendOrderDto[]> {
  const query = buildQueryString(filter);
  const res = await apiRequest<unknown>(`/api/Orders/supplier/get-orders${query}`, {
    method: "GET",
  });
  if (Array.isArray(res)) return res.map(normalizeBackendOrder);
  if (res && typeof res === "object" && Array.isArray((res as any).items)) {
    return (res as any).items.map(normalizeBackendOrder);
  }
  return [];
}

export async function getHorecaOrderById(orderId: string): Promise<BackendOrderDto | null> {
  const cleanId = String(orderId).trim().toLowerCase();
  const orders = await getHorecaOrders({ pageSize: 500 });
  return (
    orders.find(
      (o) =>
        String(o.id).toLowerCase() === cleanId ||
        String(o.orderId).toLowerCase() === cleanId ||
        String(o.orderNumber).toLowerCase() === cleanId,
    ) ?? null
  );
}

export async function getSupplierOrderById(orderId: string): Promise<BackendOrderDto> {
  const cleanId = String(orderId).trim().toLowerCase();
  try {
    const res = await apiRequest<unknown>(`/api/Orders/supplier/${encodeURIComponent(orderId)}`, {
      method: "GET",
    });
    return normalizeBackendOrder(res);
  } catch (err) {
    try {
      const orders = await getSupplierOrders({ pageSize: 500 });
      const match = orders.find(
        (o) =>
          String(o.id).toLowerCase() === cleanId ||
          String(o.orderId).toLowerCase() === cleanId ||
          String(o.orderNumber).toLowerCase() === cleanId,
      );
      if (match) return match;
    } catch {
      // ignore
    }
    throw err;
  }
}

export async function createOrder(payload: CreateOrderRequest): Promise<BackendOrderDto> {
  const body = {
    suplierId: payload.suplierId || payload.supplierId || "",
    supplierId: payload.supplierId || payload.suplierId || "",
    deliveryAddressId: payload.deliveryAddressId ?? null,
    description: payload.description ?? null,
    products: (payload.products || []).map((p) => ({
      productId: Number(p.productId),
      count: Number(p.count),
    })),
  };
  const res = await apiRequest<unknown>("/api/Orders/create", {
    method: "POST",
    body: JSON.stringify(body),
  });
  return normalizeBackendOrder(res);
}

export async function createMultiSupplierOrder(
  payload: CreateMultiSupplierOrderRequest,
): Promise<BackendOrderDto[]> {
  const body = {
    deliveryAddressId: payload.deliveryAddressId ?? null,
    description: payload.description ?? null,
    supplierOrders: (payload.supplierOrders || []).map((group) => ({
      supplierId: group.supplierId || "",
      description: group.description ?? null,
      products: (group.products || []).map((p) => ({
        productId: Number(p.productId),
        count: Number(p.count),
      })),
    })),
  };
  const res = await apiRequest<unknown>("/api/Orders/create-multi", {
    method: "POST",
    body: JSON.stringify(body),
  });
  if (Array.isArray(res)) return res.map(normalizeBackendOrder);
  return [];
}

export async function checkoutCart(payload: CheckoutCartRequest): Promise<BackendOrderDto[]> {
  const res = await apiRequest<unknown>("/api/Orders/checkout-cart", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (Array.isArray(res)) return res.map(normalizeBackendOrder);
  return [];
}

export async function updateOrderStatus(
  orderId: string,
  status: BackendOrderStatus | string,
): Promise<void> {
  const normalizedStatus = normalizeBackendOrderStatus(status);
  try {
    return await apiRequest<void>("/api/Orders/update-status", {
      method: "PATCH",
      body: JSON.stringify({ orderId, status: normalizedStatus }),
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 405) {
      return await apiRequest<void>("/api/Orders/update-status", {
        method: "POST",
        body: JSON.stringify({ orderId, status: normalizedStatus }),
      });
    }
    throw error;
  }
}

export async function updateDraftOrder(
  orderId: string,
  payload: CreateOrderRequest,
): Promise<void> {
  const body = {
    suplierId: payload.suplierId || payload.supplierId || "",
    supplierId: payload.supplierId || payload.suplierId || "",
    deliveryAddressId: payload.deliveryAddressId ?? null,
    description: payload.description ?? null,
    products: (payload.products || []).map((p) => ({
      productId: Number(p.productId),
      count: Number(p.count),
    })),
  };
  return apiRequest<void>(`/api/Orders/${encodeURIComponent(orderId)}/update-draft`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export async function acceptOrder(orderId: string): Promise<void> {
  return apiRequest<void>(`/api/Orders/${encodeURIComponent(orderId)}/accept`, {
    method: "POST",
  });
}

export async function assignOrder(orderId: string, targetEmployeeId?: string): Promise<void> {
  const query = targetEmployeeId ? `?targetEmployeeId=${encodeURIComponent(targetEmployeeId)}` : "";
  return apiRequest<void>(`/api/Orders/${encodeURIComponent(orderId)}/assign${query}`, {
    method: "POST",
  });
}

export async function sendPriceOffer(payload: PriceOfferRequest): Promise<void> {
  const body = {
    orderId: payload.orderId,
    savePricesForCustomer: payload.savePricesForCustomer ?? false,
    items: (payload.items || []).map((item) => ({
      productId: Number(item.productId),
      newPrice: Number(item.newPrice ?? item.offeredPrice ?? 0),
      newQuantity: Number(item.newQuantity ?? item.quantity ?? 1),
      comment: item.comment ?? null,
    })),
  };
  return apiRequest<void>("/api/Orders/send-offer", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function sendPriceRequest(payload: PriceRequestDto): Promise<unknown> {
  const body = {
    restaurantId: payload.restaurantId ?? null,
    restaurantName: payload.restaurantName ?? null,
    deliveryAddress: payload.deliveryAddress ?? null,
    deliveryDate: payload.deliveryDate ?? null,
    hvhh: payload.hvhh ?? null,
    comment: payload.comment ?? null,
    items: (payload.items || []).map((i) => ({
      productId: Number(i.productId),
      supplierId: i.supplierId ?? payload.supplierId ?? null,
      requestedQuantity: Number(i.requestedQuantity ?? i.quantity ?? 1),
    })),
  };
  return apiRequest<unknown>("/api/Orders/price-request", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function respondToOffer(orderId: string, accept: boolean): Promise<void> {
  return apiRequest<void>(
    `/api/Orders/${encodeURIComponent(orderId)}/respond-to-offer?accept=${Boolean(accept)}`,
    {
      method: "POST",
    },
  );
}

export async function acceptOffer(orderId: string): Promise<void> {
  return apiRequest<void>(`/api/Orders/${encodeURIComponent(orderId)}/accept-offer`, {
    method: "POST",
  });
}

export async function rejectOffer(orderId: string): Promise<void> {
  return apiRequest<void>(`/api/Orders/${encodeURIComponent(orderId)}/reject-offer`, {
    method: "POST",
  });
}

export async function cancelOrder(orderId: string): Promise<void> {
  return apiRequest<void>(`/api/Orders/${encodeURIComponent(orderId)}/cancel`, {
    method: "POST",
  });
}

export async function approveOrder(orderId: string): Promise<void> {
  return apiRequest<void>(`/api/Orders/${encodeURIComponent(orderId)}/approve`, {
    method: "POST",
  });
}

export async function repeatOrder(
  orderId: string,
): Promise<{ message: string; newOrderId: string }> {
  return apiRequest<{ message: string; newOrderId: string }>(
    `/api/Orders/repeat/${encodeURIComponent(orderId)}`,
    {
      method: "POST",
    },
  );
}

function parseContentDispositionFileName(header: string | null): string | null {
  if (!header) return null;
  const utf8Match = header.match(/filename\*=UTF-8''([^;\n]+)/i);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1].trim().replace(/^["']|["']$/g, ""));
    } catch {
      return utf8Match[1].trim().replace(/^["']|["']$/g, "");
    }
  }
  const simpleMatch = header.match(/filename="?([^";\n]+)"?/i);
  return simpleMatch?.[1]?.trim() || null;
}

export async function exportOrderForSoftware(
  orderId: string,
  options?: { softWareName?: SoftWareName | null; lang?: string },
): Promise<{ blob: Blob; fileName: string }> {
  const params = new URLSearchParams();
  if (options?.softWareName) {
    params.set("softWareName", options.softWareName);
  }
  if (options?.lang) {
    params.set("lang", options.lang);
  }
  const query = params.toString() ? `?${params.toString()}` : "";
  const path = `/api/Orders/${encodeURIComponent(orderId)}/export${query}`;

  const token = getClientAuthToken();
  const headers: Record<string, string> = {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  let response: Response;
  try {
    response = await fetch(resolveRequestUrl(path), {
      method: "GET",
      headers,
    });
  } catch (networkError) {
    const errorMsg = networkError instanceof Error ? networkError.message : "Network error";
    throw new ApiError(
      `Bad Gateway (502): Unable to connect to the backend server (${errorMsg}).`,
      502,
    );
  }

  if (!response.ok) {
    if (response.status === 401) {
      handleUnauthorizedSession();
    }
    let payload: any = null;
    try {
      const text = await response.text();
      try {
        payload = JSON.parse(text);
      } catch {
        payload = text && !text.toLowerCase().includes("<html") ? text : null;
      }
    } catch {
      payload = null;
    }
    throw new ApiError(getErrorMessage(payload, response.status), response.status);
  }

  const blob = await response.blob();
  const fallbackName = `${options?.softWareName ?? "Synko"}_Invoice_${orderId}.xlsx`;
  const fileName =
    parseContentDispositionFileName(response.headers.get("content-disposition")) ??
    fallbackName;

  return { blob, fileName };
}

export function triggerBrowserFileDownload(blob: Blob, fileName: string): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = fileName;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => {
    URL.revokeObjectURL(objectUrl);
  }, 1000);
}

export function generateOrderNum(dateInput?: Date | string): string {
  const d = dateInput ? new Date(dateInput) : new Date();
  const validDate = isNaN(d.getTime()) ? new Date() : d;
  const letters = Array.from({ length: 3 }, () =>
    String.fromCharCode(65 + Math.floor(Math.random() * 26))
  ).join("");
  const dd = String(validDate.getDate()).padStart(2, "0");
  const MM = String(validDate.getMonth() + 1).padStart(2, "0");
  const yy = String(validDate.getFullYear()).slice(-2);
  const HH = String(validDate.getHours()).padStart(2, "0");
  const mm = String(validDate.getMinutes()).padStart(2, "0");
  return `${letters}-${dd}${MM}${yy}${HH}${mm}`;
}


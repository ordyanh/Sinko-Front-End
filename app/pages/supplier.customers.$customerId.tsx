import {
  ArrowLeft,
  Building2,
  ClipboardList,
  Mail,
  MapPin,
  Phone,
  Receipt,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router";
import { useCallback, useEffect, useState } from "react";
import { type CustomerOrderStatus } from "~/entities/horeca";
import { DashboardPageContent } from "~/shared/ui";
import {
  getClientProfile,
  setClientProductPrice,
} from "~/shared/api";
import {
  getHorecaUsers,
  getLoggedInUser,
  getOrdersForSupplier,
  getSupplierProducts,
  saveSupplierProduct,
  type LoggedInUser,
  type StoredSupplierProduct,
} from "~/shared/lib/indexed-db";
import {
  IndividualPricesSection,
  type IndividualPrice,
  type IndividualPriceResource,
} from "~/features/individual-prices";
import {
  formatLocalizedCurrency,
  formatLocalizedDate,
  getLocalizedActivityType,
  getLocalizedOrderStatus,
  getLocalizedRegion,
  getLocalizedUnitName,
  useTranslation,
} from "~/shared/lib/i18n";

const orderStatusClasses: Record<CustomerOrderStatus, string> = {
  New: "border-[#fde68a] bg-[#fffbeb] text-[#b45309]",
  Rejected: "border-[#fecdd3] bg-[#fff1f2] text-[#be123c]",
  "Waiting for restaurant confirmation": "border-[#bae6fd] bg-[#f0f9ff] text-[#0369a1]",
  Confirmed: "border-[#c7dbfd] bg-[#eff6ff] text-[#2563eb]",
  Preparing: "border-[#ddd6fe] bg-[#f5f3ff] text-[#6d28d9]",
  Shipped: "border-[#a5f3fc] bg-[#ecfeff] text-[#0e7490]",
  Delivered: "border-[#bbf7d0] bg-[#ecfdf3] text-[#15803d]",
  Cancelled: "border-[#e6e8ee] bg-[#f7f8fa] text-[#5e6270]",
};

type SupplierCustomerProfile = {
  id: string;
  companyName: string;
  email: string;
  phone: string;
  address: string;
  activityType: string;
  taxCode: string;
  status: "Active";
  totalOrders: number;
  recentOrders: Array<{
    id: string;
    orderNum?: string;
    date: string;
    status: CustomerOrderStatus;
    itemCount: number;
    total: number;
  }>;
};

function toSupplierCustomerProfile(user: LoggedInUser): SupplierCustomerProfile {
  return {
    id: user.id,
    companyName: user.companyName,
    email: user.email,
    phone: "",
    address: user.address,
    activityType: "HORECA",
    taxCode: "",
    status: "Active",
    totalOrders: 0,
    recentOrders: [],
  };
}

function sellingOptionResourceId(productId: string, sellingOptionId: string) {
  return `${productId}:${sellingOptionId}`;
}

export default function SupplierCustomerProfilePage() {
  const { t, language } = useTranslation();
  const formatCurrency = useCallback(
    (amount: number) => formatLocalizedCurrency(amount, language),
    [language],
  );
  const { customerId } = useParams();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<SupplierCustomerProfile | null>();
  const [accountId, setAccountId] = useState<string>();
  const [supplierProducts, setSupplierProducts] = useState<StoredSupplierProduct[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [priceSaveError, setPriceSaveError] = useState<string>();
  const [isSavingPrices, setIsSavingPrices] = useState(false);

  useEffect(() => {
    let isCurrent = true;

    void (async () => {
      const [customers, user] = await Promise.all([
        getHorecaUsers(),
        getLoggedInUser(),
      ]);
      if (!isCurrent) return;

      if (user?.role === "supplier") {
        const [products, orders] = await Promise.all([
          getSupplierProducts(user.id),
          getOrdersForSupplier(user.id),
        ]);
        if (!isCurrent) return;

        setAccountId(user.id);
        setSupplierProducts(products);

        let remoteProfile = null;
        try {
          if (customerId) {
            remoteProfile = await getClientProfile(customerId);
          }
        } catch {
          // fallback
        }

        const horecaUser = customers.find((candidate) => candidate.id === customerId);
        const customerOrders = orders.filter((order) => order.horecaAccountId === customerId);
        if (remoteProfile) {
          setCustomer({
            id: remoteProfile.id || remoteProfile.clientId || customerId || "",
            companyName: remoteProfile.companyName || horecaUser?.companyName || "",
            email: remoteProfile.email || horecaUser?.email || "—",
            phone: remoteProfile.phoneNumber || "",
            address: remoteProfile.address || horecaUser?.address || "Yerevan",
            activityType: "HORECA",
            taxCode: remoteProfile.taxCode || remoteProfile.hvhh || "",
            status: "Active",
            totalOrders: remoteProfile.totalOrders ?? customerOrders.length,
            recentOrders: customerOrders.slice(0, 5).map((order) => ({
              id: order.id,
              orderNum: order.orderNum || order.orderNumber || order.id,
              date: order.placedAt,
              status: order.status,
              itemCount: order.lines.reduce(
                (count, line) => count + line.requestedQuantity,
                0,
              ),
              total: order.lines.reduce(
                (total, line) => total + line.offeredPrice * line.offeredQuantity,
                0,
              ),
            })),
          });
        } else {
          setCustomer(
            horecaUser
              ? {
                  ...toSupplierCustomerProfile(horecaUser),
                  totalOrders: customerOrders.length,
                  recentOrders: customerOrders.slice(0, 5).map((order) => ({
                    id: order.id,
                    orderNum: order.orderNum || order.orderNumber || order.id,
                    date: order.placedAt,
                    status: order.status,
                    itemCount: order.lines.reduce(
                      (count, line) => count + line.requestedQuantity,
                      0,
                    ),
                    total: order.lines.reduce(
                      (total, line) => total + line.offeredPrice * line.offeredQuantity,
                      0,
                    ),
                  })),
                }
              : null,
          );
        }
      } else {
        const horecaUser = customers.find((candidate) => candidate.id === customerId);
        setCustomer(horecaUser ? toSupplierCustomerProfile(horecaUser) : null);
      }
      setIsLoadingProducts(false);
    })()
      .catch(() => {
        if (!isCurrent) return;
        setCustomer(null);
        setIsLoadingProducts(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [customerId]);

  const individualPriceResources: IndividualPriceResource[] = supplierProducts.flatMap(
    (product) =>
      product.sellingOptions.map((option) => ({
        id: sellingOptionResourceId(product.id, option.id),
        label: `${product.name} · ${option.quantity} ${
          option.unitType === "Custom selling unit"
            ? option.customUnit || t("products.customUnit")
            : getLocalizedUnitName(option.unitType, t)
        }`,
        description: `${t("products.minOrder")}: ${option.minimumOrderQuantity}`,
        originalPrice: option.price,
        imageUrl: product.imageUrl ?? "",
      })),
  );
  const customerPrices: IndividualPrice[] = customer
    ? supplierProducts.flatMap((product) =>
        product.sellingOptions.flatMap((option) =>
          option.companyPrices
            .filter((price) => price.resourceId === customer.id)
            .map((price) => ({
              resourceId: sellingOptionResourceId(product.id, option.id),
              individualPrice: price.individualPrice,
            })),
        ),
      )
    : [];

  async function saveCustomerPrices(prices: IndividualPrice[]) {
    if (!accountId || !customer) return;

    const pricesBySellingOption = new Map(
      prices.map((price) => [price.resourceId, price.individualPrice]),
    );
    const updatedProducts = supplierProducts.map((product) => ({
      ...product,
      sellingOptions: product.sellingOptions.map((option) => {
        const individualPrice = pricesBySellingOption.get(
          sellingOptionResourceId(product.id, option.id),
        );
        const otherCompanyPrices = option.companyPrices.filter(
          (price) => price.resourceId !== customer.id,
        );

        return {
          ...option,
          companyPrices:
            individualPrice === undefined
              ? otherCompanyPrices
              : [
                  ...otherCompanyPrices,
                  { resourceId: customer.id, individualPrice },
                ],
        };
      }),
    }));

    setSupplierProducts(updatedProducts);
    setPriceSaveError(undefined);
    setIsSavingPrices(true);
    try {
      await Promise.all(updatedProducts.map((product) => saveSupplierProduct(product)));
      await Promise.allSettled(
        prices.map(async (p) => {
          const rawProdId = parseInt(p.resourceId.split(":")[0]?.replace(/\D/g, "") || "", 10);
          if (rawProdId > 0 && customer.id) {
            await setClientProductPrice(customer.id, rawProdId, p.individualPrice);
          }
        }),
      );
    } catch {
      setPriceSaveError(t("orders.saveCompanyPricesError"));
    } finally {
      setIsSavingPrices(false);
    }
  }

  if (customer === undefined) {
    return (
      <DashboardPageContent>
        <section className="rounded-[24px] border border-[#e6e8ee] bg-white p-10 text-center text-sm font-medium text-[#5e6270] shadow-[0_8px_24px_rgba(15,23,42,0.05)]">
          {t("customers.loadingCustomer")}
        </section>
      </DashboardPageContent>
    );
  }

  if (!customer) {
    return (
      <DashboardPageContent>
        <section className="rounded-[24px] border border-[#e6e8ee] bg-white p-10 text-center shadow-[0_8px_24px_rgba(15,23,42,0.05)]">
          <p className="text-lg font-bold text-[#22252e]">
            {t("customers.customerNotFound")}
          </p>
          <p className="mt-2 text-sm text-[#5e6270]">
            {t("customers.customerNotFoundDesc")}
          </p>
          <Link
            to="/supplier/customers"
            className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#e6e8ee] bg-white px-5 py-2.5 text-center text-sm font-semibold text-[#22252e] transition hover:bg-[#f7f8fa]"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            {t("customers.backToCustomers")}
          </Link>
        </section>
      </DashboardPageContent>
    );
  }

  return (
    <DashboardPageContent className="pb-10">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Link
            to="/supplier/customers"
            className="inline-flex items-center gap-2 text-[13px] font-medium text-[#5e6270] transition hover:text-[#22252e]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t("customers.backToCustomers")}
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-3.5">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[#eff6ff] text-primary">
            <Building2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[26px] font-bold tracking-[-0.02em] text-[#22252e]">
                {customer.companyName || t("suppliers.clientCompany")}
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                  customer.status === "Active"
                    ? "border-[#bbf7d0] bg-[#ecfdf3] text-[#15803d]"
                    : "border-[#e6e8ee] bg-[#f7f8fa] text-[#5e6270]"
                }`}
              >
                {customer.status === "Active" ? t("employees.active") : customer.status}
              </span>
            </div>
            <p className="mt-0.5 text-[13.5px] text-[#5e6270]">
              {getLocalizedActivityType(customer.activityType, t)} · {t("customers.totalOrders")}: {customer.totalOrders}
            </p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_400px]">
          <div className="space-y-6">
            <section className="rounded-[24px] border border-[#e6e8ee] bg-white p-6 shadow-[0_8px_24px_rgba(15,23,42,0.05)] sm:p-7">
              <div className="mb-6 flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-[17px] font-bold text-[#22252e]">
                    {t("customers.orderHistory")}
                  </h2>
                  <p className="mt-1 text-[13.5px] text-[#5e6270]">
                    {t("customers.recentOrdersDesc")}
                  </p>
                </div>
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#eff6ff] text-primary">
                  <ClipboardList className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
              </div>

              {customer.recentOrders.length === 0 ? (
                <p className="rounded-[16px] bg-[#f7f8fa] px-4 py-7 text-center text-sm text-[#5e6270]">
                  {t("customers.noOrdersYet")}
                </p>
              ) : (
                <ul className="divide-y divide-[#eef0f5]">
                  {customer.recentOrders.map((order) => (
                    <li
                      key={order.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                    >
                      <div>
                        <Link
                          to={`/supplier/orders/${order.id}`}
                          className="text-sm font-semibold text-[#22252e] transition hover:text-primary"
                        >
                          {order.orderNum || order.id}
                        </Link>
                        <p className="mt-0.5 text-xs text-[#5e6270]">
                          {formatLocalizedDate(order.date, language)} · {order.itemCount} {t("orders.items")}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${orderStatusClasses[order.status]}`}
                        >
                          {getLocalizedOrderStatus(order.status, t)}
                        </span>
                        <span className="text-sm font-bold text-[#22252e] tabular-nums">
                          {formatCurrency(order.total)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              <button
                type="button"
                onClick={() =>
                  navigate(`/supplier/orders?customerId=${customer.id}`)
                }
                className="mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-[#e6e8ee] bg-white px-5 py-2.5 text-center text-[13px] font-semibold text-[#22252e] transition hover:bg-[#f7f8fa] sm:w-auto"
              >
                {t("suppliers.viewAllOrders")}
              </button>
            </section>

            {isLoadingProducts ? (
              <p className="rounded-[24px] border border-[#e6e8ee] bg-white p-6 text-center text-sm text-[#5e6270] shadow-[0_8px_24px_rgba(15,23,42,0.05)]">
                {t("common.loading")}
              </p>
            ) : (
              <IndividualPricesSection
                resourceLabel={t("common.sellingOption")}
                resourceLabelPlural={t("common.sellingOptions")}
                title={t("common.individualPrices")}
                description={t("common.overridePriceDesc", {
                  target: t("common.sellingOptions"),
                })}
                resources={individualPriceResources}
                initialPrices={customerPrices}
                resetKey={customer.id}
                formatPrice={formatCurrency}
                idPrefix={`customer-${customer.id}-selling-option-price`}
                onPricesChange={saveCustomerPrices}
              />
            )}
            {isSavingPrices ? (
              <p className="text-sm text-[#5e6270]">{t("common.saving")}</p>
            ) : null}
            {priceSaveError ? (
              <p role="alert" className="text-sm text-[#dc2626]">{priceSaveError}</p>
            ) : null}
          </div>

          <section className="h-fit space-y-5 rounded-[24px] border border-[#e6e8ee] bg-white p-6 shadow-[0_8px_24px_rgba(15,23,42,0.05)] sm:p-7">
            <h2 className="text-[17px] font-bold text-[#22252e]">
              {t("customers.customerProfile")}
            </h2>

            <dl className="divide-y divide-[#eef0f5] text-sm">
              <div className="flex items-start gap-3 py-3 first:pt-0">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#8a8f9e]" aria-hidden="true" />
                <div>
                  <dt className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#5e6270]">{t("common.email")}</dt>
                  <dd className="mt-0.5 font-medium text-[#22252e]">{customer.email}</dd>
                </div>
              </div>
              <div className="flex items-start gap-3 py-3">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#8a8f9e]" aria-hidden="true" />
                <div>
                  <dt className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#5e6270]">{t("common.phone")}</dt>
                  <dd className="mt-0.5 font-medium text-[#22252e]">{customer.phone || t("common.notProvided")}</dd>
                </div>
              </div>
              <div className="flex items-start gap-3 py-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#8a8f9e]" aria-hidden="true" />
                <div>
                  <dt className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#5e6270]">{t("common.address")}</dt>
                  <dd className="mt-0.5 font-medium text-[#22252e]">{getLocalizedRegion(customer.address, t)}</dd>
                </div>
              </div>
              <div className="flex items-start gap-3 py-3">
                <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-[#8a8f9e]" aria-hidden="true" />
                <div>
                  <dt className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#5e6270]">{t("customers.activityType")}</dt>
                  <dd className="mt-0.5 font-medium text-[#22252e]">{getLocalizedActivityType(customer.activityType, t)}</dd>
                </div>
              </div>
              <div className="flex items-start gap-3 py-3 last:pb-0">
                <Receipt className="mt-0.5 h-4 w-4 shrink-0 text-[#8a8f9e]" aria-hidden="true" />
                <div>
                  <dt className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#5e6270]">{t("customers.taxCode")}</dt>
                  <dd className="mt-0.5 font-medium text-[#22252e]">{customer.taxCode || t("common.notProvided")}</dd>
                </div>
              </div>
            </dl>
          </section>
        </div>
      </div>
    </DashboardPageContent>
  );
}

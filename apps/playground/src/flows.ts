import { sitePath } from "./paths";
import type { Flow } from "@agentify/sdk";
export const selector = (id: string) => '[data-agent="' + id + '"]';
export function scenarios(fa: boolean): Flow[] {
  const t = (en: string, faText: string) => (fa ? faText : en);
  const step = (
    id: string,
    en: string,
    faText: string,
    route?: string,
    waitFor: Flow["steps"][number]["waitFor"] = "click",
  ) => ({
    target: selector(id),
    message: t(en, faText),
    route: route && sitePath(route),
    waitFor,
  });
  const products = step(
    "products",
    "Open Products in the sidebar.",
    "در منو Products را باز کنید.",
  );
  return [
    {
      id: "create-product",
      title: t("Create a product", "ساخت محصول"),
      description: t("Add a new product to the catalog", "افزودن محصول جدید"),
      steps: [
        products,
        step(
          "new-product",
          "Choose New product.",
          "روی New product بزنید.",
          "/products",
        ),
        step(
          "product-name",
          "Name your product, then choose Next.",
          "نام محصول را بنویسید و «بعدی» را بزنید.",
          "/products/new",
          "change",
        ),
        step(
          "price",
          "Enter a price above zero, then choose Next.",
          "قیمت را بیشتر از صفر وارد کنید و «بعدی» را بزنید.",
          "/products/new",
          "change",
        ),
        step(
          "product-form",
          "Save the product to add it to your catalog.",
          "با Save product محصول را ذخیره کنید.",
          "/products/new",
          "submit",
        ),
      ],
    },
    {
      id: "find-order",
      title: t("Find an order", "پیدا کردن سفارش"),
      steps: [
        step("orders", "Open Orders.", "Orders را باز کنید."),
        {
          ...step(
            "search",
            "Search for 1048, then choose Next.",
            "عدد 1048 را جست‌وجو کنید و «بعدی» را بزنید.",
            "/orders",
            "change",
          ),
          canAdvance: () =>
            document
              .querySelector<HTMLInputElement>(selector("search"))
              ?.value.trim() === "1048",
        },
        step(
          "order-1048",
          "Open order #1048 to view its details.",
          "سفارش 1048 را باز کنید.",
          "/orders",
        ),
      ],
    },
    {
      id: "filter-products",
      title: t("Filter products", "فیلتر محصولات"),
      steps: [
        products,
        step(
          "category",
          "Select a category to narrow the results.",
          "یک دسته را انتخاب کنید.",
          "/products",
          "change",
        ),
      ],
    },
    {
      id: "profile",
      title: t("Update your profile", "ویرایش پروفایل"),
      steps: [
        step("profile", "Open your profile.", "Profile را باز کنید."),
        step(
          "display",
          "Change the display name, then choose Next.",
          "نام خود را تغییر دهید و «بعدی» را بزنید.",
          "/profile",
          "change",
        ),
        step(
          "profile-form",
          "Save your profile.",
          "پروفایل را ذخیره کنید.",
          "/profile",
          "submit",
        ),
      ],
    },
    {
      id: "preferences",
      title: t("Change preferences", "تغییر تنظیمات"),
      steps: [
        step("settings", "Open Settings.", "Settings را باز کنید."),
        step(
          "density",
          "Switch the table density.",
          "فاصله سطرهای جدول را تغییر دهید.",
          "/settings",
          "change",
        ),
      ],
    },
    {
      id: "open-modal",
      title: t("Open invite dialog", "باز کردن پنجره دعوت"),
      steps: [
        step(
          "invite",
          "Click Invite to see the local invitation preview.",
          "برای پیش‌نمایش دعوت روی Invite بزنید.",
          "/",
        ),
      ],
    },
  ];
}

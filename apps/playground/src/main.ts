import { Agentify, states, CharacterView, type Config } from "@agentify/sdk";
import { h, render as mount } from "preact";
import {
  createIcons,
  LayoutDashboard,
  Package,
  ReceiptText,
  Users,
  Settings,
  User,
  SlidersHorizontal,
  RotateCcw,
  UserPlus,
  ArrowUpRight,
  ArrowRight,
  Plus,
  ListFilter,
  Search,
  SquarePen,
  ChevronRight,
  Copy,
  X,
  Store,
} from "lucide";
import { scenarios } from "./flows";
import { base, hosted, sitePath, currentPath } from "./paths";
import "./style.css";

const root = document.querySelector<HTMLElement>("#app")!;
const icons = () =>
  createIcons({
    icons: {
      LayoutDashboard,
      Package,
      ReceiptText,
      Users,
      Settings,
      User,
      SlidersHorizontal,
      RotateCcw,
      UserPlus,
      ArrowUpRight,
      ArrowRight,
      Plus,
      ListFilter,
      Search,
      SquarePen,
      ChevronRight,
      Copy,
      X,
      Store,
    },
  });
const i = (name: string) =>
  `<i data-lucide="${name.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase()}" aria-hidden="true"></i>`;
const escapeText = (s: string | number) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
const presets = ["mimo", "mochi", "boo", "orbit"] as const;
const colors = {
  mimo: "#8b92f8",
  mochi: "#fff0d6",
  boo: "#efeaff",
  orbit: "#395873",
};
const read = <T>(key: string, initial: T): T =>
  JSON.parse(sessionStorage.getItem("forma." + key) ?? "null") ?? initial;
const save = (key: string, value: unknown) =>
  sessionStorage.setItem("forma." + key, JSON.stringify(value));
const defaults = {
  preset: "mimo",
  color: "#8b92f8",
  accentColor: "#73d69a",
  size: 64,
  position: "bottom-right",
  animations: true,
  followTarget: true,
  theme: "auto",
  language: "en",
  highlightColor: "#7366ee",
  mode: "spotlight",
  server: false,
};
let cfg = read("options", defaults);
if (hosted) cfg.server = false;
function options(): Config {
  const { theme, language, highlightColor, mode, server, ...mascot } = cfg;
  return {
    theme,
    language,
    highlightColor,
    mode,
    endpoint: server ? "/api/agent" : undefined,
    mascot,
  } as Config;
}
const assistant = Agentify.init(options());
const register = () =>
  scenarios(cfg.language === "fa").forEach((flow) =>
    assistant.registerFlow(flow),
  );
const catalog = read("catalog", [
  { name: "Pebble lamp", price: 120, category: "Lighting" },
  { name: "Fold chair", price: 280, category: "Furniture" },
  { name: "Arc mirror", price: 165, category: "Decor" },
  { name: "Cloud sofa", price: 1299, category: "Furniture" },
  { name: "Stone vase", price: 65, category: "Decor" },
  { name: "Beam pendant", price: 170, category: "Lighting" },
]);
const orders = [
  "Kit Chen",
  "Alex Santos",
  "Nina Park",
  "Luis Costa",
  "Iman Lee",
  "Cora Hill",
].map((customer, index) => ({
  customer,
  id: 1048 - index,
  product: catalog[index],
  status: ["Paid", "Pending", "Paid", "Paid", "Refunded", "Paid"][index],
}));
const categories = ["Lighting", "Furniture", "Decor"];
let display = read("display", "Sam Rivera"),
  density = read("density", "Comfortable");
const pages = [
  ["dashboard", "LayoutDashboard"],
  ["products", "Package"],
  ["orders", "ReceiptText"],
  ["customers", "Users"],
  ["settings", "Settings"],
  ["profile", "User"],
];
const page = () => currentPath().split("/")[1] || "dashboard";
const route = (key: string) => (key === "dashboard" ? "/" : "/" + key);
const title = (s: string) => s[0].toUpperCase() + s.slice(1);
const select = (
  key: string,
  label: string,
  items: readonly string[],
  value = "",
) =>
  `<label>${label}<select name="${key}" id="${key}" data-agent="${key}">${items.map((s) => `<option ${s === value ? "selected" : ""}>${s}</option>`).join("")}</select></label>`;
function sales() {
  const y = [
    145, 124, 128, 100, 110, 93, 76, 108, 97, 68, 72, 65, 41, 53, 79, 64, 69,
    34, 43, 29, 14,
  ];
  let line = "M0 145";
  for (let j = 1; j < y.length; j++)
    line +=
      " C" +
      (j * 25 - 12) +
      " " +
      y[j - 1] +
      " " +
      (j * 25 - 12) +
      " " +
      y[j] +
      " " +
      j * 25 +
      " " +
      y[j];
  return `<article class="chart"><span>Total revenue</span><h2>$24,860 <small>${i("ArrowUpRight")} 18.4%</small></h2>
 <svg role="img" aria-label="Revenue rising from January to June" viewBox="0 0 500 165" preserveAspectRatio="none">
 <defs><linearGradient id="wash" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#8474fa" stop-opacity=".26"/><stop offset="1" stop-color="#8474fa" stop-opacity=".01"/></linearGradient></defs>
 <path d="M0 25H500M0 85H500M0 145H500" stroke="currentColor" opacity=".14" stroke-dasharray="4 5"/>
 <path d="${line}V165H0Z" fill="url(#wash)"/><path d="${line}" stroke="#7161e6" fill="none" stroke-width="3" vector-effect="non-scaling-stroke"/></svg>
 <div class="months">${"Jan Feb Mar Apr May Jun"
   .split(" ")
   .map((m) => "<span>" + m + "</span>")
   .join("")}</div>
 </article>`;
}
function table(headers: string[], rows: string[], label: string) {
  return `<div class="scroll"><table aria-label="${label}"><thead><tr>${headers.map((h) => "<th>" + h + "</th>").join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></div><p hidden id="empty">No results. Try another search.</p>`;
}
function orderTable(recent = false) {
  return table(
    ["Order", "Customer", "Status", "Amount"],
    orders
      .slice(0, recent ? 4 : 6)
      .map(
        (o) =>
          `<tr><td><button class="link" data-detail="${o.id}" data-agent="order-${o.id}">#${o.id}</button></td><td>${o.customer}</td><td><small class="${o.status}">${o.status}</small></td><td>$${escapeText(o.product.price)}</td></tr>`,
      ),
    "Orders",
  );
}
function dashboard() {
  const fa = cfg.language === "fa";
  return `<div class="cols"><aside dir="${fa ? "rtl" : "ltr"}"><div class="pitch"><div><b>${fa ? "راهنمای تعاملی" : "Try a guided task"}</b><p>${fa ? "مراحل را با دستیار دنبال کنید." : "Your assistant will show you where to click."}</p></div><span class="portrait"></span></div>
${scenarios(fa)
  .map(
    (flow, k) =>
      `<button data-flow="${flow.id}">${i(["Plus", "Search", "ListFilter", "SquarePen", "SlidersHorizontal", "UserPlus"][k])}${flow.title}${i("ChevronRight")}</button>`,
  )
  .join("")}
<div class="foot">${cfg.server ? "Server mode · /api/agent" : fa ? "راهنمای محلی بدون هوش مصنوعی" : "Local workflows · No AI"}</div></aside>
<div class="stack">${sales()}<article class="orders"><div class="row"><b>Recent orders</b><a href="${sitePath("/orders")}">View all ${i("ArrowRight")}</a></div>${orderTable(true)}</article></div></div>`;
}
function content() {
  const search = `<div class="tools"><label>Search<input type="search" data-agent="search" placeholder="Search ${page()}"></label>`;
  switch (currentPath()) {
    case "/products/new":
      return `<form data-agent="product-form"><label>Product name<input name="name" data-agent="product-name" required maxlength="54" pattern=".*\\S.*"></label><label>Price (USD)<input name="price" type="number" step=".01" min=".01" max="9999999" data-agent="price" required></label>${select("category", "Category", categories)}<button class="primary" data-agent="save-product">Save product</button></form>`;
    case "/products":
      return `<article>${search}${select("category", "Category", ["All", ...categories])}</div>${table(
        ["Product", "Category", "Price"],
        catalog
          .slice()
          .reverse()
          .map(
            (p) =>
              `<tr data-cat="${escapeText(p.category)}"><td>${escapeText(p.name)}</td><td>${escapeText(p.category)}</td><td>$${escapeText(p.price)}</td></tr>`,
          ),
        "Products",
      )}</article>`;
    case "/customers":
      return `<article>${search}</div>${table(
        ["Customer", "Email"],
        orders.map(
          (o) =>
            `<tr><td>${o.customer}</td><td>${o.customer.split(" ")[0].toLowerCase()}@example.org</td></tr>`,
        ),
        "Customers",
      )}</article>`;
    case "/orders":
      return `<article>${search}</div>${orderTable()}</article>`;
    case "/profile":
      return `<form data-agent="profile-form"><label>Display name<input name="name" data-agent="display" value="${escapeText(display)}" required maxlength="30" pattern=".*\\S.*"></label><button class="primary">Save profile</button></form>`;
    case "/settings":
      return `<article>${select("density", "Table density", ["Comfortable", "Compact"], density)}<p>Preview · Changes are saved for this tab.</p>${orderTable(true)}</article>`;
    default:
      return dashboard();
  }
}
function render(note = "") {
  document.body.classList.toggle("compact", density === "Compact");
  const dashboard = page() === "dashboard";
  root.innerHTML = `<header><img src="${base}mark.svg" alt=""><strong>Agentify</strong><span>Playground</span><button id="reset" aria-label="Reset demo">${i("RotateCcw")}<span>Reset demo</span></button><button class="primary" data-agent="customize">${i("SlidersHorizontal")} Customize</button></header>
<div class="layout"><nav><b>${i("Store")} Forma</b>${pages.map(([key, icon]) => `<a href="${sitePath(route(key))}" data-agent="${key}" ${key === page() ? 'aria-current="page"' : ""}>${i(icon)}${title(key)}</a>`).join("")}<div class="person"><strong>${escapeText(display[0].toUpperCase())}</strong><div data-agent-ignore>${escapeText(display)}<p>Store admin</p></div></div></nav>
<main><div class="row"><h1>${currentPath() === "/products/new" ? "New product" : title(page())}</h1>
${dashboard ? `<button data-agent="invite">${i("UserPlus")} Invite</button>` : currentPath() === "/products" ? `<a class="primary" href="${sitePath("/products/new")}" data-agent="new-product">${i("Plus")} New product</a>` : ""}</div>
${note ? '<p role="status">' + note + "</p>" : ""}${content()}</main></div>`;
  icons();
  const portrait = root.querySelector(".portrait");
  if (portrait)
    mount(
      h(CharacterView, {
        options: {
          preset: cfg.preset as (typeof presets)[number],
          color: cfg.color,
          accentColor: cfg.accentColor,
        },
        state: "greeting",
      }),
      portrait,
    );
}
function go(path: string, note = "") {
  history.pushState(null, "", path);
  render(note);
  scrollTo(0, 0);
}
window.addEventListener("popstate", () => render());
root.addEventListener("submit", (e) => {
  e.preventDefault();
  const data = new FormData(e.target as HTMLFormElement);
  const name = String(data.get("name")).trim();
  if (page() === "products") {
    catalog.push({
      name,
      price: Number(data.get("price")),
      category: String(data.get("category")),
    });
    save("catalog", catalog);
    go(sitePath("/products"), "Product saved.");
  } else if (page() === "profile") {
    save("display", (display = name));
    render("Profile saved.");
  }
});
root.addEventListener("input", (e) => {
  const input = e.target as HTMLInputElement;
  if (input.id === "density") {
    save("density", (density = input.value));
    document.body.classList.toggle("compact", density === "Compact");
  }
  if (!input.matches("[type=search],main #category")) return;
  const term =
    root
      .querySelector<HTMLInputElement>("[type=search]")
      ?.value.toLowerCase() ?? "";
  const cat =
    root.querySelector<HTMLSelectElement>("main #category")?.value ?? "All";
  root
    .querySelectorAll<HTMLElement>("tbody tr")
    .forEach(
      (row) =>
        (row.hidden =
          !row.textContent?.toLowerCase().includes(term) ||
          (cat !== "All" && row.dataset.cat !== cat)),
    );
  const empty = document.querySelector("#empty") as HTMLElement;
  if (empty) empty.hidden = !!root.querySelector("tbody tr:not([hidden])");
});

function closePanel() {
  const panel = document.querySelector<HTMLElement>(".overlay");
  if (!panel) return;
  panel.remove();
  root.inert = false;
  root
    .querySelector<HTMLElement>('[data-agent="' + panel.dataset.return + '"]')
    ?.focus();
  assistant.setState("idle");
}
function panel(key: string, heading: string, body: string) {
  const wrapper = document.createElement("div");
  wrapper.className = "overlay";
  wrapper.dataset.return = key;
  wrapper.innerHTML = `<section role="dialog" aria-labelledby="heading" data-agent-ignore><div class="row"><b id="heading">${heading}</b><button aria-label="Close dialog">${i("X")}</button></div>${body}</section>`;
  document.body.append(wrapper);
  root.inert = true;
  icons();
  wrapper.querySelector("button")!.focus();
  wrapper.querySelector("button")!.onclick = closePanel;
  wrapper.onclick = (e) => {
    if (e.target === wrapper) closePanel();
  };
  return wrapper;
}
function customize() {
  assistant.stopFlow();
  assistant.close();
  const color = (
    k: "color" | "accentColor" | "highlightColor",
    label: string,
  ) =>
    `<label>${label}<input type="color" id="${k}" value="${escapeText(cfg[k])}"></label>`;
  const toggle = (k: "animations" | "followTarget" | "server", label: string) =>
    `<label class="inline"><input type="checkbox" id="${k}" ${cfg[k] ? "checked" : ""}>${label}</label>`;
  const box = panel(
    "customize",
    "Customize Agentify",
    `
<div class="gallery">${presets.map((p) => `<button data-choice="${p}"><span></span>${title(p)}</button>`).join("")}</div>
<p>Preview states on the floating launcher.</p>
<div class="grid">
${select("preset", "Mascot", ["mimo", "mochi", "boo", "orbit"], cfg.preset)}
${select("state", "Preview state", states, "idle")}
${select("position", "Position", ["bottom-right", "bottom-left"], cfg.position)}
<label>Size <input id="size" type="range" min="40" max="92" value="${escapeText(cfg.size)}"></label>
${color("color", "Body")}${color("accentColor", "Accent")}
${toggle("animations", "Animations")}${toggle("followTarget", "Follow target")}
${select("theme", "Widget theme", ["auto", "light", "dark"], cfg.theme)}
${select("language", "Language", ["en", "fa"], cfg.language)}
${select("mode", "Guide", ["spotlight", "highlight"], cfg.mode)}
${color("highlightColor", "Highlight")}
</div>
${hosted ? "" : toggle("server", "Use configured server at /api/agent")}
<p>Server mode sends chat and page context to your backend. Use only fictional data.</p>
<pre></pre><button id="copy">${i("Copy")} Copy installation code</button>`,
  );
  const code = box.querySelector("pre")!;
  const picker = box.querySelector<HTMLSelectElement>("#preset")!;
  const tiles = box.querySelectorAll<HTMLButtonElement>("[data-choice]");
  tiles.forEach((tile, index) => {
    mount(
      h(CharacterView, { options: { preset: presets[index] }, state: "idle" }),
      tile.firstElementChild!,
    );
    tile.onclick = () => {
      picker.value = presets[index];
      picker.dispatchEvent(new Event("input", { bubbles: true }));
    };
  });
  function preview() {
    tiles.forEach((tile) =>
      tile.setAttribute(
        "aria-pressed",
        String(tile.dataset.choice === cfg.preset),
      ),
    );
    code.textContent =
      'import { Agentify } from "@agentify/sdk";\nAgentify.init(' +
      JSON.stringify(options(), null, 2) +
      ");";
  }
  preview();
  box.oninput = (e) => {
    const input = e.target as HTMLInputElement;
    if (input.id !== "state") {
      if (input.id === "preset") {
        cfg.color = colors[input.value as keyof typeof colors];
        cfg.accentColor = input.value === "mochi" ? "#ffae98" : "#73d69a";
        box.querySelector<HTMLInputElement>("#color")!.value = cfg.color;
        box.querySelector<HTMLInputElement>("#accentColor")!.value =
          cfg.accentColor;
      }
      cfg = {
        ...cfg,
        [input.id]:
          input.type === "checkbox"
            ? input.checked
            : input.id === "size"
              ? +input.value
              : input.value,
      };
      save("options", cfg);
      assistant.updateConfig(options());
      if (input.id === "language") register();
      if (
        ["language", "preset", "color", "accentColor", "server"].includes(
          input.id,
        )
      )
        render();
      preview();
    }
    assistant.setState(
      box.querySelector<HTMLSelectElement>("#state")!
        .value as (typeof states)[number],
    );
  };
  const copy = box.querySelector<HTMLButtonElement>("#copy")!;
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(code.textContent!);
      copy.textContent = "Copied";
    } catch {
      window.getSelection()?.selectAllChildren(code);
      copy.textContent = "Press Ctrl/Cmd+C to copy";
    }
    setTimeout(() => (copy.textContent = "Copy installation code"), 2200);
  };
}
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closePanel();
});
root.addEventListener("click", (e) => {
  const button = (e.target as Element).closest<HTMLElement>("a,button");
  if (!button) return;
  if (button instanceof HTMLAnchorElement) {
    if (e.ctrlKey || e.shiftKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    go(button.pathname);
  } else if (button.dataset.flow) assistant.startFlow(button.dataset.flow);
  else if (button.dataset.agent === "customize") customize();
  else if (button.dataset.agent === "invite")
    panel(
      "invite",
      "Invite a teammate",
      '<p>Preview only. This store cannot send email.</p><label>Teammate email<input type="email" placeholder="sam@example.org"></label><label>Access<select><option>Viewer</option><option>Editor</option></select></label>',
    );
  else if (button.dataset.detail) {
    const order = orders.find((o) => o.id === Number(button.dataset.detail))!;
    panel(
      "order-" + order.id,
      "Order #" + order.id,
      `<p>${order.customer} · ${order.status}</p><b>${escapeText(order.product.name)} · $${escapeText(order.product.price)}</b>`,
    );
  } else if (button.id === "reset") {
    assistant.stopFlow();
    for (const key of ["catalog", "density", "display", "options"])
      sessionStorage.removeItem("forma." + key);
    location.replace(base);
  }
});
render();
register();

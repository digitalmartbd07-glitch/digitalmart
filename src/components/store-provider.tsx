"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { getProduct, products } from "@/lib/data";
import { fbTrack } from "@/lib/facebook-pixel";
import { gaTrack } from "@/lib/google-analytics";
import type { CartLine, PlacedOrder, Product } from "@/lib/types";

type StoreValue = {
  mounted: boolean;
  cart: CartLine[];
  wishlist: string[];
  compare: string[];
  orders: PlacedOrder[];
  cartOpen: boolean;
  cartCount: number;
  cartSubtotal: number;
  cartLines: { product: Product; qty: number }[];
  addToCart: (slug: string, qty?: number, openDrawer?: boolean) => void;
  setQty: (slug: string, qty: number) => void;
  removeFromCart: (slug: string) => void;
  clearCart: () => void;
  toggleWishlist: (slug: string) => void;
  toggleCompare: (slug: string) => void;
  openCart: () => void;
  closeCart: () => void;
  placeOrder: (order: PlacedOrder) => void;
  notify: (message: string) => void;
};

const StoreContext = createContext<StoreValue | null>(null);

const read = <T,>(key: string, fallback: T): T => {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

const write = (key: string, value: unknown) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked */
  }
};

export function StoreProvider({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [compare, setCompare] = useState<string[]>([]);
  const [orders, setOrders] = useState<PlacedOrder[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restore browser-only state after hydration
    setCart(read<CartLine[]>("dm_cart", []));
    setWishlist(read<string[]>("dm_wishlist", []));
    setCompare(read<string[]>("dm_compare", []));
    setOrders(read<PlacedOrder[]>("dm_orders", []));
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    write("dm_cart", cart);
  }, [cart, mounted]);

  useEffect(() => {
    if (!mounted) return;
    write("dm_wishlist", wishlist);
  }, [wishlist, mounted]);

  useEffect(() => {
    if (!mounted) return;
    write("dm_compare", compare);
  }, [compare, mounted]);

  useEffect(() => {
    if (!mounted) return;
    write("dm_orders", orders);
  }, [orders, mounted]);

  useEffect(() => {
    document.body.style.overflow = cartOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [cartOpen]);

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const addToCart = useCallback(
    (slug: string, qty = 1, openDrawer = true) => {
      const product = getProduct(slug);
      if (!product) return;
      setCart((prev) => {
        const existing = prev.find((line) => line.slug === slug);
        if (existing) {
          return prev.map((line) =>
            line.slug === slug ? { ...line, qty: Math.min(line.qty + qty, product.stock) } : line
          );
        }
        return [...prev, { slug, qty: Math.min(qty, product.stock) }];
      });
      notify(`${product.name} added to cart`);
      if (openDrawer) setCartOpen(true);
      fbTrack("AddToCart", {
        content_ids: [slug],
        content_name: product.name,
        content_type: "product",
        value: product.price * qty,
        currency: "BDT",
      });
      gaTrack("add_to_cart", {
        currency: "BDT",
        value: product.price * qty,
        items: [
          {
            item_id: slug,
            item_name: product.name,
            item_category: product.category,
            price: product.price,
            quantity: qty,
          },
        ],
      });
    },
    [notify]
  );

  const setQty = useCallback((slug: string, qty: number) => {
    const product = getProduct(slug);
    if (!product) return;
    setCart((prev) =>
      prev
        .map((line) =>
          line.slug === slug ? { ...line, qty: Math.max(0, Math.min(qty, product.stock)) } : line
        )
        .filter((line) => line.qty > 0)
    );
  }, []);

  const removeFromCart = useCallback((slug: string) => {
    setCart((prev) => prev.filter((line) => line.slug !== slug));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const toggleWishlist = useCallback(
    (slug: string) => {
      setWishlist((prev) => {
        const has = prev.includes(slug);
        notify(has ? "Removed from wishlist" : "Saved to wishlist");
        return has ? prev.filter((item) => item !== slug) : [...prev, slug];
      });
    },
    [notify]
  );

  const toggleCompare = useCallback(
    (slug: string) => {
      setCompare((prev) => {
        if (prev.includes(slug)) {
          notify("Removed from compare");
          return prev.filter((item) => item !== slug);
        }
        if (prev.length >= 4) {
          notify("You can compare up to 4 products");
          return prev;
        }
        notify("Added to compare");
        return [...prev, slug];
      });
    },
    [notify]
  );

  const cartLines = useMemo(
    () =>
      cart
        .map((line) => {
          const product = products.find((p) => p.slug === line.slug);
          return product ? { product, qty: line.qty } : null;
        })
        .filter((line): line is { product: Product; qty: number } => line !== null),
    [cart]
  );

  const cartSubtotal = useMemo(
    () => cartLines.reduce((sum, line) => sum + line.product.price * line.qty, 0),
    [cartLines]
  );

  const cartCount = useMemo(() => cart.reduce((sum, line) => sum + line.qty, 0), [cart]);

  const placeOrder = useCallback((order: PlacedOrder) => {
    setOrders((prev) => [order, ...prev]);
    setCart([]);
  }, []);

  const value: StoreValue = {
    mounted,
    cart,
    wishlist,
    compare,
    orders,
    cartOpen,
    cartCount,
    cartSubtotal,
    cartLines,
    addToCart,
    setQty,
    removeFromCart,
    clearCart,
    toggleWishlist,
    toggleCompare,
    openCart: () => setCartOpen(true),
    closeCart: () => setCartOpen(false),
    placeOrder,
    notify,
  };

  return (
    <StoreContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-6 z-[90] flex justify-center px-4"
      >
        {toast ? (
          <div className="pointer-events-auto flex items-center gap-2 rounded-full bg-ink-900 px-5 py-3 text-sm font-medium text-white shadow-2xl">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            {toast}
          </div>
        ) : null}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}

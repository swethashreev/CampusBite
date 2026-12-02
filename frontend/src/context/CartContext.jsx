import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const CART_KEY = 'campusbite_cart';
const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem(CART_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  }, [items]);

  const addItem = useCallback((food, quantity = 1) => {
    if (food.availability_status !== 'Available' || food.available_quantity <= 0) {
      return { ok: false, message: `${food.food_name} is currently unavailable.` };
    }
    let clamped = false;
    setItems((prev) => {
      const existing = prev.find((i) => i.food_id === food.food_id);
      const currentQty = existing ? existing.quantity : 0;
      const desired = currentQty + quantity;
      const maxAllowed = food.available_quantity;
      const finalQty = Math.min(desired, maxAllowed);
      if (desired > maxAllowed) clamped = true;

      if (existing) {
        return prev.map((i) =>
          i.food_id === food.food_id
            ? {
                ...i,
                food_name: food.food_name,
                price: food.price,
                image: food.image,
                category: food.category,
                available_quantity: food.available_quantity,
                quantity: finalQty,
              }
            : i
        );
      }
      return [
        ...prev,
        {
          food_id: food.food_id,
          food_name: food.food_name,
          price: food.price,
          image: food.image,
          category: food.category,
          available_quantity: food.available_quantity,
          quantity: finalQty,
        },
      ];
    });
    return {
      ok: true,
      clamped,
      message: clamped
        ? `Added maximum available stock (${food.available_quantity}) for ${food.food_name}.`
        : `Added ${quantity} × ${food.food_name} to cart.`,
    };
  }, []);

  const updateQuantity = useCallback((foodId, newQty, maxStock) => {
    setItems((prev) => {
      if (newQty <= 0) {
        return prev.filter((i) => i.food_id !== foodId);
      }
      return prev.map((i) => {
        if (i.food_id !== foodId) return i;
        const limit = maxStock ?? i.available_quantity;
        return { ...i, quantity: Math.min(newQty, limit), available_quantity: limit };
      });
    });
  }, []);

  const removeItem = useCallback((foodId) => {
    setItems((prev) => prev.filter((i) => i.food_id !== foodId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const syncWithMenu = useCallback((menuFoods) => {
    const foodMap = new Map(menuFoods.map((f) => [f.food_id, f]));
    setItems((prev) =>
      prev
        .map((item) => {
          const fresh = foodMap.get(item.food_id);
          if (!fresh || fresh.availability_status !== 'Available' || fresh.available_quantity <= 0) {
            return null;
          }
          return {
            ...item,
            food_name: fresh.food_name,
            price: fresh.price,
            image: fresh.image,
            category: fresh.category,
            available_quantity: fresh.available_quantity,
            quantity: Math.min(item.quantity, fresh.available_quantity),
          };
        })
        .filter(Boolean)
    );
  }, []);

  const totalCount = useMemo(() => items.reduce((sum, i) => sum + i.quantity, 0), [items]);
  const totalAmount = useMemo(
    () => Number(items.reduce((sum, i) => sum + i.price * i.quantity, 0).toFixed(2)),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        totalCount,
        totalAmount,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        syncWithMenu,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}

import { router } from 'expo-router';

import { useToast } from '@/context/ToastContext';
import { openTab } from '@/navigation/tabs';
import { getErrorMessage } from '@/services/api/errors';
import { productService } from '@/services/product.service';
import { queryKeys } from '@/services/query/keys';
import { queryClient } from '@/services/query/queryClient';
import { useCartStore } from '@/store/cartStore';
import { toWishlistItem, useWishlistStore } from '@/store/wishlistStore';
import type { CartItem, CheckoutLine, WishlistItem } from '@/types';
import { haptics } from '@/utils/haptics';

/** Cart and wishlist actions with consistent feedback (toasts, haptics and undo). */
export function useCartActions() {
  const toast = useToast();
  const addItem = useCartStore((state) => state.addItem);
  const removeItem = useCartStore((state) => state.removeItem);
  const restoreItem = useCartStore((state) => state.restoreItem);
  const addToWishlist = useWishlistStore((state) => state.add);
  const removeFromWishlist = useWishlistStore((state) => state.remove);

  /** Adds a line to the cart. Returns false when nothing was added. */
  const addToCart = (line: CheckoutLine, stock: number, options: { silent?: boolean } = {}) => {
    const result = addItem(line, stock);
    if (result === 'limit_reached') {
      haptics.warning();
      toast.show({ message: 'You already have the maximum quantity of this item in your cart', type: 'info' });
      return false;
    }
    haptics.success();
    if (!options.silent) {
      toast.show({
        message: result === 'updated' ? 'Updated quantity in your cart' : 'Added to cart',
        type: 'success',
        action: { label: 'View cart', onPress: () => openTab('/cart') },
      });
    }
    return true;
  };

  const removeWithUndo = (item: CartItem) => {
    const removed = removeItem(item.key);
    if (!removed) return;
    haptics.selection();
    toast.show({
      message: `Removed ${removed.title}`,
      type: 'info',
      action: { label: 'Undo', onPress: () => restoreItem(removed) },
    });
  };

  /** Moves a cart line into the wishlist (fetches the product for its full listing data). */
  const moveToWishlist = async (item: CartItem) => {
    try {
      const product = await queryClient.fetchQuery({
        queryKey: queryKeys.product(item.productId),
        queryFn: () => productService.getProduct(item.productId),
      });
      addToWishlist(toWishlistItem(product));
      removeItem(item.key);
      haptics.light();
      toast.show({
        message: 'Moved to your wishlist',
        type: 'success',
        action: { label: 'View', onPress: () => openTab('/wishlist') },
      });
    } catch (error) {
      toast.show({ message: getErrorMessage(error), type: 'error' });
    }
  };

  /**
   * Moves a wishlist item into the cart. Products with sizes/colours need a selection, so the
   * shopper is taken to the product page instead.
   */
  const moveToCart = (item: WishlistItem) => {
    if (item.hasVariants) {
      toast.show({ message: 'Choose your size or colour to add this item', type: 'info' });
      router.push(`/product/${item.productId}`);
      return;
    }
    const added = addToCart(
      {
        productId: item.productId,
        title: item.title,
        brand: item.brand,
        image: item.image,
        price: item.price,
        mrp: item.mrp,
        quantity: 1,
        gstRate: item.gstRate,
        variants: [],
      },
      item.stock,
      { silent: true }
    );
    if (!added) return;
    removeFromWishlist(item.productId);
    toast.show({
      message: 'Moved to cart',
      type: 'success',
      action: { label: 'View cart', onPress: () => openTab('/cart') },
    });
  };

  return { addToCart, removeWithUndo, moveToWishlist, moveToCart };
}

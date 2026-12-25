import ShoppingCartComponent from '@/app/ui/shoppingCart/ShoppingCartComponent';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Shopping Cart Page',
	description: 'View and manage the items in your shopping cart, including product details, quantities, and total price.'
};

export default async function ShoppingCartPage() {
  return(
    <div className="max-w-7xl w-full mx-auto pb-10">
      <ShoppingCartComponent />
    </div>
  )
}
import type { Metadata } from "next";
import { OrderView } from "@/components/views/OrderView";

export const metadata: Metadata = { title: "Your order" };

// Orders live in this device's storage, so the page reads the id from the
// address on the client. Any rendered order page can stand in for another
// while offline (see public/sw.js).
export default function OrderPage() {
  return <OrderView />;
}

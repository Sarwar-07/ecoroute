import WasteCategoriesClient from "./WasteCategoriesClient";

export const metadata = {
  title: "Waste Categories | EcoRoute",
  description:
    "Browse active recyclable and collectable waste categories, per-kg rates, accepted items, and preparation guidelines.",
};

export default function WasteCategoriesPage() {
  return <WasteCategoriesClient />;
}

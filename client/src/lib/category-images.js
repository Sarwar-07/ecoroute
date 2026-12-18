const CATEGORY_IMAGE_BY_KEY = {
  "e-waste": "/categories/e-waste.png",
  ewaste: "/categories/e-waste.png",
  glass: "/categories/glass.png",
  metal: "/categories/metal.png",
  organic: "/categories/organic.png",
  paper: "/categories/paper.png",
  plastic: "/categories/plastic.png",
};

const DEMO_CLOUDINARY_PREFIX =
  "https://res.cloudinary.com/demo/image/upload/v1/ecoroute/";

export function getDefaultCategoryImage(category) {
  const slugKey = String(category?.slug || "")
    .trim()
    .toLowerCase();
  if (slugKey && CATEGORY_IMAGE_BY_KEY[slugKey]) {
    return CATEGORY_IMAGE_BY_KEY[slugKey];
  }

  const nameKey = String(category?.name || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-");
  if (nameKey && CATEGORY_IMAGE_BY_KEY[nameKey]) {
    return CATEGORY_IMAGE_BY_KEY[nameKey];
  }

  return "";
}

export function resolveCategoryImageUrl(category) {
  const raw = typeof category?.imageUrl === "string" ? category.imageUrl.trim() : "";
  const fallback = getDefaultCategoryImage(category);

  // Use local static asset when no custom URL is set or when an old demo placeholder URL is stored
  if (!raw || raw.startsWith(DEMO_CLOUDINARY_PREFIX)) {
    return fallback;
  }

  return raw;
}

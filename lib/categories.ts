export type CategoryItem = {
  id: string;
  name: string;
  slug: string;
  example: string;
};

export const CATEGORY_ITEMS: CategoryItem[] = [
  {
    id: "تکنولوژی",
    name: "تکنولوژی",
    slug: "technology",
    example: "اپلیکیشن، ابزار SaaS، هوش مصنوعی",
  },
  {
    id: "گجت",
    name: "گجت",
    slug: "gadgets",
    example: "ابزار هوشمند خانه، سخت‌افزار پوشیدنی",
  },
  {
    id: "فیلم و مستند",
    name: "فیلم و مستند",
    slug: "film-documentary",
    example: "مستند اجتماعی، فیلم کوتاه",
  },
  {
    id: "موسیقی",
    name: "موسیقی",
    slug: "music",
    example: "آلبوم، موزیک‌ویدیو، تور کوچک",
  },
  {
    id: "بازی و سرگرمی",
    name: "بازی و سرگرمی",
    slug: "games-entertainment",
    example: "بازی موبایل، بردگیم",
  },
  {
    id: "هنر و طراحی",
    name: "هنر و طراحی",
    slug: "art-design",
    example: "طراحی محصول، آثار هنری",
  },
  {
    id: "نشر و کتاب",
    name: "نشر و کتاب",
    slug: "publishing-books",
    example: "چاپ کتاب، کمیک، مجله",
  },
  {
    id: "مد و پوشاک",
    name: "مد و پوشاک",
    slug: "fashion",
    example: "برند لباس، اکسسوری",
  },
  {
    id: "غذا و نوشیدنی",
    name: "غذا و نوشیدنی",
    slug: "food-drink",
    example: "محصول خوراکی جدید، کافه",
  },
  {
    id: "آموزش",
    name: "آموزش",
    slug: "education",
    example: "دوره آنلاین، پلتفرم آموزشی",
  },
  {
    id: "اجتماعی",
    name: "اجتماعی",
    slug: "social",
    example: "کمپین اجتماعی و پروژه جمعی",
  },
];

export const MAIN_CATEGORY_SLUGS = [
  "technology",
  "gadgets",
  "film-documentary",
  "music",
  "games-entertainment",
  "art-design",
  "publishing-books",
];

export const CATEGORY_NAMES = CATEGORY_ITEMS.map((category) => category.name);

export const findCategoryBySlug = (slug: string) =>
  CATEGORY_ITEMS.find((category) => category.slug === slug);

export const findCategoryByName = (name: string) =>
  CATEGORY_ITEMS.find((category) => category.name === name);

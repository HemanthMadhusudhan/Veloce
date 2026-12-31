export type BlogPostEntry = {
  slug: string;
  title: string;
  metaTitle: string;
  description: string;
  excerpt: string;
  alt: string;
  publishedAt: string;
  content: string;
};

export const BLOG_POSTS: BlogPostEntry[] = [
  {
    slug: "how-to-choose-football-jersey",
    title: "How to Choose the Perfect Football Jersey Size",
    metaTitle: "Football Jersey Size Guide India (Fan vs Player) | Veloce Wear",
    description:
      "Complete football jersey sizing guide for India. Compare Player Version slim fit vs Fan Edition relaxed fit so you pick the right size on the first order.",
    excerpt: "A complete guide to player version vs fan editions, and how to find your ideal fit.",
    alt: "How to choose the right football jersey size in India",
    publishedAt: "2026-08-10",
    content: `Buying a football jersey online gets much easier once you know the fit difference between **Fan Edition** and **Player Version** cuts.

## Fan Edition Fit (Relaxed & Everyday)
Fan Edition jerseys use a regular cut with room around the chest and waist — ideal for screenings, college wear, and casual streetwear. Most buyers in India take their **usual T-shirt size**.

## Player Version Fit (Slim Athletic)
Player Version kits mirror matchday silhouettes with lightweight micro-mesh fabric, heat-pressed crests, and a tapered torso. If you prefer extra breathing room or sit between sizes, **size up by one**.

## Quick Chest-Width Checklist
- **S**: 36–38 in chest
- **M**: 38–40 in chest
- **L**: 40–42 in chest
- **XL**: 42–44 in chest

## Browse by Fit & Budget
Explore [Player Version Kits](/player-version), [26/27 Season Releases](/new-kits), [Jerseys Under ₹799](/under-799), and [Jerseys Under ₹899](/under-899).`,
  },
  {
    slug: "player-issue-vs-fan-edition",
    title: "Player Issue vs Fan Edition Football Jerseys",
    metaTitle: "Player Version vs Fan Edition Jersey: Key Differences | Veloce Wear",
    description:
      "Compare Player Version and Fan Edition football jerseys side by side — fabric, breathability, crest finish, fit, and wash care for Indian buyers.",
    excerpt: "Compare fabric, fit, crests, and breathability before choosing your next matchday shirt.",
    alt: "Player version vs fan edition football jerseys comparison",
    publishedAt: "2026-08-18",
    content: `Wondering whether to pick a **Player Version** or a **Fan Edition** kit? Here is a clear breakdown across fabric, crests, sizing, and durability.

## 1. Fabric & Breathability
- **Player Version**: Ultra-light micro-mesh engineered for sweat evaporation during 5-a-side, turf matches, and humid weather.
- **Fan Edition**: Slightly thicker knitted polyester that drapes cleanly over jeans or cargos and resists daily wear.

## 2. Crest & Logo Finish
- **Player Version**: Heat-pressed crests and sponsor transfers eliminate inner stitching friction.
- **Fan Edition**: Stitched or woven crests built for long-term washing durability.

## 3. Sizing & Price
Both versions are priced accessibly at Veloce Wear starting from ₹799–₹899 with free pan-India express shipping, COD, and an instant 5% discount on prepaid orders.

## Explore Popular Clubs
Compare kits for [Real Madrid](/teams/real-madrid), [FC Barcelona](/teams/barcelona), [Arsenal](/teams/arsenal), [Manchester United](/teams/manchester-united), and [Liverpool](/teams/liverpool).`,
  },
  {
    slug: "best-retro-football-jerseys-india",
    title: "Best Retro Football Jerseys to Buy in India (Classic Icons)",
    metaTitle: "Best Retro Football Jerseys Online India | Veloce Wear",
    description:
      "Discover the most iconic retro football jerseys to wear in India — classic 90s and 2000s Real Madrid, Man United, Barcelona, AC Milan & World Cup kits.",
    excerpt: "From 90s collars to Galacticos and Treble classics — the top retro shirts Indian fans wear today.",
    alt: "Retro football jerseys collection in India",
    publishedAt: "2026-12-31",
    content: `Vintage football shirts have become a staple of Indian streetwear and matchday culture. Whether you're collecting classics or styling oversized kits with denim, these eras never miss.

## Iconic Clubs Worth Owning
- **[Real Madrid Retro Kits](/teams/real-madrid)**: Clean white Galacticos silhouettes and classic sponsor eras that pair effortlessly with cargos or relaxed jeans.
- **[Manchester United Retro Kits](/teams/manchester-united)**: Iconic 90s and 2000s red home designs inspired by European Treble nights.
- **[FC Barcelona Retro Kits](/teams/barcelona)**: Deep Blaugrana stripes and heritage collars celebrating golden-era midfield masters.
- **[AC Milan Retro Kits](/teams/ac-milan)**: Sharp red-and-black stripes widely regarded as timeless football fashion.
- **[World Cup Classics](/shop/worldcup)**: Historic Brazil, Argentina, Portugal, and Germany national team shirts.

## How to Style Retro Jerseys
Pick your regular size for a classic athletic look, or size up one for a boxy streetwear drape. Hand-wash cold inside-out to keep vintage crests and prints crisp.

## Shop Retro Under ₹899
Browse our full [Retro Football Jerseys](/shop/retro) collection and [Jerseys Under ₹899](/under-899) with free express shipping across India and Cash on Delivery.`,
  },
  {
    slug: "custom-name-number-jersey-printing-guide-india",
    title: "Custom Name & Number Football Jersey Printing Guide (India)",
    metaTitle: "Custom Name & Number Football Jersey Printing India | Veloce Wear",
    description:
      "How to order custom name and number football jerseys online in India for just ₹100 extra. Player print ideas, font colours, and wash-care tips.",
    excerpt: "Add your own name or club legend number for ₹100 extra — print tips and care guide.",
    alt: "Custom name and number printing on football jerseys in India",
    publishedAt: "2026-12-31",
    content: `Personalising your football shirt with a custom name and number turns a great kit into a signature piece — whether it's your own surname, a team number, or a club icon.

## How Custom Printing Works at Veloce Wear
1. Open the [Custom Studio](/customised) and pick any eligible club, World Cup, or cricket jersey.
2. Enter your **name** (up to 14 characters) and **number** (0–99).
3. Choose your preferred ink colour (**Match White, Obsidian Black, Metallic Gold, or Chrome Silver**).
4. Checkout with **free express shipping in India**, Cash on Delivery (₹80 advance), or **5% OFF on prepaid UPI/cards**.

Custom back printing costs just **₹100 extra** per jersey.

## Popular Legend Print Ideas
- Real Madrid: **7** / **5** / **9**
- FC Barcelona: **10** / **19** / **8**
- Manchester United: **7** / **10** / **8**
- Arsenal: **7** / **14** / **8**
- Portugal & Argentina: **7** / **10**

## Wash Care for Printed Jerseys
Always turn your shirt inside-out, wash cold gently, avoid bleach or tumble drying, and **never iron directly over printed names or numbers**.

Start designing in the [Custom Studio](/customised) or explore [Football Jerseys & Club Kits](/shop/football).`,
  },
];

export function getBlogPostBySlug(slug: string): BlogPostEntry | undefined {
  return BLOG_POSTS.find((p) => p.slug === slug);
}

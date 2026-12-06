// Sample data used when the REST API cannot be reached (offline, API down, or demo mode).
const p = (id, title, category, price, rating, emoji, brand, description) =>
  ({ id, title, category, price, rating, emoji, brand, image: '', stock: 20, description });

export const FALLBACK_PRODUCTS = [
  p(1, 'Aero Slim 14 Laptop', 'laptops', 749, 4.5, '💻', 'Aero', 'A light 14-inch laptop with an all-day battery, a bright display and a quiet keyboard.'),
  p(2, 'Forge Pro 16 Laptop', 'laptops', 1299, 4.7, '🖥️', 'Forge', 'A powerful 16-inch laptop for coding, editing and multitasking.'),
  p(3, 'Student Book 13', 'laptops', 449, 4.0, '📓', 'Aero', 'An affordable 13-inch laptop that covers notes, browsing and video calls.'),
  p(4, 'Nova X Smartphone', 'smartphones', 599, 4.6, '📱', 'Nova', 'A 6.5-inch phone with a sharp OLED screen and a dependable dual camera.'),
  p(5, 'Nova Lite Smartphone', 'smartphones', 249, 4.1, '📲', 'Nova', 'A budget phone with a big battery and smooth everyday performance.'),
  p(6, 'Pocket Fold Phone', 'smartphones', 999, 4.4, '📞', 'Fold', 'A compact foldable that opens into a tablet-sized screen.'),
  p(7, 'Oud Noir Perfume', 'fragrances', 85, 4.8, '🧴', 'Maison', 'A warm, woody scent with notes of oud, amber and vanilla.'),
  p(8, 'Citrus Bloom Eau de Toilette', 'fragrances', 45, 4.2, '🍋', 'Maison', 'A fresh citrus fragrance with a light floral finish.'),
  p(9, 'Velvet Rose Perfume', 'fragrances', 70, 4.5, '🌹', 'Velvet', 'A soft rose fragrance with a hint of musk, made to last all day.'),
  p(10, 'Oak Writing Desk', 'furniture', 320, 4.3, '🪑', 'Timber', 'A solid oak desk with a cable tray and a smooth matte finish.'),
  p(11, 'Linen Armchair', 'furniture', 280, 4.4, '🛋️', 'Timber', 'A comfortable armchair with a washable linen cover.'),
  p(12, 'Brass Floor Lamp', 'furniture', 120, 4.6, '💡', 'Lumen', 'An adjustable floor lamp with a warm brass finish.'),
];

import bcrypt from 'bcryptjs';

const INITIAL_WILAYAS = [
  ['01', 'Adrar', 'أدرار', 'Adrar', 1100, 750, '4-6 jours'],
  ['02', 'Chlef', 'الشلف', 'Chlef', 650, 400, '1-3 jours'],
  ['03', 'Laghouat', 'الأغواط', 'Laghouat', 850, 550, '2-4 jours'],
  ['04', 'Oum El Bouaghi', 'أم البواقي', 'Oum El Bouaghi', 700, 450, '2-3 jours'],
  ['05', 'Batna', 'باتنة', 'Batna', 700, 450, '2-3 jours'],
  ['06', 'Béjaïa', 'بجاية', 'Bejaia', 600, 400, '1-2 jours'],
  ['07', 'Biskra', 'بسكرة', 'Biskra', 750, 500, '2-4 jours'],
  ['08', 'Béchar', 'بشار', 'Bechar', 1000, 700, '3-5 jours'],
  ['09', 'Blida', 'البليدة', 'Blida', 450, 300, '1-2 jours'],
  ['10', 'Bouira', 'البويرة', 'Bouira', 550, 350, '1-2 jours'],
  ['11', 'Tamanrasset', 'تمنراست', 'Tamanrasset', 1400, 950, '5-7 jours'],
  ['12', 'Tébessa', 'تبسة', 'Tebessa', 800, 500, '2-4 jours'],
  ['13', 'Tlemcen', 'تلمسان', 'Tlemcen', 700, 450, '2-3 jours'],
  ['14', 'Tiaret', 'تيارت', 'Tiaret', 700, 450, '2-3 jours'],
  ['15', 'Tizi Ouzou', 'تيزي وزو', 'Tizi Ouzou', 550, 350, '1-2 jours'],
  ['16', 'Alger', 'الجزائر', 'Algiers', 400, 250, '24h-48h'],
  ['17', 'Djelfa', 'الجلفة', 'Djelfa', 800, 500, '2-4 jours'],
  ['18', 'Jijel', 'جيجل', 'Jijel', 650, 400, '1-3 jours'],
  ['19', 'Sétif', 'سطيف', 'Setif', 650, 400, '1-3 jours'],
  ['20', 'Saïda', 'سعيدة', 'Saida', 750, 500, '2-4 jours'],
  ['21', 'Skikda', 'سكيكدة', 'Skikda', 700, 450, '2-3 jours'],
  ['22', 'Sidi Bel Abbès', 'سيدي بلعباس', 'Sidi Bel Abbes', 700, 450, '2-3 jours'],
  ['23', 'Annaba', 'عنابة', 'Annaba', 650, 400, '1-3 jours'],
  ['24', 'Guelma', 'قالمة', 'Guelma', 700, 450, '2-3 jours'],
  ['25', 'Constantine', 'قسنطينة', 'Constantine', 650, 400, '1-3 jours'],
  ['26', 'Médéa', 'المدية', 'Medea', 550, 350, '1-2 jours'],
  ['27', 'Mostaganem', 'مستغانم', 'Mostaganem', 650, 400, '1-3 jours'],
  ['28', "M'Sila", 'المسيلة', "M'Sila", 700, 450, '2-3 jours'],
  ['29', 'Mascara', 'معسكر', 'Mascara', 700, 450, '2-3 jours'],
  ['30', 'Ouargla', 'ورقلة', 'Ouargla', 900, 600, '3-5 jours'],
  ['31', 'Oran', 'وهران', 'Oran', 600, 350, '1-2 jours'],
  ['32', 'El Bayadh', 'البيض', 'El Bayadh', 900, 600, '3-5 jours'],
  ['33', 'Illizi', 'إليزي', 'Illizi', 1500, 1000, '5-7 jours'],
  ['34', 'Bordj Bou Arréridj', 'برج بوعريريج', 'Bordj Bou Arreridj', 650, 400, '1-3 jours'],
  ['35', 'Boumerdès', 'بومرداس', 'Boumerdes', 450, 300, '1-2 jours'],
  ['36', 'El Tarf', 'الطارف', 'El Tarf', 750, 500, '2-4 jours'],
  ['37', 'Tindouf', 'تندوف', 'Tindouf', 1500, 1000, '5-8 jours'],
  ['38', 'Tissemsilt', 'تيسمسيلت', 'Tissemsilt', 700, 450, '2-3 jours'],
  ['39', 'El Oued', 'الوادي', 'El Oued', 850, 550, '2-4 jours'],
  ['40', 'Khenchela', 'خنشلة', 'Khenchela', 750, 500, '2-4 jours'],
  ['41', 'Souk Ahras', 'سوق أهراس', 'Souk Ahras', 750, 500, '2-4 jours'],
  ['42', 'Tipaza', 'تيبازة', 'Tipaza', 450, 300, '1-2 jours'],
  ['43', 'Mila', 'ميلة', 'Mila', 700, 450, '2-3 jours'],
  ['44', 'Aïn Defla', 'عين الدفلى', 'Ain Defla', 600, 400, '1-2 jours'],
  ['45', 'Naâma', 'النعامة', 'Naama', 900, 600, '3-5 jours'],
  ['46', 'Aïn Témouchent', 'عين تموشنت', 'Ain Temouchent', 700, 450, '2-3 jours'],
  ['47', 'Ghardaïa', 'غرداية', 'Ghardaia', 850, 550, '2-4 jours'],
  ['48', 'Relizane', 'غليزان', 'Relizane', 650, 400, '1-3 jours'],
  ['49', 'Timimoun', 'تيميمون', 'Timimoun', 1200, 800, '4-6 jours'],
  ['50', 'Bordj Badji Mokhtar', 'برج باجي مختار', 'Bordj Badji Mokhtar', 1500, 1050, '6-8 jours'],
  ['51', 'Ouled Djellal', 'أولاد جلال', 'Ouled Djellal', 850, 550, '3-4 jours'],
  ['52', 'Béni Abbès', 'بني عباس', 'Beni Abbes', 1100, 750, '4-6 jours'],
  ['53', 'In Salah', 'عين صالح', 'In Salah', 1350, 900, '5-7 jours'],
  ['54', 'In Guezzam', 'عين قزام', 'In Guezzam', 1550, 1100, '6-8 jours'],
  ['55', 'Touggourt', 'تقرت', 'Touggourt', 850, 550, '3-4 jours'],
  ['56', 'Djanet', 'جانت', 'Djanet', 1500, 1000, '5-8 jours'],
  ['57', "El M'Ghair", 'المغير', "El M'Ghair", 850, 550, '3-4 jours'],
  ['58', 'El Meniaa', 'المنيعة', 'El Meniaa', 1050, 700, '4-6 jours'],
].map(([code, name_fr, name_ar, name_en, home_fee_dzd, stopdesk_fee_dzd, estimated_days]) => ({
  code,
  name_fr,
  name_ar,
  name_en,
  home_fee_dzd,
  stopdesk_fee_dzd,
  estimated_days,
  is_active: true,
}));

const INITIAL_CATEGORIES = [
  {
    id: 1,
    parent_id: null,
    slug: 'soins-visage',
    name_fr: 'Soins Visage',
    name_ar: 'العناية بالبشرة',
    name_en: 'Skincare',
    description_fr: 'Eau micellaire, gommage, sérums, crèmes hydratantes, solaires et gels nettoyants',
    image_url: '/images/skincare-serum.jpg',
    sort_order: 1,
  },
  {
    id: 2,
    parent_id: null,
    slug: 'maquillage',
    name_fr: 'Maquillage',
    name_ar: 'المكياج',
    name_en: 'Makeup',
    description_fr: 'Teint, yeux, lèvres, highlighters, poudres et paillettes',
    image_url: '/images/makeup-collection.jpg',
    sort_order: 2,
  },
  {
    id: 3,
    parent_id: null,
    slug: 'parfums',
    name_fr: 'Parfums & Déodorants',
    name_ar: 'العطور ومزيلات العرق',
    name_en: 'Fragrance',
    description_fr: 'Parfums, déodorants, sticks, crèmes déodorantes et soins intimes',
    image_url: '/images/perfume-elixir.jpg',
    sort_order: 3,
  },
  {
    id: 4,
    parent_id: null,
    slug: 'soins-capillaires',
    name_fr: 'Soins Capillaires',
    name_ar: 'العناية بالشعر',
    name_en: 'Haircare',
    description_fr: 'Masques, soins fortifiants et rituels capillaires',
    image_url: '/images/hair-oil.jpg',
    sort_order: 15,
  },
  {
    id: 5,
    parent_id: null,
    slug: 'corps-hammam',
    name_fr: 'Corps & Hammam',
    name_ar: 'الجسم والحمام',
    name_en: 'Body & Hammam',
    description_fr: 'Rituels du hammam, gommages et laits précieux',
    image_url: '/images/hammam-ritual.jpg',
    sort_order: 16,
  },
  {
    id: 6,
    parent_id: null,
    slug: 'coffrets',
    name_fr: 'Coffrets Cadeaux',
    name_ar: 'مجموعات الهدايا',
    name_en: 'Gift Sets',
    description_fr: 'Coffrets élégants prêts à offrir pour chaque occasion',
    image_url: '/images/gift-coffret.jpg',
    sort_order: 17,
  },
  {
    id: 7,
    parent_id: null,
    slug: 'shampooing-apres-shampooing',
    name_fr: 'Shampooing & Après-shampooing',
    name_ar: 'شامبو وبلسم',
    name_en: 'Shampoo & Conditioner',
    description_fr: 'Shampooings doux, après-shampooings démêlants et soins lavants',
    image_url: '/images/hair-oil.jpg',
    sort_order: 10,
  },
  {
    id: 8,
    parent_id: 7,
    slug: 'shampooing-sans-sulfate',
    name_fr: 'Shampooing sans sulfate',
    name_ar: 'شامبو خالي من السلفات',
    name_en: 'Sulfate-Free Shampoo',
    description_fr: 'Shampooings sans sulfate respectueux du cuir chevelu et de la kératine',
    image_url: '/images/hair-oil.jpg',
    sort_order: 101,
  },
  {
    id: 9,
    parent_id: null,
    slug: 'gel-douche',
    name_fr: 'Gel douche',
    name_ar: 'جل الاستحمام',
    name_en: 'Shower Gel',
    description_fr: 'Gels douche parfumés, hydratants et savons liquides doux',
    image_url: '/images/hammam-ritual.jpg',
    sort_order: 11,
  },
  {
    id: 10,
    parent_id: null,
    slug: 'epilation-rasage',
    name_fr: 'Épilation & Rasage',
    name_ar: 'إزالة الشعر والحلاقة',
    name_en: 'Hair Removal & Shaving',
    description_fr: 'Rasoirs, gels et mousses à raser, crèmes et cires dépilatoires, tondeuses et appareils',
    image_url: '/images/epilation-shaving.jpg',
    sort_order: 4,
  },
  {
    id: 11,
    parent_id: null,
    slug: 'huile-pour-cheveux',
    name_fr: 'Huile pour cheveux',
    name_ar: 'زيت للشعر',
    name_en: 'Hair Oil',
    description_fr: "Huiles végétales pressées à froid et bains d'huiles fortifiants",
    image_url: '/images/hair-oil.jpg',
    sort_order: 5,
  },
  {
    id: 12,
    parent_id: null,
    slug: 'serum-pour-cheveux',
    name_fr: 'Sérum pour cheveux',
    name_ar: 'سيروم للشعر',
    name_en: 'Hair Serum',
    description_fr: 'Sérums pointes, brillance soyeuse et protection thermique',
    image_url: '/images/hair-oil.jpg',
    sort_order: 6,
  },
  {
    id: 13,
    parent_id: null,
    slug: 'creme-pour-cheveux',
    name_fr: 'Crème pour cheveux',
    name_ar: 'كريم للشعر',
    name_en: 'Hair Cream',
    description_fr: 'Crèmes coiffantes, masques nourrissants et soins sans rinçage',
    image_url: '/images/hair-oil.jpg',
    sort_order: 7,
  },
  {
    id: 14,
    parent_id: null,
    slug: 'gel-pour-cheveux',
    name_fr: 'Gel pour cheveux',
    name_ar: 'جل للشعر',
    name_en: 'Hair Gel',
    description_fr: 'Gels coiffants fixation souple ou forte sans résidus',
    image_url: '/images/universe-man.jpg',
    sort_order: 8,
  },
  {
    id: 15,
    parent_id: null,
    slug: 'coloration-capillaire',
    name_fr: 'Coloration capillaire',
    name_ar: 'صبغة الشعر',
    name_en: 'Hair Color',
    description_fr: 'Colorations éclatantes, soins protecteurs et couvrance naturelle',
    image_url: '/images/hair-oil.jpg',
    sort_order: 9,
  },
  {
    id: 16,
    parent_id: null,
    slug: 'lingettes',
    name_fr: 'Lingettes',
    name_ar: 'مناديل مبللة',
    name_en: 'Wipes',
    description_fr: 'Lingettes douces nettoyantes pour bébés, enfants et voyage',
    image_url: '/images/universe-kids-babys.jpg',
    sort_order: 12,
  },
  {
    id: 17,
    parent_id: null,
    slug: 'cremes-hydratantes-mains',
    name_fr: 'Crèmes hydratantes mains',
    name_ar: 'كريمات ترطيب اليدين',
    name_en: 'Moisturizing Hand Creams',
    description_fr: 'Crèmes réparatrices et nourrissantes pour des mains douces',
    image_url: '/images/hammam-ritual.jpg',
    sort_order: 13,
  },
  {
    id: 18,
    parent_id: null,
    slug: 'cremes-hydratantes-pieds',
    name_fr: 'Crèmes hydratantes pieds',
    name_ar: 'كريمات ترطيب القدمين',
    name_en: 'Moisturizing Foot Creams',
    description_fr: 'Soins intensifs anti-sécheresse pour pieds doux et confortables',
    image_url: '/images/hammam-ritual.jpg',
    sort_order: 14,
  },
  // Maquillage (12 sub-categories)
  { id: 19, parent_id: 2, slug: 'eyeliner', name_fr: 'Eyeliner', name_ar: 'آيلاينر', name_en: 'Eyeliner', description_fr: 'Eyeliners liquides, feutres et gels haute précision', image_url: '/images/makeup-collection.jpg', sort_order: 201 },
  { id: 20, parent_id: 2, slug: 'glitter', name_fr: 'Glitter', name_ar: 'جليتر ولامع', name_en: 'Glitter', description_fr: 'Paillettes yeux et visage haute brillance', image_url: '/images/makeup-collection.jpg', sort_order: 202 },
  { id: 21, parent_id: 2, slug: 'highlighter', name_fr: 'Highlighter', name_ar: 'هايلايتر', name_en: 'Highlighter', description_fr: 'Enlumineurs éclat soyeux poudre et liquide', image_url: '/images/makeup-collection.jpg', sort_order: 203 },
  { id: 22, parent_id: 2, slug: 'blush', name_fr: 'Blush', name_ar: 'بلاشر', name_en: 'Blush', description_fr: 'Fards à joues bonne mine mats et satinés', image_url: '/images/makeup-collection.jpg', sort_order: 204 },
  { id: 23, parent_id: 2, slug: 'gloss', name_fr: 'Gloss', name_ar: 'ملمع شفاه', name_en: 'Gloss', description_fr: 'Gloss brillants, huiles à lèvres et laques confort', image_url: '/images/makeup-collection.jpg', sort_order: 205 },
  { id: 24, parent_id: 2, slug: 'concealer', name_fr: 'Concealer', name_ar: 'كونسيلر', name_en: 'Concealer', description_fr: 'Anti-cernes haute couvrance et correcteurs lumière', image_url: '/images/makeup-collection.jpg', sort_order: 206 },
  { id: 25, parent_id: 2, slug: 'contour', name_fr: 'Contour', name_ar: 'كونتور', name_en: 'Contour', description_fr: 'Sticks, poudres et palettes de contouring sculptant', image_url: '/images/makeup-collection.jpg', sort_order: 207 },
  { id: 26, parent_id: 2, slug: 'fond-de-teint', name_fr: 'Fond de teint', name_ar: 'كريم أساس', name_en: 'Foundation', description_fr: 'Fonds de teint fluides, mats et BB crèmes longue tenue', image_url: '/images/makeup-collection.jpg', sort_order: 208 },
  { id: 27, parent_id: 2, slug: 'mascara', name_fr: 'Mascara', name_ar: 'ماسكارا', name_en: 'Mascara', description_fr: 'Mascaras volume, longueur et courbure intense', image_url: '/images/makeup-collection.jpg', sort_order: 209 },
  { id: 28, parent_id: 2, slug: 'loose-powder', name_fr: 'Loose Powder', name_ar: 'بودرة حرة', name_en: 'Loose Powder', description_fr: 'Poudres libres fixatrices fini floutant invisible', image_url: '/images/makeup-collection.jpg', sort_order: 210 },
  { id: 29, parent_id: 2, slug: 'poudre-compacte', name_fr: 'Poudre compacte', name_ar: 'بودرة مضغوطة', name_en: 'Compact Powder', description_fr: 'Poudres compactes matifiantes et retouches teint', image_url: '/images/makeup-collection.jpg', sort_order: 211 },
  { id: 30, parent_id: 2, slug: 'lipliner', name_fr: 'Lipliner', name_ar: 'محدد شفاه', name_en: 'Lip Liner', description_fr: 'Crayons contour des lèvres longue tenue', image_url: '/images/makeup-collection.jpg', sort_order: 212 },
  // Skincare / Soins Visage (10 sub-categories)
  { id: 31, parent_id: 1, slug: 'eau-micellaire', name_fr: 'Eau micellaire', name_ar: 'ماء ميسيلار', name_en: 'Micellar Water', description_fr: 'Eaux micellaires démaquillantes douces sans rinçage', image_url: '/images/skincare-serum.jpg', sort_order: 101 },
  { id: 32, parent_id: 1, slug: 'gommage', name_fr: 'Gommage', name_ar: 'مقشر للوجه', name_en: 'Facial Scrub', description_fr: 'Gommages doux et exfoliants éclat pour le visage', image_url: '/images/hammam-ritual.jpg', sort_order: 102 },
  { id: 33, parent_id: 1, slug: 'serums-hydratants', name_fr: 'Sérums hydratants', name_ar: 'سيروم مرطب', name_en: 'Hydrating Serums', description_fr: "Sérums à l'acide hyaluronique et actifs repulpants", image_url: '/images/skincare-serum.jpg', sort_order: 103 },
  { id: 34, parent_id: 1, slug: 'serums-anti-taches', name_fr: 'Sérums anti-taches', name_ar: 'سيروم مضاد للبقع', name_en: 'Dark-Spot Serums', description_fr: 'Sérums éclat niacinamide et vitamine C anti-taches', image_url: '/images/skincare-serum.jpg', sort_order: 104 },
  { id: 35, parent_id: 1, slug: 'serums-anti-age', name_fr: 'Sérums anti-âge', name_ar: 'سيروم مضاد للشيخوخة', name_en: 'Anti-Aging Serums', description_fr: 'Élixirs fermeté, rétinol doux et huiles précieuses', image_url: '/images/skincare-serum.jpg', sort_order: 105 },
  { id: 36, parent_id: 1, slug: 'serums-anti-imperfections', name_fr: 'Sérums anti-imperfections', name_ar: 'سيروم مضاد للشوائب', name_en: 'Blemish-Control Serums', description_fr: 'Sérums purifiants BHA, zinc et acide salicylique', image_url: '/images/skincare-serum.jpg', sort_order: 106 },
  { id: 37, parent_id: 1, slug: 'cremes-hydratantes', name_fr: 'Crèmes hydratantes', name_ar: 'كريمات مرطبة', name_en: 'Moisturizing Creams', description_fr: 'Crèmes barrière aux céramides pour toute la famille', image_url: '/images/skincare-serum.jpg', sort_order: 107 },
  { id: 38, parent_id: 1, slug: 'cremes-solaires-invisibles', name_fr: 'Crèmes solaires invisibles', name_ar: 'واقي شمس غير مرئي', name_en: 'Invisible Sunscreens', description_fr: 'Protections SPF 50+ sans traces blanches', image_url: '/images/skincare-serum.jpg', sort_order: 108 },
  { id: 39, parent_id: 1, slug: 'cremes-solaires-teintees', name_fr: 'Crèmes solaires teintées', name_ar: 'واقي شمس ملون', name_en: 'Tinted Sunscreens', description_fr: 'Solaires SPF 50+ teintés unifiants', image_url: '/images/skincare-serum.jpg', sort_order: 109 },
  { id: 40, parent_id: 1, slug: 'gel-nettoyant', name_fr: 'Gel nettoyant', name_ar: 'جل منظف للوجه', name_en: 'Cleansing Gel', description_fr: 'Gels nettoyants moussants sans savon', image_url: '/images/skincare-serum.jpg', sort_order: 110 },
  // Fragrance / Parfums & Déodorants (5 sub-categories)
  { id: 41, parent_id: 3, slug: 'stick-deodorant', name_fr: 'Stick', name_ar: 'مزيل عرق ستيك', name_en: 'Deodorant Stick', description_fr: 'Sticks déodorants protection 48h sans traces', image_url: '/images/universe-man.jpg', sort_order: 301 },
  { id: 42, parent_id: 3, slug: 'creme-deodorant', name_fr: 'Crème déodorant', name_ar: 'كريم مزيل للعرق', name_en: 'Deodorant Cream', description_fr: 'Crèmes déodorantes douces anti-transpirantes', image_url: '/images/perfume-elixir.jpg', sort_order: 302 },
  { id: 43, parent_id: 3, slug: 'parfums-eaux', name_fr: 'Parfums', name_ar: 'عطور', name_en: 'Perfumes', description_fr: 'Eaux de parfum femme, homme et eaux douces bébé', image_url: '/images/perfume-elixir.jpg', sort_order: 303 },
  { id: 44, parent_id: 3, slug: 'deodorant', name_fr: 'Déodorant', name_ar: 'مزيل عرق', name_en: 'Deodorant', description_fr: 'Brumes parfumées et déodorants fraîcheur quotidienne', image_url: '/images/perfume-elixir.jpg', sort_order: 304 },
  { id: 45, parent_id: 3, slug: 'deodorant-intime', name_fr: 'Déodorant intime', name_ar: 'مزيل عرق حميمي', name_en: 'Intimate Deodorant', description_fr: 'Soins fraîcheur intime au pH physiologique doux', image_url: '/images/perfume-elixir.jpg', sort_order: 305 },
  // Épilation & Rasage (6 sub-categories)
  { id: 46, parent_id: 10, slug: 'rasoirs', name_fr: 'Rasoirs', name_ar: 'شفرات الحلاقة', name_en: 'Razors', description_fr: 'Rasoirs multi-lames précision et lames de rechange', image_url: '/images/epilation-shaving.jpg', sort_order: 401 },
  { id: 47, parent_id: 10, slug: 'gel-mousse-raser', name_fr: 'Gel et mousse à raser', name_ar: 'جل ورغوة الحلاقة', name_en: 'Shaving Gel & Foam', description_fr: 'Gels et mousses apaisantes anti-irritations', image_url: '/images/epilation-shaving.jpg', sort_order: 402 },
  { id: 48, parent_id: 10, slug: 'cremes-depilatoires', name_fr: 'Crèmes dépilatoires', name_ar: 'كريمات إزالة الشعر', name_en: 'Depilatory Creams', description_fr: "Crèmes dépilatoires douces à l'aloe vera", image_url: '/images/epilation-shaving.jpg', sort_order: 403 },
  { id: 49, parent_id: 10, slug: 'cires-depilatoires', name_fr: 'Cires dépilatoires', name_ar: 'شمع إزالة الشعر', name_en: 'Depilatory Wax', description_fr: 'Cires chaudes et bandes de cire froide longue durée', image_url: '/images/epilation-shaving.jpg', sort_order: 404 },
  { id: 50, parent_id: 10, slug: 'tondeuse', name_fr: 'Tondeuse', name_ar: 'ماكينة حلاقة وتهذيب', name_en: 'Trimmer', description_fr: 'Tondeuses barbe, corps et finitions sans fil', image_url: '/images/epilation-shaving.jpg', sort_order: 405 },
  { id: 51, parent_id: 10, slug: 'appareils-accessoires-epilation', name_fr: "Appareils & accessoires d'épilation", name_ar: 'أجهزة وإكسسوارات إزالة الشعر', name_en: 'Epilation Devices & Accessories', description_fr: 'Épilateurs électriques, chauffe-cire et accessoires', image_url: '/images/epilation-shaving.jpg', sort_order: 406 },
];

const INITIAL_PRODUCTS = [
  {
    id: 1,
    category_id: 35,
    slug: 'elixir-figue-de-barbarie-or',
    sku: 'YB-SV-001',
    brand: 'Aurès Botanica',
    audience: 'woman',
    name_fr: 'Élixir Précieux Figue de Barbarie',
    name_ar: 'إكسير التين الشوكي الذهبي',
    name_en: 'Prickly Pear Gold Radiance Elixir',
    subtitle_fr: "Sérum anti-âge & éclat pressé à froid d'Algérie",
    subtitle_ar: 'سيروم مضاد للشيخوخة ومشرق معصور على البارد',
    subtitle_en: 'Cold-pressed anti-aging & glow facial oil',
    description_fr:
      "Huile de pépins de figue de Barbarie 100% pure récoltée dans les Aurès, enrichie en vitamine E naturelle. Lisse les ridules, unifie le teint et redonne une luminosité immédiate sans film gras.",
    description_ar:
      'زيت بذور التين الشوكي النقي 100% من جبال الأوراس، غني بفيتامين E الطبيعي. ينعم الخطوط الدقيقة ويوحد لون البشرة ويمنح إشراقة فورية دون ملمس دهني.',
    description_en:
      '100% pure cold-pressed Algerian prickly pear seed oil enriched with natural vitamin E. Smooths fine lines, brightens tone, and restores instant radiance.',
    ingredients: 'Opuntia Ficus-Indica Seed Oil, Tocopherol (Vitamin E), Rosa Damascena Flower Oil',
    skin_type: 'Tous types de peaux',
    volume_label: '30 ml',
    price_dzd: 4200,
    compare_at_dzd: 4900,
    stock: 38,
    image_url: '/images/skincare-serum.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: true,
    is_bestseller: true,
    is_active: true,
    rating_avg: 4.9,
    review_count: 42,
    created_at: new Date('2026-01-10T10:00:00Z'),
  },
  {
    id: 2,
    category_id: 34,
    slug: 'serum-niacinamide-rose-damas',
    sku: 'YB-SV-002',
    brand: 'Yasmine Beauté',
    audience: 'woman',
    name_fr: 'Sérum Niacinamide 10% & Rose',
    name_ar: 'سيروم النياسيناميد 10% وماء الورد',
    name_en: 'Niacinamide 10% & Rose Glow Serum',
    subtitle_fr: 'Pores resserrés, taches atténuées & hydratation fraîche',
    subtitle_ar: 'تقليص المسام وتوحيد اللون وترطيب منعش',
    subtitle_en: 'Refines pores, fades dark spots & hydrates',
    description_fr:
      "Formule haute tolérance associant 10% de niacinamide pure, 1% de zinc PCA et de l'hydrolat de rose de Damas. Idéal pour les peaux mixtes à grasses sous le climat méditerranéen.",
    description_ar:
      'تركيبة لطيفة تجمع بين 10% نياسيناميد نقي والزنك ومقطر ورد دمشق. مثالي للبشرة المختلطة إلى الدهنية.',
    description_en:
      'High-tolerance formula combining 10% pure niacinamide, zinc PCA, and Damascus rose hydrosol to balance sebum and brighten dark spots.',
    ingredients: 'Aqua, Rosa Damascena Flower Water, Niacinamide, Zinc PCA, Sodium Hyaluronate, Panthenol',
    skin_type: 'Peaux mixtes à grasses',
    volume_label: '30 ml',
    price_dzd: 2650,
    compare_at_dzd: 3100,
    stock: 54,
    image_url: '/images/skincare-serum.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: true,
    is_bestseller: true,
    is_active: true,
    rating_avg: 4.85,
    review_count: 31,
    created_at: new Date('2026-01-11T10:00:00Z'),
  },
  {
    id: 3,
    category_id: 38,
    slug: 'creme-solaire-invisible-spf50',
    sku: 'YB-SV-003',
    brand: 'La Roche-Posay',
    audience: 'unisex',
    name_fr: 'Fluide Solaire Invisible SPF 50+',
    name_ar: 'واقي شمس سائل غير مرئي SPF 50+',
    name_en: 'Invisible Daily Sunscreen Fluid SPF 50+',
    subtitle_fr: 'Zéro trace blanche, fini sec & haute protection UVA/UVB',
    subtitle_ar: 'بدون أثر أبيض، لمسة جافة وحماية عالية',
    subtitle_en: 'Zero white cast, dry touch & broad-spectrum SPF 50+',
    description_fr:
      "Protection UVA/UVB très haute adaptée au soleil d'Algérie. Texture fluide ultra-légère qui pénètre en quelques secondes, parfaite au quotidien.",
    description_ar:
      'حماية عالية جداً من أشعة الشمس، بقوام خفيف يمتص بسرعة دون ترك أي أثر أبيض.',
    description_en:
      'Very high UVA/UVB broad-spectrum protection designed for sunny climates. Ultra-light invisible fluid with zero white cast.',
    ingredients: 'Aqua, Bis-Ethylhexyloxyphenol Methoxyphenyl Triazine, Hyaluronic Acid, Glycerin',
    skin_type: 'Toutes peaux même sensibles',
    volume_label: '50 ml',
    price_dzd: 3400,
    compare_at_dzd: 3900,
    stock: 65,
    image_url: '/images/skincare-serum.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: true,
    is_bestseller: true,
    is_active: true,
    rating_avg: 4.92,
    review_count: 58,
    created_at: new Date('2026-01-12T10:00:00Z'),
  },
  {
    id: 4,
    category_id: 23,
    slug: 'rouge-velours-casbah',
    sku: 'YB-MQ-001',
    brand: 'Casbah Couture',
    audience: 'woman',
    name_fr: 'Gloss & Laque Velours Casbah',
    name_ar: 'ملمع ولاكر شفاه مخملي ثابت',
    name_en: 'Velvet Shine Lip Gloss',
    subtitle_fr: 'Brillance miroir & confort 12h enrichi au beurre de karité',
    subtitle_ar: 'لمعان راقي وثبات طويل غني بزبدة الشيا',
    subtitle_en: '12h plush shine & comfort with shea butter',
    description_fr:
      'Pigments intenses dès le premier passage avec une brillance soyeuse qui ne colle jamais. Disponible en 5 teintes iconiques.',
    description_ar:
      'لون غني من التمريرة الأولى بلمعان ناعم غير لزج لا يسبب جفاف الشفاه. متوفر بـ 5 درجات جذابة.',
    description_en:
      'Rich one-swipe pigment with a cushioned glossy finish infused with nourishing shea butter and vitamin E.',
    ingredients: 'Isododecane, Butyrospermum Parkii Butter, Tocopheryl Acetate, Iron Oxides',
    skin_type: 'Toutes carnations',
    volume_label: '6 ml',
    price_dzd: 1850,
    compare_at_dzd: 2200,
    stock: 72,
    image_url: '/images/makeup-collection.jpg',
    gallery_json: null,
    shades_json: [
      '01 Rose Alger',
      '02 Bois de Cèdre',
      '03 Terracotta Hoggar',
      '04 Grenade',
      '05 Nude Kabyle',
    ],
    is_featured: true,
    is_bestseller: true,
    is_active: true,
    rating_avg: 4.88,
    review_count: 49,
    created_at: new Date('2026-01-13T10:00:00Z'),
  },
  {
    id: 5,
    category_id: 26,
    slug: 'bb-creme-lumiere-spf30',
    sku: 'YB-MQ-002',
    brand: 'Maybelline New York',
    audience: 'woman',
    name_fr: 'Fond de Teint Lumière Fit SPF 30',
    name_ar: 'كريم أساس إشراقة طبيعية SPF 30',
    name_en: 'Luminous Fit Liquid Foundation SPF 30',
    subtitle_fr: 'Couvrance modulable & hydratation 24h sans transfert',
    subtitle_ar: 'تغطية طبيعية قابلة للبناء وترطيب 24 ساعة',
    subtitle_en: 'Buildable breathable coverage & 24h hydration',
    description_fr:
      'Unifie le teint avec un fini seconde peau lumineux tout en protégeant la barrière cutanée. Formulé sans huiles comédogènes.',
    description_ar:
      'يوحد لون البشرة بلمسة طبيعية مشرقة مع حماية من الشمس وترطيب يدوم طوال اليوم.',
    description_en:
      'Breathable liquid foundation that evens skin tone with a luminous natural finish while hydrating with SPF 30.',
    ingredients: 'Aqua, Glycerin, Titanium Dioxide, Squalane, Sodium Hyaluronate',
    skin_type: 'Peaux sèches à mixtes',
    volume_label: '30 ml',
    price_dzd: 2950,
    compare_at_dzd: 3400,
    stock: 44,
    image_url: '/images/makeup-collection.jpg',
    gallery_json: null,
    shades_json: ['Clair Doré', 'Médium Chaud', 'Miel Ambré', 'Hâlé'],
    is_featured: false,
    is_bestseller: true,
    is_active: true,
    rating_avg: 4.79,
    review_count: 28,
    created_at: new Date('2026-01-14T10:00:00Z'),
  },
  {
    id: 6,
    category_id: 20,
    slug: 'palette-yeux-sable-doree',
    sku: 'YB-MQ-003',
    brand: 'Casbah Couture',
    audience: 'woman',
    name_fr: 'Palette Glitter & Paillettes Dunes Or',
    name_ar: 'باليت جليتر وظلال عيون رمال وذهب',
    name_en: 'Dunes & Gold Glitter Palette',
    subtitle_fr: '12 teintes pailletées et irisées haute tenue',
    subtitle_ar: '12 لوناً لامعاً وبراقاً عالي الثبات',
    subtitle_en: '12 high-impact glitter & shimmer shades',
    description_fr:
      'Des tons chauds pailletés inspirés du Sahara algérien : ors champagne, cuivres lumineux et bronzes faciles à estomper.',
    description_ar:
      'درجات دافئة لامعة مستوحاة من الصحراء الجزائرية: ذهبي شامبانيا، نحاسي براق وبرونز سهل الدمج.',
    description_en:
      'Warm Sahara-inspired champagne gold, copper, and bronze pressed glitters with smooth payoff.',
    ingredients: 'Mica, Calcium Sodium Borosilicate, Simmondsia Chinensis Seed Oil, Tocopherol',
    skin_type: 'Yeux sensibles',
    volume_label: '14 g',
    price_dzd: 3600,
    compare_at_dzd: 4200,
    stock: 29,
    image_url: '/images/makeup-collection.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: true,
    is_bestseller: false,
    is_active: true,
    rating_avg: 4.91,
    review_count: 19,
    created_at: new Date('2026-01-15T10:00:00Z'),
  },
  {
    id: 7,
    category_id: 43,
    slug: 'eau-de-parfum-yasmina-oud',
    sku: 'YB-PF-001',
    brand: 'Maison Tipaza',
    audience: 'woman',
    name_fr: 'Eau de Parfum Yasmina & Oud Blanc',
    name_ar: 'عطر ياسمينة والعود الأبيض',
    name_en: 'Yasmina & White Oud Eau de Parfum',
    subtitle_fr: "Jasmin d'Alger, fleur d'oranger & bois de santal",
    subtitle_ar: 'ياسمين الجزائر وزهر البرتقال وخشب الصندل',
    subtitle_en: 'Algiers jasmine, orange blossom & sandalwood',
    description_fr:
      "Une fragrance sensuelle et raffinée célébrant les jardins d'Alger au crépuscule. Sillage longue tenue mêlant jasmin sambac, néroli et oud blanc velouté.",
    description_ar:
      'عطر شرقي زهري فاخر يمزج بين الياسمين الجزائري وزهر البرتقال ولمسة دافئة من العود الأبيض وخشب الصندل.',
    description_en:
      'A refined floral-oriental scent celebrating Algiers gardens at dusk with sambac jasmine, neroli, and velvety white oud.',
    ingredients: 'Alcohol Denat., Parfum, Aqua, Linalool, Benzyl Salicylate, Limonene',
    skin_type: 'Parfum Femme',
    volume_label: '50 ml',
    price_dzd: 5800,
    compare_at_dzd: 6500,
    stock: 24,
    image_url: '/images/perfume-elixir.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: true,
    is_bestseller: true,
    is_active: true,
    rating_avg: 4.95,
    review_count: 37,
    created_at: new Date('2026-01-16T10:00:00Z'),
  },
  {
    id: 8,
    category_id: 44,
    slug: 'brume-corps-fleur-oranger',
    sku: 'YB-PF-002',
    brand: 'Maison Tipaza',
    audience: 'woman',
    name_fr: "Déodorant & Brume Fleur d'Oranger",
    name_ar: 'مزيل عرق ومعطر جسم بزهر البرتقال',
    name_en: 'Neroli & Honey Deodorant Mist',
    subtitle_fr: "Fraîcheur 24h sans sels d'aluminium",
    subtitle_ar: 'انتعاش 24 ساعة خالي من أملاح الألمنيوم',
    subtitle_en: '24h freshness mist free from aluminum salts',
    description_fr:
      "Voile déodorant léger à l'eau florale de néroli de Blida et miel d'oranger. Rafraîchit instantanément sans irriter.",
    description_ar:
      'مزيل عرق ورذاذ عطري خفيف بماء زهر البرتقال من البليدة لمنح انتعاش يدوم طوال اليوم.',
    description_en:
      'Gentle aluminum-free scented deodorant mist crafted with Blida orange blossom water.',
    ingredients: 'Aqua, Glycerin, Citrus Aurantium Amara Flower Water, Parfum, Aloe Barbadensis Extract',
    skin_type: 'Peaux sensibles',
    volume_label: '150 ml',
    price_dzd: 1950,
    compare_at_dzd: null,
    stock: 48,
    image_url: '/images/perfume-elixir.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: false,
    is_bestseller: false,
    is_active: true,
    rating_avg: 4.8,
    review_count: 16,
    created_at: new Date('2026-01-17T10:00:00Z'),
  },
  {
    id: 9,
    category_id: 11,
    slug: 'huile-capillaire-argan-nigelle',
    sku: 'YB-HC-001',
    brand: 'Aurès Botanica',
    audience: 'woman',
    name_fr: 'Huile pour Cheveux Argan, Nigelle & Romarin',
    name_ar: 'زيت للشعر بالأرغان والحبة السوداء وإكليل الجبل',
    name_en: 'Argan, Black Seed & Rosemary Hair Oil',
    subtitle_fr: 'Fortifie la racine, réduit la chute & booste la brillance',
    subtitle_ar: 'يقوي الجذور ويقلل التساقط ويمنح لمعاناً صحياً',
    subtitle_en: 'Strengthens roots, reduces breakage & adds shine',
    description_fr:
      "Synergie d'huiles végétales pressées à froid (argan, nigelle, ricin et huile essentielle de romarin) pour nourrir intensément les longueurs.",
    description_ar:
      'مزيج زيوت طبيعية معصورة على البارد من الأرغان وحبة البركة والخروع وإكليل الجبل لتغذية الشعر وتقوية الجذور.',
    description_en:
      'Cold-pressed blend of argan, black seed, castor, and rosemary oils to fortify follicles and restore silky shine.',
    ingredients: 'Argania Spinosa Kernel Oil, Nigella Sativa Seed Oil, Ricinus Communis Seed Oil, Rosmarinus Officinalis Oil',
    skin_type: 'Cheveux secs, bouclés ou fragilisés',
    volume_label: '100 ml',
    price_dzd: 2300,
    compare_at_dzd: 2700,
    stock: 60,
    image_url: '/images/hair-oil.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: true,
    is_bestseller: true,
    is_active: true,
    rating_avg: 4.89,
    review_count: 53,
    created_at: new Date('2026-01-18T10:00:00Z'),
  },
  {
    id: 10,
    category_id: 13,
    slug: 'masque-keratine-soie',
    sku: 'YB-CC-001',
    brand: "L'Oréal Paris",
    audience: 'woman',
    name_fr: 'Crème Réparatrice Elseve Kératine & Soie',
    name_ar: 'كريم مرمم للشعر بالكيراتين والحرير',
    name_en: 'Keratin & Silk Repair Hair Cream',
    subtitle_fr: 'Sans silicones lourds — discipline les frisottis instantanément',
    subtitle_ar: 'ينعم الشعر التالف ويحمي من التقصف والهيشان',
    subtitle_en: 'Deep repair leave-in cream & frizz control',
    description_fr:
      'Crème capillaire sans rinçage à la kératine végétale et protéines de soie qui répare la fibre abîmée par la chaleur ou les colorations.',
    description_ar:
      'كريم عناية عميقة بالكيراتين النباتي وبروتينات الحرير لإصلاح ألياف الشعر التالفة وتنعيم الهيشان.',
    description_en:
      'Leave-in conditioning hair cream with plant keratin and silk proteins to repair heat-damaged strands.',
    ingredients: 'Aqua, Cetearyl Alcohol, Hydrolyzed Keratin, Hydrolyzed Silk, Argania Spinosa Oil',
    skin_type: 'Cheveux secs ou lissés',
    volume_label: '250 ml',
    price_dzd: 2500,
    compare_at_dzd: null,
    stock: 35,
    image_url: '/images/hair-oil.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: false,
    is_bestseller: false,
    is_active: true,
    rating_avg: 4.82,
    review_count: 27,
    created_at: new Date('2026-01-19T10:00:00Z'),
  },
  {
    id: 11,
    category_id: 32,
    slug: 'rituel-savon-noir-ghassoul',
    sku: 'YB-GM-001',
    brand: 'Hammam Dzair',
    audience: 'unisex',
    name_fr: "Gommage Doux Savon Noir & Noyaux d'Olive",
    name_ar: 'مقشر لطيف بالصابون الأسود وبذور الزيتون',
    name_en: 'Eucalyptus Olive Scrub & Exfoliant',
    subtitle_fr: 'Exfoliation douce qui affine le grain de peau',
    subtitle_ar: 'تقشير لطيف ينقي المسام ويمنح نعومة فائقة',
    subtitle_en: 'Purifying botanical exfoliant for smooth radiant skin',
    description_fr:
      "Gommage onctueux aux micro-grains de noyaux d'olive et huile essentielle d'eucalyptus pour désincruster les pores en douceur.",
    description_ar:
      'مقشر كريمي غني بحبيبات الزيتون والأوكالبتوس ينقي البشرة بعمق ويمنحها نعومة حريرية.',
    description_en:
      'Creamy botanical scrub with finely milled olive stones and wild eucalyptus to polish skin smoothly.',
    ingredients: 'Aqua, Potassium Olivate, Olea Europaea Seed Powder, Eucalyptus Globulus Oil',
    skin_type: 'Tous types de peaux',
    volume_label: '200 ml',
    price_dzd: 1750,
    compare_at_dzd: 2100,
    stock: 50,
    image_url: '/images/hammam-ritual.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: false,
    is_bestseller: true,
    is_active: true,
    rating_avg: 4.87,
    review_count: 34,
    created_at: new Date('2026-01-20T10:00:00Z'),
  },
  {
    id: 12,
    category_id: 6,
    slug: 'coffret-eclat-yasmina',
    sku: 'YB-CF-001',
    brand: 'Yasmine Beauté',
    audience: 'woman',
    name_fr: "Coffret Prestige Éclat d'Alger",
    name_ar: 'مجموعة إشراقة الجزائر الفاخرة',
    name_en: 'Algiers Glow Prestige Gift Set',
    subtitle_fr: 'Élixir Figue de Barbarie + Gloss Velours + Eau de Parfum',
    subtitle_ar: 'إكسير التين الشوكي + ملمع شفاه + عطر ياسمينة',
    subtitle_en: 'Prickly Pear Elixir + Velvet Gloss + Yasmina EDP',
    description_fr:
      "Notre coffret signature présenté dans un écrin doré prêt à offrir : le trio parfait pour la mariée, l'Aïd ou un cadeau d'exception.",
    description_ar:
      'مجموعتنا الفاخرة في علبة هدايا ذهبية أنيقة: الثلاثي المثالي للعرائس والأعياد والمناسبات الخاصة.',
    description_en:
      'Our signature 3-piece luxury gift box featuring our bestselling Prickly Pear Elixir, Velvet Gloss, and Yasmina EDP.',
    ingredients: 'Voir fiches produits individuelles',
    skin_type: 'Coffret 3 pièces',
    volume_label: '3 produits',
    price_dzd: 9900,
    compare_at_dzd: 11850,
    stock: 18,
    image_url: '/images/gift-coffret.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: true,
    is_bestseller: true,
    is_active: true,
    rating_avg: 4.97,
    review_count: 29,
    created_at: new Date('2026-01-21T10:00:00Z'),
  },
  {
    id: 13,
    category_id: 7,
    slug: 'apres-shampooing-keratine-argan',
    sku: 'YB-SH-001',
    brand: 'Aurès Botanica',
    audience: 'woman',
    name_fr: 'Après-Shampooing Réparateur Kératine & Argan',
    name_ar: 'بلسم مرمم بالكيراتين والأرغان',
    name_en: 'Keratin & Argan Repair Conditioner',
    subtitle_fr: 'Démêlage soyeux & nutrition intense des longueurs',
    subtitle_ar: 'فك التشابك وتغذية عميقة لأطراف الشعر',
    subtitle_en: 'Silky detangling & deep length nourishment',
    description_fr:
      "Après-shampooing onctueux à l'huile d'argan et kératine végétale pour réparer les pointes sèches et faciliter le coiffage sans alourdir.",
    description_ar:
      'بلسم غني بزيت الأرغان والكيراتين النباتي لإصلاح الأطراف الجافة وتسهيل التسريح دون إثقال الشعر.',
    description_en:
      'Creamy conditioner infused with argan oil and plant keratin to repair dry ends and detangle effortlessly.',
    ingredients: 'Aqua, Cetearyl Alcohol, Argania Spinosa Kernel Oil, Hydrolyzed Wheat Protein, Panthenol',
    skin_type: 'Cheveux secs, abîmés ou colorés',
    volume_label: '250 ml',
    price_dzd: 1950,
    compare_at_dzd: 2300,
    stock: 42,
    image_url: '/images/hair-oil.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: false,
    is_bestseller: true,
    is_active: true,
    rating_avg: 4.86,
    review_count: 18,
    created_at: new Date('2026-01-22T10:00:00Z'),
  },
  {
    id: 14,
    category_id: 8,
    slug: 'shampooing-sans-sulfate-keratine',
    sku: 'YB-SH-002',
    brand: 'Aurès Botanica',
    audience: 'unisex',
    name_fr: 'Shampooing Sans Sulfate Kératine & Or Blanc',
    name_ar: 'شامبو خالي من السلفات بالكيراتين',
    name_en: 'Sulfate-Free Keratin Smooth Shampoo',
    subtitle_fr: 'Nettoyage ultra-doux spécial lissage, kératine & cuir chevelu sensible',
    subtitle_ar: 'تنظيف لطيف للشعر المعالج بالكيراتين وفروة الرأس الحساسة',
    subtitle_en: 'Ultra-gentle cleansing for keratin-treated & sensitive scalps',
    description_fr:
      "Formule sans sulfates (SLS/SLES), sans parabènes et sans silicones lourds. Préserve le lissage brésilien, la kératine et l'hydratation naturelle.",
    description_ar:
      'تركيبة خالية من السلفات والبارابين تحافظ على الكيراتين وترطيب الشعر الطبيعي.',
    description_en:
      'SLS/SLES-free botanical shampoo designed to prolong keratin treatments and soothe sensitive scalps.',
    ingredients: 'Aqua, Sodium Cocoyl Isethionate, Cocamidopropyl Betaine, Hydrolyzed Keratin, Aloe Barbadensis Juice',
    skin_type: 'Cheveux lissés, kératine ou sensibles',
    volume_label: '300 ml',
    price_dzd: 2200,
    compare_at_dzd: 2600,
    stock: 36,
    image_url: '/images/hair-oil.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: true,
    is_bestseller: true,
    is_active: true,
    rating_avg: 4.91,
    review_count: 24,
    created_at: new Date('2026-01-23T10:00:00Z'),
  },
  {
    id: 15,
    category_id: 9,
    slug: 'gel-douche-fleur-oranger-miel',
    sku: 'YB-GD-001',
    brand: 'Hammam Dzair',
    audience: 'unisex',
    name_fr: "Gel Douche Hydratant Fleur d'Oranger & Miel",
    name_ar: 'جل استحمام مرطب بزهر البرتقال والعسل',
    name_en: 'Orange Blossom & Honey Hydrating Shower Gel',
    subtitle_fr: 'Mousse crémeuse au pH doux & parfum apaisant de Blida',
    subtitle_ar: 'رغوة ناعمة بدرجة حموضة لطيفة وعطر زهر البرتقال',
    subtitle_en: 'Creamy pH-balanced lather with soothing Blida neroli scent',
    description_fr:
      "Gel douche sans savon agressif enrichi en glycérine végétale, miel de fleurs et eau florale de néroli pour une peau douce et parfumée.",
    description_ar:
      'جل استحمام مرطب غني بالعسل وماء زهر البرتقال يمنح البشرة نعومة وانتعاشاً يدوم طويلاً.',
    description_en:
      'Soap-free moisturizing shower gel enriched with floral honey, glycerin, and neroli blossom water.',
    ingredients: 'Aqua, Coco-Glucoside, Glycerin, Citrus Aurantium Amara Flower Water, Mel Extract',
    skin_type: 'Tous types de peaux',
    volume_label: '400 ml',
    price_dzd: 1450,
    compare_at_dzd: 1750,
    stock: 55,
    image_url: '/images/hammam-ritual.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: false,
    is_bestseller: true,
    is_active: true,
    rating_avg: 4.88,
    review_count: 21,
    created_at: new Date('2026-01-24T10:00:00Z'),
  },
  {
    id: 16,
    category_id: 31,
    slug: 'eau-micellaire-sensibio-h2o',
    sku: 'YB-SV-004',
    brand: 'Bioderma',
    audience: 'woman',
    name_fr: 'Eau Micellaire Démaquillante Douceur',
    name_ar: 'ماء ميسيلار مزيل للمكياج للبشرة الحساسة',
    name_en: 'Sensibio Soothing Micellar Water',
    subtitle_fr: 'Nettoie et démaquille visage et yeux sans rinçage',
    subtitle_ar: 'ينظف ويزيل المكياج للوجه والعينين بدون شطف',
    subtitle_en: 'No-rinse soothing cleanser for sensitive face & eyes',
    description_fr: "Formule dermatologique respectant l'équilibre cutané des peaux sensibles et réactives.",
    description_ar: 'تركيبة طبية لطيفة تحافظ على توازن البشرة الحساسة وتزيل المكياج بفعالية.',
    description_en: 'Dermatological micellar water that gently removes makeup and impurities without stripping sensitive skin.',
    ingredients: 'Aqua, PEG-6 Caprylic/Capric Glycerides, Cucumis Sativus Fruit Extract',
    skin_type: 'Peaux sensibles',
    volume_label: '250 ml',
    price_dzd: 2350,
    compare_at_dzd: 2700,
    stock: 48,
    image_url: '/images/skincare-serum.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: false,
    is_bestseller: true,
    is_active: true,
    rating_avg: 4.93,
    review_count: 39,
    created_at: new Date('2026-01-25T10:00:00Z'),
  },
  {
    id: 17,
    category_id: 33,
    slug: 'serum-acide-hyaluronique-b5',
    sku: 'YB-SV-005',
    brand: "L'Oréal Paris",
    audience: 'unisex',
    name_fr: 'Sérum Hydratant Acide Hyaluronique 1.5%',
    name_ar: 'سيروم مرطب بحمض الهيالورونيك النقي',
    name_en: 'Pure Hyaluronic Acid 1.5% Hydrating Serum',
    subtitle_fr: 'Repulpe intensément et hydrate 48h sans effet collant',
    subtitle_ar: 'ترطيب مكثف وامتلاء للبشرة لمدة 48 ساعة',
    subtitle_en: 'Plumps fine lines & delivers 48h moisture barrier boost',
    description_fr: "Double poids moléculaire d'acide hyaluronique + vitamine B5 pour hydrater en surface et en profondeur.",
    description_ar: 'حمض الهيالورونيك المزدوج مع فيتامين B5 لترطيب عميق ومرونة فورية للبشرة.',
    description_en: 'Dual-molecular hyaluronic acid and vitamin B5 serum for deep hydration and visible plumping.',
    ingredients: 'Aqua, Glycerin, Sodium Hyaluronate, Panthenol, Citric Acid',
    skin_type: 'Peaux déshydratées',
    volume_label: '30 ml',
    price_dzd: 3100,
    compare_at_dzd: 3600,
    stock: 40,
    image_url: '/images/skincare-serum.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: true,
    is_bestseller: true,
    is_active: true,
    rating_avg: 4.89,
    review_count: 26,
    created_at: new Date('2026-01-26T10:00:00Z'),
  },
  {
    id: 18,
    category_id: 36,
    slug: 'serum-anti-imperfections-bha',
    sku: 'YB-SV-006',
    brand: 'CeraVe',
    audience: 'unisex',
    name_fr: 'Sérum Resurfaçant Anti-Imperfections BHA',
    name_ar: 'سيروم مضاد للشوائب وحب الشباب BHA',
    name_en: 'Blemish Control Resurfacing BHA Serum',
    subtitle_fr: 'Acide salicylique 2%, niacinamide & 3 céramides essentiels',
    subtitle_ar: 'حمض الساليسيليك والنياسيناميد والسيراميد لتنقية المسام',
    subtitle_en: '2% salicylic acid, niacinamide & 3 essential ceramides',
    description_fr: 'Réduit les boutons, désobstrue les pores et lisse le grain de peau sans dessécher la barrière cutanée.',
    description_ar: 'يقلل البثور وينقي المسام وينعم ملمس البشرة مع حماية حاجز البشرة.',
    description_en: 'Clarifying serum with salicylic acid and ceramides to target breakouts and minimize pores.',
    ingredients: 'Aqua, Salicylic Acid, Niacinamide, Ceramide NP, Ceramide AP, Glycerin',
    skin_type: 'Peaux à tendance acnéique',
    volume_label: '40 ml',
    price_dzd: 3250,
    compare_at_dzd: null,
    stock: 32,
    image_url: '/images/skincare-serum.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: false,
    is_bestseller: false,
    is_active: true,
    rating_avg: 4.84,
    review_count: 19,
    created_at: new Date('2026-01-27T10:00:00Z'),
  },
  {
    id: 19,
    category_id: 37,
    slug: 'creme-hydratante-ceramides-cerave',
    sku: 'YB-SV-007',
    brand: 'CeraVe',
    audience: 'unisex',
    name_fr: 'Crème Hydratante Visage & Barrière Céramides',
    name_ar: 'كريم مرطب للوجه بالسيراميد وحمض الهيالورونيك',
    name_en: 'Daily Moisturizing Barrier Cream',
    subtitle_fr: 'Restaure la barrière protectrice dès la première application',
    subtitle_ar: 'يرمم حاجز البشرة ويرطبها بعمق طوال اليوم',
    subtitle_en: 'Restores skin barrier with 3 essential ceramides',
    description_fr: 'Texture légère sans parfum adaptée aux peaux sèches à normales pour une hydratation continue 24h.',
    description_ar: 'قوام خفيف خالٍ من العطور مناسب للبشرة العادية إلى الجافة لترطيب يدوم 24 ساعة.',
    description_en: 'Fragrance-free moisturizing cream with hyaluronic acid and ceramides for 24-hour hydration.',
    ingredients: 'Aqua, Glycerin, Caprylic/Capric Triglyceride, Ceramide NP, Sodium Hyaluronate',
    skin_type: 'Peaux normales à sèches',
    volume_label: '50 ml',
    price_dzd: 2700,
    compare_at_dzd: 3100,
    stock: 52,
    image_url: '/images/skincare-serum.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: false,
    is_bestseller: true,
    is_active: true,
    rating_avg: 4.9,
    review_count: 44,
    created_at: new Date('2026-01-28T10:00:00Z'),
  },
  {
    id: 20,
    category_id: 39,
    slug: 'creme-solaire-teintee-spf50',
    sku: 'YB-SV-008',
    brand: 'La Roche-Posay',
    audience: 'woman',
    name_fr: 'Crème Solaire Teintée Anthelios SPF 50+',
    name_ar: 'واقي شمس ملون أنثيليوس SPF 50+',
    name_en: 'Anthelios Tinted Mineral Fluid SPF 50+',
    subtitle_fr: 'Unifie le teint avec un fini naturel doré haute protection',
    subtitle_ar: 'يوحد لون البشرة بلمسة طبيعية مع حماية عالية من الشمس',
    subtitle_en: 'Evens skin tone with high broad-spectrum sun protection',
    description_fr: 'Protège contre les UV et la lumière bleue tout en camouflant les petites rougeurs et taches.',
    description_ar: 'يحمي من الأشعة فوق البنفسجية ويوحد لون البشرة بلمسة مشرقة وطبيعية.',
    description_en: 'Tinted SPF 50+ fluid that protects against UV rays while giving a natural healthy-glow coverage.',
    ingredients: 'Aqua, Titanium Dioxide, Iron Oxides, Glycerin, Tocopherol',
    skin_type: 'Toutes peaux',
    volume_label: '50 ml',
    price_dzd: 3650,
    compare_at_dzd: 4100,
    stock: 37,
    image_url: '/images/skincare-serum.jpg',
    gallery_json: null,
    shades_json: ['Doré Naturel', 'Médium Halé'],
    is_featured: false,
    is_bestseller: true,
    is_active: true,
    rating_avg: 4.91,
    review_count: 33,
    created_at: new Date('2026-01-29T10:00:00Z'),
  },
  {
    id: 21,
    category_id: 40,
    slug: 'gel-nettoyant-purifiant-homme',
    sku: 'YB-SV-009',
    brand: 'CeraVe',
    audience: 'man',
    name_fr: 'Gel Nettoyant Purifiant Moussant',
    name_ar: 'جل منظف ومطهر للبشرة العادية إلى الدهنية',
    name_en: 'Foaming Purifying Facial Cleansing Gel',
    subtitle_fr: "Élimine l'excès de sébum et les impuretés sans tirailler",
    subtitle_ar: 'ينقي البشرة ويزيل الدهون الزائدة بلطف دون جفاف',
    subtitle_en: 'Removes excess oil & impurities without drying',
    description_fr: 'Gel moussant visage enrichi en niacinamide et céramides pour nettoyer en profondeur après le sport ou avant le rasage.',
    description_ar: 'غسول رغوي للوجه غني بالنياسيناميد والسيراميد لتنظيف المسام بعمق دون شد البشرة.',
    description_en: 'Gentle foaming gel cleanser with niacinamide and ceramides to refresh skin before shaving.',
    ingredients: 'Aqua, Cocamidopropyl Hydroxysultaine, Niacinamide, Ceramide NP, Sodium Hyaluronate',
    skin_type: 'Peaux normales à grasses',
    volume_label: '236 ml',
    price_dzd: 2600,
    compare_at_dzd: 2950,
    stock: 46,
    image_url: '/images/universe-man.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: true,
    is_bestseller: true,
    is_active: true,
    rating_avg: 4.88,
    review_count: 25,
    created_at: new Date('2026-01-30T10:00:00Z'),
  },
  {
    id: 22,
    category_id: 19,
    slug: 'eyeliner-feutre-hyper-precise',
    sku: 'YB-MQ-004',
    brand: 'Maybelline New York',
    audience: 'woman',
    name_fr: 'Eyeliner Feutre Hyper Precise Noir Mat',
    name_ar: 'آيلاينر سائل دقيق أسود ثابت',
    name_en: 'Hyper Precise Matte Liquid Eyeliner',
    subtitle_fr: 'Pointe ultra-fine 0.4 mm waterproof tenue 24h',
    subtitle_ar: 'رأس دقيق مقاوم للماء وثبات 24 ساعة',
    subtitle_en: 'Ultra-fine 0.4mm waterproof tip with 24h wear',
    description_fr: "Tracé net et noir intense dès le premier geste, résiste à la chaleur et à l'humidité sans baver.",
    description_ar: 'رسمة محددة بلون أسود فاحم من التمريرة الأولى ومقاوم للماء والحرارة.',
    description_en: 'Smudge-proof intense matte black liquid liner with an ultra-fine precision brush tip.',
    ingredients: 'Aqua, Acrylates Copolymer, Carbon Black, Butylene Glycol',
    skin_type: 'Yeux sensibles',
    volume_label: '1 ml',
    price_dzd: 1650,
    compare_at_dzd: 1950,
    stock: 58,
    image_url: '/images/makeup-collection.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: false,
    is_bestseller: true,
    is_active: true,
    rating_avg: 4.84,
    review_count: 30,
    created_at: new Date('2026-01-31T10:00:00Z'),
  },
  {
    id: 23,
    category_id: 21,
    slug: 'highlighter-lumiere-soie',
    sku: 'YB-MQ-005',
    brand: "L'Oréal Paris",
    audience: 'woman',
    name_fr: 'Highlighter Éclat Champagne & Or',
    name_ar: 'هايلايتر إشراقة ذهبية ناعمة',
    name_en: 'Lumi Glaze Silk Highlighter',
    subtitle_fr: 'Reflet nacré modulable zéro paillettes grossières',
    subtitle_ar: 'توهج لؤلؤي ناعم بدون تكتل',
    subtitle_en: 'Glass-skin pearl glow with buildable radiance',
    description_fr: "Poudre soyeuse cuite qui capte la lumière sur les pommettes, l'arcade sourcilière et l'arc de Cupidon.",
    description_ar: 'بودرة حريرية تبرز جمال الوجنتين وتمنح إشراقة طبيعية فاخرة.',
    description_en: 'Silky baked illuminating powder that melts onto cheekbones for a luminous glow.',
    ingredients: 'Mica, Synthetic Fluorphlogopite, Squalane, Tocopherol',
    skin_type: 'Toutes carnations',
    volume_label: '8 g',
    price_dzd: 2450,
    compare_at_dzd: 2850,
    stock: 34,
    image_url: '/images/makeup-collection.jpg',
    gallery_json: null,
    shades_json: ['Champagne Doré', 'Or Rose'],
    is_featured: false,
    is_bestseller: false,
    is_active: true,
    rating_avg: 4.87,
    review_count: 17,
    created_at: new Date('2026-02-01T10:00:00Z'),
  },
  {
    id: 24,
    category_id: 22,
    slug: 'blush-velours-fit-corail',
    sku: 'YB-MQ-006',
    brand: 'Maybelline New York',
    audience: 'woman',
    name_fr: 'Blush Bonne Mine Soyeux Fit Me',
    name_ar: 'بلاشر ناعم لإطلالة مشرقة',
    name_en: 'Fit Me Silky Cheek Blush',
    subtitle_fr: 'Couleur fraîche modulable & fini velouté naturel',
    subtitle_ar: 'لون طبيعي قابل للبناء بملمس مخملي ناعم',
    subtitle_en: 'Fresh buildable cheek color with soft matte finish',
    description_fr: "Texture aérienne facile à estomper pour rehausser les joues d'une touche fraîche et lumineuse.",
    description_ar: 'تركيبة خفيفة سهلة الدمج تمنح الخدود تورداً طبيعياً يدوم طويلاً.',
    description_en: 'Lightweight blendable powder blush that adds natural warmth and rosy radiance.',
    ingredients: 'Talc, Mica, Magnesium Stearate, Caprylic/Capric Triglyceride',
    skin_type: 'Toutes peaux',
    volume_label: '4.5 g',
    price_dzd: 1750,
    compare_at_dzd: null,
    stock: 42,
    image_url: '/images/makeup-collection.jpg',
    gallery_json: null,
    shades_json: ['Pêche Corail', 'Rose Bois', 'Terracotta'],
    is_featured: false,
    is_bestseller: false,
    is_active: true,
    rating_avg: 4.81,
    review_count: 14,
    created_at: new Date('2026-02-02T10:00:00Z'),
  },
  {
    id: 25,
    category_id: 24,
    slug: 'concealer-effaceur-anti-cernes',
    sku: 'YB-MQ-007',
    brand: 'Maybelline New York',
    audience: 'woman',
    name_fr: 'Concealer Anti-Cernes Haute Couvrance',
    name_ar: 'كونسيلر خافي للعيوب والهالات عالي التغطية',
    name_en: 'Instant Eraser Brightening Concealer',
    subtitle_fr: 'Camoufle cernes et imperfections sans filer dans les plis',
    subtitle_ar: 'يخفي الهالات والشوائب دون تكتل في الخطوط',
    subtitle_en: 'Crease-resistant under-eye coverage & brightening',
    description_fr: 'Formule enrichie en baies de goji et haloxyl pour illuminer le regard instantanément.',
    description_ar: 'تركيبة مرطبة تفتح منطقة تحت العين وتمنح تغطية مثالية طوال اليوم.',
    description_en: 'Brightening liquid concealer that erases dark circles and blemishes without creasing.',
    ingredients: 'Aqua, Cyclopentasiloxane, Dimethicone, Glycerin, Lycium Barbarum Fruit Extract',
    skin_type: 'Toutes peaux',
    volume_label: '6.8 ml',
    price_dzd: 2150,
    compare_at_dzd: 2500,
    stock: 49,
    image_url: '/images/makeup-collection.jpg',
    gallery_json: null,
    shades_json: ['01 Light', '02 Fair', '03 Neutralizer', '04 Sand'],
    is_featured: true,
    is_bestseller: true,
    is_active: true,
    rating_avg: 4.92,
    review_count: 41,
    created_at: new Date('2026-02-03T10:00:00Z'),
  },
  {
    id: 26,
    category_id: 25,
    slug: 'contour-sculpt-duo-stick',
    sku: 'YB-MQ-008',
    brand: 'Casbah Couture',
    audience: 'woman',
    name_fr: 'Contour Stick & Palette Sculptante',
    name_ar: 'كونتور ستيك لنحت وإبراز ملامح الوجه',
    name_en: 'Sculpt & Define Cream Contour',
    subtitle_fr: 'Texture crémeuse facile à estomper, zéro démarcation',
    subtitle_ar: 'قوام كريمي سهل الدمج لنحت مثالي بدون خطوط حادة',
    subtitle_en: 'Creamy blendable contour stick for natural sculpting',
    description_fr: "Définit les pommettes, le nez et l'ovale du visage avec un sous-ton neutre naturel.",
    description_ar: 'يحدد الوجنتين والأنف بدرجات طبيعية تندمج بسلاسة مع كريم الأساس.',
    description_en: 'Soft-focus cream contour with cool-neutral undertones that blends seamlessly.',
    ingredients: 'Ethylhexyl Palmitate, Ozokerite, Mica, Tocopheryl Acetate',
    skin_type: 'Toutes carnations',
    volume_label: '10 g',
    price_dzd: 2300,
    compare_at_dzd: null,
    stock: 31,
    image_url: '/images/makeup-collection.jpg',
    gallery_json: null,
    shades_json: ['Light Medium', 'Medium Deep'],
    is_featured: false,
    is_bestseller: false,
    is_active: true,
    rating_avg: 4.78,
    review_count: 12,
    created_at: new Date('2026-02-04T10:00:00Z'),
  },
  {
    id: 27,
    category_id: 27,
    slug: 'mascara-sky-high-volume',
    sku: 'YB-MQ-009',
    brand: 'Maybelline New York',
    audience: 'woman',
    name_fr: 'Mascara Volume & Longueur Extrême',
    name_ar: 'ماسكارا لتكثيف وتطويل الرموش',
    name_en: 'Sky High Lengthening Mascara',
    subtitle_fr: 'Brosse flexible bambou — allonge chaque cil sans paquets',
    subtitle_ar: 'فرشاة مرنة تطيل وتكثف كل رمش دون تكتل',
    subtitle_en: 'Flexible brush lifts & lengthens every lash cleanly',
    description_fr: 'Enrichi en extraits de bambou et fibres allongeantes pour un regard spectaculaire dès la racine.',
    description_ar: 'غنية بخلاصة الخيزران لتطويل الرموش من الجذور حتى الأطراف بلمسة واحدة.',
    description_en: 'Bamboo-extract lengthening and volumizing mascara for clump-free lifted lashes.',
    ingredients: 'Aqua, Propylene Glycol, Styrene/Acrylates Copolymer, Bambusa Vulgaris Extract',
    skin_type: 'Yeux sensibles',
    volume_label: '7.2 ml',
    price_dzd: 2250,
    compare_at_dzd: 2600,
    stock: 62,
    image_url: '/images/makeup-collection.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: true,
    is_bestseller: true,
    is_active: true,
    rating_avg: 4.93,
    review_count: 47,
    created_at: new Date('2026-02-05T10:00:00Z'),
  },
  {
    id: 28,
    category_id: 28,
    slug: 'loose-powder-voile-fixateur',
    sku: 'YB-MQ-010',
    brand: 'Casbah Couture',
    audience: 'woman',
    name_fr: 'Loose Powder Voile Matifiant Translucent',
    name_ar: 'بودرة حرة لتثبيت المكياج وتنعيم المسام',
    name_en: 'Silky Translucent Loose Setting Powder',
    subtitle_fr: "Fixe l'anti-cernes et contrôle la brillance toute la journée",
    subtitle_ar: 'تثبت الكونسيلر وتتحكم في اللمعان طوال اليوم',
    subtitle_en: 'Sets concealer & blurs pores with zero flashback',
    description_fr: 'Poudre libre aérienne ultra-fine qui floute les pores et prolonge la tenue du teint sans effet plâtre.',
    description_ar: 'بودرة حرة ناعمة للغاية تخفي المسام وتثبت المكياج بمظهر طبيعي مخملي.',
    description_en: 'Ultra-fine translucent setting powder for soft-focus matte longevity without white flashback.',
    ingredients: 'Silica, Mica, Polymethyl Methacrylate, Tocopherol',
    skin_type: 'Peaux mixtes à grasses',
    volume_label: '15 g',
    price_dzd: 2100,
    compare_at_dzd: null,
    stock: 38,
    image_url: '/images/makeup-collection.jpg',
    gallery_json: null,
    shades_json: ['Translucide', 'Banane Douce'],
    is_featured: false,
    is_bestseller: false,
    is_active: true,
    rating_avg: 4.86,
    review_count: 20,
    created_at: new Date('2026-02-06T10:00:00Z'),
  },
  {
    id: 29,
    category_id: 29,
    slug: 'poudre-compacte-infaillible',
    sku: 'YB-MQ-011',
    brand: "L'Oréal Paris",
    audience: 'woman',
    name_fr: 'Poudre Compacte Matifiante 24h',
    name_ar: 'بودرة مضغوطة لتغطية مثالية وثبات 24 ساعة',
    name_en: '24h Matte Cover Compact Powder',
    subtitle_fr: 'Couvrance fond de teint en un seul geste nomade',
    subtitle_ar: 'تغطية عالية بلمسة بودرة خفيفة ومطفية',
    subtitle_en: 'High-coverage matte compact powder for on-the-go',
    description_fr: 'Boîtier avec miroir et éponge intégrée pour matifier la zone T et unifier le teint en retouche.',
    description_ar: 'علبة عملية مع مرآة وإسفنجة لتوحيد لون البشرة وإزالة اللمعان في أي وقت.',
    description_en: 'Pressed powder foundation offering breathable matte coverage and effortless touch-ups.',
    ingredients: 'Talc, Zinc Stearate, Dimethicone, Iron Oxides',
    skin_type: 'Peaux mixtes à grasses',
    volume_label: '9 g',
    price_dzd: 2800,
    compare_at_dzd: 3200,
    stock: 33,
    image_url: '/images/makeup-collection.jpg',
    gallery_json: null,
    shades_json: ['120 Ivoire', '140 Beige Doré', '220 Sable'],
    is_featured: false,
    is_bestseller: true,
    is_active: true,
    rating_avg: 4.85,
    review_count: 22,
    created_at: new Date('2026-02-07T10:00:00Z'),
  },
  {
    id: 30,
    category_id: 30,
    slug: 'lipliner-precision-velours',
    sku: 'YB-MQ-012',
    brand: 'Casbah Couture',
    audience: 'woman',
    name_fr: 'Lipliner Crayon Lèvres Précision Velours',
    name_ar: 'قلم تحديد الشفاه المخملي طويل الثبات',
    name_en: 'Velvet Precision Lip Liner',
    subtitle_fr: 'Mine crémeuse anti-bavure idéale avec gloss ou mat',
    subtitle_ar: 'قوام كريمي ناعم يمنع سيلان أحمر الشفاه أو الملمع',
    subtitle_en: 'Creamy smudge-proof lip pencil for fuller definition',
    description_fr: 'Redessine le contour des lèvres en douceur et prolonge la tenue des gloss et rouges à lèvres.',
    description_ar: 'يحدد الشفاه بدقة ونعومة ويضاعف ثبات أحمر الشفاه والملمع.',
    description_en: 'Richly pigmented creamy lip liner that shapes lips cleanly and prevents feathering.',
    ingredients: 'Cera Alba, Hydrogenated Vegetable Oil, Simmondsia Chinensis Seed Oil, Iron Oxides',
    skin_type: 'Toutes carnations',
    volume_label: '1.4 g',
    price_dzd: 950,
    compare_at_dzd: 1200,
    stock: 70,
    image_url: '/images/makeup-collection.jpg',
    gallery_json: null,
    shades_json: ['Nude Caramel', 'Bois de Rose', 'Brun Cacao', 'Rouge Grenat'],
    is_featured: false,
    is_bestseller: false,
    is_active: true,
    rating_avg: 4.83,
    review_count: 19,
    created_at: new Date('2026-02-08T10:00:00Z'),
  },
  {
    id: 31,
    category_id: 43,
    slug: 'parfum-homme-cedre-ambre',
    sku: 'YB-PF-003',
    brand: 'Maison Tipaza',
    audience: 'man',
    name_fr: "Eau de Parfum Homme Cèdre de l'Atlas & Ambre",
    name_ar: 'عطر رجالي أرز الأطلس والعنبر الفاخر',
    name_en: 'Atlas Cedar & Amber Men Eau de Parfum',
    subtitle_fr: 'Boisé épicé intense — bergamote, poivre noir & bois de cèdre',
    subtitle_ar: 'عطر خشبي حار رجالي فاخر بثبات عالي',
    subtitle_en: 'Intense woody-spicy sillage with bergamot & cedar',
    description_fr: "Une composition masculine affirmée mêlant agrumes vifs, épices chaudes et cèdre majestueux de l'Atlas algérien.",
    description_ar: 'تركيبة رجولية جذابة تجمع بين الحمضيات المنعشة والتوابل الدافئة وخشب أرز الأطلس.',
    description_en: 'Bold masculine EDP blending crisp Calabrian bergamot, black pepper, and Atlas cedarwood.',
    ingredients: 'Alcohol Denat., Parfum, Aqua, Limonene, Coumarin, Citronellol',
    skin_type: 'Parfum Homme',
    volume_label: '100 ml',
    price_dzd: 5400,
    compare_at_dzd: 6200,
    stock: 30,
    image_url: '/images/universe-man.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: true,
    is_bestseller: true,
    is_active: true,
    rating_avg: 4.94,
    review_count: 29,
    created_at: new Date('2026-02-09T10:00:00Z'),
  },
  {
    id: 32,
    category_id: 41,
    slug: 'stick-deodorant-fraicheur-homme',
    sku: 'YB-PF-004',
    brand: 'Nivea',
    audience: 'man',
    name_fr: 'Stick Déodorant Black & White Invisible Homme',
    name_ar: 'ستيك مزيل عرق للرجال حماية 48 ساعة',
    name_en: 'Black & White Invisible Men Deodorant Stick',
    subtitle_fr: 'Protection 48h anti-traces blanches et jaunes sur les vêtements',
    subtitle_ar: 'حماية 48 ساعة بدون بقع على الملابس الداكنة أو البيضاء',
    subtitle_en: '48h anti-mark protection for dark and white shirts',
    description_fr: 'Formule fraîche masculine à séchage rapide qui protège efficacement tout en respectant la peau.',
    description_ar: 'تركيبة منعشة سريعة الجفاف تحمي من التعرق طوال اليوم مع الحفاظ على نظافة الملابس.',
    description_en: 'Fast-drying men deodorant stick protecting against odor and stains for 48 hours.',
    ingredients: 'Propylene Glycol, Aqua, Stearic Acid, Parfum, Aluminum Zirconium Tetrachlorohydrex',
    skin_type: 'Tous types de peaux',
    volume_label: '50 ml',
    price_dzd: 1150,
    compare_at_dzd: null,
    stock: 64,
    image_url: '/images/universe-man.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: false,
    is_bestseller: true,
    is_active: true,
    rating_avg: 4.86,
    review_count: 33,
    created_at: new Date('2026-02-10T10:00:00Z'),
  },
  {
    id: 33,
    category_id: 42,
    slug: 'creme-deodorant-fraicheur-48h',
    sku: 'YB-PF-005',
    brand: 'Garnier',
    audience: 'woman',
    name_fr: 'Crème Déodorant Douceur Minérale 48h',
    name_ar: 'كريم مزيل للعرق بلمسة لطيفة وحماية 48 ساعة',
    name_en: 'Mineral Softness 48h Deodorant Cream',
    subtitle_fr: 'Texture crème apaisante sans alcool — idéale après épilation',
    subtitle_ar: 'قوام كريمي خالٍ من الكحول مثالي بعد إزالة الشعر',
    subtitle_en: 'Alcohol-free soothing deodorant cream gentle after waxing',
    description_fr: 'Soin déodorant en tube crème enrichi en perlite minérale et extrait de coton pour une peau sèche et apaisée.',
    description_ar: 'كريم مزيل للعرق غني بالمعادن وخلاصة القطن ليحافظ على جفاف ونعومة الإبطين طوال اليوم.',
    description_en: 'Alcohol-free mineral deodorant cream with soothing cotton extract for dry comfort.',
    ingredients: 'Aqua, Aluminum Chlorohydrate, Cetearyl Alcohol, Perlite, Gossypium Herbaceum Extract',
    skin_type: 'Peaux sensibles / post-épilation',
    volume_label: '50 ml',
    price_dzd: 1250,
    compare_at_dzd: 1500,
    stock: 45,
    image_url: '/images/perfume-elixir.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: false,
    is_bestseller: false,
    is_active: true,
    rating_avg: 4.82,
    review_count: 15,
    created_at: new Date('2026-02-11T10:00:00Z'),
  },
  {
    id: 34,
    category_id: 45,
    slug: 'deodorant-intime-camomille',
    sku: 'YB-PF-006',
    brand: 'Yasmine Beauté',
    audience: 'woman',
    name_fr: 'Déodorant Intime Douceur Camomille & Musc Blanc',
    name_ar: 'معطر ومزيل عرق حميمي لطيف بالبابونج والمسك الأبيض',
    name_en: 'Chamomile & White Musk Intimate Deodorant',
    subtitle_fr: 'Brume délicate testée gynécologiquement au pH neutre',
    subtitle_ar: 'رذاذ لطيف بدرجة حموضة متوازنة ورائحة منعشة نقية',
    subtitle_en: 'Gynecologically tested pH-balanced intimate freshness mist',
    description_fr: 'Formulé sans alcool ni parabènes avec extrait de camomille apaisante et parfum discret de musc blanc.',
    description_ar: 'تركيبة خالية من الكحول والبارابين بخلاصة البابونج المهدئ والمسك الأبيض الناعم.',
    description_en: 'Alcohol-free pH-balanced mist infused with chamomile and subtle white musk for daily freshness.',
    ingredients: 'Aqua, Chamomilla Recutita Flower Extract, Lactic Acid, Glycerin, Parfum',
    skin_type: 'Zone intime externe',
    volume_label: '75 ml',
    price_dzd: 1600,
    compare_at_dzd: null,
    stock: 39,
    image_url: '/images/perfume-elixir.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: false,
    is_bestseller: false,
    is_active: true,
    rating_avg: 4.88,
    review_count: 18,
    created_at: new Date('2026-02-12T10:00:00Z'),
  },
  {
    id: 35,
    category_id: 46,
    slug: 'rasoir-fusion-5-lames',
    sku: 'YB-ER-001',
    brand: 'Gillette',
    audience: 'man',
    name_fr: 'Rasoir Fusion5 Précision + 2 Recharges',
    name_ar: 'ماكينة حلاقة فيوجن 5 شفرات دقيقة للرجال',
    name_en: 'Fusion5 Precision Razor + 2 Blades',
    subtitle_fr: '5 lames anti-friction + lame de précision barbe et pattes',
    subtitle_ar: '5 شفرات دقيقة لحلاقة ناعمة بدون تهيج',
    subtitle_en: '5 anti-friction blades + precision trimmer edge',
    description_fr: "Bande lubrifiante élargie à l'aloe vera pour une glisse fluide et un rasage de près confortable.",
    description_ar: 'تحتوي على شريط ترطيب بالألوفيرا لحلاقة ناعمة ومريحة ودقيقة للغاية.',
    description_en: 'Five precision blades with lubricating aloe strip for a smooth, irritation-free shave.',
    ingredients: 'Acier inoxydable, bande lubrifiante Aloe & Vitamine E',
    skin_type: 'Barbe & peaux sensibles',
    volume_label: '1 manche + 2 lames',
    price_dzd: 3200,
    compare_at_dzd: 3700,
    stock: 40,
    image_url: '/images/epilation-shaving.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: true,
    is_bestseller: true,
    is_active: true,
    rating_avg: 4.91,
    review_count: 31,
    created_at: new Date('2026-02-13T10:00:00Z'),
  },
  {
    id: 36,
    category_id: 47,
    slug: 'gel-rasage-apaisant-aloe',
    sku: 'YB-ER-002',
    brand: 'Gillette',
    audience: 'man',
    name_fr: 'Gel & Mousse à Raser Peaux Sensibles Aloe',
    name_ar: 'جل ورغوة الحلاقة للبشرة الحساسة بالألوفيرا',
    name_en: 'Sensitive Aloe Shaving Gel & Foam',
    subtitle_fr: 'Mousse riche protectrice anti-coupures et anti-feu du rasoir',
    subtitle_ar: 'رغوة غنية تحمي البشرة من التهيج والجروح أثناء الحلاقة',
    subtitle_en: 'Rich protective lather preventing razor burn',
    description_fr: 'Transforme instantanément en mousse dense qui assouplit le poil et facilite le passage de la lame.',
    description_ar: 'يتحول إلى رغوة كثيفة تنعم الشعر وتمنح انزلاقاً سلساً للشفرة دون حساسية.',
    description_en: 'Soothing shaving gel that builds into a protective micro-foam with aloe vera.',
    ingredients: 'Aqua, Palmitic Acid, Triethanolamine, Aloe Barbadensis Leaf Juice, Glycerin',
    skin_type: 'Peaux sensibles',
    volume_label: '200 ml',
    price_dzd: 1350,
    compare_at_dzd: null,
    stock: 55,
    image_url: '/images/epilation-shaving.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: false,
    is_bestseller: true,
    is_active: true,
    rating_avg: 4.85,
    review_count: 22,
    created_at: new Date('2026-02-14T10:00:00Z'),
  },
  {
    id: 37,
    category_id: 48,
    slug: 'creme-depilatoire-soie-aloe',
    sku: 'YB-ER-003',
    brand: 'Veet',
    audience: 'woman',
    name_fr: 'Crème Dépilatoire Peaux Sensibles Aloe & Soie',
    name_ar: 'كريم إزالة الشعر للبشرة الحساسة بالألوفيرا',
    name_en: 'Sensitive Silk & Aloe Depilatory Cream',
    subtitle_fr: 'Résultats nets en 5 minutes avec spatule douce incluse',
    subtitle_ar: 'إزالة فعالة ولطيفة للشعر خلال 5 دقائق مع ترطيب يدوم',
    subtitle_en: 'Smooth hair removal in 5 minutes with soothing aloe',
    description_fr: "Dissout le poil près de la racine tout en hydratant l'épiderme pendant 24h, sans odeur agressive.",
    description_ar: 'يزيل الشعر بنعومة من الجذور ويرطب البشرة لمدة 24 ساعة مع أداة تطبيق مرفقة.',
    description_en: 'Gentle depilatory cream enriched with aloe vera and vitamin E for 24h smooth skin.',
    ingredients: 'Aqua, Urea, Potassium Thioglycolate, Aloe Barbadensis Juice, Tocopheryl Acetate',
    skin_type: 'Jambes, aisselles, maillot',
    volume_label: '200 ml',
    price_dzd: 1750,
    compare_at_dzd: 2100,
    stock: 48,
    image_url: '/images/epilation-shaving.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: false,
    is_bestseller: true,
    is_active: true,
    rating_avg: 4.84,
    review_count: 27,
    created_at: new Date('2026-02-15T10:00:00Z'),
  },
  {
    id: 38,
    category_id: 49,
    slug: 'bandes-cire-depilatoire-amande',
    sku: 'YB-ER-004',
    brand: 'Veet',
    audience: 'woman',
    name_fr: "Cire Dépilatoire Bandes Prêtes Huile d'Amande",
    name_ar: 'شرائح شمع إزالة الشعر بزيت اللوز للبشرة الحساسة',
    name_en: 'Almond Oil Cold Wax Depilatory Strips',
    subtitle_fr: "Douceur longue durée jusqu'à 28 jours + lingettes apaisantes",
    subtitle_ar: 'نعومة تدوم حتى 28 يوماً مع مناديل مرطبة بعد الإزالة',
    subtitle_en: 'Up to 28 days smoothness with post-wax soothing wipes',
    description_fr: 'Capture même les poils courts dès 1.5 mm pour une peau nette et satinée durablement.',
    description_ar: 'شرائح شمع جاهزة تلتقط حتى الشعيرات القصيرة جداً لتمنح بشرة حريرية طويلاً.',
    description_en: 'Easy-grip cold wax strips with sweet almond oil gripping hair as short as 1.5mm.',
    ingredients: 'Triethylene Glycol Rosinate, Prunus Amygdalus Dulcis Oil, Tocopherol',
    skin_type: 'Peaux sensibles',
    volume_label: '20 bandes + 4 lingettes',
    price_dzd: 1900,
    compare_at_dzd: null,
    stock: 42,
    image_url: '/images/epilation-shaving.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: false,
    is_bestseller: false,
    is_active: true,
    rating_avg: 4.8,
    review_count: 18,
    created_at: new Date('2026-02-16T10:00:00Z'),
  },
  {
    id: 39,
    category_id: 50,
    slug: 'tondeuse-barbe-corps-pro',
    sku: 'YB-ER-005',
    brand: 'Philips',
    audience: 'man',
    name_fr: 'Tondeuse Multi-Usages Barbe & Corps Pro',
    name_ar: 'ماكينة حلاقة وتهذيب اللحية والجسم الاحترافية',
    name_en: 'All-in-One Precision Beard & Body Trimmer',
    subtitle_fr: 'Lames auto-affûtées en acier, étanche & autonomie 90 min',
    subtitle_ar: 'شفرات فولاذية ذاتية الشحذ مقاومة للماء وبطارية 90 دقيقة',
    subtitle_en: 'Self-sharpening steel blades, waterproof & 90-min battery',
    description_fr: 'Livrée avec 7 sabots de précision pour tailler la barbe, tracer les contours et entretenir le corps en toute sécurité.',
    description_ar: 'مزودة بـ 7 أمشاط دقيقة لتحديد اللحية وحلاقة الجسم بأمان وبطارية طويلة الأمد.',
    description_en: 'Cordless waterproof trimmer with self-sharpening steel blades and 7 precision length guards.',
    ingredients: 'Acier inoxydable, batterie Li-Ion rechargeable USB',
    skin_type: 'Barbe, cheveux & corps',
    volume_label: '1 coffret complet',
    price_dzd: 7800,
    compare_at_dzd: 8900,
    stock: 19,
    image_url: '/images/epilation-shaving.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: true,
    is_bestseller: true,
    is_active: true,
    rating_avg: 4.93,
    review_count: 24,
    created_at: new Date('2026-02-17T10:00:00Z'),
  },
  {
    id: 40,
    category_id: 51,
    slug: 'epilateur-accessoires-douceur',
    sku: 'YB-ER-006',
    brand: 'Philips',
    audience: 'woman',
    name_fr: 'Épilateur Douceur & Accessoires Satin',
    name_ar: 'جهاز إزالة الشعر الكهربائي مع إكسسوارات العناية',
    name_en: 'SatinSmooth Epilator & Accessories Kit',
    subtitle_fr: '2 vitesses, tête lavable, tête zone sensible & brosse gommage',
    subtitle_ar: 'سرعتان ورأس قابل للغسل مع ملحقات للمناطق الحساسة',
    subtitle_en: '2 speeds, washable head, delicate cap & exfoliation brush',
    description_fr: "Retire les poils à la racine jusqu'à 4 semaines de douceur avec accessoires adaptés au visage et aux zones sensibles.",
    description_ar: 'يزيل الشعر من الجذور لنعومة تدوم حتى 4 أسابيع مع رأس مخصص للمناطق الحساسة.',
    description_en: 'Compact corded/cordless epilator kit with delicate area cap, massage roller, and storage pouch.',
    ingredients: 'Disques céramique hypoallergéniques + 4 accessoires',
    skin_type: 'Jambes & zones sensibles',
    volume_label: '1 kit complet',
    price_dzd: 8500,
    compare_at_dzd: 9600,
    stock: 16,
    image_url: '/images/epilation-shaving.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: false,
    is_bestseller: false,
    is_active: true,
    rating_avg: 4.87,
    review_count: 15,
    created_at: new Date('2026-02-18T10:00:00Z'),
  },
  {
    id: 41,
    category_id: 12,
    slug: 'serum-cheveux-fructis-soie',
    sku: 'YB-SC-001',
    brand: 'Garnier',
    audience: 'woman',
    name_fr: 'Sérum pour Cheveux Anti-Frisottis & Brillance',
    name_ar: 'سيروم للشعر ضد الهيشان واللمعان الفوري',
    name_en: 'Sleek & Shine Anti-Frizz Hair Serum',
    subtitle_fr: "Huile d'argan & kératine végétale — protection chaleur 230°C",
    subtitle_ar: 'بزيت الأرغان والكيراتين — حماية من الحرارة 230 درجة',
    subtitle_en: 'Argan oil & plant keratin — 230°C heat protection',
    description_fr: 'Scelle les pointes fourchues, protège lors du brushing et apporte une brillance miroir sans alourdir.',
    description_ar: 'يعالج الأطراف المتقصفة ويحمي الشعر من حرارة السيشوار ويمنحه لمعاناً فائقاً.',
    description_en: 'Lightweight hair serum smoothing frizz, sealing split ends, and shielding against heat styling.',
    ingredients: 'Cyclopentasiloxane, Argania Spinosa Kernel Oil, Tocopherol, Parfum',
    skin_type: 'Cheveux secs ou bouclés',
    volume_label: '50 ml',
    price_dzd: 1850,
    compare_at_dzd: 2200,
    stock: 44,
    image_url: '/images/hair-oil.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: false,
    is_bestseller: true,
    is_active: true,
    rating_avg: 4.88,
    review_count: 29,
    created_at: new Date('2026-02-19T10:00:00Z'),
  },
  {
    id: 42,
    category_id: 14,
    slug: 'gel-cheveux-fixation-forte-homme',
    sku: 'YB-GC-001',
    brand: "L'Oréal Paris",
    audience: 'man',
    name_fr: 'Gel pour Cheveux Fixation Forte Sans Résidus',
    name_ar: 'جل للشعر للرجال ثبات قوي طوال اليوم دون قشور',
    name_en: 'Studio Line Strong Hold Sculpting Hair Gel',
    subtitle_fr: 'Tenue 24h anti-dessèchement aux minéraux fortifiants',
    subtitle_ar: 'ثبات 24 ساعة بالمعادن المقوية دون تجفيف الشعر',
    subtitle_en: '24h flake-free hold enriched with minerals',
    description_fr: 'Sculpte et discipline toutes les coiffures masculines sans effet carton ni résidus blancs.',
    description_ar: 'يثبت تسريحات الشعر الرجالية بقوة ومرونة دون ترك أي أثر أبيض أو تكتل.',
    description_en: 'Clean sculpting gel delivering long-lasting non-sticky hold without flakes.',
    ingredients: 'Aqua, Glycerin, VP/VA Copolymer, Panthenol, Magnesium Gluconate',
    skin_type: 'Tous types de cheveux',
    volume_label: '150 ml',
    price_dzd: 1100,
    compare_at_dzd: null,
    stock: 58,
    image_url: '/images/universe-man.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: false,
    is_bestseller: false,
    is_active: true,
    rating_avg: 4.79,
    review_count: 16,
    created_at: new Date('2026-02-20T10:00:00Z'),
  },
  {
    id: 43,
    category_id: 15,
    slug: 'coloration-capillaire-nutrisse-eclat',
    sku: 'YB-CC-002',
    brand: 'Garnier',
    audience: 'woman',
    name_fr: 'Coloration Capillaire Crème Nourrissante 5 Huiles',
    name_ar: 'صبغة شعر كريمية مغذية بخمسة زيوت طبيعية',
    name_en: 'Nutrisse Nourishing Cream Hair Color',
    subtitle_fr: 'Couverture 100% des cheveux blancs & soin après-couleur',
    subtitle_ar: 'تغطية 100% للشيب مع بلسم مغذي بعد الصبغة',
    subtitle_en: '100% gray coverage with 5-oil nourishing conditioner',
    description_fr: "Couleur riche et lumineuse jusqu'à 8 semaines grâce au soin enrichi en huiles d'avocat, olive, karité, argan et canneberge.",
    description_ar: 'لون غني ولامع يدوم طويلاً مع تغذية مكثفة تحافظ على صحة ونعومة الشعر.',
    description_en: 'Rich cream hair dye providing 100% gray coverage and silky nourished strands.',
    ingredients: 'Aqua, Cetearyl Alcohol, Persea Gratissima Oil, Argania Spinosa Oil',
    skin_type: 'Tous types de cheveux',
    volume_label: 'Kit complet',
    price_dzd: 1550,
    compare_at_dzd: 1850,
    stock: 40,
    image_url: '/images/hair-oil.jpg',
    gallery_json: null,
    shades_json: ['1 Noir Ébène', '3 Châtain Foncé', '5 Châtain Clair', '6.35 Chocolat Doré', '7 Blond Doré'],
    is_featured: false,
    is_bestseller: false,
    is_active: true,
    rating_avg: 4.86,
    review_count: 21,
    created_at: new Date('2026-02-21T10:00:00Z'),
  },
  {
    id: 44,
    category_id: 16,
    slug: 'lingettes-bebe-eau-pure-mustela',
    sku: 'YB-LG-001',
    brand: 'Mustela',
    audience: 'kids-babys',
    name_fr: "Lingettes Douces Bébé à l'Eau Pure & Avocat Bio",
    name_ar: 'مناديل مبللة لطيفة للأطفال والرضع بالأفوكادو العضوي',
    name_en: 'Baby Gentle Cleansing Wipes with Organic Avocado',
    subtitle_fr: "99% d'ingrédients naturels dès la naissance — visage, mains & siège",
    subtitle_ar: '99% مكونات طبيعية آمنة منذ الولادة للوجه واليدين والحفاض',
    subtitle_en: '99% natural-origin newborn-safe wipes for face & diaper area',
    description_fr: "Fibres ultra-douces biodégradables imbibées de perséose d'avocat pour nettoyer sans rinçage ni irritation.",
    description_ar: 'ألياف فائقة النعومة خالية من الكحول والعطور القوية لتنظيف بشرة الرضيع بلطف وحمايتها.',
    description_en: 'Biodegradable alcohol-free baby wipes enriched with organic avocado perseose to soothe delicate skin.',
    ingredients: 'Aqua, Glycerin, Persea Gratissima Fruit Extract, Aloe Barbadensis Leaf Juice',
    skin_type: 'Bébés & peaux atopiques',
    volume_label: '60 lingettes',
    price_dzd: 1250,
    compare_at_dzd: 1450,
    stock: 75,
    image_url: '/images/universe-kids-babys.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: true,
    is_bestseller: true,
    is_active: true,
    rating_avg: 4.96,
    review_count: 48,
    created_at: new Date('2026-02-22T10:00:00Z'),
  },
  {
    id: 45,
    category_id: 37,
    slug: 'creme-hydratante-bebe-hydra-bebe',
    sku: 'YB-KB-001',
    brand: 'Mustela',
    audience: 'kids-babys',
    name_fr: 'Crème Hydratante Bébé Hydra Visage & Corps',
    name_ar: 'كريم مرطب للرضع والأطفال للوجه والجسم',
    name_en: 'Hydra Bébé Moisturizing Face & Body Lotion',
    subtitle_fr: 'Renforce la barrière cutanée des nourrissons dès la naissance',
    subtitle_ar: 'يرطب ويقوي بشرة الأطفال الحساسة منذ اليوم الأول',
    subtitle_en: 'Strengthens newborn & kids skin barrier daily',
    description_fr: "Lait et crème soyeuse à l'huile de jojoba, vitamine E et perséose d'avocat au parfum tendre emblématique.",
    description_ar: 'تركيبة حريرية بزيت الجوجوبا وفيتامين E والأفوكادو تحمي بشرة الطفل من الجفاف.',
    description_en: 'Gentle daily moisturizing cream formulated for newborns and children with jojoba oil and vitamin E.',
    ingredients: 'Aqua, Helianthus Annuus Seed Oil, Simmondsia Chinensis Oil, Persea Gratissima Extract',
    skin_type: 'Bébés & enfants',
    volume_label: '300 ml',
    price_dzd: 2650,
    compare_at_dzd: 3000,
    stock: 42,
    image_url: '/images/universe-kids-babys.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: true,
    is_bestseller: true,
    is_active: true,
    rating_avg: 4.95,
    review_count: 36,
    created_at: new Date('2026-02-23T10:00:00Z'),
  },
  {
    id: 46,
    category_id: 43,
    slug: 'eau-parfumee-douce-bebe',
    sku: 'YB-KB-002',
    brand: "Johnson's Baby",
    audience: 'kids-babys',
    name_fr: 'Eau Parfumée Tendresse Bébé Sans Alcool',
    name_ar: 'عطر أطفال ناعم خالٍ من الكحول للمولود الجديد',
    name_en: 'Alcohol-Free Baby Softness Cologne',
    subtitle_fr: 'Note coton doux & fleur blanche testée pédiatriquement',
    subtitle_ar: 'رائحة قطنية ناعمة ومختبرة من أطباء الأطفال',
    subtitle_en: 'Pediatrician-tested soft cotton & blossom baby mist',
    description_fr: 'Rafraîchit délicatement les vêtements et les cheveux de bébé après le bain sans irriter la peau sensible.',
    description_ar: 'ينعش ملابس وشعر الطفل بعد الاستحمام برائحة نظيفة هادئة تدوم بلطف.',
    description_en: 'Alcohol-free gentle baby fragrance crafted to refresh clothes and hair after bath time.',
    ingredients: 'Aqua, PEG-40 Hydrogenated Castor Oil, Glycerin, Parfum',
    skin_type: 'Bébés & enfants',
    volume_label: '200 ml',
    price_dzd: 1350,
    compare_at_dzd: null,
    stock: 52,
    image_url: '/images/universe-kids-babys.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: false,
    is_bestseller: true,
    is_active: true,
    rating_avg: 4.9,
    review_count: 28,
    created_at: new Date('2026-02-24T10:00:00Z'),
  },
  {
    id: 47,
    category_id: 38,
    slug: 'creme-solaire-enfant-spf50',
    sku: 'YB-KB-003',
    brand: 'Bioderma',
    audience: 'kids-babys',
    name_fr: 'Crème Solaire Enfants Photoderm Pediatrics SPF 50+',
    name_ar: 'واقي شمس للأطفال SPF 50+ مقاوم للماء والرمل',
    name_en: 'Pediatrics Invisible Sun Spray Kids SPF 50+',
    subtitle_fr: "Très haute protection peau fragile des enfants — résiste à l'eau",
    subtitle_ar: 'حماية فائقة لبشرة الأطفال الحساسة ضد الشمس والماء',
    subtitle_en: 'Very high water-resistant UV protection for children',
    description_fr: 'Spray fluide invisible sans parfum formulé pour la peau délicate des enfants dès 12 mois.',
    description_ar: 'رذاذ واقي شمس خالٍ من العطور ومقاوم للماء مصمم خصيصاً لبشرة الأطفال الحساسة.',
    description_en: "Fragrance-free water-resistant invisible SPF 50+ sunscreen tailored for children's sensitive skin.",
    ingredients: 'Aqua, Dicaprylyl Carbonate, Methylene Bis-Benzotriazolyl Tetramethylbutylphenol, Tocopherol',
    skin_type: 'Enfants dès 12 mois',
    volume_label: '200 ml',
    price_dzd: 3550,
    compare_at_dzd: 3950,
    stock: 33,
    image_url: '/images/universe-kids-babys.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: false,
    is_bestseller: true,
    is_active: true,
    rating_avg: 4.94,
    review_count: 24,
    created_at: new Date('2026-02-25T10:00:00Z'),
  },
  {
    id: 48,
    category_id: 11,
    slug: 'huile-douce-bebe-camomille',
    sku: 'YB-KB-004',
    brand: "Johnson's Baby",
    audience: 'kids-babys',
    name_fr: 'Huile Douce Cheveux & Massage Bébé Camomille',
    name_ar: 'زيت أطفال ناعم للشعر والتدليك بالبابونج',
    name_en: 'Baby Chamomile Hair & Massage Oil',
    subtitle_fr: "Nourrit les boucles de bébé et retient 10x plus d'hydratation",
    subtitle_ar: 'يغذي شعر الطفل ويرطب البشرة بلطف بعد الحمام',
    subtitle_en: 'Nourishes baby curls & locks in 10x moisture',
    description_fr: 'Huile hypoallergénique ultra-pure à la camomille idéale pour coiffer les cheveux fins et masser après le bain.',
    description_ar: 'زيت لطيف خالٍ من البارابين والأصباغ مثالي لتدليك الطفل وتنعيم خصلات شعره.',
    description_en: 'Hypoallergenic soothing chamomile oil for baby hair care and gentle post-bath massage.',
    ingredients: 'Paraffinum Liquidum, Isopropyl Palmitate, Chamomilla Recutita Oil, Tocopheryl Acetate',
    skin_type: 'Bébés & enfants',
    volume_label: '200 ml',
    price_dzd: 1150,
    compare_at_dzd: null,
    stock: 60,
    image_url: '/images/universe-kids-babys.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: false,
    is_bestseller: false,
    is_active: true,
    rating_avg: 4.88,
    review_count: 31,
    created_at: new Date('2026-02-26T10:00:00Z'),
  },
  {
    id: 49,
    category_id: 17,
    slug: 'creme-hydratante-mains-karite',
    sku: 'YB-MN-001',
    brand: 'Nivea',
    audience: 'unisex',
    name_fr: 'Crème Hydratante Mains Réparatrice Karité & Amande',
    name_ar: 'كريم ترطيب اليدين المرمم بزبدة الشيا واللوز',
    name_en: 'Intensive Care Shea & Almond Hand Cream',
    subtitle_fr: 'Répare les mains sèches dès la première application sans film gras',
    subtitle_ar: 'يرطب ويحمي اليدين الجافتين فوراً دون ملمس دهني',
    subtitle_en: 'Fast-absorbing hand cream nourishing dry skin for 24h',
    description_fr: "Formule riche en beurre de karité naturel et huile d'amande douce qui protège du froid et des lavages fréquents.",
    description_ar: 'تركيبة غنية بزبدة الشيا وزيت اللوز تحمي اليدين من الجفاف والتشقق طوال اليوم.',
    description_en: 'Rich yet fast-absorbing hand cream formulated with shea butter and sweet almond oil.',
    ingredients: 'Aqua, Glycerin, Butyrospermum Parkii Butter, Prunus Amygdalus Dulcis Oil, Panthenol',
    skin_type: 'Mains sèches à sensibles',
    volume_label: '100 ml',
    price_dzd: 950,
    compare_at_dzd: 1150,
    stock: 70,
    image_url: '/images/hammam-ritual.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: false,
    is_bestseller: true,
    is_active: true,
    rating_avg: 4.87,
    review_count: 34,
    created_at: new Date('2026-02-27T10:00:00Z'),
  },
  {
    id: 50,
    category_id: 18,
    slug: 'creme-hydratante-pieds-uree',
    sku: 'YB-PD-001',
    brand: 'CeraVe',
    audience: 'unisex',
    name_fr: 'Crème Hydratante Pieds Lissante Céramides & Urée',
    name_ar: 'كريم ترطيب وتنعيم القدمين بالسيراميد واليوريا',
    name_en: 'SA Renewing Ceramide & Urea Foot Cream',
    subtitle_fr: 'Adoucit les talons fendillés et lisse les zones rugueuses',
    subtitle_ar: 'ينعم الكعبين المتشققين ويرطب القدمين بعمق',
    subtitle_en: 'Softens rough heels & deeply hydrates dry feet',
    description_fr: "Association d'acide salicylique doux, lactate d'ammonium et 3 céramides pour retrouver des pieds lisses et souples.",
    description_ar: 'تركيبة غنية بالسيراميد وحمض اللاكتيك لتجديد وترطيب جلد القدمين الجاف والمتشقق.',
    description_en: 'Exfoliating and moisturizing foot cream with ceramides and salicylic acid for smooth heels.',
    ingredients: 'Aqua, Glycerin, Urea, Salicylic Acid, Ceramide NP, Niacinamide',
    skin_type: 'Pieds secs ou fendillés',
    volume_label: '88 ml',
    price_dzd: 2250,
    compare_at_dzd: 2600,
    stock: 40,
    image_url: '/images/hammam-ritual.jpg',
    gallery_json: null,
    shades_json: null,
    is_featured: false,
    is_bestseller: false,
    is_active: true,
    rating_avg: 4.91,
    review_count: 22,
    created_at: new Date('2026-02-28T10:00:00Z'),
  },
];

const INITIAL_PROMO_CODES = [
  { id: 1, code: 'BIENVENUE10', discount_type: 'percent', discount_value: 10, min_order_dzd: 2000, max_uses: 500, used_count: 0, expires_at: null, is_active: true },
  { id: 2, code: 'ALGERIE15', discount_type: 'percent', discount_value: 15, min_order_dzd: 5000, max_uses: 300, used_count: 0, expires_at: null, is_active: true },
  { id: 3, code: 'LIVRAISON', discount_type: 'free_shipping', discount_value: 0, min_order_dzd: 4000, max_uses: 200, used_count: 0, expires_at: null, is_active: true },
];

function createState() {
  const clientHash = bcrypt.hashSync('Client123!', 10);

  return {
    wilayas: INITIAL_WILAYAS.map((w) => ({ ...w })),
    categories: INITIAL_CATEGORIES.map((c) => ({ ...c })),
    products: INITIAL_PRODUCTS.map((p) => ({
      ...p,
      purchase_price_dzd: p.purchase_price_dzd ?? Math.round((p.price_dzd * 0.6) / 50) * 50,
    })),
    promo_codes: INITIAL_PROMO_CODES.map((pc) => ({ ...pc })),
    users: [
      {
        id: 1,
        full_name: 'Amina Benali',
        email: 'amina@example.dz',
        phone: '0661987654',
        password_hash: clientHash,
        role: 'customer',
        is_primary_admin: false,
        created_by: null,
        wilaya_code: '16',
        commune: 'Bab Ezzouar',
        address: 'Cité 05 Juillet, Bt B',
        reset_code_hash: null,
        reset_code_expires_at: null,
        reset_code_attempts: 0,
        created_at: new Date('2026-01-02T10:00:00Z'),
      },
    ],
    reviews: [
      {
        id: 1,
        product_id: 1,
        user_id: null,
        author_name: 'Meriem B. (Alger)',
        rating: 5,
        comment:
          'Incroyable qualité ! Ma peau est beaucoup plus lumineuse dès la première semaine et la livraison à Hydra a pris 24h.',
        is_verified: true,
        created_at: new Date('2026-02-01T12:00:00Z'),
      },
      {
        id: 2,
        product_id: 4,
        user_id: null,
        author_name: 'Yasmine K. (Oran)',
        rating: 5,
        comment: 'La teinte Terracotta Hoggar est sublime, tient toute la journée même après le café !',
        is_verified: true,
        created_at: new Date('2026-02-02T12:00:00Z'),
      },
      {
        id: 3,
        product_id: 7,
        user_id: null,
        author_name: 'Sarah M. (Constantine)',
        rating: 5,
        comment: 'Parfum très chic, pas entêtant mais laisse un sillage magnifique toute la journée.',
        is_verified: true,
        created_at: new Date('2026-02-03T12:00:00Z'),
      },
    ],
    orders: [],
    order_items: [],
    nextIds: {
      products: 51,
      users: 2,
      reviews: 4,
      orders: 1,
      order_items: 1,
    },
  };
}

export function createMockPool() {
  const state = createState();

  function attachCategory(p) {
    const cat = state.categories.find((c) => c.id === p.category_id);
    const parentCat = cat?.parent_id
      ? state.categories.find((c) => c.id === cat.parent_id)
      : null;
    return {
      ...p,
      audience: p.audience || 'woman',
      category_slug: cat?.slug || null,
      category_name_fr: cat?.name_fr || null,
      category_name_ar: cat?.name_ar || null,
      category_name_en: cat?.name_en || null,
      parent_category_slug: parentCat?.slug || null,
      parent_category_name_fr: parentCat?.name_fr || null,
      parent_category_name_ar: parentCat?.name_ar || null,
      parent_category_name_en: parentCat?.name_en || null,
    };
  }

  async function runQuery(rawSql, params = []) {
    const sql = rawSql.replace(/\s+/g, ' ').trim();

    if (sql === 'BEGIN' || sql === 'COMMIT' || sql === 'ROLLBACK') {
      return { rows: [], rowCount: 0 };
    }

    if (sql.includes('SELECT 1 AS ok')) {
      return { rows: [{ ok: 1 }], rowCount: 1 };
    }

    // Wilayas
    if (sql.startsWith('SELECT code, name_fr, name_ar, name_en') && sql.includes('FROM wilayas')) {
      const onlyActive = sql.includes('WHERE is_active = TRUE');
      const rows = state.wilayas
        .filter((w) => (!onlyActive ? true : w.is_active === true))
        .sort((a, b) => a.code.localeCompare(b.code));
      return { rows, rowCount: rows.length };
    }

    if (sql.startsWith('SELECT * FROM wilayas WHERE code = $1')) {
      const w = state.wilayas.find((x) => x.code === String(params[0]) && x.is_active === true);
      return { rows: w ? [w] : [], rowCount: w ? 1 : 0 };
    }

    if (sql.startsWith('UPDATE wilayas SET')) {
      const [homeFee, stopdeskFee, estimatedDays, isActive, code] = params;
      const w = state.wilayas.find((x) => x.code === String(code));
      if (w) {
        if (homeFee !== null && homeFee !== undefined) w.home_fee_dzd = homeFee;
        if (stopdeskFee !== null && stopdeskFee !== undefined) w.stopdesk_fee_dzd = stopdeskFee;
        if (estimatedDays !== null && estimatedDays !== undefined) w.estimated_days = estimatedDays;
        if (isActive !== null && isActive !== undefined) w.is_active = Boolean(isActive);
        return { rows: [], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    }

    // Categories
    if (sql.includes('FROM categories c') && (sql.includes('COUNT(p.id)') || sql.includes('AS product_count'))) {
      const audienceParam = sql.includes('p.audience = $1') ? params[0] || null : null;
      const matchesAudience = (p) => {
        if (!audienceParam) return true;
        if (audienceParam === 'woman' || audienceParam === 'man') {
          return p.audience === audienceParam || p.audience === 'unisex';
        }
        return p.audience === audienceParam;
      };

      const rows = [...state.categories]
        .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)
        .map((c) => {
          const parent = c.parent_id
            ? state.categories.find((x) => x.id === c.parent_id)
            : null;
          const childIds = new Set(
            state.categories.filter((x) => x.parent_id === c.id).map((x) => x.id)
          );
          return {
            ...c,
            parent_slug: parent?.slug || null,
            parent_name_fr: parent?.name_fr || null,
            parent_name_ar: parent?.name_ar || null,
            parent_name_en: parent?.name_en || null,
            product_count: state.products.filter(
              (p) =>
                p.is_active &&
                matchesAudience(p) &&
                (p.category_id === c.id || childIds.has(p.category_id))
            ).length,
          };
        });
      return { rows, rowCount: rows.length };
    }

    // Brands aggregation
    if (sql.includes('SELECT p.brand AS name') && sql.includes('FROM products p')) {
      let idx = 0;
      let items = state.products
        .filter((p) => p.is_active && p.brand && String(p.brand).trim() !== '')
        .map(attachCategory);

      if (sql.includes('(p.audience = $')) {
        const aud = params[idx++];
        items = items.filter((p) => p.audience === aud || p.audience === 'unisex');
      } else if (sql.includes('p.audience = $')) {
        const aud = params[idx++];
        items = items.filter((p) => p.audience === aud);
      }

      if (sql.includes('c.slug = $')) {
        const catSlug = params[idx++];
        items = items.filter(
          (p) => p.category_slug === catSlug || p.parent_category_slug === catSlug
        );
      }

      const counts = new Map();
      for (const item of items) {
        counts.set(item.brand, (counts.get(item.brand) || 0) + 1);
      }
      const rows = [...counts.entries()]
        .map(([name, product_count]) => ({ name, product_count }))
        .sort((a, b) => b.product_count - a.product_count || a.name.localeCompare(b.name));
      return { rows, rowCount: rows.length };
    }

    // Admin products list
    if (sql.includes('FROM products p JOIN categories c ON c.id = p.category_id ORDER BY p.id DESC')) {
      const rows = [...state.products].sort((a, b) => b.id - a.id).map(attachCategory);
      return { rows, rowCount: rows.length };
    }

    // Public single product by slug
    if (sql.includes('FROM products p JOIN categories c') && sql.includes('WHERE p.slug = $1')) {
      const p = state.products.find((x) => x.slug === params[0] && x.is_active);
      return { rows: p ? [attachCategory(p)] : [], rowCount: p ? 1 : 0 };
    }

    // Public catalog query
    if (sql.includes('FROM products p JOIN categories c')) {
      let idx = 0;
      let items = state.products.filter((p) => p.is_active).map(attachCategory);

      if (sql.includes('(p.audience = $')) {
        const aud = params[idx++];
        items = items.filter((p) => p.audience === aud || p.audience === 'unisex');
      } else if (sql.includes('p.audience = $')) {
        const aud = params[idx++];
        items = items.filter((p) => p.audience === aud);
      }
      if (sql.includes('c.slug = $')) {
        const catSlug = params[idx++];
        items = items.filter(
          (p) => p.category_slug === catSlug || p.parent_category_slug === catSlug
        );
      }
      if (sql.includes('LOWER(p.brand) = LOWER($')) {
        const brandVal = String(params[idx++] || '').trim().toLowerCase();
        items = items.filter((p) => String(p.brand || '').trim().toLowerCase() === brandVal);
      }
      if (sql.includes('p.is_featured = TRUE')) {
        items = items.filter((p) => p.is_featured);
      }
      if (sql.includes('p.is_bestseller = TRUE')) {
        items = items.filter((p) => p.is_bestseller);
      }
      if (sql.includes('p.price_dzd >= $')) {
        const minP = params[idx++];
        items = items.filter((p) => p.price_dzd >= minP);
      }
      if (sql.includes('p.price_dzd <= $')) {
        const maxP = params[idx++];
        items = items.filter((p) => p.price_dzd <= maxP);
      }
      if (sql.includes('p.name_fr ILIKE $')) {
        const rawTerm = String(params[idx++]).replace(/^%|%$/g, '').toLowerCase();
        items = items.filter((p) =>
          [p.name_fr, p.name_ar, p.name_en, p.brand, p.ingredients]
            .filter(Boolean)
            .some((field) => field.toLowerCase().includes(rawTerm))
        );
      }

      if (sql.includes('ORDER BY p.price_dzd ASC')) {
        items.sort((a, b) => a.price_dzd - b.price_dzd);
      } else if (sql.includes('ORDER BY p.price_dzd DESC')) {
        items.sort((a, b) => b.price_dzd - a.price_dzd);
      } else if (sql.includes('ORDER BY p.rating_avg DESC')) {
        items.sort((a, b) => b.rating_avg - a.rating_avg || b.review_count - a.review_count);
      } else if (sql.includes('ORDER BY p.created_at DESC')) {
        items.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      } else {
        items.sort(
          (a, b) =>
            Number(b.is_featured) - Number(a.is_featured) ||
            Number(b.is_bestseller) - Number(a.is_bestseller) ||
            a.id - b.id
        );
      }

      return { rows: items, rowCount: items.length };
    }

    // Reviews
    if (sql.startsWith('SELECT id, author_name, rating, comment, is_verified, created_at FROM reviews')) {
      const pid = Number(params[0]);
      const rows = state.reviews
        .filter((r) => r.product_id === pid)
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      return { rows, rowCount: rows.length };
    }

    if (sql.startsWith('SELECT id FROM products WHERE slug = $1 AND is_active = TRUE')) {
      const p = state.products.find((x) => x.slug === params[0] && x.is_active);
      return { rows: p ? [{ id: p.id }] : [], rowCount: p ? 1 : 0 };
    }

    if (sql.startsWith('INSERT INTO reviews')) {
      const [product_id, user_id, author_name, rating, comment] = params;
      const rev = {
        id: state.nextIds.reviews++,
        product_id,
        user_id,
        author_name,
        rating,
        comment,
        is_verified: true,
        created_at: new Date(),
      };
      state.reviews.push(rev);
      return { rows: [{ id: rev.id }], rowCount: 1 };
    }

    if (sql.includes('AVG(rating)') && sql.includes('FROM reviews WHERE product_id = $1')) {
      const revs = state.reviews.filter((r) => r.product_id === Number(params[0]));
      const cnt = revs.length;
      const avg_rating = cnt > 0 ? Number((revs.reduce((s, r) => s + r.rating, 0) / cnt).toFixed(2)) : 5;
      return { rows: [{ avg_rating, cnt }], rowCount: 1 };
    }

    if (sql.startsWith('UPDATE products SET rating_avg = $1, review_count = $2 WHERE id = $3')) {
      const [avg, cnt, id] = params;
      const p = state.products.find((x) => x.id === Number(id));
      if (p) {
        p.rating_avg = avg;
        p.review_count = cnt;
        return { rows: [], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    }

    // Product stock lock & updates
    if (sql.includes('FROM products WHERE id = $1')) {
      const p = state.products.find((x) => x.id === Number(params[0]));
      return { rows: p ? [p] : [], rowCount: p ? 1 : 0 };
    }

    if (sql.startsWith('UPDATE products SET stock = stock - $1 WHERE id = $2')) {
      const p = state.products.find((x) => x.id === Number(params[1]));
      if (p) p.stock -= Number(params[0]);
      return { rows: [], rowCount: p ? 1 : 0 };
    }

    if (sql.startsWith('UPDATE products SET stock = stock + $1 WHERE id = $2')) {
      const p = state.products.find((x) => x.id === Number(params[1]));
      if (p) p.stock += Number(params[0]);
      return { rows: [], rowCount: p ? 1 : 0 };
    }

    if (sql.startsWith('INSERT INTO products')) {
      const [
        category_id,
        slug,
        sku,
        brand,
        audience,
        name_fr,
        name_ar,
        name_en,
        subtitle_fr,
        subtitle_ar,
        subtitle_en,
        description_fr,
        description_ar,
        description_en,
        ingredients,
        skin_type,
        volume_label,
        price_dzd,
        purchase_price_dzd,
        compare_at_dzd,
        stock,
        image_url,
        shades_json,
        is_featured,
        is_bestseller,
      ] = params;
      const newProd = {
        id: state.nextIds.products++,
        category_id,
        slug,
        sku,
        brand,
        audience: audience || 'woman',
        name_fr,
        name_ar,
        name_en,
        subtitle_fr,
        subtitle_ar: subtitle_ar || subtitle_fr,
        subtitle_en: subtitle_en || subtitle_fr,
        description_fr,
        description_ar,
        description_en,
        ingredients,
        skin_type,
        volume_label,
        price_dzd,
        purchase_price_dzd: Number(purchase_price_dzd || 0),
        compare_at_dzd,
        stock,
        image_url,
        gallery_json: null,
        shades_json: shades_json ? JSON.parse(shades_json) : null,
        is_featured: Boolean(is_featured),
        is_bestseller: Boolean(is_bestseller),
        is_active: true,
        rating_avg: 5.0,
        review_count: 0,
        created_at: new Date(),
      };
      state.products.push(newProd);
      return { rows: [{ id: newProd.id }], rowCount: 1 };
    }

    if (sql.startsWith('UPDATE products SET category_id = COALESCE')) {
      const id = Number(params[params.length - 1]);
      const p = state.products.find((x) => x.id === id);
      if (!p) return { rows: [], rowCount: 0 };
      const [
        categoryId,
        sku,
        brand,
        nameFr,
        nameAr,
        nameEn,
        subtitleFr,
        descriptionFr,
        descriptionAr,
        descriptionEn,
        ingredients,
        skinType,
        volumeLabel,
        priceDzd,
        hasCompareAt,
        compareAtVal,
        stock,
        imageUrl,
        isActive,
        isFeatured,
        isBestseller,
        purchasePriceDzd,
        audience,
        subtitleAr,
        subtitleEn,
      ] = params;

      if (categoryId !== null) p.category_id = categoryId;
      if (sku !== null) p.sku = sku;
      if (brand !== null) p.brand = brand;
      if (nameFr !== null) p.name_fr = nameFr;
      if (nameAr !== null) p.name_ar = nameAr;
      if (nameEn !== null) p.name_en = nameEn;
      if (subtitleFr !== null) p.subtitle_fr = subtitleFr;
      if (subtitleAr !== null && subtitleAr !== undefined) p.subtitle_ar = subtitleAr;
      if (subtitleEn !== null && subtitleEn !== undefined) p.subtitle_en = subtitleEn;
      if (audience !== null && audience !== undefined) p.audience = audience;
      if (descriptionFr !== null) p.description_fr = descriptionFr;
      if (descriptionAr !== null) p.description_ar = descriptionAr;
      if (descriptionEn !== null) p.description_en = descriptionEn;
      if (ingredients !== null) p.ingredients = ingredients;
      if (skinType !== null) p.skin_type = skinType;
      if (volumeLabel !== null) p.volume_label = volumeLabel;
      if (priceDzd !== null) p.price_dzd = priceDzd;
      if (hasCompareAt) p.compare_at_dzd = compareAtVal;
      if (stock !== null) p.stock = stock;
      if (imageUrl !== null) p.image_url = imageUrl;
      if (isActive !== null) p.is_active = Boolean(isActive);
      if (isFeatured !== null) p.is_featured = Boolean(isFeatured);
      if (isBestseller !== null) p.is_bestseller = Boolean(isBestseller);
      if (purchasePriceDzd !== null && purchasePriceDzd !== undefined) {
        p.purchase_price_dzd = purchasePriceDzd;
      }
      return { rows: [], rowCount: 1 };
    }

    if (sql.startsWith('DELETE FROM products WHERE id = $1')) {
      const id = Number(params[0]);
      const idx = state.products.findIndex((x) => x.id === id);
      if (idx === -1) return { rows: [], rowCount: 0 };
      state.products.splice(idx, 1);
      return { rows: [], rowCount: 1 };
    }

    // Promo codes
    if (sql.startsWith('SELECT * FROM promo_codes WHERE code = $1')) {
      const code = String(params[0]).toUpperCase();
      const promo = state.promo_codes.find(
        (pc) =>
          pc.code === code &&
          pc.is_active === true &&
          (pc.expires_at === null || new Date(pc.expires_at) > new Date()) &&
          (pc.max_uses === null || pc.used_count < pc.max_uses)
      );
      return { rows: promo ? [promo] : [], rowCount: promo ? 1 : 0 };
    }

    if (sql.startsWith('UPDATE promo_codes SET used_count = used_count + 1 WHERE id = $1')) {
      const promo = state.promo_codes.find((pc) => pc.id === Number(params[0]));
      if (promo) promo.used_count += 1;
      return { rows: [], rowCount: promo ? 1 : 0 };
    }

    // Orders
    if (sql.startsWith('INSERT INTO orders')) {
      const [
        order_number,
        user_id,
        customer_name,
        customer_phone,
        customer_email,
        wilaya_code,
        commune,
        address,
        delivery_type,
        payment_method,
        payment_reference,
        subtotal_dzd,
        shipping_fee_dzd,
        discount_dzd,
        total_dzd,
        promo_code,
        notes,
      ] = params;
      const order = {
        id: state.nextIds.orders++,
        order_number,
        user_id,
        customer_name,
        customer_phone,
        customer_email,
        wilaya_code,
        commune,
        address,
        delivery_type,
        payment_method,
        payment_reference,
        subtotal_dzd,
        shipping_fee_dzd,
        discount_dzd,
        total_dzd,
        promo_code,
        status: 'pending',
        notes,
        created_at: new Date(),
        updated_at: new Date(),
      };
      state.orders.push(order);
      return { rows: [{ id: order.id }], rowCount: 1 };
    }

    if (sql.startsWith('INSERT INTO order_items')) {
      const [
        order_id,
        product_id,
        product_name,
        shade,
        unit_price_dzd,
        unit_purchase_price_dzd,
        quantity,
        line_total_dzd,
      ] = params;
      const item = {
        id: state.nextIds.order_items++,
        order_id,
        product_id,
        product_name,
        shade,
        unit_price_dzd,
        unit_purchase_price_dzd: Number(unit_purchase_price_dzd || 0),
        quantity,
        line_total_dzd,
      };
      state.order_items.push(item);
      return { rows: [{ id: item.id }], rowCount: 1 };
    }

    if (sql.includes('FROM orders o JOIN wilayas w ON w.code = o.wilaya_code WHERE o.order_number = $1')) {
      const [orderNum, phone] = params;
      const o = state.orders.find(
        (x) => x.order_number === orderNum && x.customer_phone === phone
      );
      if (!o) return { rows: [], rowCount: 0 };
      const w = state.wilayas.find((x) => x.code === o.wilaya_code);
      return {
        rows: [{ ...o, wilaya_name_fr: w?.name_fr, wilaya_name_ar: w?.name_ar, estimated_days: w?.estimated_days }],
        rowCount: 1,
      };
    }

    if (sql.startsWith('SELECT * FROM order_items WHERE order_id = $1')) {
      const rows = state.order_items.filter((it) => it.order_id === Number(params[0]));
      return { rows, rowCount: rows.length };
    }

    if (sql.includes('FROM orders o JOIN wilayas w ON w.code = o.wilaya_code WHERE o.user_id = $1')) {
      const uid = Number(params[0]);
      const rows = state.orders
        .filter((o) => o.user_id === uid)
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .map((o) => {
          const w = state.wilayas.find((x) => x.code === o.wilaya_code);
          return { ...o, wilaya_name_fr: w?.name_fr, wilaya_name_ar: w?.name_ar };
        });
      return { rows, rowCount: rows.length };
    }

    // Admin Dashboard
    if (sql.includes('AS total_orders') && sql.includes('FROM orders')) {
      const total_orders = state.orders.length;
      const total_revenue_dzd = state.orders
        .filter((o) => o.status !== 'cancelled')
        .reduce((s, o) => s + Number(o.total_dzd), 0);
      const pending_orders = state.orders.filter((o) => o.status === 'pending').length;
      const delivered_orders = state.orders.filter((o) => o.status === 'delivered').length;
      return { rows: [{ total_orders, total_revenue_dzd, pending_orders, delivered_orders }], rowCount: 1 };
    }

    if (sql.includes('AS realized_profit_dzd') && sql.includes('FROM order_items oi')) {
      const validOrderIds = new Set(
        state.orders.filter((o) => o.status !== 'cancelled').map((o) => o.id)
      );
      let sold_retail_dzd = 0;
      let sold_purchase_dzd = 0;
      let realized_profit_dzd = 0;
      for (const it of state.order_items) {
        if (!validOrderIds.has(it.order_id)) continue;
        const qty = Number(it.quantity || 0);
        const unitSell = Number(it.unit_price_dzd || 0);
        const unitCost = Number(it.unit_purchase_price_dzd || 0);
        sold_retail_dzd += unitSell * qty;
        sold_purchase_dzd += unitCost * qty;
        realized_profit_dzd += (unitSell - unitCost) * qty;
      }
      return {
        rows: [{ sold_retail_dzd, sold_purchase_dzd, realized_profit_dzd }],
        rowCount: 1,
      };
    }

    if (sql.includes('AS inventory_profit_dzd') && sql.includes('FROM products')) {
      const activeProds = state.products.filter((p) => p.is_active);
      let inventory_retail_dzd = 0;
      let inventory_purchase_dzd = 0;
      let inventory_profit_dzd = 0;
      let unitMarginSum = 0;
      for (const p of activeProds) {
        const sell = Number(p.price_dzd || 0);
        const cost = Number(p.purchase_price_dzd || 0);
        const stock = Number(p.stock || 0);
        inventory_retail_dzd += sell * stock;
        inventory_purchase_dzd += cost * stock;
        inventory_profit_dzd += (sell - cost) * stock;
        unitMarginSum += sell - cost;
      }
      const avg_unit_margin_dzd =
        activeProds.length > 0 ? Math.round(unitMarginSum / activeProds.length) : 0;
      return {
        rows: [
          {
            inventory_retail_dzd,
            inventory_purchase_dzd,
            inventory_profit_dzd,
            avg_unit_margin_dzd,
          },
        ],
        rowCount: 1,
      };
    }

    if (sql.includes('FROM products WHERE is_active = TRUE AND stock <= 15')) {
      const rows = state.products
        .filter((p) => p.is_active && p.stock <= 15)
        .sort((a, b) => a.stock - b.stock)
        .slice(0, 10)
        .map(({ id, sku, name_fr, stock, price_dzd }) => ({ id, sku, name_fr, stock, price_dzd }));
      return { rows, rowCount: rows.length };
    }

    if (sql.includes('AS orders_count') && sql.includes('FROM orders o JOIN wilayas w')) {
      const map = new Map();
      for (const o of state.orders.filter((x) => x.status !== 'cancelled')) {
        const w = state.wilayas.find((x) => x.code === o.wilaya_code);
        const curr = map.get(o.wilaya_code) || {
          code: o.wilaya_code,
          name_fr: w?.name_fr || o.wilaya_code,
          orders_count: 0,
          revenue_dzd: 0,
        };
        curr.orders_count += 1;
        curr.revenue_dzd += Number(o.total_dzd);
        map.set(o.wilaya_code, curr);
      }
      const rows = [...map.values()].sort((a, b) => b.orders_count - a.orders_count).slice(0, 5);
      return { rows, rowCount: rows.length };
    }

    if (sql.includes('AS units_sold') && sql.includes('FROM products p')) {
      const validOrders = new Set(
        state.orders.filter((o) => o.status !== 'cancelled').map((o) => o.id)
      );
      const statsByProduct = new Map();
      for (const it of state.order_items) {
        if (!validOrders.has(it.order_id) || it.product_id == null) continue;
        const pid = Number(it.product_id);
        let entry = statsByProduct.get(pid);
        if (!entry) {
          entry = { units_sold: 0, orderIds: new Set(), revenue_dzd: 0, profit_dzd: 0 };
          statsByProduct.set(pid, entry);
        }
        const qty = Number(it.quantity || 0);
        const unitSell = Number(it.unit_price_dzd || 0);
        const unitCost = Number(it.unit_purchase_price_dzd || 0);
        const lineTotal =
          it.line_total_dzd !== undefined && it.line_total_dzd !== null
            ? Number(it.line_total_dzd)
            : unitSell * qty;
        entry.units_sold += qty;
        entry.orderIds.add(it.order_id);
        entry.revenue_dzd += lineTotal;
        entry.profit_dzd += (unitSell - unitCost) * qty;
      }

      const rows = state.products
        .map((p) => {
          const cat = state.categories.find((c) => c.id === p.category_id);
          const stat = statsByProduct.get(p.id);
          return {
            id: p.id,
            sku: p.sku,
            name_fr: p.name_fr,
            name_ar: p.name_ar,
            name_en: p.name_en,
            brand: p.brand,
            audience: p.audience || 'woman',
            image_url: p.image_url,
            price_dzd: Number(p.price_dzd || 0),
            purchase_price_dzd: Number(p.purchase_price_dzd || 0),
            stock: Number(p.stock || 0),
            is_active: p.is_active !== false && p.is_active !== 0,
            category_name_fr: cat?.name_fr || '',
            category_name_ar: cat?.name_ar || '',
            category_name_en: cat?.name_en || '',
            units_sold: stat ? stat.units_sold : 0,
            orders_count: stat ? stat.orderIds.size : 0,
            revenue_dzd: stat ? stat.revenue_dzd : 0,
            profit_dzd: stat ? stat.profit_dzd : 0,
          };
        })
        .sort((a, b) => {
          if (b.units_sold !== a.units_sold) return b.units_sold - a.units_sold;
          if (b.revenue_dzd !== a.revenue_dzd) return b.revenue_dzd - a.revenue_dzd;
          if (b.orders_count !== a.orders_count) return b.orders_count - a.orders_count;
          return a.id - b.id;
        });
      return { rows, rowCount: rows.length };
    }

    // Admin Orders
    if (sql.includes('SELECT o.*, w.name_fr AS wilaya_name_fr FROM orders o')) {
      let rows = [...state.orders];
      if (sql.includes('WHERE o.status = $1')) {
        rows = rows.filter((o) => o.status === params[0]);
      }
      rows.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      rows = rows.slice(0, 100).map((o) => {
        const w = state.wilayas.find((x) => x.code === o.wilaya_code);
        return { ...o, wilaya_name_fr: w?.name_fr || '' };
      });
      return { rows, rowCount: rows.length };
    }

    if (sql.startsWith('SELECT * FROM order_items WHERE order_id = ANY($1')) {
      const idSet = new Set((params[0] || []).map(Number));
      const rows = state.order_items.filter((it) => idSet.has(it.order_id));
      return { rows, rowCount: rows.length };
    }

    if (sql.startsWith('SELECT id, status FROM orders WHERE id = $1')) {
      const o = state.orders.find((x) => x.id === Number(params[0]));
      return { rows: o ? [{ id: o.id, status: o.status }] : [], rowCount: o ? 1 : 0 };
    }

    if (sql.startsWith('SELECT product_id, quantity FROM order_items WHERE order_id = $1')) {
      const rows = state.order_items
        .filter((it) => it.order_id === Number(params[0]) && it.product_id !== null)
        .map(({ product_id, quantity }) => ({ product_id, quantity }));
      return { rows, rowCount: rows.length };
    }

    if (sql.startsWith('UPDATE orders SET status = $1 WHERE id = $2')) {
      const o = state.orders.find((x) => x.id === Number(params[1]));
      if (o) {
        o.status = params[0];
        o.updated_at = new Date();
        return { rows: [], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    }

    // Users / Auth & Admin Management
    if (sql.includes('COUNT(*)::int AS admin_count FROM users WHERE role = \'admin\'')) {
      const admin_count = state.users.filter((u) => u.role === 'admin').length;
      return { rows: [{ admin_count }], rowCount: 1 };
    }

    if (sql.startsWith('SELECT id FROM users WHERE role = \'admin\' LIMIT 1')) {
      const admin = state.users.find((u) => u.role === 'admin');
      return { rows: admin ? [{ id: admin.id }] : [], rowCount: admin ? 1 : 0 };
    }

    if (sql.includes("SELECT id, full_name, email FROM users WHERE role = 'admin'")) {
      const rows = state.users
        .filter((u) => u.role === 'admin' && u.email && String(u.email).trim() !== '')
        .map((u) => ({ id: u.id, full_name: u.full_name, email: u.email }));
      return { rows, rowCount: rows.length };
    }

    if (sql.includes('FROM users u LEFT JOIN users creator ON creator.id = u.created_by WHERE u.role = \'admin\'')) {
      const rows = state.users
        .filter((u) => u.role === 'admin')
        .sort((a, b) => {
          const primaryDiff = Number(Boolean(b.is_primary_admin)) - Number(Boolean(a.is_primary_admin));
          if (primaryDiff !== 0) return primaryDiff;
          return new Date(a.created_at) - new Date(b.created_at);
        })
        .map((u) => {
          const creator = u.created_by ? state.users.find((c) => c.id === u.created_by) : null;
          return {
            id: u.id,
            full_name: u.full_name,
            email: u.email,
            phone: u.phone,
            role: u.role,
            is_primary_admin: Boolean(u.is_primary_admin),
            wilaya_code: u.wilaya_code,
            commune: u.commune || null,
            address: u.address || null,
            created_by: u.created_by || null,
            created_by_name: creator ? creator.full_name : null,
            created_at: u.created_at,
          };
        });
      return { rows, rowCount: rows.length };
    }

    if (sql.startsWith('SELECT id FROM users WHERE LOWER(email) = $1 AND id != $2')) {
      const targetEmail = String(params[0] || '').toLowerCase();
      const excludedId = Number(params[1]);
      const u = state.users.find(
        (x) => String(x.email || '').toLowerCase() === targetEmail && x.id !== excludedId
      );
      return { rows: u ? [{ id: u.id }] : [], rowCount: u ? 1 : 0 };
    }

    if (sql.startsWith('SELECT id FROM users WHERE email = $1')) {
      const u = state.users.find((x) => x.email === params[0]);
      return { rows: u ? [{ id: u.id }] : [], rowCount: u ? 1 : 0 };
    }

    if (sql.startsWith('INSERT INTO users (full_name, email, phone, password_hash, role, is_primary_admin, created_by')) {
      const [
        full_name,
        email,
        phone,
        password_hash,
        role,
        is_primary_admin,
        created_by,
        wilaya_code,
        commune,
        address,
      ] = params;
      const user = {
        id: state.nextIds.users++,
        full_name,
        email,
        phone,
        password_hash,
        role: role || 'customer',
        is_primary_admin: Boolean(is_primary_admin),
        created_by: created_by ?? null,
        wilaya_code: wilaya_code ?? null,
        commune: commune ?? null,
        address: address ?? null,
        reset_code_hash: null,
        reset_code_expires_at: null,
        reset_code_attempts: 0,
        created_at: new Date(),
      };
      state.users.push(user);
      const { password_hash: _ignored, ...safe } = user;
      return { rows: [safe], rowCount: 1 };
    }

    if (sql.startsWith('INSERT INTO users')) {
      const [full_name, email, phone, password_hash, wilaya_code, commune, address] = params;
      const user = {
        id: state.nextIds.users++,
        full_name,
        email,
        phone,
        password_hash,
        role: 'customer',
        is_primary_admin: false,
        created_by: null,
        wilaya_code,
        commune,
        address,
        created_at: new Date(),
      };
      state.users.push(user);
      return { rows: [{ id: user.id }], rowCount: 1 };
    }

    if (sql.startsWith('UPDATE users SET role = \'admin\', is_primary_admin = FALSE, created_by = $1 WHERE id = $2')) {
      const u = state.users.find((x) => x.id === Number(params[1]));
      if (!u) return { rows: [], rowCount: 0 };
      u.role = 'admin';
      u.is_primary_admin = false;
      u.created_by = Number(params[0]);
      const { password_hash: _ignored, ...safe } = u;
      return { rows: [safe], rowCount: 1 };
    }

    if (sql.startsWith('UPDATE users SET role = \'customer\', is_primary_admin = FALSE, created_by = NULL WHERE id = $1')) {
      const u = state.users.find((x) => x.id === Number(params[0]) && x.role === 'admin' && !x.is_primary_admin);
      if (!u) return { rows: [], rowCount: 0 };
      u.role = 'customer';
      u.is_primary_admin = false;
      u.created_by = null;
      return { rows: [], rowCount: 1 };
    }

    if (sql.startsWith('DELETE FROM users WHERE id = $1 AND role = \'admin\' AND is_primary_admin = FALSE')) {
      const idx = state.users.findIndex(
        (x) => x.id === Number(params[0]) && x.role === 'admin' && !x.is_primary_admin
      );
      if (idx === -1) return { rows: [], rowCount: 0 };
      state.users.splice(idx, 1);
      return { rows: [], rowCount: 1 };
    }

    if (sql.includes("WHERE email = $1 AND role = 'admin' AND is_primary_admin = TRUE")) {
      const u = state.users.find(
        (x) => x.email === params[0] && x.role === 'admin' && Boolean(x.is_primary_admin)
      );
      return { rows: u ? [{ ...u }] : [], rowCount: u ? 1 : 0 };
    }

    if (sql.includes('FROM users WHERE email = $1')) {
      const u = state.users.find((x) => x.email === params[0]);
      return { rows: u ? [{ ...u }] : [], rowCount: u ? 1 : 0 };
    }

    if (sql.startsWith('UPDATE users SET reset_code_hash = $1, reset_code_expires_at = $2, reset_code_attempts = 0 WHERE id = $3')) {
      const u = state.users.find((x) => x.id === Number(params[2]));
      if (!u) return { rows: [], rowCount: 0 };
      u.reset_code_hash = params[0];
      u.reset_code_expires_at = params[1];
      u.reset_code_attempts = 0;
      return { rows: [], rowCount: 1 };
    }

    if (sql.startsWith('UPDATE users SET reset_code_hash = NULL, reset_code_expires_at = NULL, reset_code_attempts = 0 WHERE id = $1')) {
      const u = state.users.find((x) => x.id === Number(params[0]));
      if (!u) return { rows: [], rowCount: 0 };
      u.reset_code_hash = null;
      u.reset_code_expires_at = null;
      u.reset_code_attempts = 0;
      return { rows: [], rowCount: 1 };
    }

    if (sql.startsWith('UPDATE users SET reset_code_hash = NULL, reset_code_expires_at = NULL WHERE id = $1')) {
      const u = state.users.find((x) => x.id === Number(params[0]));
      if (!u) return { rows: [], rowCount: 0 };
      u.reset_code_hash = null;
      u.reset_code_expires_at = null;
      return { rows: [], rowCount: 1 };
    }

    if (sql.startsWith('UPDATE users SET reset_code_attempts = $1, reset_code_hash = NULL, reset_code_expires_at = NULL WHERE id = $2')) {
      const u = state.users.find((x) => x.id === Number(params[1]));
      if (!u) return { rows: [], rowCount: 0 };
      u.reset_code_attempts = Number(params[0]);
      u.reset_code_hash = null;
      u.reset_code_expires_at = null;
      return { rows: [], rowCount: 1 };
    }

    if (sql.startsWith('UPDATE users SET reset_code_attempts = $1 WHERE id = $2')) {
      const u = state.users.find((x) => x.id === Number(params[1]));
      if (!u) return { rows: [], rowCount: 0 };
      u.reset_code_attempts = Number(params[0]);
      return { rows: [], rowCount: 1 };
    }

    if (sql.startsWith('UPDATE users SET password_hash = $1, reset_code_hash = NULL, reset_code_expires_at = NULL, reset_code_attempts = 0 WHERE id = $2')) {
      const u = state.users.find((x) => x.id === Number(params[1]));
      if (!u) return { rows: [], rowCount: 0 };
      u.password_hash = params[0];
      u.reset_code_hash = null;
      u.reset_code_expires_at = null;
      u.reset_code_attempts = 0;
      return { rows: [], rowCount: 1 };
    }

    if (sql.startsWith('SELECT id, password_hash, role, is_primary_admin FROM users WHERE id = $1')) {
      const u = state.users.find((x) => x.id === Number(params[0]));
      return {
        rows: u
          ? [
              {
                id: u.id,
                password_hash: u.password_hash,
                role: u.role,
                is_primary_admin: Boolean(u.is_primary_admin),
              },
            ]
          : [],
        rowCount: u ? 1 : 0,
      };
    }

    if (sql.startsWith('UPDATE users SET password_hash = $1 WHERE id = $2')) {
      const u = state.users.find((x) => x.id === Number(params[1]));
      if (!u) return { rows: [], rowCount: 0 };
      u.password_hash = params[0];
      return { rows: [], rowCount: 1 };
    }

    if (sql.startsWith('UPDATE users SET full_name = $1, email = $2, phone = $3, wilaya_code = $4, commune = $5, address = $6 WHERE id = $7')) {
      const u = state.users.find((x) => x.id === Number(params[6]));
      if (!u) return { rows: [], rowCount: 0 };
      u.full_name = params[0];
      u.email = params[1];
      u.phone = params[2];
      u.wilaya_code = params[3];
      u.commune = params[4];
      u.address = params[5];
      const { password_hash: _ignored, ...safe } = u;
      return { rows: [safe], rowCount: 1 };
    }

    if (sql.includes('FROM users WHERE id = $1')) {
      const u = state.users.find((x) => x.id === Number(params[0]));
      if (!u) return { rows: [], rowCount: 0 };
      const { password_hash: _ignored, ...safe } = u;
      return { rows: [safe], rowCount: 1 };
    }

    console.warn('[MockDB] Unhandled PostgreSQL query:', sql);
    return { rows: [], rowCount: 0 };
  }

  return {
    isMock: true,
    query: runQuery,
    async connect() {
      return {
        query: runQuery,
        release() {},
      };
    },
  };
}

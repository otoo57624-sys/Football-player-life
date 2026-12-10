import { enforceThaiBilateralSpacing } from './i18n';

export type AppearanceItemLabel = {
  en: string;
  th: string;
};

export type SkinPalette = {
  en: string;
  th: string;
  base: string;
  mid: string;
  deep: string;
  high: string;
};

export type HairPalette = {
  en: string;
  th: string;
  base: string;
  high: string;
  shadow: string;
};

export type EyeColorItem = {
  en: string;
  th: string;
  hex: string;
};

// First 8 preserve legacy skinTone indices 0..7 identically, + 4 new undertones
export const SKIN_PALETTES_CATALOG: SkinPalette[] = [
  { en: 'Porcelain Fair', th: 'ผิวขาวอมชมพู', base: '#ffdfc4', mid: '#eaab8e', deep: '#ba7263', high: '#fff6e8' },
  { en: 'Warm Ivory', th: 'ผิวขาวเหลืองนวล', base: '#f9cba1', mid: '#de956e', deep: '#a85e4b', high: '#ffead2' },
  { en: 'Sunlit Olive', th: 'ผิวสีน้ำผึ้งอ่อน', base: '#e8ad78', mid: '#c67a4d', deep: '#914b34', high: '#ffd5a8' },
  { en: 'Golden Tan', th: 'ผิวสีแทนทอง', base: '#cf8b58', mid: '#a75f39', deep: '#753927', high: '#ebb07f' },
  { en: 'Bronze Amber', th: 'ผิวสีแทนเข้ม', base: '#b0693b', mid: '#874426', deep: '#5c2619', high: '#ce8b5a' },
  { en: 'Chestnut Brown', th: 'ผิวสีน้ำตาลอบอุ่น', base: '#8e4f2a', mid: '#6a321a', deep: '#451b11', high: '#ae6d43' },
  { en: 'Roasted Umber', th: 'ผิวสีเข้มโกโก้', base: '#6b371d', mid: '#4d2211', deep: '#301109', high: '#894e32' },
  { en: 'Deep Espresso', th: 'ผิวสีเข้มเอสเพรสโซ', base: '#4c2514', mid: '#34160b', deep: '#1e0a05', high: '#683924' },
  { en: 'Cool Alabaster', th: 'ผิวขาวเย็นสว่าง', base: '#fae4d7', mid: '#dfb09d', deep: '#ad7167', high: '#fff9f5' },
  { en: 'Mediterranean Honey', th: 'ผิวเมดิเตอร์เรเนียน', base: '#dfb186', mid: '#bc8156', deep: '#884e32', high: '#f6d1ad' },
  { en: 'Mahogany Glow', th: 'ผิวมะฮอกกานี', base: '#794022', mid: '#592914', deep: '#381408', high: '#9b5c3b' },
  { en: 'Midnight Ebony', th: 'ผิวสีนิลเงางาม', base: '#3d1d10', mid: '#291108', deep: '#160703', high: '#58301e' },
];

// First 32 preserve legacy hairColor indices 0..31 identically, + 10 pro athlete colors
export const HAIR_PALETTES_CATALOG: HairPalette[] = [
  { en: 'Jet Black', th: 'ดำสนิท', base: '#181c26', high: '#363f54', shadow: '#0b0e14' },
  { en: 'Soft Black', th: 'ดำธรรมชาติ', base: '#282220', high: '#4a3e3a', shadow: '#14100f' },
  { en: 'Espresso Brown', th: 'น้ำตาลเอสเพรสโซ', base: '#3d281c', high: '#634432', shadow: '#23150d' },
  { en: 'Chestnut', th: 'น้ำตาลเกาลัด', base: '#573621', high: '#805336', shadow: '#361f10' },
  { en: 'Warm Walnut', th: 'น้ำตาลวอลนัต', base: '#754929', high: '#9e6840', shadow: '#4d2c15' },
  { en: 'Caramel', th: 'น้ำตาลคาราเมล', base: '#966134', high: '#bf844e', shadow: '#633c1b' },
  { en: 'Honey Brown', th: 'น้ำตาลน้ำผึ้ง', base: '#b88346', high: '#d9a768', shadow: '#805525' },
  { en: 'Golden Blonde', th: 'บลอนด์ทอง', base: '#cfa455', high: '#ebd083', shadow: '#966f2b' },
  { en: 'Sunlit Blonde', th: 'บลอนด์สว่าง', base: '#e3c474', high: '#fae7a5', shadow: '#ab8c3c' },
  { en: 'Platinum Blonde', th: 'บลอนด์แพลทินัม', base: '#ebd9a4', high: '#fdf4d4', shadow: '#b59d65' },
  { en: 'Auburn', th: 'น้ำตาลแดงออเบิร์น', base: '#8c2d19', high: '#b8482e', shadow: '#59180b' },
  { en: 'Copper Ginger', th: 'ส้มทองแดง', base: '#b53f21', high: '#db6342', shadow: '#78220d' },
  { en: 'Fiery Orange', th: 'ส้มเพลิง', base: '#d95b26', high: '#f28450', shadow: '#94340e' },
  { en: 'Crimson Red', th: 'แดงเข้มคริมสัน', base: '#991b1b', high: '#c93838', shadow: '#5c0c0c' },
  { en: 'Scarlet Dye', th: 'แดงสการ์เล็ต', base: '#dc2626', high: '#f86161', shadow: '#8c1111' },
  { en: 'Rose Magenta', th: 'ชมพูมาเจนตา', base: '#be185d', high: '#e8488c', shadow: '#7a0a38' },
  { en: 'Neon Pink', th: 'ชมพูนีออน', base: '#ec4899', high: '#f985bf', shadow: '#a31d61' },
  { en: 'Royal Violet', th: 'ม่วงรอยัล', base: '#6d28d9', high: '#955cf2', shadow: '#42128c' },
  { en: 'Indigo Blue', th: 'น้ำเงินอินดิโก', base: '#4338ca', high: '#6e64eb', shadow: '#271e80' },
  { en: 'Cobalt Blue', th: 'น้ำเงินโคบอลต์', base: '#1d4ed8', high: '#4f7ef5', shadow: '#0e2d8a' },
  { en: 'Cerulean Sky', th: 'ฟ้าซีรูเลียน', base: '#0284c7', high: '#3db3ed', shadow: '#03527d' },
  { en: 'Electric Cyan', th: 'ฟ้าไซแอนนีออน', base: '#06b6d4', high: '#4fe0f7', shadow: '#07778c' },
  { en: 'Deep Teal', th: 'เขียวน้ำทะเล', base: '#0d9488', high: '#3bc4b7', shadow: '#085952' },
  { en: 'Emerald Green', th: 'เขียวมรกต', base: '#15803d', high: '#3aad64', shadow: '#0b4d23' },
  { en: 'Acid Lime', th: 'เขียวมะนาว', base: '#65a30d', high: '#92cf38', shadow: '#3d6605' },
  { en: 'Trophy Gold', th: 'ทองแชมเปียน', base: '#ca8a04', high: '#edc034', shadow: '#855702' },
  { en: 'Steel Ash', th: 'เทาหม่นสตีล', base: '#64748b', high: '#94a3b8', shadow: '#3e4a5c' },
  { en: 'Silver Grey', th: 'เทาเงินซิลเวอร์', base: '#94a3b8', high: '#cbd5e1', shadow: '#5e6b7d' },
  { en: 'Frost Silver', th: 'เงินหิมะ', base: '#cbd5e1', high: '#eef4fa', shadow: '#8e9bad' },
  { en: 'Snow White', th: 'ขาวบริสุทธิ์', base: '#e2e8f0', high: '#ffffff', shadow: '#a2b0c2' },
  { en: 'Midnight Plum', th: 'ม่วงพลัมเข้ม', base: '#4c1d95', high: '#7c48cf', shadow: '#2c0d5e' },
  { en: 'Mahogany', th: 'น้ำตาลมะฮอกกานี', base: '#78350f', high: '#a85220', shadow: '#471c05' },
  { en: 'Bleached Cream', th: 'ครีมฟอกขาว', base: '#f3e6be', high: '#fffbe6', shadow: '#b8a577' },
  { en: 'Ash Lavender', th: 'ลาเวนเดอร์หม่น', base: '#a78bfa', high: '#d4c4fc', shadow: '#6b4ec7' },
  { en: 'Coral Peach', th: 'ส้มพีชคอรัล', base: '#fb7185', high: '#fda4af', shadow: '#be123c' },
  { en: 'Mint Ice', th: 'เขียวมินต์เย็น', base: '#34d399', high: '#a7f3d0', shadow: '#059669' },
  { en: 'Champagne Rose', th: 'ชมพูแชมเปญ', base: '#f472b6', high: '#fbcfe8', shadow: '#be185d' },
  { en: 'Solar Amber', th: 'เหลืองอำพัน', base: '#f59e0b', high: '#fde68a', shadow: '#b45309' },
  { en: 'Turquoise Neon', th: 'เทอร์ควอยซ์นีออน', base: '#14b8a6', high: '#99f6e4', shadow: '#0f766e' },
  { en: 'Smoke Charcoal', th: 'เทาถ่านควันบุหรี่', base: '#334155', high: '#64748b', shadow: '#0f172a' },
  { en: 'Burgundy Wine', th: 'ไวน์แดงเบอร์กันดี', base: '#881337', high: '#be185d', shadow: '#4c0519' },
  { en: 'Ice Blue Frost', th: 'ฟ้าไอซ์บลู', base: '#38bdf8', high: '#bae6fd', shadow: '#0369a1' },
];

// First 10 preserve legacy eyeColor indices 0..9 identically, + 4 exotic iris colors
export const EYE_COLORS_CATALOG: EyeColorItem[] = [
  { en: 'Charcoal Obsidian', th: 'ดำชาร์โคล', hex: '#1e293b' },
  { en: 'Dark Espresso', th: 'น้ำตาลเข้ม', hex: '#451a03' },
  { en: 'Amber Hazel', th: 'เฮเซลอำพัน', hex: '#7c2d12' },
  { en: 'Sapphire Blue', th: 'น้ำเงินไพลิน', hex: '#1d4ed8' },
  { en: 'Ice Blue', th: 'ฟ้าไอซ์บลู', hex: '#0284c7' },
  { en: 'Emerald Green', th: 'เขียวมรกต', hex: '#15803d' },
  { en: 'Olive Green', th: 'เขียวมะกอก', hex: '#65a30d' },
  { en: 'Storm Grey', th: 'เทาพายุ', hex: '#6b7280' },
  { en: 'Royal Violet', th: 'ม่วงไวโอเลต', hex: '#7e22ce' },
  { en: 'Golden Honey', th: 'ทองน้ำผึ้ง', hex: '#b45309' },
  { en: 'Electric Cyan', th: 'ฟ้าไซแอน', hex: '#0891b2' },
  { en: 'Crimson Ember', th: 'แดงโกเมน', hex: '#b91c1c' },
  { en: 'Silver Frost', th: 'เงินสว่าง', hex: '#94a3b8' },
  { en: 'Jade Turquoise', th: 'เขียวหยก', hex: '#0d9488' },
];

export const FACE_SHAPES: AppearanceItemLabel[] = [
  { en: 'Balanced Oval', th: 'โครงหน้าสมดุล' },
  { en: 'Sharp Square Jaw', th: 'กรามเหลี่ยมคมเข้ม' },
  { en: 'Diamond Technical', th: 'หน้าเรียวทรงเพชร' },
  { en: 'Broad Powerhouse', th: 'โครงหน้ากว้างแข็งแกร่ง' },
  { en: 'Slim V-Line', th: 'คางเรียว V-Line' },
  { en: 'Chiseled Veteran', th: 'โหนกแก้มชัดทรงพลัง' },
  { en: 'Youthful Round', th: 'หน้ากลมดูอ่อนเยาว์' },
  { en: 'Angular Playmaker', th: 'เหลี่ยมสันคมกริบ' },
];

// First 18 preserve existing hair indices 0..17, + 16 brand new pro styles = 34 styles
export const HAIR_STYLES: AppearanceItemLabel[] = [
  { en: 'Clean Short Crop', th: 'รองทรงสั้นเรียบร้อย' },
  { en: 'Swept Side Part', th: 'แสกข้างปัดเรียบ' },
  { en: 'Spiky Anime Hero', th: 'ตั้งแหลมสไตล์อนิเมะ' },
  { en: 'Flowing Long Waves', th: 'ผมยาวสลวยมีวอลลุ่ม' },
  { en: 'Textured Quiff', th: 'ปอมปาดัวร์เสยเท่' },
  { en: 'Military Buzzcut', th: 'สกินเฮดรองทรงสั้น' },
  { en: 'Middle Curtain Part', th: 'แสกกลางหน้าม้าเปิด' },
  { en: 'High Samurai Ponytail', th: 'มัดหางม้าสูง' },
  { en: 'Twin Braids', th: 'ถักเปียคู่' },
  { en: 'Classic Full Afro', th: 'แอฟโฟรฟูคลาสสิก' },
  { en: 'Voluminous Curls', th: 'ผมหยิกฟูมีมิติ' },
  { en: 'Headband Warrior', th: 'ทรงคาดหัวสายบู๊' },
  { en: 'Retro Pro Mullet', th: 'มัลเล็ตวินเทจ' },
  { en: 'Modern Pompadour', th: 'ปอมปาดัวร์ทันสมัย' },
  { en: 'Topknot Man Bun', th: 'มัดจุกซามูไร' },
  { en: 'Wild Layered Spikes', th: 'ซอยแหลมปล่อยรากไทร' },
  { en: 'Soft Curtain Shoulder', th: 'บ๊อบแสกกลางประบ่า' },
  { en: 'Clean Shaved', th: 'โกนเกลี้ยงเงาวับ' },
  { en: 'High-Top Box Fade', th: 'ไฮท็อปทรงกล่องเฟดข้าง' },
  { en: 'Tight Cornrows', th: 'ถักเปียติดหนังศีรษะ' },
  { en: 'Swept Dreadlocks', th: 'เดรดล็อกปัดข้าง' },
  { en: 'Edgar Textured Fringe', th: 'หน้าม้าตรงตัดขอบ' },
  { en: 'Faux Hawk Crest', th: 'ฟอว์ฮอว์คตั้งกลาง' },
  { en: 'Slicked-Back Pro', th: 'เสยเรียบมาดกัปตัน' },
  { en: 'French Crop Textured', th: 'ครอปสั้นเซอร์ฝรั่งเศส' },
  { en: 'Fluffy Two-Block', th: 'ทูบล็อกฟูนุ่มเกาหลี' },
  { en: 'Half-Up Warrior Bun', th: 'มัดครึ่งหัวปล่อยชาย' },
  { en: 'Shaggy Surf Waves', th: 'ผมหยักศกแนวเซิร์ฟ' },
  { en: 'Burst Fade Mohawk', th: 'โมฮอว์กเฟดโค้ง' },
  { en: 'Twin Dread Buns', th: 'จุกเดรดล็อกคู่' },
  { en: 'Afro Taper Fade', th: 'แอฟโฟรเปิดข้างเฟด' },
  { en: 'Crown Halo Braid', th: 'เปียคาดรอบศีรษะ' },
  { en: 'Indie Wolf Cut', th: 'วูล์ฟคัตไล่ระดับ' },
  { en: 'Lightning Taper Cut', th: 'เฟดข้างกรีดลายสายฟ้า' },
];

export const HAIR_HIGHLIGHTS: AppearanceItemLabel[] = [
  { en: 'Solid Natural Color', th: 'สีเดียวล้วนธรรมชาติ' },
  { en: 'Frosted Tips', th: 'ย้อมปลายสีตัด' },
  { en: 'Twin Side Streaks', th: 'ไฮไลต์ช่อคู่สองข้าง' },
  { en: 'Under-Dip Ombre', th: 'ไล่เฉดปลายผมออมเบร' },
  { en: 'Lightning Temple Stripe', th: 'แถบไฮไลต์ขมับ' },
  { en: 'Crown Split Duo-Tone', th: 'ทูโทนครึ่งซีกสุดจี๊ด' },
];

export const FACIAL_HAIRS: AppearanceItemLabel[] = [
  { en: 'Clean Shaven', th: 'เกลี้ยงเกลาไร้หนวด' },
  { en: 'Light Stubble', th: 'ตอหนวดจาง ๆ' },
  { en: 'Classic Mustache', th: 'หนวดเหนือริมฝีปาก' },
  { en: 'Neat Goatee', th: 'หนวดเคราแพะ' },
  { en: 'Chinstrap Beard', th: 'เคราเรียวแนวคาง' },
  { en: 'Full Heavy Beard', th: 'เคราเต็มกรอบหน้า' },
  { en: 'Sharp Van Dyke', th: 'เคราแหลมแวนไดก์' },
  { en: 'Boxed Pro Beard', th: 'เคราตัดขอบเนี้ยบ' },
  { en: 'Heavy Designer Stubble', th: 'ไรหนวดเข้มสามวัน' },
  { en: 'Handlebar Mustache', th: 'หนวดโค้งคลาสสิก' },
  { en: 'Anchor Chin Beard', th: 'เคราทรงสมอ' },
  { en: 'Wide Sideburns', th: 'จอนหนาดุดัน' },
  { en: 'Soul Patch', th: 'เคราจุดใต้ริมฝีปาก' },
  { en: 'Braided Viking Beard', th: 'เครายาวถักปล้อง' },
];

export const EYEBROW_STYLES: AppearanceItemLabel[] = [
  { en: 'Clean Natural', th: 'คิ้วธรรมชาติโค้งรับตา' },
  { en: 'Thick Straight', th: 'คิ้วตรงหนาเข้ม' },
  { en: 'Fierce Angled', th: 'คิ้วเฉียงดุดัน' },
  { en: 'Slit Notch Left', th: 'คิ้วบากข้างซ้าย' },
  { en: 'Thin Arched', th: 'คิ้วเรียวโก่ง' },
  { en: 'Dual Slit Rebel', th: 'คิ้วบากคู่สายลุย' },
  { en: 'Knitted Focused', th: 'คิ้วขมวดจริงจัง' },
  { en: 'Bold Expressive Wing', th: 'คิ้วหางยกมีพลัง' },
];

export const EYE_SHAPES: AppearanceItemLabel[] = [
  { en: 'Sharp Determined', th: 'ตาคมมุ่งมั่น' },
  { en: 'Winged Intense', th: 'หางตาเฉี่ยวคม' },
  { en: 'Stoic Narrow', th: 'ตาเรียวนิ่งสุขุม' },
  { en: 'Wide Energetic', th: 'ตากลมโตสดใส' },
  { en: 'Half-Lid Cool', th: 'ตาปรือมาดนิ่ง' },
  { en: 'Falcon Piercing', th: 'สายตาเหยี่ยวดุดัน' },
  { en: 'Friendly Curved', th: 'ตายิ้มเป็นมิตร' },
  { en: 'Deep-Set Tactician', th: 'ตาลึกคมกริบ' },
];

export const EXPRESSIONS_CATALOG: AppearanceItemLabel[] = [
  { en: 'Determined Focus', th: 'มุ่งมั่นจริงจัง' },
  { en: 'Confident Smirk', th: 'ยิ้มมุมปากมั่นใจ' },
  { en: 'Cheerful Grin', th: 'ยิ้มกว้างสดใส' },
  { en: 'Fierce Battle Cry', th: 'ดุดันพร้อมลุย' },
  { en: 'Stoic Ice Cold', th: 'หน้านิ่งเยือกเย็น' },
  { en: 'Hungry Grit', th: 'กัดฟันสู้ไม่ถอย' },
  { en: 'Calm Zen', th: 'สงบนิ่งผ่อนคลาย' },
  { en: 'Playful Wink', th: 'ขยิบตาเจ้าเสน่ห์' },
];

export const MARKINGS_CATALOG: AppearanceItemLabel[] = [
  { en: 'None', th: 'ไม่มีตำหนิ' },
  { en: 'Vertical Eye Scar', th: 'แผลเป็นแนวตั้งที่ตา' },
  { en: 'Cheek Slash Scar', th: 'รอยแผลข้างแก้ม' },
  { en: 'Cheek Adhesive Bandage', th: 'พลาสเตอร์ปิดแผลที่แก้ม' },
  { en: 'Eye-Black Sport Tape', th: 'เทปดำกันแสงใต้ตา' },
  { en: 'Dusting of Freckles', th: 'กระธรรมชาติบนแก้ม' },
  { en: 'Nasal Breath Strip', th: 'แถบแปะจมูกช่วยหายใจ' },
  { en: 'War-Paint Double Stripes', th: 'แถบสีคาดแก้ม 2 เส้น' },
  { en: 'Chin Stitches', th: 'รอยเย็บที่คาง' },
  { en: 'Golden Star Sticker', th: 'สติกเกอร์ดาวนำโชค' },
];

export const ACCESSORIES_CATALOG: AppearanceItemLabel[] = [
  { en: 'None', th: 'ไม่สวมเครื่องประดับ' },
  { en: 'Club Fabric Headband', th: 'ผ้าคาดหัวสีสโมสร' },
  { en: 'Captain Gold Armband', th: 'ปลอกแขนกัปตันสีทอง' },
  { en: 'Tactical Visor Glasses', th: 'แว่นกีฬาเลนส์ฟ้า' },
  { en: 'Dual Rim Sport Shades', th: 'แว่นกันแดดสปอร์ต' },
  { en: 'Gold Stud Earring', th: 'ต่างหูหมุดทองคำ' },
  { en: 'Pro Sport Goggles', th: 'แว่นครอบตากันกระแทก' },
  { en: 'Studio Neck Headphones', th: 'หูฟังครอบคอสไตล์สตรีต' },
  { en: 'Retro Thin Sweatband', th: 'ยางคาดผมนักกีฬา' },
  { en: 'Twin Gold Hoop Earrings', th: 'ต่างหูห่วงทองคู่' },
  { en: 'Championship Aviators', th: 'แว่นนักบินขอบทอง' },
  { en: 'Diamond Studs Pair', th: 'ต่างหูเพชรคู่' },
  { en: 'Thermal Neck Snood', th: 'ผ้าคลุมคอวอร์มอัพ' },
  { en: 'Cyber Neon Visor', th: 'แว่นไวเซอร์นีออน' },
];

export const WRIST_GEAR_CATALOG: AppearanceItemLabel[] = [
  { en: 'None', th: 'ไม่พันข้อมือ' },
  { en: 'White Athlete Tape', th: 'เทปพันข้อมือสีขาว' },
  { en: 'Black Pro Wrap', th: 'ผ้าพันข้อมือสีดำโปร' },
  { en: 'Club Sweatband', th: 'ปลอกข้อมือสีสโมสร' },
  { en: 'Neon Lucky Band', th: 'สายรัดข้อมือนีออน' },
  { en: 'Gold Captain Band', th: 'สายรัดสีทองนำโชค' },
  { en: 'GK Finger-Save Straps', th: 'สายรัดถุงมือโกลมืออาชีพ' },
  { en: 'Heritage Tricolor Band', th: 'สายรัดข้อมือไตรรงค์' },
];

export const KIT_STYLES_CATALOG: AppearanceItemLabel[] = [
  { en: 'Classic Trim', th: 'เสื้อแข่งคลาสสิก' },
  { en: 'Vertical Stripes', th: 'ลายทางตั้ง' },
  { en: 'Halved Split', th: 'แบ่งครึ่งซ้าย-ขวา' },
  { en: 'Horizontal Hoops', th: 'ลายขวางคาดหน้าอก' },
  { en: 'Diagonal Sash', th: 'สายสะพายเฉียง' },
  { en: 'Tailored Manager Suit', th: 'สูทผู้จัดการทีม' },
  { en: 'Bold Chest Band', th: 'แถบคาดกลางหน้าอก' },
  { en: 'Contrast Raglan Sleeves', th: 'แขนเสื้อตัดสีทูโทน' },
];

export const OFF_PITCH_OUTFITS_CATALOG: AppearanceItemLabel[] = [
  { en: 'Active Match Kit', th: 'ชุดแข่งสโมสร (Match Kit)' },
  { en: 'Streetwear Oversize Hoodie', th: 'ฮู้ดดี้สตรีตโอเวอร์ไซส์' },
  { en: 'Varsity Bomber Jacket', th: 'แจ็กเก็ตบอมเบอร์วาร์ซิตี' },
  { en: 'Pro Tech Tracksuit', th: 'ชุดวอร์มซ้อมระดับอาชีพ' },
  { en: 'Charcoal Tailored Suit', th: 'สูททางการสีเทาเข้ม' },
  { en: 'Training Compression Bib', th: 'เสื้อกั๊กซ้อมสโมสร' },
  { en: 'Retro 90s Collar Jersey', th: 'เสื้อคอปกเรโทรยุค 90' },
  { en: 'Gala White Tuxedo', th: 'ทักซิโดขาวงานประกาศรางวัล' },
  { en: 'Stadium Windbreaker', th: 'เสื้อกันลมข้างสนาม' },
  { en: 'Urban Puffer Vest', th: 'เสื้อกั๊กกันหนาวสตรีต' },
  { en: 'Minimalist Henley Tee', th: 'เสื้อยืดคอกระดุมมินิมอล' },
  { en: 'Track Zip Cardigan', th: 'คาร์ดิแกนซิปแนวสปอร์ต' },
  { en: 'Leather Moto Jacket', th: 'แจ็กเก็ตหนังร็อกสตาร์' },
  { en: 'Coastal Linen Shirt', th: 'เชิ้ตลินินวันพักผ่อน' },
  { en: 'Academy Rain Anorak', th: 'เสื้อกันฝนอะคาเดมี' },
  { en: 'Press Conference Blazer', th: 'เบลเซอร์แถลงข่าวเปิดตัว' },
  { en: 'Champion Gold Tracksuit', th: 'ชุดวอร์มแชมเปียนขลิบทอง' },
  { en: 'Vintage Polo Knit', th: 'โปโลถักสไตล์วินเทจ' },
];

export const EXPANDED_APPEARANCE_LIMITS = {
  faceShape: FACE_SHAPES.length,
  skinTone: SKIN_PALETTES_CATALOG.length,
  hairStyle: HAIR_STYLES.length,
  hairColor: HAIR_PALETTES_CATALOG.length,
  hairHighlight: HAIR_HIGHLIGHTS.length,
  highlightColor: HAIR_PALETTES_CATALOG.length,
  facialHair: FACIAL_HAIRS.length,
  eyebrowStyle: EYEBROW_STYLES.length,
  eyeShape: EYE_SHAPES.length,
  eyeColor: EYE_COLORS_CATALOG.length,
  expression: EXPRESSIONS_CATALOG.length,
  marking: MARKINGS_CATALOG.length,
  accessory: ACCESSORIES_CATALOG.length,
  wristGear: WRIST_GEAR_CATALOG.length,
  kitStyle: KIT_STYLES_CATALOG.length,
  offPitchOutfit: OFF_PITCH_OUTFITS_CATALOG.length,
} as const;

export function getAppearanceItemLabel(
  list: AppearanceItemLabel[],
  index: number | undefined,
  lang: 'th' | 'en',
): string {
  const safeIdx = (((index ?? 0) % list.length) + list.length) % list.length;
  const item = list[safeIdx]!;
  return lang === 'th' ? enforceThaiBilateralSpacing(item.th) : item.en;
}

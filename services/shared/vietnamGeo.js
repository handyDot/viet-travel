/**
 * Bản đồ 63 tỉnh thành Việt Nam -> các địa danh du lịch phổ biến thuộc tỉnh/thành đó
 * dùng chung cho Catalog Service và Itinerary AI Service.
 */
export const VIETNAM_PROVINCE_ALIASES = {
  'ha noi': ['ha noi', 'ba vi', 'chua huong', 'duong lam', 'son tay'],
  'tp ho chi minh': ['tp ho chi minh', 'ho chi minh', 'sai gon', 'cu chi', 'can gio'],
  'ho chi minh': ['ho chi minh', 'tp ho chi minh', 'sai gon', 'cu chi', 'can gio'],
  'sai gon': ['sai gon', 'ho chi minh', 'tp ho chi minh'],
  'hai phong': ['hai phong', 'cat ba', 'do son', 'lan ha'],
  'da nang': ['da nang', 'ba na', 'cau vang', 'my khe', 'son tra', 'ngu hanh son'],
  'can tho': ['can tho', 'cai rang', 'con son', 'ninh kieu', 'mien tay'],
  'ha giang': ['ha giang', 'dong van', 'meo vac', 'lung cu', 'nho que', 'ma pi leng'],
  'cao bang': ['cao bang', 'ban gioc', 'pac bo', 'nguom ngao'],
  'bac kan': ['bac kan', 'ho ba be', 'ba be'],
  'tuyen quang': ['tuyen quang', 'na hang', 'tan trao'],
  'lao cai': ['lao cai', 'sa pa', 'sapa', 'fansipan', 'bac ha', 'o quy ho'],
  'dien bien': ['dien bien', 'dien bien phu', 'pa khoang'],
  'lai chau': ['lai chau', 'sin ho'],
  'son la': ['son la', 'moc chau', 'ta xua'],
  'yen bai': ['yen bai', 'mu cang chai', 'thac ba'],
  'hoa binh': ['hoa binh', 'mai chau', 'thung nai'],
  'thai nguyen': ['thai nguyen', 'ho nui coc'],
  'lang son': ['lang son', 'mau son'],
  'quang ninh': ['quang ninh', 'ha long', 'vinh ha long', 'tuan chau', 'bai chay', 'yen tu', 'co to', 'van don'],
  'bac giang': ['bac giang', 'tay yen tu'],
  'phu tho': ['phu tho', 'den hung', 'thanh thuy'],
  'vinh phuc': ['vinh phuc', 'tam dao', 'tay thien'],
  'bac ninh': ['bac ninh', 'chua dau', 'den do'],
  'hai duong': ['hai duong', 'con son', 'kiep bac'],
  'hung yen': ['hung yen', 'pho hien'],
  'thai binh': ['thai binh', 'chua keo'],
  'ha nam': ['ha nam', 'tam chuc'],
  'nam dinh': ['nam dinh', 'thinh long', 'den tran'],
  'ninh binh': ['ninh binh', 'trang an', 'tam coc', 'hoa lu', 'bai dinh', 'hang mua', 'cuc phuong'],
  'thanh hoa': ['thanh hoa', 'pu luong', 'sam son', 'lam kinh'],
  'nghe an': ['nghe an', 'vinh', 'cua lo', 'lang sen', 'kim lien'],
  'ha tinh': ['ha tinh', 'thien cam', 'huong tich'],
  'quang binh': ['quang binh', 'phong nha', 'ke bang', 'dong hoi', 'nhat le', 'son doong'],
  'quang tri': ['quang tri', 'con co', 'khe sanh', 'cua tung'],
  'thua thien hue': ['thua thien hue', 'hue', 'lang co', 'bach ma'],
  hue: ['hue', 'thua thien hue', 'lang co', 'bach ma'],
  'quang nam': ['quang nam', 'hoi an', 'pho co hoi an', 'cu lao cham', 'my son', 'tam ky'],
  'quang ngai': ['quang ngai', 'ly son', 'my khe quang ngai'],
  'binh dinh': ['binh dinh', 'quy nhon', 'ky co', 'eo gio', 'phu cat'],
  'phu yen': ['phu yen', 'tuy hoa', 'ghenh da dia', 'bai xep'],
  'khanh hoa': ['khanh hoa', 'nha trang', 'cam ranh', 'hon tre', 'doc let'],
  'ninh thuan': ['ninh thuan', 'phan rang', 'vinh hy', 'hang rai'],
  'binh thuan': ['binh thuan', 'phan thiet', 'mui ne', 'phu quy'],
  'kon tum': ['kon tum', 'mang den', 'bo y'],
  'gia lai': ['gia lai', 'pleiku', 'bien ho'],
  'dak lak': ['dak lak', 'buon ma thuot', 'ho lak', 'tay nguyen'],
  'dak nong': ['dak nong', 'ta dung'],
  'lam dong': ['lam dong', 'da lat', 'dalat', 'ho tuyen lam', 'cau dat', 'langbiang', 'bao loc'],
  'binh phuoc': ['binh phuoc', 'bu gia map'],
  'tay ninh': ['tay ninh', 'nui ba den'],
  'binh duong': ['binh duong', 'dai nam'],
  'dong nai': ['dong nai', 'nam cat tien', 'tri an'],
  'ba ria vung tau': ['ba ria', 'vung tau', 'con dao', 'ho tram', 'long hai'],
  'vung tau': ['vung tau', 'ba ria', 'con dao', 'ho tram'],
  'long an': ['long an', 'tan lap', 'mien tay'],
  'tien giang': ['tien giang', 'my tho', 'cai be', 'mien tay'],
  'ben tre': ['ben tre', 'con phung', 'mien tay'],
  'tra vinh': ['tra vinh', 'ao ba om', 'mien tay'],
  'vinh long': ['vinh long', 'cu lao an binh', 'mien tay'],
  'dong thap': ['dong thap', 'sa dec', 'tram chim', 'mien tay'],
  'an giang': ['an giang', 'chau doc', 'tra su', 'nui cam', 'mien tay'],
  'kien giang': ['kien giang', 'phu quoc', 'hon thom', 'ha tien', 'rach gia', 'nam du'],
  'hau giang': ['hau giang', 'lung ngoc hoang', 'mien tay'],
  'soc trang': ['soc trang', 'chua doi', 'mien tay'],
  'bac lieu': ['bac lieu', 'tac say', 'mien tay'],
  'ca mau': ['ca mau', 'dat mui', 'nam can', 'mien tay'],
};

/**
 * Mở rộng một chuỗi đã chuẩn hóa không dấu bằng các từ khóa địa danh cùng tỉnh/thành.
 */
export function expandProvinceKeywords(normalizedText = '') {
  if (!normalizedText) return [];
  const matchedAliases = new Set();
  for (const [province, aliases] of Object.entries(VIETNAM_PROVINCE_ALIASES)) {
    if (normalizedText.includes(province)) {
      aliases.forEach((alias) => matchedAliases.add(alias));
    }
  }
  return Array.from(matchedAliases);
}

// Danh sách các thế giới của Anime Multiverse. Thêm thế giới mới chỉ cần thêm một dòng ở đây và một ảnh trong public/the-gioi/tranh.
/** open: vào được. here: đang ở thế giới này. page: thế giới có trang riêng, chuyển trang thì máy trả hết bộ nhớ của thế giới cũ. */
export const WORLDS = [
  { id: 'dao', name: 'The Island', sub: 'High School Life', vi: 'Hòn đảo tuổi học trò: biển, trường học, phố nhỏ, đèo cao và những người hàng xóm có cuộc sống riêng.', art: 'dao', open: true, here: true },
  { id: 'thanh-pho', name: 'The City', sub: 'University Life', vi: 'Thành phố anime Việt Nam bên sông Cầu: trường ICTU, hoa phượng, phố nhà ống và quãng đời sinh viên.', art: 'thanh-pho', open: true, page: 'thanh-pho.html' },
  { id: 'chau-phi', name: 'Africa', sub: 'Wild Adventure', vi: 'Thảo nguyên vàng nắng, cây keo tán dù và những đàn voi đi tìm nước.', art: 'chau-phi', open: false },
  { id: 'huyen-bi', name: 'The Mysterious Land', sub: 'Exploration', vi: 'Lâu đài trên đảo mây, nơi mỗi cánh cửa dẫn tới một bí mật.', art: 'huyen-bi', open: false },
  { id: 'vu-tru', name: 'The Space World', sub: 'Beyond the Universe', vi: 'Trạm nghiên cứu bên hành tinh có vành đai, xa hơn mọi bản đồ.', art: 'vu-tru', open: false },
];
export const unlocked = (l = WORLDS) => l.filter(w => w.open).length;
/** Chỉ thế giới đã mở mới vào được. */
export const canEnter = (id, l = WORLDS) => !!l.find(w => w.id === id)?.open;

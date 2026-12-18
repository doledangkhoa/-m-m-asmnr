'use strict';

const languages = ['vi', 'en'];
let lang = 'vi';
try {
  const previous = localStorage.getItem('dem-em-language');
  if (languages.includes(previous)) lang = previous;
} catch {}

const labels = {
  offline: ['Nghe ngoại tuyến và cài đặt','Offline listening and installation'],
  install: ['Cài Đêm êm','Install Đêm êm'],
  installTip: ['Để cài đặt, mở menu trình duyệt và chọn thêm vào màn hình chính. Trên iPhone, dùng nút Chia sẻ trong Safari.','To install, open the browser menu and choose Add to Home Screen. On iPhone, use Share in Safari.'],
  check: ['Đang kiểm tra bộ nhớ…','Checking storage…'],
  download: ['Tải thư viện · 30 MB','Download library · 30 MB'],
  done: ['Đã tải đủ 59 âm','All 59 sounds available'],
  unavailable: ['Mở trang qua HTTPS hoặc localhost trong trình duyệt hỗ trợ lưu ngoại tuyến.','Open this page over HTTPS or localhost in a browser with offline storage.'],
  progress: ['bản thu dùng được ngoại tuyến, cùng 12 âm tổng hợp.','recordings available offline, plus 12 synthesized sounds.'],
  retry: ['Kiểm tra kết nối và dung lượng trống rồi thử lại.','Check your connection and free space, then retry.'],

  title: ['Đêm êm — Một chút bình yên trước giấc ngủ','Đêm êm — A peaceful moment before sleep'],
  homeLink: ['Đêm êm, trang chủ','Đêm êm home'],
  language: ['Ngôn ngữ','Language'],
  dim: ['Giảm ánh sáng','Dim lights'],
  return: ['Trở về bộ trộn','Back to mixer'],
  first: ['Để ngày dài','Let the day'],
  second: ['khép lại ','come to a '],
  last: ['êm hơn.','gentle close.'],
  intro: ['Một chút mưa. Một làn gió.','A little rain. A gentle breeze.'],
  invite: ['Phối khoảng bình yên của riêng bạn.','Create your own peaceful soundscape.'],
  timer: ['Hẹn giờ ngủ','Sleep timer'],
  unlimited: ['Không giới hạn','No limit'],
  min: [' phút',' min'],
  sleep: ['Chế độ ngủ','Sleep mode'],
  softness: ['Giảm âm cao','Soften treble'],
  normalHint: ['Âm thanh nhỏ dần trong 30 giây cuối.','The mix fades out over the last 30 seconds.'],
  sleepHint: ['Tăng âm trong 8 giây, tự làm tối và giảm âm trong 2 phút cuối.','Fade in for 8 seconds, dim automatically and fade out over the last 2 minutes.'],
  noEnd: ['Tăng âm trong 8 giây và tự làm tối. Phát đến khi bạn tạm dừng.','Fade in for 8 seconds and dim automatically. Play until paused.'],
  studio: ['Không gian của bạn','Your soundscape'],
  presets: ['Bản phối sẵn','Presets'],
  simple: ['2–4 âm','2–4 sounds'],
  layered: ['5–8 âm','5–8 sounds'],
  soundUnit: ['âm','sounds'],
  selected: ['Đã chọn','Selected'],
  filter: ['Lọc âm thanh','Filter sounds'],
  search: ['Tìm âm thanh','Find a sound'],
  all: ['Tất cả','All'],
  weather: ['Thời tiết','Weather'],
  nature: ['Thiên nhiên','Nature'],
  asmr: ['ASMR','ASMR'],
  places: ['Không gian','Places'],
  home: ['Đời sống','Home'],
  noise: ['Âm nền','Noise'],
  music: ['Nhạc','Music'],
  empty: ['Không có âm phù hợp.','No sounds match.'],
  show: ['Xem tất cả','Show all'],
  volume: ['Âm lượng','Volume'],
  recorded: ['Bản thu','Recording'],
  synth: ['Tổng hợp','Synthesized'],
  save: ['Lưu bản phối','Save mix'],
  saved: ['Đã lưu','Saved'],
  clear: ['Bỏ chọn tất cả','Clear all'],
  mixName: ['Tên bản phối','Mix name'],
  newName: ['Đặt tên khác để lưu bản phối mới.','Choose a different name for the new mix.'],
  cancel: ['Hủy','Cancel'],
  noneSaved: ['Chưa có bản phối nào trên thiết bị này.','No mixes saved on this device yet.'],
  initial: ['Bản phối cũ','Previous mix'],
  remove: ['Xóa','Delete'],
  undo: ['Hoàn tác','Undo'],
  deleted: ['Đã xóa bản phối.','Mix deleted.'],
  savedOk: ['Đã lưu trên thiết bị này.','Saved on this device.'],
  saveError: ['Không lưu được. Hãy kiểm tra bộ nhớ trình duyệt.','Could not save. Check browser storage.'],
  needSound: ['Chọn ít nhất một âm trong thư viện để lưu.','Select a library sound to save a mix.'],
  chooseFile: ['Chọn tệp âm thanh','Choose audio file'],
  noFile: ['Chưa chọn tệp','No file selected'],
  upload: ['Thêm âm thanh của bạn','Add your own audio'],
  privacy: ['Tệp phát lặp trên máy của bạn. Hãy mở lại tệp sau khi tải lại trang.','Your file loops on this device. Reopen it after a page reload.'],
  file: ['Âm thanh của bạn','Your audio'],
  fileVolume: ['Âm lượng tệp','File volume'],
  removeFile: ['Gỡ tệp','Remove file'],
  fileError: ['Không mở được tệp. Hãy thử MP3 hoặc WAV.','Cannot play this file. Try MP3 or WAV.'],
  loading: ['Đang tải âm thanh…','Loading audio…'],
  missing: ['Chưa tải được âm này. Kiểm tra mạng và chọn lại.','Sound unavailable. Check your connection and try again.'],
  play: ['Phát âm thanh','Play sounds'],
  pause: ['Tạm dừng','Pause'],
  ready: ['Sẵn sàng thả lỏng','Ready to unwind'],
  playing: ['Cứ thả lỏng thôi…','Time to relax…'],
  select: ['Chọn âm để bắt đầu','Choose a sound to start'],
  master: ['Âm lượng chung','Master volume'],
  speaker: ['Tăng âm loa ngoài','Phone speaker boost'],
  speakerHelp: ['Tắt trước khi dùng tai nghe. Tự tắt khi tạm dừng.','Turn off before using headphones. Resets on pause.'],
  boostedMaster: ['Âm lượng · Loa +','Volume · Boost'],
  speakerReset: ['Đã tắt tăng âm vì thiết bị thay đổi.','Speaker boost turned off after a device change.'],
  remaining: ['Còn lại','Remaining'],
  end: ['Đã hết giờ. Chúc bạn ngủ ngon.','Time is up. Sleep well.'],
  error: ['Chưa phát được. Hãy nhấn Phát để thử lại.','Playback stopped. Press Play to try again.'],
  interrupted: ['Âm thanh bị gián đoạn. Nhấn Phát để tiếp tục.','Playback interrupted. Press Play to continue.'],
  about: ['44 bản thu, 3 nền âm dài và 12 âm tổng hợp. Hãy bắt đầu với âm lượng nhỏ.','44 recordings, 3 extended soundscapes and 12 synthesized sounds. Start at a low volume.']
};

function localize(values) { return values[languages.indexOf(lang)]; }
function t(key) { return localize(labels[key]); }
function translatePage() {
  document.documentElement.lang = lang;
  document.title = t('title');
  document.querySelectorAll('[data-text]').forEach(el => el.textContent = t(el.dataset.text));
  document.querySelectorAll('[data-label]').forEach(el => el.setAttribute('aria-label', t(el.dataset.label)));
}

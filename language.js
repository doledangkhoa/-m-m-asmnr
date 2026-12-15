'use strict';
// Keep original UI strings so switching languages never rewrites application data.
const translations = [
 ['Đêm êm — Một chút bình yên trước giấc ngủ','Đêm êm — A peaceful moment before sleep'],
 ['Đêm êm, trang chủ','Đêm êm, home'],['Giảm ánh sáng','Dim the lights'],
 ['Để ngày dài','Let the day'],['khép lại ','come to a '],['êm hơn.','gentle close.'],
 ['Một chút mưa. Một làn gió.','A little rain. A gentle breeze.'],
 ['Phối khoảng bình yên của riêng bạn.','Create your own peaceful soundscape.'],
 ['Hẹn giờ ngủ','Sleep timer'],['Không giới hạn','No limit'],[' phút',' minutes'],
 ['Âm thanh nhỏ dần trong 30 giây cuối.','Sound fades out during the last 30 seconds.'],
 ['Không gian của bạn','Your soundscape'],[' âm được chọn',' sounds selected'],
 ['Bản phối sẵn','Sound presets'],['Đêm mưa','Rainy night'],['Bên bờ biển','By the sea'],['Giữa rừng','Forest retreat'],['Góc ấm','Cozy corner'],
 ['Lọc âm thanh','Filter sounds'],['Tất cả','All'],['Thiên nhiên','Nature'],['Âm nền','Background'],['Tĩnh tâm','Calm'],
 ['Mưa nhẹ','Gentle rain'],['Sóng biển','Ocean waves'],['Gió qua cây','Wind in trees'],['Suối chảy','Flowing stream'],
 ['Lửa tí tách','Crackling fire'],['Chim rừng','Forest birds'],['Đêm côn trùng','Night insects'],['Nhiễu nâu','Brown noise'],['Nhiễu hồng','Pink noise'],['Nhiễu trắng','White noise'],['Quạt đều','Steady fan'],['Chuông ngân','Singing bowl'],
 ['Âm lượng chung','Master volume'],['Âm lượng file','File volume'],['Âm lượng ','Volume '],
 ['Lưu bản phối','Save mix'],['Mở bản đã lưu','Load saved mix'],['Bỏ chọn tất cả','Clear all'],
 ['Thêm âm thanh của bạn','Add your own audio'],
 ['Mở bản thu ASMR hoặc nhạc từ thiết bị. File được phát lặp và chỉ ở trên máy của bạn.','Open an ASMR recording or music from your device. It loops locally and stays on your device.'],
 ['Gỡ file','Remove file'],['12 âm thanh tổng hợp trong trình duyệt. Hãy bắt đầu với âm lượng nhỏ.','12 sounds synthesized in your browser. Start at a low volume.'],
 ['Sẵn sàng thả lỏng','Ready to unwind'],['Cứ thả lỏng thôi…','Let yourself unwind…'],['Phát âm thanh','Play sounds'],['Tạm dừng','Pause'],['Còn lại','Time left'],['Trở về bộ trộn','Back to the mixer'],
 ['Âm thanh của bạn','Your audio'],['Chọn một âm thanh để bắt đầu','Choose a sound to get started'],[' âm',' sounds'],
 ['Chọn ít nhất một âm thanh hoặc mở file của bạn.','Choose at least one sound or open your own audio file.'],
 ['Không thể phát âm thanh. Hãy thử lại bằng Chrome, Edge hoặc Safari mới.','Unable to play audio. Try again with a recent version of Chrome, Edge, or Safari.'],
 ['Âm thanh đang bị trình duyệt tạm ngưng. Nhấn Tạm dừng rồi Phát để tiếp tục.','Your browser suspended audio. Press Pause, then Play to continue.'],
 ['Đã hết giờ. Chúc bạn ngủ ngon.','The timer has ended. Sleep well.'],['Đã chọn bản phối ','Selected mix: '],
 ['Đã bỏ chọn tất cả âm thanh.','All sounds cleared.'],['Đã lưu bản phối trên thiết bị này. File riêng cần được mở lại.','Mix saved on this device. Reopen your own audio file when needed.'],
 ['Trình duyệt không cho phép lưu. Bạn vẫn có thể nghe bình thường.','Your browser does not allow saving. You can still listen.'],['Đã mở bản phối đã lưu.','Saved mix loaded.'],
 ['Không đọc được file này. Hãy thử file MP3 hoặc WAV.','This file cannot be read. Try an MP3 or WAV file.'],['Đã mở file trên thiết bị của bạn.','Audio file opened on your device.'],['Không thể mở file. Hãy thử file MP3 hoặc WAV.','Unable to open the file. Try an MP3 or WAV file.']
].sort((a,b)=>b[0].length-a[0].length);
let language = 'vi';
try { language = localStorage.getItem('dem-em-language') === 'en' ? 'en' : 'vi'; } catch {}
const originals = new WeakMap();
const attributes = new WeakMap();
const languageButton = document.createElement('button');
languageButton.id = 'language';
languageButton.className = 'quiet';
document.querySelector('header').insertBefore(languageButton, document.getElementById('dim'));
function translate(value) {
  if (language === 'vi') return value;
  // Exact strings win before phrases, preventing partial translations of messages.
  const exact = translations.find(([source]) => source === value.trim());
  if (exact) return value.replace(exact[0],exact[1]);
  let result = value;
  for (const [source,target] of translations) result = result.split(source).join(target);
  return result;
}
function renderLanguage() {
  observer.disconnect();
  document.documentElement.lang = language;
  languageButton.textContent = language === 'vi' ? 'English' : 'Tiếng Việt';
  languageButton.setAttribute('aria-label',language === 'vi' ? 'Switch to English' : 'Chuyển sang tiếng Việt');
  const walker = document.createTreeWalker(document.documentElement,NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (node.parentElement.closest('script,style,#language,#filename,output')) continue;
    const stored = originals.get(node);
    const original = stored && node.nodeValue === stored.rendered ? stored.original : node.nodeValue;
    const rendered = translate(original);
    originals.set(node,{original,rendered});
    if (node.nodeValue !== rendered) node.nodeValue = rendered;
  }
  for (const element of document.querySelectorAll('[aria-label]')) {
    if (element === languageButton) continue;
    const current = element.getAttribute('aria-label');
    const stored = attributes.get(element);
    const original = stored && stored.rendered === current ? stored.original : current;
    const rendered = translate(original);
    attributes.set(element,{original,rendered});
    element.setAttribute('aria-label',rendered);
  }
  observer.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['aria-label']});
}
const observer = new MutationObserver(renderLanguage);
languageButton.onclick = () => {
  language = language === 'vi' ? 'en' : 'vi';
  try { localStorage.setItem('dem-em-language',language); } catch {}
  renderLanguage();
};
renderLanguage();

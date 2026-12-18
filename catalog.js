'use strict';

// Stable IDs are also the keys in saved mixes. Labels are Vietnamese, then English.
const recordings = {
  weather: {
    drizzle: ['Mưa xa', 'Distant rain'],
    rain: ['Mưa nhẹ', 'Gentle rain'],
    window: ['Mưa bên cửa sổ', 'Window rain'],
    roof: ['Mưa trên mái tôn', 'Tin roof rain'],
    thunder: ['Sấm xa', 'Distant thunder'],
    leaves: ['Mưa trên lá', 'Rain on leaves'],
    umbrella: ['Mưa trên ô', 'Under an umbrella'],
    tent: ['Mưa ngoài lều', 'Rain on a tent'],
    car: ['Mưa trên nóc xe', 'Car roof rain'],
    city: ['Mưa phố thị', 'City rain'],
    snow: ['Tuyết rơi', 'Snowfall']
  },
  nature: {
    swell: ['Sóng chậm', 'Slow surf'],
    grove: ['Suối trong rừng', 'Woodland creek'],
    ocean: ['Sóng biển', 'Ocean waves'],
    wind: ['Gió qua cây', 'Wind in trees'],
    stream: ['Suối chảy', 'Flowing stream'],
    fire: ['Lửa tí tách', 'Crackling fire'],
    birds: ['Chim rừng', 'Forest birds'],
    crickets: ['Đêm côn trùng', 'Night insects'],
    bamboo: ['Rừng tre', 'Bamboo grove'],
    drops: ['Giọt nước', 'Water drops'],
    falls: ['Thác nước', 'Waterfall'],
    frogs: ['Ếch đêm', 'Night frogs'],
    water: ['Dưới mặt nước', 'Underwater']
  },
  asmr: {
    pages: ['Lật sách', 'Turning pages'],
    nails: ['Gõ móng tay', 'Fingernail taps'],
    hair: ['Chải tóc', 'Hair brushing'],
    pencil: ['Viết bút chì', 'Pencil writing'],
    whisper: ['Thì thầm', 'Soft whispers'],
    cloth: ['Vải sột soạt', 'Soft fabric'],
    bubbles: ['Bong bóng', 'Bubbles'],
    cat: ['Mèo rừ rừ', 'Cat purring']
  },
  places: {
    cafe: ['Quán cà phê', 'Coffee shop'],
    library: ['Thư viện', 'Library'],
    japan: ['Tàu Nhật Bản', 'Japanese train'],
    metro: ['Trong toa tàu', 'Train carriage'],
    plane: ['Khoang máy bay', 'Airplane cabin'],
    boat: ['Sóng vỗ mạn thuyền', 'Water under a boat'],
    village: ['Đêm đồng quê', 'Countryside at night']
  },
  home: {
    keyboard: ['Bàn phím cơ', 'Mechanical keys'],
    tea: ['Pha trà', 'Making tea'],
    chimes: ['Chuông gió', 'Wind chimes'],
    dryer: ['Máy sấy tóc', 'Hair dryer'],
    ac: ['Máy lạnh', 'Air conditioner'],
    laundry: ['Máy giặt', 'Washing machine'],
    vinyl: ['Đĩa than', 'Vinyl crackle'],
    clock: ['Đồng hồ', 'Ticking clock']
  }
};

const generated = {
  noise: {
    brown: ['Nhiễu nâu', 'Brown noise'],
    pink: ['Nhiễu hồng', 'Pink noise'],
    white: ['Nhiễu trắng', 'White noise'],
    fan: ['Quạt đều', 'Steady fan']
  },
  music: {
    piano: ['Dương cầm', 'Soft piano'],
    guitar: ['Guitar mộc', 'Acoustic guitar'],
    box: ['Hộp nhạc', 'Music box'],
    pad: ['Nhạc thiền', 'Meditation'],
    bowl: ['Chuông ngân', 'Singing bowl'],
    harp: ['Đàn hạc', 'Harp'],
    flute: ['Sáo trúc', 'Bamboo flute'],
    drone: ['Âm trầm êm', 'Deep drone']
  }
};

const groups = { ...recordings, ...generated };
// Only these recordings changed. Keep the rest of the downloaded library.
const remastered = new Set(['drizzle','swell','grove','cat','fire','japan','metro']);
const sounds = Object.entries(groups).flatMap(([group, entries]) =>
  Object.entries(entries).map(([id, names]) => ({
    id, names, group,
    file: recordings[group] ? 'audio/' + id + '.mp3' + (remastered.has(id) ? '?take=night' : '') : null
  }))
);

// Interleave categories to make the first screen useful even before filtering.
const featured = ['drizzle', 'swell', 'grove', 'brown', 'piano', 'fan', 'rain', 'ocean', 'wind', 'fire', 'pages', 'cat', 'japan', 'stream', 'birds', 'bowl'];
const order = id => featured.includes(id) ? featured.indexOf(id) : featured.length;
sounds.sort((a, b) => order(a.id) - order(b.id));

// Start each scene with a different foreground. The second sound is its
// counterpoint, so even the two wave scenes have different rhythms.
const presets = [
  [['Mưa xa', 'Distant rain'], {drizzle:43, brown:11}],
  [['Sóng chậm', 'Slow surf'], {swell:44, wind:8}],
  [['Suối êm', 'Quiet creek'], {grove:38, bamboo:15}],
  [['Phím đàn khuya', 'Night piano'], {piano:39, vinyl:15, pad:11}],
  [['Đêm mưa', 'Rainy night'], {window:34, thunder:17, roof:11}],
  [['Bên bờ biển', 'By the sea'], {boat:35, ocean:18, bubbles:8}],
  [['Giữa rừng', 'Forest retreat'], {birds:25, wind:21, bamboo:16}],
  [['Góc ấm', 'Cozy corner'], {fire:34, bowl:18, brown:10}],
  [['Tokyo ngày mưa', 'Rainy Tokyo'], {japan:37, cafe:18, city:12, keyboard:7}],
  [['Rừng khuya', 'Midnight Forest'], {crickets:25, village:21, leaves:13, frogs:6}],
  [['Phòng ngủ ấm', 'Cozy Bedroom'], {fan:29, box:22, cloth:7}],
  [['Biển đêm', 'Ocean Night'], {water:31, drone:19, swell:12}],

  [['Mưa hiên nhà', 'Porch rain'], {umbrella:33, leaves:20, chimes:10, village:7, wind:6}],
  [['Mèo bên lò sưởi', 'Fireside cat'], {cat:33, fire:15, cloth:11, snow:9, fan:6}],
  [['Vịnh trăng', 'Moonlit bay'], {harp:37, boat:16, pad:13, water:10, bubbles:7, wind:6}],
  [['Chuyến tàu khuya', 'Sleeper train'], {metro:37, ac:13, vinyl:10, window:8, pages:5, cloth:4}],
  [['Lều bên suối', 'Creekside tent'], {tent:21, fire:18, crickets:14, stream:13, bamboo:10, drops:7, frogs:4}],
  [['Tiệm sách đêm', 'Midnight bookshop'], {pages:29, pencil:23, library:13, clock:8, vinyl:8, cloth:7, cafe:6}],
  [['Thung lũng sương', 'Misty valley'], {flute:32, bamboo:17, pad:16, falls:11, village:8, birds:6, drops:5, wind:4}],
  [['Nhà gỗ ven biển', 'Seaside cabin'], {guitar:36, ocean:15, fire:13, vinyl:10, cat:9, window:6, wind:5, cloth:4}],
  [['Sương trên mặt hồ', 'Stillwater dusk'], {pad:31, boat:11, snow:5}],
  [['Trước lúc bình minh', 'Before dawn'], {drone:28, bamboo:10, grove:5}]
];

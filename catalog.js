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
const sounds = Object.entries(groups).flatMap(([group, entries]) =>
  Object.entries(entries).map(([id, names]) => ({id, names, group, file: recordings[group] ? 'audio/' + id + '.mp3' : null}))
);

// Interleave categories to make the first screen useful even before filtering.
const featured = ['drizzle', 'swell', 'grove', 'brown', 'piano', 'fan', 'rain', 'ocean', 'wind', 'fire', 'pages', 'cat', 'japan', 'stream', 'birds', 'bowl'];
const order = id => featured.includes(id) ? featured.indexOf(id) : featured.length;
sounds.sort((a, b) => order(a.id) - order(b.id));

const presets = [
  [['Mưa xa', 'Distant rain'], {drizzle:48, brown:12}],
  [['Sóng chậm', 'Slow surf'], {swell:48, brown:10}],
  [['Suối êm', 'Quiet creek'], {grove:42, drizzle:14}],
  [['Phím đàn khuya', 'Night piano'], {piano:18, pad:12, drizzle:32}],
  [['Đêm mưa', 'Rainy night'], {rain:24, drizzle:34, brown:12}],
  [['Bên bờ biển', 'By the sea'], {ocean:30, wind:12, swell:24}],
  [['Giữa rừng', 'Forest retreat'], {grove:35, birds:7, wind:18}],
  [['Góc ấm', 'Cozy corner'], {fire:22, brown:30, bowl:7}],
  [['Tokyo ngày mưa', 'Rainy Tokyo'], {drizzle:36, window:12, japan:10, piano:9}],
  [['Rừng khuya', 'Midnight Forest'], {grove:32, bamboo:14, crickets:6, village:12}],
  [['Phòng ngủ ấm', 'Cozy Bedroom'], {cat:22, fan:30, fire:14}],
  [['Biển đêm', 'Ocean Night'], {swell:38, boat:12, pad:9}],

  // A steady foreground with quieter details. Keep the combined levels close
  // to the smaller mixes, even when the scene contains eight sounds.
  [['Mưa hiên nhà', 'Porch rain'], {drizzle:40, leaves:17, wind:12, window:9, brown:9}],
  [['Mèo bên lò sưởi', 'Fireside cat'], {cat:32, fire:20, snow:16, fan:11, cloth:6}],
  [['Vịnh trăng', 'Moonlit bay'], {swell:38, boat:16, water:13, brown:10, pad:8, chimes:4}],
  [['Chuyến tàu khuya', 'Sleeper train'], {metro:34, city:19, window:12, ac:10, piano:8, vinyl:5}],
  [['Lều bên suối', 'Creekside tent'], {tent:32, stream:21, wind:13, bamboo:9, brown:8, crickets:5, frogs:4}],
  [['Tiệm sách đêm', 'Midnight bookshop'], {rain:34, library:18, cat:13, pages:9, guitar:8, pencil:6, cloth:5}],
  [['Thung lũng sương', 'Misty valley'], {grove:34, leaves:18, village:12, bamboo:10, drone:8, crickets:6, drops:5, frogs:4}],
  [['Nhà gỗ ven biển', 'Seaside cabin'], {ocean:33, wind:17, fire:13, window:10, cat:9, brown:7, piano:6, vinyl:4}]
];

'use strict';

// Stable IDs are also the keys in saved mixes. Labels are Vietnamese, then English.
const recordings = {
  weather: {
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
const featured = ['rain', 'ocean', 'wind', 'fire', 'pages', 'piano', 'cat', 'japan', 'brown', 'stream', 'birds', 'bowl'];
const order = id => featured.includes(id) ? featured.indexOf(id) : featured.length;
sounds.sort((a, b) => order(a.id) - order(b.id));

const presets = [
  [['Đêm mưa', 'Rainy night'], {rain:65, brown:25}],
  [['Bên bờ biển', 'By the sea'], {ocean:65, wind:25}],
  [['Giữa rừng', 'Forest retreat'], {stream:45, birds:20, wind:25}],
  [['Góc ấm', 'Cozy corner'], {fire:60, brown:25, bowl:15}],
  [['Tokyo ngày mưa', 'Rainy Tokyo'], {window:48, japan:23, piano:16}],
  [['Rừng khuya', 'Midnight Forest'], {bamboo:44, crickets:15, village:20}],
  [['Phòng ngủ ấm', 'Cozy Bedroom'], {cat:36, pages:18, fire:29}],
  [['Biển đêm', 'Ocean Night'], {ocean:46, boat:22, pad:16}]
];

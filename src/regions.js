export const DEFAULT_REGION = 'temperate-europe';

export const REGIONS = {
  [DEFAULT_REGION]: {
    label: 'Temperate Europe',
    animal: { name: 'European rabbit', form: 'rabbit', turn: 0 },
    trees: {
      daily: { name: 'Pine', icon: 'pine', form: 'pine', colors: ['#235a44', '#28674e', '#36765a', '#3d805e', '#4b8a63'] },
      goal: { name: 'Oak', icon: 'oak', form: 'oak', colors: ['#9d6d26', '#b17d2f', '#ba8e38', '#c69a42', '#d4ab51', '#dcb258'] },
      repeat: { name: 'Cypress', icon: 'cypress', form: 'cypress', colors: ['#526f37', '#67843d', '#789449', '#83a151', '#92a959'] },
    },
    ground: {
      grass: ['#91a755', '#8ca256', '#9aae61', '#a0b16a', '#a3b76c', '#96a95d', '#8da357', '#9eae61', '#a7b975'],
      soil: ['#647d42', '#98794e', '#8d6948', '#795a42'],
      blades: ['#607b43', '#748c48', '#829a50', '#b0b978', '#c3c882'],
      bush: ['#4e713f', '#608449', '#6b904a', '#79994e', '#88a253'],
      rock: ['#888d77', '#989d86', '#a9ab96', '#b8b9a0', '#777f6d'],
      flowers: ['#e8dca6', '#f4edc7', '#f1edd7', '#dec478', '#d9b9a1'],
      path: ['#c8b77f', '#caba84', '#cfc18b', '#c5b47e', '#d1c28d', '#ccbb85'],
      cover: 1, blooms: 1,
    },
  },
  'pacific-northwest': {
    label: 'Pacific Northwest',
    animal: { name: 'striped skunk', form: 'skunk', turn: .75 },
    trees: {
      daily: { name: 'Douglas fir', icon: 'pine', form: 'fir', colors: ['#1d473b', '#285749', '#306855', '#39755e', '#4b836c'] },
      goal: { name: 'Bigleaf maple', icon: 'maple', form: 'maple', colors: ['#9b4f22', '#b26826', '#be792c', '#cc913b', '#d9a844', '#ddbb52'] },
      repeat: { name: 'Western redcedar', icon: 'pine', form: 'redcedar', colors: ['#325b42', '#456e49', '#507a50', '#628659', '#799663'] },
    },
    ground: {
      grass: ['#5d7a48', '#66854f', '#70925a', '#7b9f63', '#52703f'],
      soil: ['#3f5230', '#5a4a34', '#4a3c2c', '#3a2f22'],
      blades: ['#4c6b3c', '#5b7c46', '#6b8c50', '#a3b86f', '#b4c67e'],
      bush: ['#3e5c33', '#4d703d', '#5a8046', '#6b924f', '#77a057'],
      rock: ['#6f7568', '#7e8477', '#8d9484', '#9ba18f', '#61685c'],
      flowers: ['#efe6f2', '#c9b8d8', '#e4d2e8', '#f3e9f6', '#b09cc2'],
      path: ['#8a7557', '#957f5f', '#a08967', '#8a7453'],
      cover: 1.25, blooms: 1.1,
    },
  },
  'east-asia': {
    label: 'East Asia',
    animal: { name: 'red-crowned crane', form: 'crane', turn: 1 },
    trees: {
      daily: { name: 'Japanese cedar', icon: 'pine', form: 'japanese-cedar', colors: ['#2b5340', '#376347', '#43714f', '#527c50', '#658d57'] },
      goal: { name: 'Japanese maple', icon: 'maple', form: 'maple', colors: ['#792f2a', '#92352b', '#a44336', '#be5240', '#cc654d', '#d47854'] },
      repeat: { name: 'Ginkgo', icon: 'fan', form: 'ginkgo', colors: ['#96812b', '#ae962e', '#c1a23b', '#d1b449', '#dbbf56'] },
    },
    ground: {
      grass: ['#8a9c58', '#94a662', '#9fb06c', '#aabb77', '#7e9150'],
      soil: ['#7a6a48', '#93714a', '#82633f', '#6b5236'],
      blades: ['#6a7f45', '#7c914e', '#8ca258', '#b8c27f', '#c6cf8d'],
      bush: ['#5a7c44', '#698e4c', '#78a055', '#88b25e', '#94bd68'],
      rock: ['#7f8b77', '#8c9884', '#99a591', '#a7b29e', '#717d69'],
      flowers: ['#f2c9cf', '#e8a9b5', '#f6d7dc', '#f9e4e8', '#dc95a4'],
      path: ['#c7b98d', '#d1c497', '#dbcf9f', '#c2b383'],
      cover: 1.1, blooms: 1.3,
    },
  },
  'tropical-americas': {
    label: 'Tropical Americas',
    animal: { name: 'red-eyed tree frog', form: 'frog', turn: .2 },
    trees: {
      daily: { name: 'Royal palm', icon: 'palm', form: 'palm', colors: ['#286439', '#35794a', '#488f49', '#60a754', '#77ab58'] },
      goal: { name: 'Kapok', icon: 'oak', form: 'kapok', colors: ['#225447', '#2d6a52', '#408053', '#538d58', '#689b5c', '#85ad61'] },
      repeat: { name: 'Cecropia', icon: 'fan', form: 'cecropia', colors: ['#4b7253', '#618d65', '#75a476', '#8aaf80', '#a0ba8f'] },
    },
    ground: {
      grass: ['#4f8a45', '#5b9a50', '#67aa5a', '#73b965', '#477e3d'],
      soil: ['#6e4a35', '#8a5a3a', '#7a4f34', '#5f3e2c'],
      blades: ['#4a8440', '#5c994d', '#6cad5b', '#b6d473', '#c9e083'],
      bush: ['#3f7c3a', '#4f9145', '#5fa44f', '#70b75a', '#7cc264'],
      rock: ['#7f7f6f', '#8f8f7d', '#9f9f8b', '#aeae99', '#6f6f60'],
      flowers: ['#e86a5a', '#f28a4b', '#f7b733', '#e8d34a', '#e0574f'],
      path: ['#a8745a', '#b38163', '#bd8e6d', '#9f6d52'],
      cover: 1.35, blooms: 1.35,
    },
  },
  africa: {
    label: 'Africa',
    animal: { name: 'African elephant', form: 'elephant', turn: 0 },
    trees: {
      daily: { name: 'Acacia', icon: 'acacia', form: 'acacia', colors: ['#7d8f63', '#8b9c70', '#98a87d', '#a4b389', '#70835a'] },
      goal: { name: 'Baobab', icon: 'baobab', form: 'baobab', colors: ['#6f8a5e', '#7d9868', '#8ba576', '#9ab385', '#637e52'] },
      repeat: { name: 'Fever tree', icon: 'oak', form: 'oak', colors: ['#9aa14a', '#a9af57', '#b8bd64', '#c6ca71', '#8a9140'] },
    },
    ground: {
      grass: ['#c2b36b', '#cdbd76', '#d8c880', '#e2d28a', '#b5a55f'],
      soil: ['#b0814f', '#c09155', '#a97a48', '#8a623a'],
      blades: ['#b9a955', '#c6b660', '#d2c26c', '#e0cf76', '#a99a48'],
      bush: ['#9a8a4e', '#a99a58', '#b8a863', '#c8b76e', '#8a7a44'],
      rock: ['#b09070', '#c0a080', '#d0b090', '#dfc0a0', '#a08060'],
      flowers: ['#f2c14e', '#f0a83a', '#e8d34a', '#f7e08a', '#e0923a'],
      path: ['#d9c38a', '#e0cb94', '#e8d39e', '#d2bc82'],
      cover: 0.72, blooms: 0.7,
    },
  },
  australia: {
    label: 'Australia',
    animal: { name: 'red kangaroo', form: 'kangaroo', turn: 0 },
    trees: {
      daily: { name: 'Eucalyptus', icon: 'eucalyptus', form: 'eucalyptus', colors: ['#7d8f85', '#8b9c93', '#99a9a0', '#a7b6ae', '#71847a'] },
      goal: { name: 'Golden wattle', icon: 'acacia', form: 'acacia', colors: ['#a8923f', '#b9a34a', '#c9b456', '#d8c462', '#98853a'] },
      repeat: { name: 'Bottlebrush', icon: 'oak', form: 'oak', colors: ['#9c4a3e', '#ad5648', '#bd6353', '#cc705f', '#8a3f35'] },
    },
    ground: {
      grass: ['#9aa883', '#a6b48d', '#b2bf98', '#becaa3', '#8d9a77'],
      soil: ['#a05a38', '#b56a42', '#91502f', '#74402a'],
      blades: ['#8fa080', '#9daa8c', '#aab698', '#c2c9a8', '#81906f'],
      bush: ['#7f8f72', '#8d9d7e', '#9baa8a', '#aab896', '#71825f'],
      rock: ['#b08068', '#c09078', '#d0a088', '#dfb098', '#a07058'],
      flowers: ['#f0c24e', '#e8a03a', '#e86a5a', '#f7e08a', '#d88a3a'],
      path: ['#c08a5a', '#ca9662', '#d4a26b', '#b58250'],
      cover: 0.68, blooms: 0.8,
    },
  },
  arctic: {
    label: 'Arctic',
    animal: { name: 'polar bear', form: 'polar-bear', turn: 0 },
    trees: {
      daily: { name: 'Siberian spruce', icon: 'pine', form: 'redcedar', colors: ['#1f3d35', '#2b4c41', '#35584b', '#41695a', '#4f7c68'] },
      goal: { name: 'Arctic birch', icon: 'birch', form: 'birch', colors: ['#a8b04a', '#b9bf59', '#c9ce68', '#d8dc78', '#98a040'] },
      repeat: { name: 'Arctic willow', icon: 'oak', form: 'willow', colors: ['#a7b8a0', '#b4c4ad', '#c1d0ba', '#cddbc7', '#98aa90'] },
    },
    ground: {
      grass: ['#e9f2f7', '#dceaf2', '#f0f7fa', '#f7fbfd', '#d6e5ee'],
      soil: ['#d0e3ed', '#a9cadc', '#88b3cd', '#668ca9'],
      blades: ['#d1e2eb', '#e4eff5', '#f0f7fb', '#c7dce9'],
      bush: ['#bdcfdb', '#d3e2ec', '#dfebf1', '#aabfcf'],
      rock: ['#8498ad', '#9fb3c4', '#b8cbd8', '#dae7f0', '#72859b'],
      flowers: ['#f6f8fa', '#e8eef2', '#dde8ee', '#eef4f8'],
      path: ['#c5d5df', '#d2e0e7', '#e3ecef', '#bdcfdc'],
      cover: 0.22, blooms: 0, frozen: true,
    },
  },
};

export const isRegion = id => typeof id === 'string' && Object.hasOwn(REGIONS, id);
export const regionFor = id => REGIONS[isRegion(id) ? id : DEFAULT_REGION];

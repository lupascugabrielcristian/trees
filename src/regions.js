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
  },
  'pacific-northwest': {
    label: 'Pacific Northwest',
    animal: { name: 'striped skunk', form: 'skunk', turn: .75 },
    trees: {
      daily: { name: 'Douglas fir', icon: 'pine', form: 'fir', colors: ['#1d473b', '#285749', '#306855', '#39755e', '#4b836c'] },
      goal: { name: 'Bigleaf maple', icon: 'maple', form: 'maple', colors: ['#9b4f22', '#b26826', '#be792c', '#cc913b', '#d9a844', '#ddbb52'] },
      repeat: { name: 'Western redcedar', icon: 'pine', form: 'redcedar', colors: ['#325b42', '#456e49', '#507a50', '#628659', '#799663'] },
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
  },
  'tropical-americas': {
    label: 'Tropical Americas',
    animal: { name: 'red-eyed tree frog', form: 'frog', turn: .2 },
    trees: {
      daily: { name: 'Royal palm', icon: 'palm', form: 'palm', colors: ['#286439', '#35794a', '#488f49', '#60a754', '#77ab58'] },
      goal: { name: 'Kapok', icon: 'oak', form: 'kapok', colors: ['#225447', '#2d6a52', '#408053', '#538d58', '#689b5c', '#85ad61'] },
      repeat: { name: 'Cecropia', icon: 'fan', form: 'cecropia', colors: ['#4b7253', '#618d65', '#75a476', '#8aaf80', '#a0ba8f'] },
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
  },
  australia: {
    label: 'Australia',
    animal: { name: 'red kangaroo', form: 'kangaroo', turn: 0 },
    trees: {
      daily: { name: 'Eucalyptus', icon: 'eucalyptus', form: 'eucalyptus', colors: ['#7d8f85', '#8b9c93', '#99a9a0', '#a7b6ae', '#71847a'] },
      goal: { name: 'Golden wattle', icon: 'acacia', form: 'acacia', colors: ['#a8923f', '#b9a34a', '#c9b456', '#d8c462', '#98853a'] },
      repeat: { name: 'Bottlebrush', icon: 'oak', form: 'oak', colors: ['#9c4a3e', '#ad5648', '#bd6353', '#cc705f', '#8a3f35'] },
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
  },
};

export const isRegion = id => typeof id === 'string' && Object.hasOwn(REGIONS, id);
export const regionFor = id => REGIONS[isRegion(id) ? id : DEFAULT_REGION];

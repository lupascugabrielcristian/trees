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
};

export const isRegion = id => typeof id === 'string' && Object.hasOwn(REGIONS, id);
export const regionFor = id => REGIONS[isRegion(id) ? id : DEFAULT_REGION];

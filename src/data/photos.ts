/**
 * Plant photos, all from Unsplash under the Unsplash License (free for commercial use, no
 * attribution required). We credit each photographer anyway, and keep the source page so the
 * licence can be shown if an app store asks. Files live in public/photos/<plant id>.jpg.
 */
export interface PlantPhoto {
  photographer: string;
  /** Unsplash profile handle, without the @ */
  handle: string;
  /** Unsplash photo page */
  source: string;
  published: string;
}

export const PHOTO_LICENSE = { name: 'Unsplash License', url: 'https://unsplash.com/license' };

export const PHOTOS: Record<string, PlantPhoto> = {
  'snake-plant': { photographer: 'Parker Sturdivant', handle: 'parkerdesignsss', source: 'https://unsplash.com/photos/-Lh6tVzDdMg', published: '2023-06-23' },
  pothos: { photographer: 'Lucie Hošová', handle: 'marjorylucabaxter', source: 'https://unsplash.com/photos/9DPhUP2jl94', published: '2022-08-17' },
  'zz-plant': { photographer: 'Kadarius Seegars', handle: 'kseegars', source: 'https://unsplash.com/photos/E2alKuiCUKY', published: '2021-06-03' },
  monstera: { photographer: 'Chris Lee', handle: 'chrisleeiam', source: 'https://unsplash.com/photos/70l1tDAI6rM', published: '2018-05-05' },
  tulsi: { photographer: 'Sujay Paul', handle: 'sujaypaulsp', source: 'https://unsplash.com/photos/naE5bIfmv1Y', published: '2024-02-25' },
  hibiscus: { photographer: 'Robert Thiemann', handle: 'rthiemann', source: 'https://unsplash.com/photos/TTaxId0Im2s', published: '2019-09-09' },
  bougainvillea: { photographer: 'Ilham Abitama', handle: 'ilhamabitama', source: 'https://unsplash.com/photos/0vZz7v9bFEA', published: '2021-11-26' },
  mogra: { photographer: 'MD. Mehedi Hassan Sharif', handle: 'sharif647', source: 'https://unsplash.com/photos/Zqai2COyXBw', published: '2023-05-19' },
  aloe: { photographer: 'Sabrina Rizzo', handle: 'sabrinarizzo', source: 'https://unsplash.com/photos/nkdEbc7gpSE', published: '2022-11-28' },
  'curry-leaf': { photographer: 'Santhosh Sethumadhavan', handle: 'santoshbayer', source: 'https://unsplash.com/photos/qklO7VepVZw', published: '2025-09-23' },
  lemongrass: { photographer: 'Chandan Chaurasia', handle: 'chaurasia', source: 'https://unsplash.com/photos/8avQLOHmcG4', published: '2022-06-08' },
  'peace-lily': { photographer: 'Maria Elizabeth', handle: 'elizmari_a', source: 'https://unsplash.com/photos/CDoPIWJDvvw', published: '2020-07-02' },
  'boston-fern': { photographer: 'Jason Gardner', handle: 'jasonjsgardner', source: 'https://unsplash.com/photos/Rnrgib7lsjg', published: '2021-01-12' },
  pilea: { photographer: 'Matheus Kohler', handle: 'matheusmkohler', source: 'https://unsplash.com/photos/JBHwnne2CUQ', published: '2020-09-29' },
  lavender: { photographer: 'Joyce Toh', handle: 'jkerro', source: 'https://unsplash.com/photos/3PdHzNqMYbA', published: '2019-08-05' },
  geranium: { photographer: '防弹 冰糖', handle: 'lab18', source: 'https://unsplash.com/photos/h-dpMCbxNno', published: '2024-03-06' },
  'spider-plant': { photographer: 'Elly M', handle: 'ellyendeavours', source: 'https://unsplash.com/photos/prCbDA4wJ_0', published: '2022-11-10' },
  rosemary: { photographer: 'Zé Maria', handle: 'zmefc', source: 'https://unsplash.com/photos/v5Px2pav-MM', published: '2020-10-19' },
  'parlor-palm': { photographer: 'Natalie Kinnear', handle: 'nataliekinnear', source: 'https://unsplash.com/photos/Uii3CSyuItI', published: '2023-06-20' },
  thyme: { photographer: 'Mitosh', handle: 'mitosh', source: 'https://unsplash.com/photos/ktT7DtB1Apw', published: '2020-07-06' },
  mint: { photographer: 'Eleanor Chen', handle: 'chenyueg', source: 'https://unsplash.com/photos/IytUViSv3GQ', published: '2020-05-08' },
  ivy: { photographer: 'Wyxina Tresse', handle: 'wyxina', source: 'https://unsplash.com/photos/467h7sgPtTk', published: '2025-06-10' },
  heuchera: { photographer: 'jameskitt616', handle: 'jameskitt616', source: 'https://unsplash.com/photos/hH4m5OiXYc8', published: '2026-10-10' },
  sedum: { photographer: 'T', handle: 'tanyabarrow', source: 'https://unsplash.com/photos/gcO3Owmitoc', published: '2025-10-18' },
  hellebore: { photographer: 'Z N', handle: 'znphotogarphy', source: 'https://unsplash.com/photos/PnB3RAYdO0w', published: '2024-08-03' },
};

export const photoSrc = (plantId: string) => `photos/${plantId}.jpg`;
export const profileUrl = (handle: string) => `https://unsplash.com/@${handle}`;

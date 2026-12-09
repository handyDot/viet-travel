import defaultTours from './tours.seed.js';
import defaultBanners from './banners.seed.js';
import defaultCombos from './combos.seed.js';
import defaultHotels from './hotels.seed.js';
import defaultDestinations from './destinations.seed.js';
import defaultRestaurants from './restaurants.seed.js';
import defaultFlights from './flights.seed.js';

const clone = (list) => JSON.parse(JSON.stringify(list));

// Kho dữ liệu In-Memory Fallback đồng bộ cho mọi route trong Catalog Service
export const stores = {
  tours: clone(defaultTours),
  banners: clone(defaultBanners),
  combos: clone(defaultCombos),
  hotels: clone(defaultHotels),
  destinations: clone(defaultDestinations),
  restaurants: clone(defaultRestaurants),
  flights: clone(defaultFlights),
};

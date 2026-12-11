import { crud } from '../lib/core.js';
export default crud('places', ['name', 'kind', 'address'], ['name']);

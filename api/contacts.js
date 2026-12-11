import { crud } from '../lib/core.js';
export default crud('contacts', ['name', 'phone', 'relation'], ['name', 'phone']);

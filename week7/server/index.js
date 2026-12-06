import { config } from './config.js';
import { createApp } from './app.js';
import { createStore, openDb } from './store.js';

const db = openDb(config.dbPath);
const app = createApp({ store: createStore(db), config });

app.listen(config.port, () => {
  console.log(`URL shortener running at ${config.baseUrl}`);
  console.log(`Database: ${config.dbPath}`);
});

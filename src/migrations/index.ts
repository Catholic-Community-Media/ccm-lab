import * as migration_20261105_174536_initial from './20261105_174536_initial';
import * as migration_20261105_193942_users_roles from './20261105_193942_users_roles';
import * as migration_20261105_195501_markets from './20261105_195501_markets';
import * as migration_20261106_215219_site_chrome from './20261106_215219_site_chrome';
import * as migration_20261106_230555_footer_legal from './20261106_230555_footer_legal';

export const migrations = [
  {
    up: migration_20261105_174536_initial.up,
    down: migration_20261105_174536_initial.down,
    name: '20261105_174536_initial',
  },
  {
    up: migration_20261105_193942_users_roles.up,
    down: migration_20261105_193942_users_roles.down,
    name: '20261105_193942_users_roles',
  },
  {
    up: migration_20261105_195501_markets.up,
    down: migration_20261105_195501_markets.down,
    name: '20261105_195501_markets',
  },
  {
    up: migration_20261106_215219_site_chrome.up,
    down: migration_20261106_215219_site_chrome.down,
    name: '20261106_215219_site_chrome',
  },
  {
    up: migration_20261106_230555_footer_legal.up,
    down: migration_20261106_230555_footer_legal.down,
    name: '20261106_230555_footer_legal'
  },
];

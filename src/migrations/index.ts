import * as migration_20261105_174536_initial from './20261105_174536_initial';
import * as migration_20261105_193942_users_roles from './20261105_193942_users_roles';
import * as migration_20261105_195501_markets from './20261105_195501_markets';
import * as migration_20261106_215219_site_chrome from './20261106_215219_site_chrome';
import * as migration_20261106_230555_footer_legal from './20261106_230555_footer_legal';
import * as migration_20261106_232432_affiliate_badge from './20261106_232432_affiliate_badge';
import * as migration_20261107_010152_shows_episodes from './20261107_010152_shows_episodes';
import * as migration_20261107_010424_fetch_episodes_task from './20261107_010424_fetch_episodes_task';
import * as migration_20261109_183933_schedule from './20261109_183933_schedule';
import * as migration_20261109_184422_import_ewtn_task from './20261109_184422_import_ewtn_task';
import * as migration_20261109_203825_local_live_flag from './20261109_203825_local_live_flag';
import * as migration_20261110_150458_one_off_ranges_ewtn from './20261110_150458_one_off_ranges_ewtn';
import * as migration_20261111_200934_show_callin_ewtn from './20261111_200934_show_callin_ewtn';
import * as migration_20261111_205528_show_networks from './20261111_205528_show_networks';
import * as migration_20261112_012136_site_pages from './20261112_012136_site_pages';
import * as migration_20261112_013024_site_menu from './20261112_013024_site_menu';
import * as migration_20261113_235711_staff_directory from './20261113_235711_staff_directory';
import * as migration_20261114_181532_page_layout from './20261114_181532_page_layout';
import * as migration_20261114_192702_footer_top from './20261114_192702_footer_top';
import * as migration_20261114_195304_editor_autosave from './20261114_195304_editor_autosave';
import * as migration_20261115_231029_show_extras from './20261115_231029_show_extras';
import * as migration_20261116_180135_edit_log from './20261116_180135_edit_log';
import * as migration_20261117_170817_forms from './20261117_170817_forms';
import * as migration_20261117_205332_form_email_retry_task from './20261117_205332_form_email_retry_task';
import * as migration_20261117_230802_form_response_retention from './20261117_230802_form_response_retention';
import * as migration_20261118_013029_produced_by from './20261118_013029_produced_by';
import * as migration_20261118_013217_show_airtimes from './20261118_013217_show_airtimes';
import * as migration_20261118_015357_drop_slots_and_kind from './20261118_015357_drop_slots_and_kind';
import * as migration_20261118_030937_prayer_intentions from './20261118_030937_prayer_intentions';
import * as migration_20261118_191530_events_calendar from './20261118_191530_events_calendar';
import * as migration_20261118_235011_event_address from './20261118_235011_event_address';
import * as migration_20261119_175003_contributor_role from './20261119_175003_contributor_role';
import * as migration_20261119_175137_news from './20261119_175137_news';
import * as migration_20261119_175652_news_task from './20261119_175652_news_task';
import * as migration_20261119_180555_news_reflections from './20261119_180555_news_reflections';
import * as migration_20261119_191951_user_photo from './20261119_191951_user_photo';
import * as migration_20261119_203412_overflow_stream from './20261119_203412_overflow_stream';
import * as migration_20261119_222700_local_observances from './20261119_222700_local_observances';
import * as migration_20261123_153050_pledge_drive from './20261123_153050_pledge_drive';
import * as migration_20261123_231109_photo_suite from './20261123_231109_photo_suite';
import * as migration_20261124_173135_design_pass_2 from './20261124_173135_design_pass_2';
import * as migration_20261124_222951_announcement_bar from './20261124_222951_announcement_bar';
import * as migration_20261125_031149_announcement_styles from './20261125_031149_announcement_styles';
import * as migration_20261130_223206_home_hero_copy from './20261130_223206_home_hero_copy';
import * as migration_20261207_184616_off_air_shows from './20261207_184616_off_air_shows';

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
    name: '20261106_230555_footer_legal',
  },
  {
    up: migration_20261106_232432_affiliate_badge.up,
    down: migration_20261106_232432_affiliate_badge.down,
    name: '20261106_232432_affiliate_badge',
  },
  {
    up: migration_20261107_010152_shows_episodes.up,
    down: migration_20261107_010152_shows_episodes.down,
    name: '20261107_010152_shows_episodes',
  },
  {
    up: migration_20261107_010424_fetch_episodes_task.up,
    down: migration_20261107_010424_fetch_episodes_task.down,
    name: '20261107_010424_fetch_episodes_task',
  },
  {
    up: migration_20261109_183933_schedule.up,
    down: migration_20261109_183933_schedule.down,
    name: '20261109_183933_schedule',
  },
  {
    up: migration_20261109_184422_import_ewtn_task.up,
    down: migration_20261109_184422_import_ewtn_task.down,
    name: '20261109_184422_import_ewtn_task',
  },
  {
    up: migration_20261109_203825_local_live_flag.up,
    down: migration_20261109_203825_local_live_flag.down,
    name: '20261109_203825_local_live_flag',
  },
  {
    up: migration_20261110_150458_one_off_ranges_ewtn.up,
    down: migration_20261110_150458_one_off_ranges_ewtn.down,
    name: '20261110_150458_one_off_ranges_ewtn',
  },
  {
    up: migration_20261111_200934_show_callin_ewtn.up,
    down: migration_20261111_200934_show_callin_ewtn.down,
    name: '20261111_200934_show_callin_ewtn',
  },
  {
    up: migration_20261111_205528_show_networks.up,
    down: migration_20261111_205528_show_networks.down,
    name: '20261111_205528_show_networks',
  },
  {
    up: migration_20261112_012136_site_pages.up,
    down: migration_20261112_012136_site_pages.down,
    name: '20261112_012136_site_pages',
  },
  {
    up: migration_20261112_013024_site_menu.up,
    down: migration_20261112_013024_site_menu.down,
    name: '20261112_013024_site_menu',
  },
  {
    up: migration_20261113_235711_staff_directory.up,
    down: migration_20261113_235711_staff_directory.down,
    name: '20261113_235711_staff_directory',
  },
  {
    up: migration_20261114_181532_page_layout.up,
    down: migration_20261114_181532_page_layout.down,
    name: '20261114_181532_page_layout',
  },
  {
    up: migration_20261114_192702_footer_top.up,
    down: migration_20261114_192702_footer_top.down,
    name: '20261114_192702_footer_top',
  },
  {
    up: migration_20261114_195304_editor_autosave.up,
    down: migration_20261114_195304_editor_autosave.down,
    name: '20261114_195304_editor_autosave',
  },
  {
    up: migration_20261115_231029_show_extras.up,
    down: migration_20261115_231029_show_extras.down,
    name: '20261115_231029_show_extras',
  },
  {
    up: migration_20261116_180135_edit_log.up,
    down: migration_20261116_180135_edit_log.down,
    name: '20261116_180135_edit_log',
  },
  {
    up: migration_20261117_170817_forms.up,
    down: migration_20261117_170817_forms.down,
    name: '20261117_170817_forms',
  },
  {
    up: migration_20261117_205332_form_email_retry_task.up,
    down: migration_20261117_205332_form_email_retry_task.down,
    name: '20261117_205332_form_email_retry_task',
  },
  {
    up: migration_20261117_230802_form_response_retention.up,
    down: migration_20261117_230802_form_response_retention.down,
    name: '20261117_230802_form_response_retention',
  },
  {
    up: migration_20261118_013029_produced_by.up,
    down: migration_20261118_013029_produced_by.down,
    name: '20261118_013029_produced_by',
  },
  {
    up: migration_20261118_013217_show_airtimes.up,
    down: migration_20261118_013217_show_airtimes.down,
    name: '20261118_013217_show_airtimes',
  },
  {
    up: migration_20261118_015357_drop_slots_and_kind.up,
    down: migration_20261118_015357_drop_slots_and_kind.down,
    name: '20261118_015357_drop_slots_and_kind',
  },
  {
    up: migration_20261118_030937_prayer_intentions.up,
    down: migration_20261118_030937_prayer_intentions.down,
    name: '20261118_030937_prayer_intentions',
  },
  {
    up: migration_20261118_191530_events_calendar.up,
    down: migration_20261118_191530_events_calendar.down,
    name: '20261118_191530_events_calendar',
  },
  {
    up: migration_20261118_235011_event_address.up,
    down: migration_20261118_235011_event_address.down,
    name: '20261118_235011_event_address',
  },
  {
    up: migration_20261119_175003_contributor_role.up,
    down: migration_20261119_175003_contributor_role.down,
    name: '20261119_175003_contributor_role',
  },
  {
    up: migration_20261119_175137_news.up,
    down: migration_20261119_175137_news.down,
    name: '20261119_175137_news',
  },
  {
    up: migration_20261119_175652_news_task.up,
    down: migration_20261119_175652_news_task.down,
    name: '20261119_175652_news_task',
  },
  {
    up: migration_20261119_180555_news_reflections.up,
    down: migration_20261119_180555_news_reflections.down,
    name: '20261119_180555_news_reflections',
  },
  {
    up: migration_20261119_191951_user_photo.up,
    down: migration_20261119_191951_user_photo.down,
    name: '20261119_191951_user_photo',
  },
  {
    up: migration_20261119_203412_overflow_stream.up,
    down: migration_20261119_203412_overflow_stream.down,
    name: '20261119_203412_overflow_stream',
  },
  {
    up: migration_20261119_222700_local_observances.up,
    down: migration_20261119_222700_local_observances.down,
    name: '20261119_222700_local_observances',
  },
  {
    up: migration_20261123_153050_pledge_drive.up,
    down: migration_20261123_153050_pledge_drive.down,
    name: '20261123_153050_pledge_drive',
  },
  {
    up: migration_20261123_231109_photo_suite.up,
    down: migration_20261123_231109_photo_suite.down,
    name: '20261123_231109_photo_suite',
  },
  {
    up: migration_20261124_173135_design_pass_2.up,
    down: migration_20261124_173135_design_pass_2.down,
    name: '20261124_173135_design_pass_2',
  },
  {
    up: migration_20261124_222951_announcement_bar.up,
    down: migration_20261124_222951_announcement_bar.down,
    name: '20261124_222951_announcement_bar',
  },
  {
    up: migration_20261125_031149_announcement_styles.up,
    down: migration_20261125_031149_announcement_styles.down,
    name: '20261125_031149_announcement_styles',
  },
  {
    up: migration_20261130_223206_home_hero_copy.up,
    down: migration_20261130_223206_home_hero_copy.down,
    name: '20261130_223206_home_hero_copy',
  },
  {
    up: migration_20261207_184616_off_air_shows.up,
    down: migration_20261207_184616_off_air_shows.down,
    name: '20261207_184616_off_air_shows'
  },
];

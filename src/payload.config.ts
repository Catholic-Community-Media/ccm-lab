import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import { migrations } from './migrations'
import sharp from 'sharp'
import { s3Storage } from '@payloadcms/storage-s3'
import { formBuilderPlugin } from '@payloadcms/plugin-form-builder'
import { emailAdapterFromEnv, formBuilderOptions } from './lib/forms/plugin'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Shows } from './collections/Shows'
import { ShowExtras } from './collections/ShowExtras'
import { Networks } from './collections/Networks'
import { Pages } from './collections/Pages'
import { MenuLinks } from './collections/MenuLinks'
import { SystemPages } from './collections/SystemPages'
import { StaffSections } from './collections/StaffSections'
import { Staff } from './collections/Staff'
import { Episodes } from './collections/Episodes'
import { ScheduleOverrides } from './collections/ScheduleOverrides'
import { EditLog } from './collections/EditLog'
import { Intentions } from './collections/Intentions'
import { Events } from './collections/Events'
import { EventFiles } from './collections/EventFiles'
import { NewsSections } from './collections/NewsSections'
import { NewsFeeds } from './collections/NewsFeeds'
import { WireItems } from './collections/WireItems'
import { NewsStories } from './collections/NewsStories'
import { LocalObservances } from './collections/LocalObservances'
import { PledgeDrives } from './collections/PledgeDrives'
import { PledgeShoutouts } from './collections/PledgeShoutouts'
import { PledgeMatches } from './collections/PledgeMatches'
import { LabStatus } from './globals/LabStatus'
import { Markets } from './globals/Markets'
import { SiteSettings } from './globals/SiteSettings'
import { Navigation } from './globals/Navigation'
import { SiteMenu } from './globals/SiteMenu'
import { EwtnSchedule } from './globals/EwtnSchedule'
import { StaffPage } from './globals/StaffPage'
import { FooterTop } from './globals/FooterTop'
import { Announcement } from './globals/Announcement'
import { announcementPublicEndpoint } from './endpoints/announcement'
import { PrayerSettings } from './globals/PrayerSettings'
import { newsImageEndpoint, newsImagePreviewEndpoint } from './endpoints/newsImage'
import { PhotoGraphics } from './globals/PhotoGraphics'
import { EventSettings } from './globals/EventSettings'
import { heartbeatTask } from './jobs/heartbeat'
import { fetchEpisodesTask } from './jobs/fetchEpisodes'
import { importEwtnTask } from './jobs/importEwtn'
import { formEmailRetryTask } from './jobs/formEmailRetry'
import { purgeFormResponsesTask } from './jobs/purgeFormResponses'
import { prayerTask } from './jobs/prayer'
import { eventsTask } from './jobs/events'
import { newsTask } from './jobs/news'
import { pledgeTask } from './jobs/pledge'
import { pledgeDriveEndpoint, pledgeLiveEndpoint, pledgeMatchEndpoint, pledgeNewDriveEndpoint, pledgePublicEndpoint, pledgeUnlockEndpoint, pledgeVolunteerShoutoutEndpoint } from './endpoints/pledge'
import { wireActionEndpoint, wireStoryEndpoint } from './endpoints/news'
import { hasRole } from './access/roles'
import { cronEndpoint } from './endpoints/cron'
import { scheduleEndpoint } from './endpoints/schedule'
import { importEwtnNowEndpoint } from './endpoints/importEwtnNow'
import { securePageUnlockEndpoint } from './endpoints/securePage'
import { pageEditorSaveEndpoint } from './endpoints/pageEditor'
import { airtimeEndpoint } from './endpoints/airtime'
import { prayerSubmitEndpoint, prayerRecentEndpoint, prayerXlsxEndpoint, prayerEmailListEndpoint } from './endpoints/prayer'
import { formSubmitEndpoint } from './endpoints/formSubmit'
import { formResponsesXlsxEndpoint } from './endpoints/formResponsesXlsx'
import { litRangeEndpoint } from './endpoints/liturgy'
import { siteMenuTreeEndpoint, siteMenuCreateCardEndpoint } from './endpoints/siteMenu'
import { eventSubmitEndpoint, eventRangeEndpoint, eventIcsEndpoint, eventAdminRangeEndpoint, eventQuickEndpoint, eventMoveEndpoint, eventDeleteEndpoint, eventUseImageEndpoint } from './endpoints/eventCalendar'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    avatar: { Component: '/components/admin/account/StaffAvatar#StaffAvatar' },
    meta: { titleSuffix: ' · CCM Staff', icons: [{ rel: 'icon', type: 'image/svg+xml', url: '/brand/ccm-mark.svg' }] },
    components: {
      graphics: { Logo: '/components/admin/brand/Logo#Logo', Icon: '/components/admin/brand/Logo#Icon' },
      views: {
        dashboard: { Component: '/components/admin/home/HomeView#HomeView' },
        schedule: { Component: '/components/admin/ScheduleView#ScheduleView', path: '/schedule' },
        site: { Component: '/components/admin/site/SiteBoard#SiteBoard', path: '/site' },
        pageEditor: { Component: '/components/admin/pageEditor/PageEditorView#PageEditorView', path: '/page-editor' },
        showPages: { Component: '/components/admin/showPages/ShowPagesView#ShowPagesView', path: '/show-pages' },
        formResponses: { Component: '/components/admin/forms/ResponsesView#ResponsesView', path: '/forms/responses' },
        prayer: { Component: '/components/admin/prayer/PrayerView#PrayerView', path: '/prayer', exact: true },
        pledge: { Component: '/components/admin/pledge/PledgeView#PledgeView', path: '/pledge', exact: true },
        events: { Component: '/components/admin/events/EventsView#EventsView', path: '/events', exact: true },
        wire: { Component: '/components/admin/news/WireView#WireView', path: '/wire', exact: true },
        prayerPrint: { Component: '/components/admin/prayer/PrayerPrintView#PrayerPrintView', path: '/prayer/print', exact: true },
        pagesPicker: { Component: '/components/admin/picker/PickerView#PickerView', path: '/pages-picker' },
      },
      Nav: '/components/admin/nav/StaffNav#StaffNav',
      beforeNavLinks: ['/components/admin/nav/StaffNavLinks#StaffNavLinks'],
    },
  },
  collections: [Users, Media, Shows, ShowExtras, Networks, Episodes, ScheduleOverrides, Pages, MenuLinks, SystemPages, Staff, StaffSections, EditLog, Intentions, Events, EventFiles, NewsSections, NewsFeeds, WireItems, NewsStories, LocalObservances, PledgeDrives, PledgeShoutouts, PledgeMatches],
  globals: [LabStatus, Markets, SiteSettings, Navigation, SiteMenu, EwtnSchedule, StaffPage, FooterTop, Announcement, PrayerSettings, EventSettings, PhotoGraphics],
  jobs: { tasks: [heartbeatTask, fetchEpisodesTask, importEwtnTask, formEmailRetryTask, purgeFormResponsesTask, prayerTask, eventsTask, newsTask, pledgeTask], access: { run: ({ req }) => hasRole(req.user, 'admin'), queue: ({ req }) => hasRole(req.user, 'admin'), cancel: ({ req }) => hasRole(req.user, 'admin') } },
  endpoints: [cronEndpoint, scheduleEndpoint, importEwtnNowEndpoint, siteMenuTreeEndpoint, siteMenuCreateCardEndpoint, securePageUnlockEndpoint, pageEditorSaveEndpoint, formSubmitEndpoint, formResponsesXlsxEndpoint, airtimeEndpoint, prayerSubmitEndpoint, prayerRecentEndpoint, prayerXlsxEndpoint, prayerEmailListEndpoint, eventSubmitEndpoint, eventRangeEndpoint, eventIcsEndpoint, eventAdminRangeEndpoint, eventQuickEndpoint, eventMoveEndpoint, eventDeleteEndpoint, eventUseImageEndpoint, wireActionEndpoint, wireStoryEndpoint, litRangeEndpoint, pledgePublicEndpoint, pledgeLiveEndpoint, pledgeDriveEndpoint, pledgeMatchEndpoint, pledgeNewDriveEndpoint, pledgeUnlockEndpoint, pledgeVolunteerShoutoutEndpoint, newsImagePreviewEndpoint, newsImageEndpoint, announcementPublicEndpoint],
  email: emailAdapterFromEnv(process.env),
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URI || '',
    },
    prodMigrations: migrations,
  }),
  sharp,
  plugins: [
    s3Storage({
      collections: { media: true, eventFiles: { prefix: 'event-files' } },
      bucket: process.env.R2_BUCKET || '',
      config: {
        endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
        region: 'auto',
        forcePathStyle: true,
        credentials: {
          accessKeyId: process.env.R2_ACCESS_KEY_ID || '',
          secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || '',
        },
      },
    }),
    formBuilderPlugin(formBuilderOptions),
  ],
})

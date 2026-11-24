import { Bell, Calendar, Church, Clock, CloudRain, Heart, Info, Megaphone, Mic, PartyPopper, Phone, Radio, TriangleAlert, Tv, type LucideIcon } from 'lucide-react'
import type { AnnouncementIcon } from '@/lib/announcement/iconOptions'

/** The 14 curated Lucide icons (named imports, so only these ship; inline SVG, self-hosted). */
export const ANNOUNCEMENT_ICON_COMPONENTS: Record<Exclude<AnnouncementIcon, 'none'>, LucideIcon> = {
  info: Info, alert: TriangleAlert, calendar: Calendar, clock: Clock, radio: Radio, watch: Tv, mic: Mic, heart: Heart,
  church: Church, weather: CloudRain, megaphone: Megaphone, bell: Bell, phone: Phone, celebrate: PartyPopper,
}

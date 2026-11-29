import { MessageCircle } from 'lucide-react'
import { translate } from '../../i18n/strings'
import { usePreferencesStore } from '../../store/preferences-store'
import type { BrokerProfile } from '../../types/showcase'

export function BrokerCard({ broker }: { broker: BrokerProfile }) {
  const locale = usePreferencesStore((state) => state.locale)
  return (
    <div className="glass rise absolute bottom-6 start-4 flex max-w-xs items-center gap-4 rounded-3xl p-4">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-brass/50 bg-brass/10 font-display text-xl text-brass">
        {broker.agency.charAt(0)}
      </div>
      <div className="min-w-0">
        <p className="eyebrow">{translate('presentedBy', locale)}</p>
        <p className="truncate font-display text-lg leading-tight">{broker.agency}</p>
        <a
          href={`https://wa.me/${broker.whatsapp}`}
          target="_blank"
          rel="noreferrer"
          className="mt-1 inline-flex items-center gap-1.5 text-xs text-patina hover:underline"
        >
          <MessageCircle size={13} /> {broker.advisor}
        </a>
      </div>
    </div>
  )
}

// Status bar indicators, based on hermes-model-usage-status by Wooho Park (MIT). See THIRD_PARTY_NOTICES.md.
import {
  cn,
  host,
  Codicon,
  DropdownMenuItem,
  queryClient,
  STATUSBAR_AREAS,
  useQuery
} from '@hermes/plugin-sdk'
import { useState } from 'react'
import { jsx, jsxs } from 'react/jsx-runtime'

const DATA_CONTRACT_VERSION = 5
const QUERY_KEY = ['usage-center-quota', DATA_CONTRACT_VERSION]
let rest = null

const PROVIDER_NAMES = { claude: 'Anthropic', codex: 'OpenAI', antigravity: 'Antigravity' }

function providerName(providerId) {
  return PROVIDER_NAMES[providerId] || providerId
}

// Official brand marks, inlined so the status bar needs no network or icon font.
const BRANDS = {
  claude: {
    viewBox: '0 0 24 24',
    d: 'M17.3041 3.541h-3.6718l6.696 16.918H24Zm-10.6082 0L0 20.459h3.7442l1.3693-3.5527h7.0052l1.3693 3.5528h3.7442L10.5363 3.5409Zm-.3712 10.2232 2.2914-5.9456 2.2914 5.9456Z'
  },
  codex: {
    viewBox: '1.68 1.75 16.65 16.5',
    d: 'M11.248 18.25q-.825 0-1.568-.314a4.3 4.3 0 0 1-1.32-.874 4 4 0 0 1-1.304.214 4 4 0 0 1-2.046-.544 4.27 4.27 0 0 1-1.518-1.485 4 4 0 0 1-.56-2.095q0-.48.131-1.04A4.4 4.4 0 0 1 2.04 10.71a4.07 4.07 0 0 1 .017-3.4 4.2 4.2 0 0 1 1.056-1.418 3.8 3.8 0 0 1 1.6-.842 3.9 3.9 0 0 1 .76-1.683q.593-.759 1.451-1.188a4.04 4.04 0 0 1 1.832-.429q.825 0 1.567.313.742.314 1.32.875a4 4 0 0 1 1.304-.215q1.106 0 2.046.545a4.14 4.14 0 0 1 1.501 1.485q.578.941.578 2.095 0 .48-.132 1.04.66.61 1.023 1.419.363.792.363 1.666 0 .892-.38 1.717a4.3 4.3 0 0 1-1.072 1.435 3.8 3.8 0 0 1-1.584.825 3.8 3.8 0 0 1-.775 1.683 4.06 4.06 0 0 1-1.436 1.188 4.04 4.04 0 0 1-1.832.429m-4.076-2.062q.825 0 1.435-.347l3.103-1.782a.36.36 0 0 0 .164-.313v-1.42L7.881 14.62a.67.67 0 0 1-.726 0l-3.118-1.798a.5.5 0 0 1-.017.115v.198q0 .841.396 1.551.413.693 1.139 1.089a3.2 3.2 0 0 0 1.617.412m.165-2.69a.4.4 0 0 0 .181.05q.083 0 .165-.05l1.238-.71-3.977-2.31a.7.7 0 0 1-.363-.643v-3.58q-.825.362-1.32 1.122a2.9 2.9 0 0 0-.495 1.65q0 .809.413 1.55.412.743 1.072 1.123zm3.91 3.663q.875 0 1.585-.396a2.96 2.96 0 0 0 1.534-2.64v-3.564a.32.32 0 0 0-.165-.297l-1.254-.726v4.604a.7.7 0 0 1-.363.643l-3.119 1.799a3 3 0 0 0 1.783.577m.627-6.039V8.878L10.01 7.822 8.129 8.878v2.244l1.881 1.056zM7.057 5.859a.7.7 0 0 1 .363-.644l3.119-1.798a3 3 0 0 0-1.782-.578q-.874 0-1.584.396A2.96 2.96 0 0 0 6.05 4.324a3.07 3.07 0 0 0-.396 1.551v3.547q0 .199.165.314l1.237.726zm8.383 7.887q.825-.364 1.303-1.123.495-.758.495-1.65a3.15 3.15 0 0 0-.412-1.55q-.413-.743-1.073-1.123l-3.086-1.782q-.099-.065-.181-.049a.3.3 0 0 0-.165.05l-1.238.692 3.993 2.327a.6.6 0 0 1 .264.264.64.64 0 0 1 .1.363zm-3.317-8.382a.63.63 0 0 1 .726 0l3.135 1.831v-.297q0-.792-.396-1.501a2.86 2.86 0 0 0-1.105-1.155q-.71-.43-1.65-.43-.825 0-1.436.347L8.294 5.941a.36.36 0 0 0-.165.314v1.418z'
  },
  antigravity: {
    viewBox: '0 0 24 24',
    d: 'M11.04 19.32Q12 21.51 12 24q0-2.49.93-4.68.96-2.19 2.58-3.81t3.81-2.55Q21.51 12 24 12q-2.49 0-4.68-.93a12.3 12.3 0 0 1-3.81-2.58 12.3 12.3 0 0 1-2.58-3.81Q12 2.49 12 0q0 2.49-.96 4.68-.93 2.19-2.55 3.81a12.3 12.3 0 0 1-3.81 2.58Q2.49 12 0 12q2.49 0 4.68.96 2.19.93 3.81 2.55t2.55 3.81'
  }
}

function BrandIcon({ providerId }) {
  const brand = BRANDS[providerId]
  return brand
    ? jsx('svg', {
        viewBox: brand.viewBox,
        fill: 'currentColor',
        'aria-hidden': 'true',
        className: 'shrink-0',
        style: { width: '13px', height: '13px' },
        children: jsx('path', { d: brand.d })
      })
    : null
}

const TONES = { good: '#7fba87', warn: '#d3a24d', bad: '#ce6a5c', idle: '#8b9197' }

function toneColor(value) {
  if (!Number.isFinite(value)) return TONES.idle
  if (value >= 50) return TONES.good
  if (value >= 20) return TONES.warn
  return TONES.bad
}

function bindRest(value) {
  rest = value
  return () => {
    rest = null
  }
}

function call(path, options) {
  return rest ? rest(path, options) : Promise.reject(new Error('model usage API unavailable'))
}

function useUsage() {
  return useQuery({
    queryFn: () => call('/usage'),
    queryKey: QUERY_KEY,
    refetchInterval: 60_000,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
    staleTime: 45_000
  })
}

function percent(value) {
  return Number.isFinite(value) ? `${value}%` : '—'
}

const ACCENTS = { codex: '#76ceaf', claude: '#ed9977', antigravity: '#96a7fa' }
const PERIODS = [300, 10080]
const exact = n => Number.isFinite(n) ? `${n}%` : '—'
const valid = w => Number.isFinite(w?.remaining_percent) && w.remaining_percent >= 0 &&
  w.remaining_percent <= 100 && !(w.resets_at > 0 && w.resets_at <= Date.now()/1000)
// Keep the last real reading for 15 minutes when a refresh fails.
const fresh = p => ['current', 'stale'].includes(p?.status) && Number.isFinite(p.observed_at) &&
  Date.now()/1000 - p.observed_at <= 900
function limitNote(p) {
  const hit = fresh(p) ? (p.windows || []).filter(w => valid(w) && w.remaining_percent === 0 && w.resets_at > 0) : []
  if (!hit.length) return null
  const w = hit.reduce((a, b) => a.resets_at > b.resets_at ? a : b)
  const options = { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }
  if (w.duration_minutes > 1440) options.weekday = 'short'
  return `Limit reached · resets ${new Date(w.resets_at * 1000).toLocaleString('en-GB', options)}`
}
function quota(p, minutes) {
  const w = p?.windows?.find(x => x.duration_minutes === minutes)
  return fresh(p) && valid(w) ? w.remaining_percent : null
}
function compactLabel(providerId, provider) {
  const name = providerName(providerId), color = ACCENTS[providerId]
  const values = PERIODS.map(m => quota(provider, m))
  const label = `${name} · Session ${exact(values[0])} · Weekly ${exact(values[1])} remaining` +
    (!fresh(provider) ? ' · Check freshness' : '')
  return jsxs('span', {
    title: name, 'aria-label': label, 'data-uc-dim': provider?.status !== 'current',
    style: {opacity: provider?.status === 'current' ? 1 : 0.65, display:'inline-flex', alignItems:'center', gap:6, height:16, transform:'translateY(2px)', color, whiteSpace:'nowrap'},
    children: [
      jsx(BrandIcon, {providerId}),
      jsx('span', {style:{display:'grid', gap:3, width:46}, children:values.map((v,i) =>
        jsx('span', {
          'data-uc-rail': PERIODS[i], 'data-pct':v, 'aria-hidden':true,
          style: {display:'block', borderRadius:4, width:'100%', height:i?2:4, overflow:'hidden',
            background:v==null?'repeating-linear-gradient(90deg,#616871 0 3px,transparent 3px 6px)':'var(--ui-stroke-secondary,#363b42)'},
          children:jsx('span',{style:{display:'block',width:`${v??0}%`,height:'100%',background:color,opacity:i ? 0.83 : 1,borderRadius:4}})
        }, PERIODS[i]))}),
      jsx('span', {style:{font:'11px Menlo, monospace',fontVariantNumeric:'tabular-nums',color:'var(--ui-text-secondary,#c9d0d7)'},children:percent(values[0])})
    ]
  })
}

function QuickMenu({providerId}) {
  return jsxs('div', {
    style:{width:'min(340px, calc(100vw - 28px))', maxHeight:'min(580px, calc(100vh - 60px))', overflowY:'auto',fontSize:12},
    children:[
      jsx(ProviderMenu,{providerId}),
      jsx(DropdownMenuItem,{
        style:{display:'flex',alignItems:'center',justifyContent:'space-between',cursor:'pointer',padding:'10px 13px',borderTop:'1px solid var(--ui-stroke-secondary,#30343a)',color:'var(--ui-text-primary,#e5e6e8)'},
        onSelect:()=>host.navigate('/usage-center'),
        children:jsx('span',{children:'Open Usage Center'})
      })
    ]
  })
}

function dateTime(epoch) {
  if (!Number.isFinite(epoch) || epoch <= 0) {
    return 'Reset unavailable'
  }
  return new Date(epoch * 1000).toLocaleString('en-GB', {

    dateStyle: 'medium',
    timeStyle: 'short'
  })
}

function countdown(epoch) {
  if (!Number.isFinite(epoch) || epoch <= 0) return 'reset unavailable'
  const seconds = Math.max(0, Math.floor(epoch - Date.now() / 1000))
  if (!seconds) return 'reset now'
  if (seconds < 60) return '<1m'
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  if (days) return `${days}d ${hours}h`
  if (hours) return `${hours}h ${minutes}m`
  return `${minutes}m`
}

function age(epoch) {
  if (!Number.isFinite(epoch) || epoch <= 0) {
    return 'Never observed'
  }
  const seconds = Math.max(0, Math.floor(Date.now() / 1000 - epoch))
  if (seconds < 60) return 'Observed just now'
  if (seconds < 3600) return `Observed ${Math.floor(seconds / 60)}m ago`
  if (seconds < 86400) return `Observed ${Math.floor(seconds / 3600)}h ago`
  return `Observed ${Math.floor(seconds / 86400)}d ago`
}

function errorText(providerId, provider) {
  if (provider?.status === 'current') return null
  const messages = {
    authentication_required: 'Claude rejected the saved authentication. Sign in again to refresh usage.',
    observation_stale: 'Claude has not supplied a newer structured observation yet.',
    observation_unavailable: 'Use Claude Code normally once to populate its provider-native meters.',
    provider_unavailable: 'The provider usage surface could not be refreshed.',
    refresh_unavailable: 'A refresh is already unavailable.',
    expired: 'The previous observation passed its reset time and was discarded.',
    antigravity_sign_in_required: 'agy is signed out. Run: hermes auth add antigravity-oauth',
    antigravity_not_installed: 'The agy CLI is not installed. Install it from antigravity.google/cli.',
    antigravity_usage_unavailable: 'agy could not report usage. Try Refresh.'
  }
  return messages[provider?.error_code] || provider?.status || 'unavailable'
}

function WindowRow({ window, providerId }) {
  const title = window.duration_minutes === 300 ? 'Session remaining' : window.duration_minutes === 10080 ? 'Weekly remaining' : window.label
  if (!valid(window)) window = {...window,remaining_percent:null}
  const color = ACCENTS[providerId] || toneColor(window.remaining_percent)
  const width = Number.isFinite(window.remaining_percent)
    ? Math.max(0, Math.min(100, window.remaining_percent))
    : 0
  return jsxs('div', {
    className: 'py-1',
    children: [
      jsxs('div', {
        className: 'flex items-start justify-between gap-4',
        style: {display:'flex', justifyContent:'space-between', gap:12},
        children: [
          jsx('div', { className: 'font-medium text-foreground', children: title }),
          jsx('div', {
            className: 'shrink-0 tabular-nums',
            style: { color },
            children: exact(window.remaining_percent)
          })
        ]
      }),
      jsx('div', {
        className: 'text-[0.6875rem] text-(--ui-text-tertiary)',
        children: `${dateTime(window.resets_at)} · ${countdown(window.resets_at)}`
      }),
      jsx('div', {
        className: 'mt-1.5 h-[3px] w-full overflow-hidden rounded-sm bg-(--ui-stroke-secondary)',
        children: jsx('div', {
          className: 'h-full rounded-sm',
          style: { width: `${width}%`, backgroundColor: color, opacity: 0.75 }
        })
      })
    ]
  })
}

function ProviderDetails({
  providerId,
  provider,
  generatedAt,
  onReauthenticate,
  onRefresh,
  reauthenticating,
  reauthenticationMessage,
  refreshError,
  refreshing
}) {
  const name = providerName(providerId)
  const windows = Array.isArray(provider?.windows) ? provider.windows : []
  const modelLimits = Array.isArray(provider?.model_limits) ? provider.model_limits : []
  const issue = limitNote(provider) || (fresh(provider) && provider.error_code === 'provider_unavailable'
    ? 'Latest refresh failed · Showing the last reading' : errorText(providerId, provider)) || (!fresh(provider) ? 'Stale · Last known readings only' : null)

  return jsxs('div', {
    style:{padding:13,display:'grid',gap:10,fontSize:12},
    children: [
      jsxs('div', {
        className: 'flex items-center justify-between gap-3',
        style: {display:'flex', alignItems:'center', justifyContent:'space-between'},
        children: [
          jsxs('div', {
            children: [
              jsxs('div', {
                className: 'font-medium text-foreground inline-flex items-center gap-1.5',
                style: {display:'inline-flex',alignItems:'center',gap:6},
                children: [jsx(BrandIcon, { providerId }), `${name} usage`]
              }),
              jsx('div', {
                className: 'text-[0.6875rem] text-(--ui-text-tertiary)',
                children: `${age(provider?.observed_at || generatedAt)}`
              })
            ]
          }),
          jsxs(DropdownMenuItem, {
            'aria-label': `Refresh ${name} usage`,
            className: cn(
              'inline-flex items-center gap-1 rounded px-2 py-1 transition-colors',
              'text-(--ui-text-tertiary) hover:bg-(--chrome-action-hover) hover:text-foreground',
              'disabled:cursor-wait disabled:opacity-60'
            ),
            disabled: refreshing,
            onSelect: event => {
              event.preventDefault()
              void onRefresh()
            },
            children: [
              jsx(Codicon, { name: refreshing ? 'loading' : 'refresh', size: '0.75rem' }),
              refreshing ? 'Refreshing' : 'Refresh'
            ]
          })
        ]
      }),
      issue
        ? jsx('div', {
            className: 'rounded border border-(--ui-stroke-secondary) p-2 text-(--ui-text-secondary)',
            children: issue
          })
        : null,
      refreshError
        ? jsx('div', {
            className: 'rounded border border-(--ui-stroke-secondary) p-2 text-(--ui-text-secondary)',
            children: refreshError
          })
        : null,
      provider?.authentication?.state === 'required'
        ? jsxs('div', {
            className: 'space-y-2 rounded border border-(--ui-stroke-secondary) p-2',
            children: [
              jsx('div', {
                className: 'text-(--ui-text-secondary)',
                children: `${name} authentication is required.`
              }),
              jsxs(DropdownMenuItem, {
                'aria-label': `Reauthenticate ${name}`,
                className: cn(
                  'inline-flex items-center gap-1 rounded border border-(--ui-stroke-secondary) px-2 py-1',
                  'text-foreground hover:bg-(--chrome-action-hover)',
                  'disabled:cursor-wait disabled:opacity-60'
                ),
                disabled: reauthenticating,
                onSelect: event => {
                  event.preventDefault()
                  void onReauthenticate()
                },
                children: reauthenticating ? 'Opening Terminal…' : `Reauthenticate ${name}`
              }),
              reauthenticationMessage
                ? jsx('div', {
                    className: 'text-[0.6875rem] text-(--ui-text-tertiary)',
                    children: reauthenticationMessage
                  })
                : null
            ]
          })
        : null,
      windows.length
        ? jsx('div', {
            className: 'divide-y divide-(--ui-stroke-secondary)',
            children: [...windows].sort((a,b)=>a.duration_minutes-b.duration_minutes).map(window => jsx(WindowRow, { window, providerId }, window.id))
          })
        : jsx('div', {
            className: 'py-2 text-(--ui-text-tertiary)',
            children: `${name} usage is unavailable.`
          }),
      modelLimits.map(model =>
        jsxs('div', {
          className: 'border-t border-(--ui-stroke-secondary) pt-2',
          children: [
            jsx('div', {
              className: 'pb-1 font-medium text-(--ui-text-secondary)',
              children: model.label
            }),
            jsx('div', {
              className: 'divide-y divide-(--ui-stroke-secondary)',
              children: model.windows.map(window => jsx(WindowRow, { window, providerId }, window.id))
            })
          ]
        }, model.id)
      ),
      provider?.source
        ? jsx('div', {
            className: 'border-t border-(--ui-stroke-secondary) pt-2 text-[0.625rem] text-(--ui-text-quaternary)',
            children: provider.source
          })
        : null
    ]
  })
}

function ProviderLabel({ providerId }) {
  const { data, isLoading, isError } = useUsage()
  const provider = data?.providers?.[providerId]

  return isLoading
    ? jsxs('span', { className: 'inline-flex items-center gap-1.5', children: [jsx(BrandIcon, { providerId }), '…'] })
    : compactLabel(providerId, isError && provider ? {...provider, status: 'stale'} : provider)
}

function ProviderMenu({ providerId }) {
  const { data, isLoading, isError } = useUsage()
  const [refreshing, setRefreshing] = useState(false)
  const [refreshError, setRefreshError] = useState(null)
  const [reauthenticating, setReauthenticating] = useState(false)
  const [reauthenticationMessage, setReauthenticationMessage] = useState(null)
  const provider = data?.providers?.[providerId]

  const refresh = async () => {
    if (refreshing) return
    setRefreshing(true)
    setRefreshError(null)
    try {
      const next = await call('/refresh', { method: 'POST' })
      queryClient.setQueryData(QUERY_KEY, next)
    } catch (error) {
      const msg = String(error?.message || error || '')
      if (msg.includes('404') || msg.includes('Plugin not found')) {
        setRefreshError('Plugin is not enabled in the focused bot profile. Switch to default or enable usage-center for this profile.')
      } else {
        setRefreshError('Refresh failed. Try again.')
      }
    } finally {
      setRefreshing(false)
    }
  }

  const reauthenticate = async () => {
    if (reauthenticating) return
    setReauthenticating(true)
    setReauthenticationMessage(null)
    try {
      await call(`/authentication/${providerId}`, { method: 'POST' })
      queryClient.invalidateQueries({ queryKey: QUERY_KEY })
      setReauthenticationMessage('Continue in Terminal, then select Refresh.')
    } catch (_error) {
      setReauthenticationMessage('Could not open the provider login. Try again or use the provider CLI.')
    } finally {
      setReauthenticating(false)
    }
  }

  return jsx(ProviderDetails, {
    generatedAt: data?.generated_at,
    onReauthenticate: reauthenticate,
    onRefresh: refresh,
    provider: isLoading ? null : isError ? {...provider,status:'stale'} : provider,
    providerId,
    reauthenticating,
    reauthenticationMessage,
    refreshError,
    refreshing
  })
}

function statusItem({ id, providerId, toggleLabel }) {
  return {
    id,
    label: jsx(ProviderLabel, { providerId }),
    menuAlign: 'end',
    menuClassName: 'w-auto p-0',
    menuContent: jsx(QuickMenu, { providerId }),
    title: providerName(providerId),
    toggleLabel,
    variant: 'menu'
  }
}

export function registerStatusBar(ctx) {
    ctx.onDispose(bindRest(ctx.rest))
    ctx.register({
      id: 'claude',
      area: STATUSBAR_AREAS.right,
      order: 129,
      data: statusItem({
        id: 'usage-center:claude',
        providerId: 'claude',
        toggleLabel: 'Claude model usage'
      })
    })
    ctx.register({
      id: 'codex',
      area: STATUSBAR_AREAS.right,
      order: 128,
      data: statusItem({
        id: 'usage-center:codex',
        providerId: 'codex',
        toggleLabel: 'Codex model usage'
      })
    })
    ctx.register({
      id: 'antigravity',
      area: STATUSBAR_AREAS.right,
      order: 130,
      data: statusItem({
        id: 'usage-center:antigravity',
        providerId: 'antigravity',
        toggleLabel: 'Antigravity (agy) model usage'
      })
    })
}

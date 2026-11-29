import { SegmentedControl } from '../ui/segmented-control'

export type ViewerSource = 'native' | 'webview'

const OPTIONS: readonly { value: ViewerSource; label: string }[] = [
  { value: 'native', label: 'Native' },
  { value: 'webview', label: 'WebView' },
]

interface ViewerSourceToggleProps {
  value: ViewerSource
  onChange: (value: ViewerSource) => void
}

export function ViewerSourceToggle({ value, onChange }: ViewerSourceToggleProps) {
  return <SegmentedControl label="Viewer" options={OPTIONS} value={value} onChange={onChange} />
}

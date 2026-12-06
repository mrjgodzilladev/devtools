import { useState } from 'react'
import DataStudio, { type dataModes } from './DataStudio'
import DiffStudio from './DiffStudio'
import ToolWorkspace from '../tools/ToolWorkspace'
import type { ToolId } from '../tools/registry'
import type { Language } from '../tools/transforms'

const modes: Partial<Record<ToolId, readonly (typeof dataModes)[number][]>> = {
  'json-tree': ['tree'],
  'json-path': ['path'],
  'json-csv': ['json-csv', 'csv-json'],
  'query-string': ['query-build', 'query-read'],
  'string-escape': ['escape', 'unescape'],
  'data-size': ['size'],
}
export default function ToolTab(props: {
  id: ToolId
  language: Language
  initial: string
  copy: (value: string) => void
  feedback: string
  transfer: (value: string, target: string) => void
}) {
  const [left, setLeft] = useState(props.initial)
  const [right, setRight] = useState('')
  const available = modes[props.id]
  if (available)
    return (
      <DataStudio
        language={props.language}
        input={props.initial}
        modes={available}
        copy={props.copy}
        transfer={(text) => props.transfer(text, 'pipeline')}
      />
    )
  if (props.id === 'json-diff' || props.id === 'text-diff')
    return (
      <DiffStudio
        language={props.language}
        fixed={props.id === 'json-diff' ? 'json' : 'text'}
        left={left}
        right={right}
        setLeft={setLeft}
        setRight={setRight}
        copy={props.copy}
      />
    )
  return <ToolWorkspace {...props} />
}

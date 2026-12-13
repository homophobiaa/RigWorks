import { useId } from 'react'
import * as Select from '@radix-ui/react-select'
import { Check, ChevronDown } from 'lucide-react'
import fieldStyles from './Field.module.css'
import styles from './SelectField.module.css'

export interface SelectOption {
  value: string
  label: string
}

interface SelectFieldProps {
  label: string
  hideLabel?: boolean
  value: string
  options: SelectOption[]
  onChange: (value: string) => void
  disabled?: boolean
}

/** Single-choice select on the Radix primitive, styled as DESIGN.md's `select`. */
export function SelectField({ label, hideLabel, value, options, onChange, disabled }: SelectFieldProps) {
  const labelId = useId()
  return (
    <div className={fieldStyles.field}>
      <span className={hideLabel ? 'visually-hidden' : fieldStyles.label} id={labelId}>{label}</span>
      <Select.Root value={value} onValueChange={onChange} disabled={disabled}>
        <Select.Trigger className={styles.trigger} aria-labelledby={labelId}>
          <Select.Value />
          <Select.Icon className={styles.chevron}><ChevronDown aria-hidden="true" /></Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Content className={styles.content} position="popper" sideOffset={4}>
            <Select.Viewport className={styles.viewport}>
              {options.map((option) => (
                <Select.Item key={option.value} value={option.value} className={styles.item}>
                  <Select.ItemText>{option.label}</Select.ItemText>
                  <Select.ItemIndicator className={styles.indicator}><Check aria-hidden="true" /></Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.Viewport>
          </Select.Content>
        </Select.Portal>
      </Select.Root>
    </div>
  )
}

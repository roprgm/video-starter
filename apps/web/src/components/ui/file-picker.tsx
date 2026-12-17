import { FileInput, FileInputDropzone, FileInputTrigger } from '@ui-sdk/react/file-input'
import type { ReactNode } from 'react'
import { buttonClass } from './button'

type FilePickerProps = {
  accept: string
  className: string
  children: ReactNode
  label: string
  disabled: boolean
  onFiles: (files: File[]) => void
  onReject: () => void
}

export function FilePicker({ className, children, label, onFiles, ...props }: FilePickerProps) {
  // The upload queue owns accepted files. Keep the picker ready for another selection.
  return (
    <FileInput multiple value={[]} onValueChange={onFiles} {...props}>
      <FileInputDropzone className={className}>
        {children}
        <FileInputTrigger className={buttonClass('primary')}>{label}</FileInputTrigger>
      </FileInputDropzone>
    </FileInput>
  )
}

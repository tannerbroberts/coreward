export type Child = Node | string

export const element = (tag: string, className = '', ...children: Child[]): HTMLElement => {
  const node = document.createElement(tag)
  if (className) node.className = className
  node.append(...children)
  return node
}

export const action = (label: string, onPress: () => void, primary = false): HTMLButtonElement => {
  const button = element('button', primary ? 'action primary' : 'action', label) as HTMLButtonElement
  button.type = 'button'
  button.addEventListener('click', onPress)
  return button
}

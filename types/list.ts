export interface ListItem {
  id: string
  text: string
  done: boolean
}

export interface List {
  id: string
  name: string
  items: ListItem[]
}

import type { MenuData, MenuEvent, MenuItem, MenuTree, Rgb, UiClientExports } from '@openv/contracts';

type Item<T extends MenuItem['type']> = Extract<MenuItem, { type: T }>;
type Options<T extends MenuItem['type']> = Omit<Item<T>, 'type' | 'id' | 'label'>;
type KeysOfUnion<T> = T extends unknown ? keyof T : never;
/** Fields to change on an item (`update`); checked by openv-ui against the item's type. */
export type MenuPatch = Partial<Record<Exclude<KeysOfUnion<MenuItem>, 'id' | 'type'>, unknown>>;

export interface MenuHandlers {
  /** The player entered this menu (`back` when returning to it). */
  onOpen?: (back: boolean) => void;
  /** The menu closed (Escape, `close()`, logout, a new menu). */
  onClose?: () => void;
}

/**
 * Sandbox's `sandbox-menu` (docs/reference/ui.md): build it, then `show()`. Item ids are `<menu id>-item<n>`, as in
 * Sandbox. Values reach the callbacks only after openv-ui has checked them against the item.
 */
export class UiMenu {
  readonly items: MenuItem[] = [];
  private readonly handlers = new Map<string, (value: never) => void>();
  private readonly submenus: UiMenu[] = [];
  private shown: UiMenu | null = null;

  constructor(
    readonly id: string,
    readonly label: string,
    private readonly ui: () => UiClientExports | null,
    readonly on: MenuHandlers = {},
    private readonly canLoseFocus = false,
  ) {}

  private add<T extends MenuItem['type']>(
    item: Omit<Item<T>, 'id'>,
    handler?: (value: never) => void,
  ): string {
    const id = `${this.id}-item${this.items.length}`;
    this.items.push({ ...item, id } as unknown as MenuItem);
    if (handler) this.handlers.set(id, handler);
    return id;
  }

  button = (label: string, options: Options<'button'> = {}, onSelect?: () => void) =>
    this.add<'button'>({ type: 'button', label, ...options }, onSelect);
  advanced = (label: string, options: Options<'advanced'>, onSelect?: () => void) =>
    this.add<'advanced'>({ type: 'advanced', label, ...options }, onSelect);
  checkbox = (label: string, options: Options<'checkbox'>, onChange?: (checked: boolean) => void) =>
    this.add<'checkbox'>({ type: 'checkbox', label, ...options }, onChange);
  slider = (label: string, options: Options<'slider'>, onChange?: (value: number) => void) =>
    this.add<'slider'>({ type: 'slider', label, ...options }, onChange);
  ticker = (label: string, options: Options<'ticker'>, onChange?: (value: number) => void) =>
    this.add<'ticker'>({ type: 'ticker', label, ...options }, onChange);
  colorPicker = (options: Omit<Item<'colorPicker'>, 'type' | 'id'>, onChange?: (color: Rgb) => void) =>
    this.add<'colorPicker'>({ type: 'colorPicker', ...options }, onChange);
  /** `onChange` hears the chosen colour's index. */
  colorList = (options: Omit<Item<'colorList'>, 'type' | 'id'>, onChange?: (index: number) => void) =>
    this.add<'colorList'>({ type: 'colorList', ...options }, onChange);
  input = (label: string, options: Options<'input'>, onChange?: (value: string) => void) =>
    this.add<'input'>({ type: 'input', label, ...options }, onChange);
  number = (label: string, options: Options<'number'> = {}, onChange?: (value: number) => void) =>
    this.add<'number'>({ type: 'number', label, ...options }, onChange);
  select = (label: string, options: Options<'select'>, onChange?: (value: string) => void) =>
    this.add<'select'>({ type: 'select', label, ...options }, onChange);
  text = (text: string, style?: Item<'text'>['style']) => this.add<'text'>({ type: 'text', text, style });
  submenu = (label: string, menu: UiMenu, options: { disabled?: boolean } = {}) => {
    this.submenus.push(menu);
    return this.add<'submenu'>({ type: 'submenu', label, menu: menu.id, ...options });
  };
  back = (label: string, options: { disabled?: boolean } = {}, onSelect?: () => void) =>
    this.add<'back'>({ type: 'back', label, ...options }, onSelect);

  /** Changes an item; shown at once if the menu is open (Sandbox's `Update.Item`). */
  update(itemId: string, patch: MenuPatch): boolean {
    const index = this.items.findIndex((i) => i.id === itemId);
    if (index === -1) return false;
    const item = { ...this.items[index], ...patch, id: itemId } as MenuItem;
    this.items[index] = item;
    return this.shownBy()?.ui()?.menuUpdate(this.id, item) ?? false;
  }

  remove(itemId: string): void {
    const index = this.items.findIndex((i) => i.id === itemId);
    if (index === -1) return;
    this.items.splice(index, 1);
    this.handlers.delete(itemId);
    this.shownBy()?.ui()?.menuRemove(this.id, itemId);
  }

  /** Opens this menu and every submenu it reaches, replacing any open menu. */
  show(): boolean {
    const menus = new Map<string, UiMenu>();
    const walk = (menu: UiMenu) => {
      if (menus.has(menu.id)) return;
      menus.set(menu.id, menu);
      for (const sub of menu.submenus) walk(sub);
    };
    walk(this);
    const tree: MenuTree = {
      root: this.id,
      menus: [...menus.values()].map((m): MenuData => ({ id: m.id, label: m.label, items: m.items })),
      canLoseFocus: this.canLoseFocus,
    };
    const onEvent = (event: MenuEvent) => {
      if (event.kind === 'select') menus.get(event.menu)?.handlers.get(event.item)?.(event.value as never);
      else if (event.kind === 'open') menus.get(event.menu)?.on.onOpen?.(event.back);
      else {
        for (const menu of menus.values()) {
          menu.shown = null;
          menu.on.onClose?.();
        }
      }
    };
    const ok = this.ui()?.menuShow(tree, onEvent) ?? false;
    if (ok) {
      for (const menu of menus.values()) menu.shown = this;
      this.on.onOpen?.(false);
    }
    return ok;
  }

  close(): void {
    if (this.shownBy()) this.ui()?.menuClose();
  }

  private shownBy = (): UiMenu | null => this.shown;
}

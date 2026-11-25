// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
export interface ShellConfig {
  variant: 'wash' | 'surface' | 'section' | 'elevated';
  height: 'fill' | 'auto';
  sideNavBreakpoint: 'sm' | 'md' | 'lg' | 'none';
  sideNavMode: 'show' | 'hide' | 'empty-component';
  topNavMode: 'show' | 'hide' | 'empty-component';
  showBanner: boolean;
  showFooter: boolean;
  showFooterIcons: boolean;
  showTopContent: boolean;
  sideNavHeadingStyle: 'none' | 'simple' | 'link' | 'menu' | 'full';
  showSuperheading: boolean;
  showSubheading: boolean;
  headingIconStyle: 'navicon' | 'icon' | 'none';
  showHeaderEndContent: boolean;
  showNestedItems: boolean;
  isCollapsible: boolean;
  isResizable: boolean;
  collapseToggleLocation: 'sidenav' | 'topnav';
  mobileNavMode: 'auto' | 'customContent' | 'customToggle' | 'disabled';
  mobileNavSide: 'auto' | 'start' | 'end';
  topNavAlignment: 'none' | 'start' | 'center' | 'end';
  topNavStyle: 'items' | 'menus' | 'mega';
  showTopNavHeading: boolean;
  topNavHeadingStyle: 'none' | 'simple' | 'link' | 'menu' | 'full';
  topNavHeadingIconStyle: 'navicon' | 'icon' | 'none';
  showTopNavSuperheading: boolean;
  showTopNavSubheading: boolean;
}

export const DEFAULT_CONFIG: ShellConfig = {
  variant: 'section',
  height: 'fill',
  sideNavBreakpoint: 'md',
  sideNavMode: 'show',
  topNavMode: 'show',
  showBanner: false,
  showFooter: false,
  showFooterIcons: true,
  showTopContent: true,
  sideNavHeadingStyle: 'link',
  showSuperheading: false,
  showSubheading: false,
  headingIconStyle: 'navicon',
  showHeaderEndContent: false,
  showNestedItems: true,
  isCollapsible: true,
  isResizable: false,
  collapseToggleLocation: 'sidenav',
  mobileNavMode: 'auto',
  mobileNavSide: 'auto',
  topNavAlignment: 'start',
  topNavStyle: 'items',
  showTopNavHeading: true,
  topNavHeadingStyle: 'link',
  topNavHeadingIconStyle: 'navicon',
  showTopNavSuperheading: false,
  showTopNavSubheading: false,
};

type Key = keyof ShellConfig;
type Field = {key: Key; label: string; options?: ReadonlyArray<{value: string; label: string}>; when?: (config: ShellConfig) => boolean};

function choices(
  key: Key, label: string, values: ReadonlyArray<string | [string, string]>, when?: Field['when'],
): Field {
  return {key, label, when, options: values.map(value => Array.isArray(value)
    ? {value: value[0], label: value[1]} : {value, label: value.charAt(0).toUpperCase() + value.slice(1)})};
}
const navModes: Array<string | [string, string]> = ['show', 'hide', ['empty-component', 'Empty component']];
const headingStyles = ['none', 'simple', 'link', 'menu', 'full'];
const iconStyles: Array<string | [string, string]> = [['navicon', 'NavIcon'], 'icon', 'none'];

export const groups: ReadonlyArray<{title: string; fields: Field[]}> = [
  {title: 'AppShell', fields: [
    choices('variant', 'Variant', ['section', 'wash', 'surface', 'elevated']),
    choices('height', 'Height', ['fill', 'auto']),
    {key: 'showBanner', label: 'Banner'},
  ]},
  {title: 'SideNav', fields: [
    choices('sideNavMode', 'Mode', navModes), choices('sideNavHeadingStyle', 'Heading', headingStyles),
    choices('headingIconStyle', 'Icon', iconStyles),
    {key: 'showSuperheading', label: 'Superheading'}, {key: 'showSubheading', label: 'Subheading'},
    {key: 'showHeaderEndContent', label: 'Header End Content'}, {key: 'showTopContent', label: 'Top Content'},
    {key: 'showNestedItems', label: 'Nested Items'}, {key: 'showFooter', label: 'Footer'},
    {key: 'showFooterIcons', label: 'Footer Icons'}, {key: 'isCollapsible', label: 'Collapsible'},
    choices('collapseToggleLocation', 'Toggle Location', [['sidenav', 'SideNav'], ['topnav', 'TopNav']], config => config.isCollapsible),
    {key: 'isResizable', label: 'Resizable'},
  ]},
  {title: 'TopNav', fields: [
    choices('topNavMode', 'Mode', navModes), {key: 'showTopNavHeading', label: 'Heading'},
    choices('topNavHeadingStyle', 'Heading Style', headingStyles, config => config.showTopNavHeading),
    choices('topNavHeadingIconStyle', 'Icon', iconStyles, config => config.showTopNavHeading),
    {key: 'showTopNavSuperheading', label: 'Superheading', when: config => config.showTopNavHeading},
    {key: 'showTopNavSubheading', label: 'Subheading', when: config => config.showTopNavHeading},
    choices('topNavAlignment', 'Alignment', ['none', 'start', 'center', 'end']),
    choices('topNavStyle', 'Style', ['items', 'menus', 'mega']),
  ]},
  {title: 'Mobile Nav', fields: [
    choices('mobileNavMode', 'Mode', ['auto', ['customContent', 'Custom Content'], ['customToggle', 'Custom Toggle'], 'disabled']),
    choices('sideNavBreakpoint', 'Breakpoint', [['sm', 'SM'], ['md', 'MD'], ['lg', 'LG'], 'none'], config => config.mobileNavMode !== 'disabled'),
    choices('mobileNavSide', 'Side', ['auto', 'start', 'end'], config => config.mobileNavMode === 'customContent'),
  ]},
];

export function readConfig(query?: string): ShellConfig {
  const updates: Record<string, string | boolean> = {};
  const params = new URLSearchParams(query);
  for (const {fields} of groups) {
    for (const {key, options} of fields) {
      const value = params.get(key);
      if (value === null) continue;
      if (options?.some(option => option.value === value)) updates[key] = value;
      else if (!options && (value === 'true' || value === 'false')) updates[key] = value === 'true';
    }
  }
  return {...DEFAULT_CONFIG, ...updates};
}

export function encodeConfig(config: ShellConfig): URLSearchParams {
  const query = new URLSearchParams();
  for (const key of Object.keys(DEFAULT_CONFIG) as Key[]) {
    if (config[key] !== DEFAULT_CONFIG[key]) query.set(key, String(config[key]));
  }
  return query;
}

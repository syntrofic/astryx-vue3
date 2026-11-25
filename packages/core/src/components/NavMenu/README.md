# NavHeadingMenu

Use `NavHeadingMenu` to group navigation choices and `NavHeadingMenuItem` for each choice. The menu supports disabled items, arrow keys, Home, End, typeahead and pointer slide selection.

```vue
<TopNavHeading heading="Products">
  <template #menu>
    <NavHeadingMenu size="md">
      <NavHeadingMenuItem label="Dashboard" href="/dashboard" />
      <NavHeadingMenuItem label="Settings" :on-click="openSettings" />
    </NavHeadingMenu>
  </template>
</TopNavHeading>
```

A heading supplies the named menu region. A standalone menu supplies its own menu role. TopNav and collapsed SideNav dismiss on selection. Expanded SideNav keeps the menu open after selection and can dismiss on a mouse release outside.

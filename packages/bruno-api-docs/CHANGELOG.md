# @usebruno/api-docs

## 0.6.0

### Minor Changes

- 7e8ca46: Allow displaying inherited headers and inherited auth details in request view inside playground
- 5b189b2: feat(playground): adds request search to the playground sidebar (filters by request and folder name) and moves the environment switcher to the playground header, with a "Configure" shortcut to the Environments page. Both environment switchers (docs header and playground) now have a "No environment" option. Sending a request whose URL host is still an unresolved `{{variable}}` now fails before sending with "Variable not found".

### Patch Changes

- 4db323c: Use font size variables from theme and add font sizes for the backstage theme variant
- 302917d: UI parity fixes: playground opens as a modal, Params gets Bulk edit, long URLs scroll, and table and tooltip fixes.
- 5998e2d: UI parity fixes: markdown docs render raw HTML like the app (cleaned with DOMPurify, so scripts, event handlers, styles and forms are removed), The inherited auth badge always names its source, and gRPC requests that inherit an auth mode gRPC cannot use say so and fall back to no auth. The asterisk and other characters now use Inter's contextual forms, as in the app.
- 5934458: display the inherited headers count and display the auth selector in a new line
- 9aba839: test(e2e): add Playwright coverage for the Collection Docs sidebar

## 0.5.0

### Minor Changes

- b6c0aad: Show 1Password external secrets in the playground: the secret reference and a "1Password" label
- 056b42b: WebSocket requests now render as a read-only docs page instead of "Preview not available". The page shows the connection URL, the request docs, every message with its name and format (JSON and XML are pretty-printed), headers including inherited ones, and auth including inherited auth.
- 2ab1fef: In the Playground, .js script files now open as editable code instead of an empty request, and request scripts can require() .js files from the collection.
- d2db2d9: feat(api-docs): adds cancel request and live timer to the playground

### Patch Changes

- 7a49de2: fix:add Sending request text
- c6528e2: Expose the build's commit, branch, version and environment as `Bruno.build` in the browser console
- 6ef4c46: Using `window.OpenCollection` now logs a one-time console warning that it is deprecated in favour of `Bruno.apiDocs`. Pages render exactly as before.
- cf6dd6f: test(e2e): assert exact pass counts in the playground scripting specs
- 11b6919: fix:copy button in JS files
- 78e6d80: The playground keeps your edits when you close and reopen it. Environment values (secrets included), and request, folder and collection edits stay until the page is reloaded, and a reload restores the collection's original values. The selected environment is remembered for the tab, as before.
- 472a328: feat(api-docs): show loading overlay over the previous response
- 918aca3: fix:spinner rotation

## 0.4.1

### Minor Changes

- d3e9a32: Allow hiding playground in api-docs by host

### Patch Changes

- cb6ccb6: Fix docs failing to load on plain http origins (crypto.randomUUID is not available outside secure contexts).
- 61540ac: feat: Add a Backstage theme and an option to hide the theme switcher.

## 0.4.0

### Minor Changes

- de6ac34: Nested variables now resolve fully when Show vars is on (#67)
- a18eec3: Open in Bruno is shown for every collection; non-git collections get a download-and-import modal (#74)
- 9fcbb11: Prompt variables ({{?Name}}) in the playground ask the reader for a value before sending, using the same Input Required dialog as the Bruno app (#87)

### Patch Changes

- e7b1beb: fix(docs): matches Bruno app's markdown rendering (BRU-4228)
- 3f7b1e9: Bugfixes: 19. The folder and collection pages now have an Execution Context section, separate from the configuration section. Headers and auth stay under Folder Configuration and Collection Configuration; vars, script and tests move into Execution Context, which collapses and expands like the one on request pages. The environment switcher is hidden from the docs header when the collection has no environments.

  25. A long environment name is cut short with an ellipsis in the switcher and in its dropdown, and the full name shows in a tooltip when it is cut.

  26. Empty Post-Response variables now read "None." on the folder and collection pages, the same as on request pages, instead of the section disappearing.

  27. The playground folder settings Vars tab now has a Post Response table, like the Bruno app. Edits are saved with the folder.

  Also, when a collection has no environments, the playground switcher no longer opens a dropdown whose only entry repeats "No environments". It shows the text with no arrow.

- 93c4656: fix(docs): parity UI bugs 2
  16: On the gRPC request page, the URL bar now stays at the top while you scroll, like the other request pages.
  20: The "Show vars" switch now shows a tooltip.
  22: In the script editor's search box, the button tooltips no longer get cut off or flicker.
  27: In example cards, the scrollbar now only shows when you hover over the content.
  28: Letters like g, y and p are no longer cut off at the bottom in the collection name, variable card, environments page, table keys and search results.
  30: In search results, method names like POST and PATCH are shown in full instead of being cut off with "...".
  35: Tooltips now match the light and dark theme instead of being the opposite colour.
  36: Description tooltips now keep the line breaks and blank lines written in the Bruno app.
- 7631015: fix(docs):checkbox ident,color and table wrap
- eb9be7e: feat(docs): Parity UI bugs fixes
- 47c70a2: test(playground): cover bundled libraries in the quickjs sandbox
- 9151101: test(playground): cover remaining layout persistence cases
- 144f709: test(e2e): expand Playwright coverage for example code snippets
- e3dc567: test(e2e): expand Playwright coverage for the theme switcher
- b724760: What changed 18. Environment value fields. Multiline value fields grow to fit their content instead of scrolling inside a fixed box, and they re-fit when a column is dragged narrower. Table, card and secret variants now behave the same.

  21. Header name suggestions. The suggestions list renders in a portal, so the playground's scrollbar styling never reached it. It now uses the same thin themed scrollbar as the rest of the app.

  22. Request tabs across a dock change. Changing the dock placement swaps the dock component and remounts the request and response panes, which reset their tab to the default. Both panes now keep the selected tab in session storage, the lane the collapsible sections and dock sizes already use.

  23. Assertion descriptions. The Assertions tab was the only tab without a Description column, although the format and the desktop app both carry the field. It now shows and persists the description, and its column labels match the app (Expr, Value).

  24. First column alignment. The first column header now starts exactly where the cell text below it starts, with and without the enable checkbox. The query params table labels that column Name instead of Key, as the app does.

  25. Script error cards. When both the post-response and tests scripts failed, closing one error card closed both, and the cards took the panel's height from the content below them. Each card now closes on its own and the response body and test results keep their full height.

  Also in this PR
  KeyValueTable.css becomes an Emotion StyledWrapper, matching every other component in the package. The legacy .text-input rules are dropped because HighlightedInput already owns those fields.

- 708597e: fix(docs): the variables count shows the total count of selected values even if the name is not present
- 1b65052: fix(collection-docs): UI style fix
- a6bc138: fix(playground): request headers win over the Auth tab when both set the same header

# GitHub User Greasemonkey

A Greasemonkey/Tampermonkey userscript that injects GitHub contribution graphs into Glean person profile pages.

## What it does

When you visit a MongoDB employee's profile page in Glean, this script automatically:
- Detects their GitHub username from the existing GitHub link
- Fetches their GitHub contribution graph (the green squares showing daily activity)
- Injects it as a "GitHub Activity" section on their profile

## Installation

1. **Install Tampermonkey** browser extension:
   - [Chrome/Edge](https://chrome.google.com/webstore/detail/tampermonkey/dhdgffkkebhmkfjojejmpbldmpobfkfo)
   - [Firefox](https://addons.mozilla.org/en-US/firefox/addon/tampermonkey/)
   - [Safari](https://apps.apple.com/us/app/tampermonkey/id1482490089)

2. **Install the userscript**:
   - Click the Tampermonkey icon in your browser
   - Select "Create a new script"
   - Delete the default content
   - Copy the contents of [`userscript.js`](userscript.js) and paste it in
   - Save (Cmd+S or Ctrl+S)

3. **Use it**:
   - Visit any Glean person profile page (e.g., https://app.glean.com/directory/people/profile?person=*)
   - The GitHub Activity section will appear automatically if the person has a GitHub link

## Features

- ✅ Automatic GitHub username detection from Glean's existing GitHub links
- ✅ Full contribution graph display (365 days of activity)
- ✅ Clean styling that matches Glean's design
- ✅ Error handling for private profiles or missing data
- ✅ SPA navigation support (works when navigating between profiles)
- ✅ Loading states and helpful error messages

## How it works

1. **URL Matching**: The script activates on `https://app.glean.com/directory/people/profile?person=*`
2. **Username Extraction**: Finds GitHub links on the page and extracts the username
3. **Graph Fetching**: Requests the user's GitHub profile page and extracts the contribution SVG
4. **UI Injection**: Creates a new "GitHub Activity" section with the contribution graph
5. **SPA Support**: Watches for URL changes and re-injects when navigating to new profiles

## Future Enhancements

- [ ] Atlas table fallback for username lookups when Glean doesn't have GitHub linked
- [ ] Additional GitHub stats (total contributions, current streak, etc.)
- [ ] Support for other internal tools (SuccessFactors, Confluence, etc.)
- [ ] Configurable display options (compact mode, dark theme, etc.)

## Development

The userscript is a standalone JavaScript file that requires no build process. To modify:

1. Edit `userscript.js`
2. Reload the script in Tampermonkey (Tampermonkey icon → Dashboard → click reload icon)
3. Refresh the Glean page to see changes

## Configuration

The script works out-of-the-box with no configuration required. All settings are in the `CONFIG` object at the top of `userscript.js` if you want to customize:

```javascript
const CONFIG = {
    sectionTitle: 'GitHub Activity',
    loadingText: 'Loading GitHub activity...',
    errorText: 'Could not load GitHub activity',
    retryDelay: 2000,
    maxRetries: 10
};
```

## Privacy & Security

- The script only runs on Glean person profile pages
- It fetches data from public GitHub profiles (no authentication required)
- No data is stored or transmitted to third parties
- All processing happens locally in your browser

## Troubleshooting

**Graph not appearing?**
- Check that the person has a GitHub link visible on their Glean profile
- Open browser console (F12) and look for `[GitHub Contributions]` log messages
- Verify Tampermonkey is enabled and the script is active

**Error message showing?**
- The GitHub profile might be private or not exist
- Network issues might prevent fetching the graph
- Click the fallback link to view the profile directly on GitHub

## License

MIT License - Free for internal MongoDB use

## Author

Created by Caitlyn Shim for MongoDB

// ==UserScript==
// @name         GitHub Contributions in Glean
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  Inject GitHub contribution graphs into Glean person profile pages
// @author       Caitlyn Shim
// @match        https://app.glean.com/directory/people/profile?person=*
// @grant        GM_xmlhttpRequest
// @connect      github.com
// @run-at       document-idle
// ==/UserScript==

(function() {
    'use strict';

    // Configuration
    const CONFIG = {
        sectionTitle: 'GitHub Activity',
        loadingText: 'Loading GitHub activity...',
        errorText: 'Could not load GitHub activity',
        retryDelay: 2000, // Wait 2s before retrying if DOM not ready
        maxRetries: 10
    };

    // Main function to inject GitHub contributions
    function injectGitHubContributions() {
        // Extract GitHub username from the page
        const username = extractGitHubUsername();

        if (!username) {
            console.log('[GitHub Contributions] No GitHub username found on page');
            return;
        }

        console.log('[GitHub Contributions] Found GitHub username:', username);

        // Find the container to inject into (About section or create new section)
        const container = findOrCreateContainer();

        if (!container) {
            console.error('[GitHub Contributions] Could not find or create container');
            return;
        }

        // Inject the GitHub contribution graph
        injectContributionGraph(container, username);
    }

    // Extract GitHub username from existing GitHub links/icons on the Glean page
    function extractGitHubUsername() {
        // Look for GitHub links in various formats
        // Common patterns: https://github.com/{username}, github.com/{username}

        // Strategy 1: Find any anchor tag with github.com in href
        const githubLinks = document.querySelectorAll('a[href*="github.com"]');

        for (const link of githubLinks) {
            const href = link.getAttribute('href');
            if (!href) continue;

            // Parse GitHub username from URL
            // Expected format: https://github.com/{username} or github.com/{username}
            const match = href.match(/github\.com\/([^\/\?#]+)/);
            if (match && match[1]) {
                const username = match[1];
                // Filter out non-username paths (issues, pulls, orgs, etc.)
                if (!['issues', 'pulls', 'orgs', 'topics', 'search', 'marketplace'].includes(username)) {
                    return username;
                }
            }
        }

        // Strategy 2: Look for data attributes or aria-labels that might contain GitHub info
        const githubElements = document.querySelectorAll('[aria-label*="GitHub"], [title*="GitHub"]');
        for (const elem of githubElements) {
            const parent = elem.closest('a');
            if (parent && parent.href) {
                const match = parent.href.match(/github\.com\/([^\/\?#]+)/);
                if (match && match[1]) {
                    return match[1];
                }
            }
        }

        // Future enhancement: Fallback to Atlas table lookup for username mapping
        // This would query an internal mapping table to find GitHub username by email/name
        // Example: const username = await lookupUsernameInAtlas(employeeEmail);

        return null;
    }

    // Find existing About section or create a new container for GitHub activity
    function findOrCreateContainer() {
        // Try to find an existing section container
        // Glean uses various class names - we'll look for common patterns

        // Look for main content area
        const mainContent = document.querySelector('[class*="profile"], [class*="content"], main');

        if (!mainContent) {
            console.error('[GitHub Contributions] Could not find main content area');
            return null;
        }

        // Create a new section for GitHub Activity
        const section = document.createElement('div');
        section.id = 'github-contributions-section';
        section.style.cssText = `
            margin-top: 24px;
            padding: 20px;
            background: white;
            border-radius: 8px;
            box-shadow: 0 1px 3px rgba(0,0,0,0.1);
            border: 1px solid #e5e7eb;
        `;

        // Add section title
        const title = document.createElement('h2');
        title.textContent = CONFIG.sectionTitle;
        title.style.cssText = `
            margin: 0 0 16px 0;
            font-size: 18px;
            font-weight: 600;
            color: #111827;
        `;
        section.appendChild(title);

        // Create content container
        const contentContainer = document.createElement('div');
        contentContainer.id = 'github-contributions-content';
        section.appendChild(contentContainer);

        // Insert after the first section or at the end of main content
        const firstSection = mainContent.querySelector('section, [class*="section"]');
        if (firstSection && firstSection.nextSibling) {
            mainContent.insertBefore(section, firstSection.nextSibling);
        } else {
            mainContent.appendChild(section);
        }

        return contentContainer;
    }

    // Inject the GitHub contribution graph into the container
    function injectContributionGraph(container, username) {
        // Show loading state
        container.innerHTML = `
            <div style="text-align: center; padding: 20px; color: #6b7280;">
                <div style="margin-bottom: 8px;">${CONFIG.loadingText}</div>
                <div style="font-size: 12px;">@${username}</div>
            </div>
        `;

        // Fetch GitHub profile page to extract contribution graph SVG
        fetchGitHubContributions(username, (success, data) => {
            if (success) {
                renderContributionGraph(container, username, data);
            } else {
                renderError(container, username, data);
            }
        });
    }

    // Fetch GitHub contributions using GM_xmlhttpRequest
    function fetchGitHubContributions(username, callback) {
        const url = `https://github.com/${username}`;

        GM_xmlhttpRequest({
            method: 'GET',
            url: url,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'
            },
            onload: function(response) {
                if (response.status === 200) {
                    // Parse the HTML response
                    const parser = new DOMParser();
                    const doc = parser.parseFromString(response.responseText, 'text/html');

                    // Extract the contribution graph SVG
                    // GitHub's contribution graph is in a specific class
                    const contributionGraph = doc.querySelector('.js-yearly-contributions');

                    if (contributionGraph) {
                        callback(true, contributionGraph.outerHTML);
                    } else {
                        // Fallback: look for any SVG in the contributions section
                        const svg = doc.querySelector('svg.js-calendar-graph-svg');
                        if (svg) {
                            callback(true, svg.outerHTML);
                        } else {
                            callback(false, 'Contribution graph not found in GitHub profile');
                        }
                    }
                } else if (response.status === 404) {
                    callback(false, 'GitHub profile not found');
                } else {
                    callback(false, `HTTP error ${response.status}`);
                }
            },
            onerror: function(error) {
                callback(false, 'Network error fetching GitHub profile');
            },
            ontimeout: function() {
                callback(false, 'Request timed out');
            },
            timeout: 10000 // 10 second timeout
        });
    }

    // Render the contribution graph
    function renderContributionGraph(container, username, graphHTML) {
        container.innerHTML = `
            <div style="margin-bottom: 12px;">
                <a href="https://github.com/${username}"
                   target="_blank"
                   rel="noopener noreferrer"
                   style="color: #2563eb; text-decoration: none; font-size: 14px; font-weight: 500;">
                    @${username} on GitHub
                </a>
            </div>
            <div id="github-graph-wrapper" style="overflow-x: auto; overflow-y: hidden;">
                ${graphHTML}
            </div>
        `;

        // Apply additional styling to the injected graph
        const wrapper = container.querySelector('#github-graph-wrapper');
        if (wrapper) {
            // Ensure the graph is styled appropriately
            const svg = wrapper.querySelector('svg');
            if (svg) {
                svg.style.maxWidth = '100%';
                svg.style.height = 'auto';
            }

            // Style any text elements to match Glean's theme
            const textElements = wrapper.querySelectorAll('text');
            textElements.forEach(text => {
                text.style.fontSize = '11px';
                text.style.fill = '#6b7280';
            });
        }
    }

    // Render error message
    function renderError(container, username, errorMessage) {
        container.innerHTML = `
            <div style="padding: 16px; background: #fef2f2; border: 1px solid #fecaca; border-radius: 6px;">
                <div style="color: #991b1b; font-weight: 500; margin-bottom: 4px;">
                    ${CONFIG.errorText}
                </div>
                <div style="color: #7f1d1d; font-size: 13px; margin-bottom: 8px;">
                    ${errorMessage}
                </div>
                <a href="https://github.com/${username}"
                   target="_blank"
                   rel="noopener noreferrer"
                   style="color: #2563eb; text-decoration: none; font-size: 13px;">
                    View @${username} on GitHub manually →
                </a>
            </div>
        `;
    }

    // Wait for DOM to be ready and inject contributions
    function waitForDOMAndInject(retries = 0) {
        // Check if the page has loaded enough content
        const hasContent = document.querySelector('main, [class*="profile"], [class*="content"]');

        if (hasContent || retries >= CONFIG.maxRetries) {
            // DOM is ready or we've exceeded retry limit
            setTimeout(() => {
                injectGitHubContributions();
            }, 500); // Small delay to ensure all content is rendered
        } else {
            // Retry after delay
            console.log(`[GitHub Contributions] Waiting for DOM... (retry ${retries + 1}/${CONFIG.maxRetries})`);
            setTimeout(() => {
                waitForDOMAndInject(retries + 1);
            }, CONFIG.retryDelay);
        }
    }

    // Initialize on page load
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => waitForDOMAndInject());
    } else {
        waitForDOMAndInject();
    }

    // Also watch for URL changes (Glean is a SPA)
    let lastUrl = location.href;
    new MutationObserver(() => {
        const currentUrl = location.href;
        if (currentUrl !== lastUrl) {
            lastUrl = currentUrl;
            // URL changed, check if we're still on a person profile page
            if (currentUrl.includes('directory/people/profile')) {
                console.log('[GitHub Contributions] Page navigated, re-injecting...');
                // Wait a bit for the new content to load
                setTimeout(() => waitForDOMAndInject(), 1000);
            }
        }
    }).observe(document.body, { childList: true, subtree: true });

})();

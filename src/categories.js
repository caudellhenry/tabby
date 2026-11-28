// Tab categories for Tabby.
//
// Rule syntax in `domains`:
//   "example.com"        matches example.com and any subdomain
//   "example.com/path"   matches only when the URL path starts with /path
//   "*.edu"              matches any host that ends with .edu
//   "*-my.example.com"   matches any host that ends with -my.example.com
// The most specific matching rule wins (path rules beat host rules,
// longer hosts beat shorter hosts).
//
// `pathRules` hold regex rules: { host: 'example.com' | null, pattern: RegExp }.

export const VALID_TAB_GROUP_COLORS = Object.freeze([
  'grey', 'blue', 'red', 'yellow', 'green', 'pink', 'purple', 'cyan', 'orange',
]);

export const COLOR_SWATCHES = Object.freeze({
  grey: '#9aa0a6',
  blue: '#1a73e8',
  red: '#d93025',
  yellow: '#f9ab00',
  green: '#188038',
  pink: '#d01884',
  purple: '#9334e6',
  cyan: '#007b83',
  orange: '#fa7b17',
});

const cat = (id, name, color, spec) => ({
  id,
  name,
  color,
  domains: spec.domains || [],
  pathRules: spec.pathRules || [],
  subdomainPrefixes: spec.subdomainPrefixes || [],
  titleKeywords: spec.titleKeywords || [],
});

export const CATEGORIES = Object.freeze([
  cat('email', 'Email', 'blue', {
    domains: [
      'outlook.live.com', 'outlook.office.com', 'outlook.office365.com', 'outlook.cloud.microsoft',
      'mail.google.com', 'mail.proton.me', 'mail.protonmail.com', 'proton.me/mail',
      'fastmail.com', 'mail.yahoo.com', 'icloud.com/mail', 'mail.zoho.com', 'mail.zoho.eu',
      'superhuman.com', 'app.hey.com', 'hey.com', 'mimecast.com', 'app.tuta.com', 'mail.tutanota.com',
      'roundcube.net', 'mail.aol.com', 'mail.com',
    ],
    subdomainPrefixes: ['mail.', 'webmail.'],
    titleKeywords: ['inbox', 'webmail', 'outlook', 'gmail', 'roundcube'],
  }),
  cat('calendar', 'Calendar', 'cyan', {
    domains: [
      'calendar.google.com', 'outlook.live.com/calendar', 'outlook.office.com/calendar',
      'outlook.office365.com/calendar', 'outlook.cloud.microsoft/calendar', 'calendly.com',
      'cal.com', 'doodle.com', 'reclaim.ai', 'savvycal.com', 'calendar.notion.so',
      'icloud.com/calendar', 'calendar.proton.me', 'fantastical.app',
    ],
    subdomainPrefixes: ['calendar.', 'cal.'],
    titleKeywords: ['calendar', 'schedule meeting', 'book a time'],
  }),
  cat('sharepoint', 'SharePoint', 'cyan', {
    domains: ['*.sharepoint.com', 'sharepoint.com', '*.sharepoint-df.com', '*.sharepoint.us', '*.sharepoint.de'],
    titleKeywords: ['sharepoint'],
  }),
  cat('documents', 'Documents', 'blue', {
    domains: [
      'docs.google.com', 'sheets.google.com', 'slides.google.com', 'forms.google.com',
      'word.cloud.microsoft', 'excel.cloud.microsoft', 'powerpoint.cloud.microsoft',
      'onenote.cloud.microsoft', 'loop.cloud.microsoft', 'm365.cloud.microsoft', 'office.com',
      'onedrive.live.com/edit', 'notion.so', 'notion.site', 'coda.io', 'confluence.atlassian.com',
      'airtable.com', 'overleaf.com', 'paper.dropbox.com', 'quip.com', 'smartsheet.com',
      'craft.do', 'slite.com', 'gitbook.io',
    ],
    pathRules: [
      { host: 'sharepoint.com', pattern: /^\/:[wxpobtv]:\/|\/_layouts\/15\/(doc\.aspx|wopiframe)/i },
      { host: 'atlassian.net', pattern: /^\/wiki(\/|$)/i },
      { host: null, pattern: /\.(pdf|docx?|xlsx?|pptx?|odt|ods|odp)$/i },
    ],
    subdomainPrefixes: ['wiki.', 'confluence.', 'kb.'],
    titleKeywords: [
      'spreadsheet', 'document', 'presentation', 'google docs', 'google sheets', 'google slides',
      'microsoft word', 'microsoft excel', 'powerpoint', 'confluence', 'notion',
      '.pdf', '.docx', '.xlsx', '.pptx',
    ],
  }),
  cat('files', 'Files & Drive', 'grey', {
    domains: [
      'drive.google.com', 'onedrive.live.com', 'onedrive.com', '*-my.sharepoint.com', 'dropbox.com',
      'box.com', 'icloud.com/iclouddrive', 'wetransfer.com', 'mega.nz', 'pcloud.com', 'sync.com',
    ],
    titleKeywords: ['google drive', 'onedrive', 'dropbox', 'file manager', 'shared files'],
  }),
  cat('ai', 'AI', 'purple', {
    domains: [
      'chatgpt.com', 'chat.openai.com', 'platform.openai.com', 'openai.com', 'claude.ai',
      'console.anthropic.com', 'anthropic.com', 'gemini.google.com', 'aistudio.google.com',
      'notebooklm.google.com', 'perplexity.ai', 'copilot.microsoft.com', 'm365.cloud.microsoft/chat',
      'grok.com', 'x.ai', 'chat.deepseek.com', 'deepseek.com', 'chat.mistral.ai', 'poe.com',
      'huggingface.co', 'midjourney.com', 'runwayml.com', 'elevenlabs.io', 'suno.com', 'sora.com',
      'cursor.com', 'v0.dev', 'bolt.new', 'lovable.dev', 'replicate.com', 'openrouter.ai',
      'together.ai', 'groq.com', 'cohere.com', 'character.ai', 'phind.com', 'you.com', 'manus.im',
    ],
    titleKeywords: ['chatgpt', 'claude', 'gemini', 'perplexity', 'copilot', 'llm', 'ai assistant', 'notebooklm', 'hugging face'],
  }),
  cat('chat', 'Chat & Calls', 'green', {
    domains: [
      'slack.com', 'teams.microsoft.com', 'teams.live.com', 'teams.cloud.microsoft', 'discord.com',
      'web.whatsapp.com', 'web.telegram.org', 'messenger.com', 'chat.google.com', 'meet.google.com',
      'zoom.us', 'webex.com', 'whereby.com', 'loom.com', 'app.element.io', 'mattermost.com',
    ],
    subdomainPrefixes: ['chat.', 'meet.'],
    titleKeywords: ['microsoft teams', 'slack', 'discord', 'whatsapp', 'zoom meeting', 'google meet', 'telegram'],
  }),
  cat('development', 'Development', 'green', {
    domains: [
      'github.com', 'gist.github.com', 'gitlab.com', 'bitbucket.org', 'stackoverflow.com',
      'stackexchange.com', 'superuser.com', 'serverfault.com', 'askubuntu.com',
      'developer.mozilla.org', 'npmjs.com', 'pypi.org', 'crates.io', 'pkg.go.dev', 'hub.docker.com',
      'vercel.com', 'netlify.com', 'dash.cloudflare.com', 'cloudflare.com', 'console.aws.amazon.com',
      'portal.azure.com', 'dev.azure.com', 'console.cloud.google.com', 'console.firebase.google.com',
      'supabase.com', 'neon.tech', 'railway.app', 'render.com', 'fly.io', 'heroku.com', 'codepen.io',
      'codesandbox.io', 'stackblitz.com', 'replit.com', 'postman.com', 'sentry.io', 'datadoghq.com',
      'grafana.com', 'leetcode.com', 'devdocs.io', 'readthedocs.io', 'readthedocs.org',
      'localhost', '127.0.0.1', '[::1]', '0.0.0.0', '*.local', '*.test',
    ],
    subdomainPrefixes: ['docs.', 'developer.', 'dev.', 'api.', 'git.', 'ci.', 'jenkins.', 'status.'],
    titleKeywords: ['pull request', 'github', 'gitlab', 'stack overflow', 'api reference', 'documentation', 'swagger', 'localhost', 'devtools'],
  }),
  cat('projects', 'Projects & Tasks', 'orange', {
    domains: [
      '*.atlassian.net', 'atlassian.net', 'linear.app', 'asana.com', 'trello.com', 'monday.com',
      'clickup.com', 'todoist.com', 'basecamp.com', 'shortcut.com', 'height.app', 'tasks.office.com',
      'planner.cloud.microsoft', 'to-do.office.com', 'to-do.live.com', 'wrike.com',
      'pivotaltracker.com', 'ticktick.com', 'things.app', 'productboard.com',
    ],
    subdomainPrefixes: ['jira.', 'board.'],
    titleKeywords: ['jira', 'kanban', 'sprint', 'backlog', 'roadmap', 'todoist', 'trello', 'asana', 'linear', 'microsoft planner'],
  }),
  cat('design', 'Design & Creative', 'pink', {
    domains: [
      'figma.com', 'canva.com', 'miro.com', 'mural.co', 'lucid.app', 'lucidchart.com', 'excalidraw.com',
      'tldraw.com', 'dribbble.com', 'behance.net', 'adobe.com', 'express.adobe.com', 'fonts.adobe.com',
      'fonts.google.com', 'framer.com', 'webflow.com', 'sketch.com', 'unsplash.com', 'pexels.com',
      'coolors.co', 'lucide.dev', 'fontawesome.com', 'pinterest.com', 'whimsical.com',
      'invisionapp.com', 'zeplin.io',
    ],
    titleKeywords: ['figma', 'canva', 'miro', 'wireframe', 'prototype', 'design system', 'whiteboard'],
  }),
  cat('research', 'Research', 'yellow', {
    domains: [
      'wikipedia.org', 'scholar.google.com', 'arxiv.org', 'pubmed.ncbi.nlm.nih.gov', 'nature.com',
      'science.org', 'ieeexplore.ieee.org', 'dl.acm.org', 'jstor.org', 'sciencedirect.com',
      'springer.com', 'researchgate.net', 'semanticscholar.org', 'ssrn.com', 'wolframalpha.com',
      'britannica.com', 'merriam-webster.com', 'dictionary.com', 'statista.com', 'pewresearch.org',
      'ourworldindata.org', 'quora.com', 'google.com/search', 'bing.com/search', 'duckduckgo.com',
      'search.brave.com', 'kagi.com', 'ecosia.org', 'archive.org',
      '*.edu', '*.ac.uk', '*.gov', '*.gov.uk',
    ],
    titleKeywords: ['wikipedia', 'google search', 'bing', 'scholar', 'research paper', 'journal', 'study', 'encyclopedia', 'citation'],
  }),
  cat('social', 'Social', 'pink', {
    domains: [
      'x.com', 'twitter.com', 'linkedin.com', 'facebook.com', 'instagram.com', 'reddit.com',
      'threads.net', 'bsky.app', 'mastodon.social', 'tiktok.com', 'snapchat.com', 'tumblr.com',
      'nextdoor.com', 'meetup.com', 'producthunt.com', 'indiehackers.com',
    ],
    titleKeywords: ['reddit', 'linkedin', 'instagram', 'facebook', 'bluesky', 'mastodon', 'tiktok'],
  }),
  cat('business', 'Business & CRM', 'orange', {
    domains: [
      'salesforce.com', '*.force.com', 'hubspot.com', 'pipedrive.com', 'crm.zoho.com', 'dynamics.com',
      'zendesk.com', 'intercom.com', 'freshdesk.com', 'gong.io', 'apollo.io', 'attio.com',
      'docusign.com', 'docusign.net', 'pandadoc.com', 'typeform.com', 'mailchimp.com', 'klaviyo.com',
      'analytics.google.com', 'mixpanel.com', 'amplitude.com', 'posthog.com', 'lookerstudio.google.com',
      'app.powerbi.com', 'tableau.com', 'workday.com', 'myworkday.com', 'bamboohr.com', 'rippling.com',
      'deel.com', 'gusto.com', 'greenhouse.io', 'lever.co', 'ashbyhq.com', 'servicenow.com', 'service-now.com',
    ],
    titleKeywords: ['salesforce', 'hubspot', 'power bi', 'tableau', 'crm', 'analytics', 'docusign', 'workday', 'servicenow'],
  }),
  cat('finance', 'Finance & Banking', 'green', {
    domains: [
      'paypal.com', 'stripe.com', 'wise.com', 'revolut.com', 'monzo.com', 'chase.com',
      'bankofamerica.com', 'wellsfargo.com', 'citi.com', 'barclays.co.uk', 'hsbc.co.uk', 'hsbc.com',
      'lloydsbank.com', 'natwest.com', 'santander.co.uk', 'americanexpress.com', 'vanguard.com',
      'fidelity.com', 'schwab.com', 'robinhood.com', 'coinbase.com', 'tradingview.com',
      'finance.yahoo.com', 'xero.com', 'quickbooks.intuit.com', 'freeagent.com', 'sage.com',
      'expensify.com', 'ramp.com', 'brex.com', 'splitwise.com', 'monarchmoney.com', 'hmrc.gov.uk',
      'irs.gov', 'gov.uk/government/organisations/hm-revenue-customs',
    ],
    subdomainPrefixes: ['bank.', 'banking.', 'billing.', 'pay.'],
    titleKeywords: ['online banking', 'invoice', 'accounting', 'portfolio', 'statement', 'tax return', 'xero', 'quickbooks', 'stripe'],
  }),
  cat('news', 'News & Reading', 'red', {
    domains: [
      'bbc.co.uk', 'bbc.com', 'cnn.com', 'nytimes.com', 'theguardian.com', 'reuters.com', 'apnews.com',
      'bloomberg.com', 'ft.com', 'economist.com', 'wsj.com', 'washingtonpost.com', 'news.sky.com',
      'techcrunch.com', 'theverge.com', 'arstechnica.com', 'wired.com', 'news.ycombinator.com',
      'lobste.rs', 'substack.com', 'medium.com', 'getpocket.com', 'instapaper.com', 'readwise.io',
      'goodreads.com', 'feedly.com', 'inoreader.com', 'news.google.com', 'theatlantic.com',
      'newyorker.com', 'forbes.com', 'businessinsider.com', 'cnbc.com',
    ],
    subdomainPrefixes: ['news.', 'blog.'],
    titleKeywords: ['breaking news', 'newsletter', 'hacker news', 'substack', 'guardian', 'bbc news'],
  }),
  cat('media', 'Video & Media', 'red', {
    domains: [
      'youtube.com', 'youtu.be', 'netflix.com', 'primevideo.com', 'disneyplus.com', 'tv.apple.com',
      'hulu.com', 'max.com', 'bbc.co.uk/iplayer', 'twitch.tv', 'vimeo.com', 'spotify.com',
      'music.apple.com', 'music.youtube.com', 'soundcloud.com', 'audible.com', 'audible.co.uk',
      'pocketcasts.com', 'overcast.fm', 'plex.tv', 'crunchyroll.com', 'imdb.com', 'letterboxd.com',
      'rottentomatoes.com', 'dailymotion.com',
    ],
    titleKeywords: ['youtube', 'spotify', 'netflix', 'twitch', 'podcast', 'watch live', 'playlist'],
  }),
  cat('shopping', 'Shopping', 'yellow', {
    domains: [
      'amazon.com', 'amazon.co.uk', 'amazon.de', 'amazon.ca', 'amazon.fr', 'ebay.com', 'ebay.co.uk',
      'etsy.com', 'walmart.com', 'target.com', 'bestbuy.com', 'argos.co.uk', 'johnlewis.com',
      'currys.co.uk', 'ikea.com', 'wayfair.com', 'wayfair.co.uk', 'asos.com', 'nike.com',
      'apple.com/shop', 'apple.com/uk/shop', 'aliexpress.com', 'temu.com', 'costco.com',
      'costco.co.uk', 'homedepot.com', 'diy.com', 'screwfix.com', 'ocado.com', 'tesco.com',
      'sainsburys.co.uk', 'waitrose.com', 'instacart.com', 'doordash.com', 'ubereats.com',
      'deliveroo.co.uk', 'shopify.com',
    ],
    subdomainPrefixes: ['shop.', 'store.'],
    titleKeywords: ['shopping cart', 'checkout', 'add to cart', 'add to basket', 'order confirmation', 'amazon', 'ebay'],
  }),
  cat('travel', 'Travel & Maps', 'cyan', {
    domains: [
      'google.com/maps', 'maps.google.com', 'maps.apple.com', 'bing.com/maps', 'waze.com',
      'openstreetmap.org', 'google.com/travel', 'google.com/flights', 'skyscanner.net', 'skyscanner.com',
      'kayak.com', 'kayak.co.uk', 'expedia.com', 'expedia.co.uk', 'booking.com', 'airbnb.com',
      'airbnb.co.uk', 'hotels.com', 'tripadvisor.com', 'tripadvisor.co.uk', 'uber.com', 'lyft.com',
      'thetrainline.com', 'nationalrail.co.uk', 'tfl.gov.uk', 'citymapper.com', 'rome2rio.com',
      'britishairways.com', 'delta.com', 'united.com', 'ryanair.com', 'easyjet.com', 'eurostar.com',
      'flightaware.com', 'flightradar24.com', 'tripit.com', 'seatguru.com',
    ],
    titleKeywords: ['flights', 'hotel booking', 'itinerary', 'directions', 'google maps', 'train times', 'airbnb'],
  }),
  cat('learning', 'Learning', 'purple', {
    domains: [
      'coursera.org', 'udemy.com', 'edx.org', 'khanacademy.org', 'codecademy.com', 'freecodecamp.org',
      'pluralsight.com', 'frontendmasters.com', 'egghead.io', 'skillshare.com', 'brilliant.org',
      'duolingo.com', 'ankiweb.net', 'linkedin.com/learning', 'udacity.com', 'ocw.mit.edu',
      'instructure.com', 'blackboard.com', 'moodle.org', 'classroom.google.com', 'quizlet.com',
      'datacamp.com', 'scrimba.com',
    ],
    titleKeywords: ['course', 'lesson', 'curriculum', 'tutorial', 'flashcards', 'lms', 'coursera', 'udemy'],
  }),
  cat('health', 'Health & Fitness', 'green', {
    domains: [
      'strava.com', 'connect.garmin.com', 'garmin.com', 'onepeloton.com', 'myfitnesspal.com',
      'whoop.com', 'ouraring.com', 'fitbit.com', 'nhs.uk', 'webmd.com', 'mayoclinic.org',
      'healthline.com', 'zwift.com', 'komoot.com', 'alltrails.com', 'headspace.com', 'calm.com',
      'patientaccess.com',
    ],
    titleKeywords: ['workout', 'garmin connect', 'strava', 'fitness', 'nutrition', 'nhs', 'symptoms'],
  }),
  cat('browser', 'Browser', 'grey', {
    // Internal protocols are handled directly in the classifier.
    domains: [
      'chromewebstore.google.com', 'chrome.google.com/webstore', 'microsoftedge.microsoft.com/addons',
    ],
  }),
  cat('other', 'Other', 'grey', {}),
]);

export const CATEGORY_BY_ID = Object.freeze(
  Object.fromEntries(CATEGORIES.map((c) => [c.id, c])),
);

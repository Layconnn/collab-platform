// Production releases, newest first (landing pages PRD, FR-8). Written from
// the release pull requests (dev to main); add an entry with each release.
export type Release = { date: string; pr: number; title: string; items: string[] };

export const RELEASES: Release[] = [
  {
    date: "2026-12-02", pr: 301, title: "Pages that move, and smoother scrolling",
    items: [
      "Scrolling with a mouse wheel or trackpad glides instead of jumping, in the app and on these pages. The keyboard and touch work as always.",
      "Every button and link shows it is clickable when you hover it.",
      "The navbar here sits on glass, slides away while you read and comes back when you scroll up.",
      "Sections appear as you reach them, screenshots respond to your pointer, and cards lift with a soft highlight.",
      "If you turn on Reduce motion, in your device or in Settings, all of this stays still.",
    ],
  },
  {
    date: "2026-12-01", pr: 281, title: "Live updates, new landing pages and workspace settings",
    items: [
      "Every page updates as your team works: replies, reactions, reviews, decisions, members, your Inbox and Home, without a refresh.",
      "Nothing jumps while you read: your place, draft and cursor stay put, and a pill shows new replies.",
      "If something you have open is deleted, or you lose access, the page says so and keeps your unsent reply.",
      "Your theme follows you across tabs, and a device signed out from Settings is told so.",
      "Nine new public pages, from Home to Privacy, with real screenshots and a quieter glass look.",
      "Workspace settings: rename a workspace, change its address, see its storage use, or delete it.",
      "Commons is open source under the MIT license.",
    ],
  },
  {
    date: "2026-11-27", pr: 227, title: "Settings and edit history",
    items: [
      "Profile: name, username with an availability check, and a cropped profile photo stored privately.",
      "Preferences that follow you: theme, motion and density saved to your account; where Commons opens.",
      "Notifications: turn kinds off; per workspace choose everything, only what involves you, or nothing; digest hour and time zone.",
      "Sessions and a security log: see and sign out devices; 90 days of sign-ins and account changes.",
      "Two-step sign-in with an authenticator app and ten recovery codes.",
      "Leave a workspace; download your data; close your account with 30 days to change your mind.",
      "Change your email with a code to the new address and a notice to the old one.",
      "Edit history on discussions and replies, showing what each edit changed.",
    ],
  },
  {
    date: "2026-11-26", pr: 198, title: "Accessibility audit",
    items: [
      "Every signed-in page checked against WCAG 2.2 AA in light and dark, desktop and phone: 58 findings fixed to 0.",
      "One top-level heading per page, stronger muted text, and correctly announced mention fields.",
      "Loading, empty and error states across the app, and an accessibility test in CI.",
    ],
  },
  {
    date: "2026-11-26", pr: 196, title: "Dashboard redesign, part 2",
    items: [
      "Decisions: a grouped list beside the record, review progress, and one set of status words: Proposal, Decided, Replaced.",
      "Workspace overview with this week's figures, recent discussions, latest decisions and activity.",
      "Members, Search and Saved redesigned full width; Settings in the pattern of X.",
    ],
  },
  {
    date: "2026-11-26", pr: 186, title: "Dashboard redesign, part 1",
    items: [
      "A forest-green sidebar, a glass top bar with breadcrumbs, and full-width pages.",
      "Home as a briefing: Needs you cards with Approve, Object and Reply right on them.",
      "Discussions: richer list rows, a new thread layout and a floating reply box.",
    ],
  },
  {
    date: "2026-11-25", pr: 161, title: "Invite links",
    items: [
      "Links carry a role, an expiry and an optional use limit; tokens are shown once and stored hashed.",
      "A join page for signed-in and signed-out visitors; the link's creator is told when someone joins.",
    ],
  },
  {
    date: "2026-11-25", pr: 151, title: "File uploads",
    items: [
      "Private storage: files upload through signed links and download through a membership check.",
      "Attach by picking, dragging or pasting, with image previews; up to 10 files per post and 1 GB per workspace.",
      "Files on decisions, kept in revision history; reviewers asked again when the files change.",
    ],
  },
  {
    date: "2026-11-24", pr: 142, title: "Daily digest email",
    items: [
      "What needs you, what was decided, and what others did, once a day and skipped on quiet days.",
      "Stop it from Settings or from the email itself, with undo.",
    ],
  },
  {
    date: "2026-11-24", pr: 133, title: "Saved sign-in guard",
    items: ["Signed-out visitors to Saved are sent to sign in, as on Home and Search."],
  },
  {
    date: "2026-11-24", pr: 130, title: "Markdown, reactions, follow and pin",
    items: [
      "Markdown in discussions, replies and decisions, rendered safely, with Write and Preview.",
      "Reactions on discussions and replies.",
      "Reply notifications go to followers and anyone mentioned; mute what you do not need.",
      "Pin up to three replies; save discussions, replies and decisions for later.",
    ],
  },
  {
    date: "2026-11-24", pr: 116, title: "Decision reviews",
    items: [
      "Ask up to 10 teammates to review a proposal; require everyone, or at least a set number, to approve.",
      "Changing a proposal asks reviewers again; finalizing without the rule needs a recorded reason.",
      "Review requests on Home and a \"Waiting for my review\" filter.",
    ],
  },
  {
    date: "2026-11-24", pr: 101, title: "The new Home",
    items: [
      "Needs you: mentions, replies and proposals waiting on you, across every workspace.",
      "Each workspace's last seven days, and the decisions made this week.",
    ],
  },
  {
    date: "2026-11-23", pr: 84, title: "Search and activity",
    items: [
      "One search across decisions, discussions and replies, decisions first, with highlighted snippets.",
      "A command palette (Ctrl K) with actions, workspaces, recent places and live results.",
      "Recent activity on each workspace, from an append-only event log.",
    ],
  },
  {
    date: "2026-11-20", pr: 60, title: "Foundations",
    items: [
      "Delete proposals and decisions, within the rules of a replacement history.",
      "Production database changes run only after an approval; end-to-end tests run on every change.",
    ],
  },
];

<script setup>

const steps = [
  {
    title: '1. Start with a graph',
    detail: 'Create a graph for a topic, project, class, or question you care about. Give it a simple name so you can easily find it later.',
  },
  {
    title: '2. Add the pieces',
    detail: 'Put in the things on your mind: ideas you want to understand, sources you want to remember, questions you’re exploring, and tasks you need to do.',
  },
  {
    title: '3. Connect what belongs together',
    detail: 'Draw links to show relationships. Some things fit under a bigger topic, while others are simply related. These connections are what turn scattered notes into a clear map.',
  },
  {
    title: '4. Revisit and grow it',
    detail: 'As you learn more, move things around, add details, and create new links. Your graph can change with your thinking instead of locking you into one structure.',
  },
  {
    title: '5. Keep a personal copy',
    detail: 'When something matters, save a copy of your graph as a file. It’s an easy way to keep a backup or take your work with you.',
  },
]

const dashboardActions = [
  { name: 'Open your graphs', detail: 'See the graphs you’ve been working on and jump back into any of them.' },
  { name: 'Create something new', detail: 'Start a fresh graph whenever a new topic or project begins.' },
  { name: 'Find quickly', detail: 'Search by name or description when your collection grows.' },
  { name: 'Make a copy', detail: 'Duplicate a graph if you want to explore a new direction without changing the original.' },
  { name: 'Save a file copy', detail: 'Export a graph as a file for safekeeping or sharing.' },
  { name: 'Bring a file in', detail: 'Import a saved graph file to continue working on it.' },
  { name: 'Remove what you don’t need', detail: 'Delete graphs you no longer want to keep around.' },
]

const nodeTypes = [
  { name: 'Concept', color: '#8CA4FF', detail: 'A main idea or topic you want to understand — like “Climate systems” or “Essay outline”.' },
  { name: 'Resource', color: '#F5A623', detail: 'Something helpful to return to, such as an article, book, video, note, or reference.' },
  { name: 'Question', color: '#C084FC', detail: 'Something you’re curious about or still need to figure out.' },
  { name: 'Task', color: '#34D399', detail: 'A next step or action, like “Read chapter 2” or “Compare sources”.' },
]

const shortcuts = [
  { keys: 'N', action: 'Create a new node at the centre of the canvas and open it for editing.' },
  { keys: 'C', action: 'Connect a selected node to another. If two nodes are selected, open the relationship chooser directly.' },
  { keys: 'Shift + click', action: 'Select two or more nodes, then press C to connect the first two.' },
  { keys: 'Enter', action: 'Edit the selected node.' },
  { keys: 'Delete / Backspace', action: 'Remove the selected node or nodes when you’re not typing.' },
  { keys: 'Ctrl + D / Cmd + D', action: 'Duplicate the selected node or nodes.' },
  { keys: 'F', action: 'Fit the whole graph in view.' },
  { keys: 'A', action: 'Arrange the graph by main topic.' },
  { keys: 'Esc', action: 'Step back: close menus, cancel a connection, or clear your selection.' },
  { keys: 'Ctrl + S / Cmd + S', action: 'Save now. Auto-save already keeps your work up to date.' },
]

const helps = [
  {
    title: 'When you feel scattered?',
    detail: 'Instead of keeping ideas in separate places, fleurıs helps you put them in one view so you can see how they connect.',
    accent: 'border border-[#3155D9]/15 bg-[#3155D9]/[0.05]',
  },
  {
    title: 'When you forget why something mattered?',
    detail: 'By linking an idea to its source, related question, or next step, you keep the context that made it useful.',
    accent: 'border border-[#8CA4FF]/20 bg-[#8CA4FF]/[0.07]',
  },
  {
    title: 'When your thinking changes?',
    detail: 'Graphs are easy to reshape. You can add, move, rename, and reconnect things as your understanding grows.',
    accent: 'border border-[#34D399]/20 bg-[#34D399]/[0.07]',
  },
]
</script>

<template>
  <div class="mx-auto w-full max-w-7xl px-6 py-12 md:px-12 md:py-16">
    <header class="rounded-3xl border border-neutral-200/70 bg-white/45 px-6 py-8 shadow-[0_1px_2px_rgba(23,25,31,0.03)] backdrop-blur-[2px] md:px-8 md:py-10">
      <h1 class="mt-4 text-4xl geist-500 tracking-tight text-[#17191F] md:text-5xl">How fleurıs helps, and how to use it</h1>
      <p class="mt-5 max-w-4xl text-base leading-relaxed text-neutral-600 geist-400 md:text-lg">
        fleurıs is a way to visualize and organize your thoughts when your ideas are related. It gives you a simple visual way to connect what you know, what you’re asking, what you’ve found, and what you need to do next almost like a mind map.
      </p>
      <div class="mt-6 rounded-2xl border border-[#3155D9]/15 bg-[#3155D9]/[0.05] px-5 py-4 shadow-[0_1px_1px_rgba(49,85,217,0.04)]">
        <p class="text-sm leading-relaxed text-neutral-700 geist-400 md:text-base">
          <span class="geist-500 text-[#17191F]">Simple by design:</span> a local account takes only a name, your work stays in this browser, and you can keep a personal file copy of any graph whenever you want.
          <span class="geist-500 text-[#2445BB]"> A cloud account is optional</span> and adds sync between devices when you want it.
        </p>
      </div>
    </header>

    <div class="mt-12 space-y-14">
      <section>
        <h2 class="text-2xl geist-500 tracking-tight text-[#17191F]">The problem it solves</h2>
        <div class="mt-5 grid gap-4 lg:grid-cols-3">
          <article v-for="item in helps" :key="item.title" :class="['rounded-2xl p-5 shadow-[0_1px_1px_rgba(23,25,31,0.03)]', item.accent]">
            <h3 class="text-base geist-500 tracking-tight text-[#17191F]">{{ item.title }}</h3>
            <p class="mt-2 text-sm leading-relaxed text-neutral-700 geist-400 md:text-base">{{ item.detail }}</p>
          </article>
        </div>
      </section>

      <section class="pt-10">
        <h2 class="text-2xl geist-500 tracking-tight text-[#17191F]">How to use it, step by step</h2>
        <div class="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          <article v-for="step in steps" :key="step.title" class="rounded-2xl border border-neutral-200/70 bg-white/60 p-5 shadow-[0_1px_1px_rgba(23,25,31,0.03)]">
            <h3 class="text-base geist-500 tracking-tight text-[#17191F]">{{ step.title }}</h3>
            <p class="mt-2 text-sm leading-relaxed text-neutral-600 geist-400">{{ step.detail }}</p>
          </article>
        </div>
      </section>

      <section class="pt-10">
        <h2 class="text-2xl geist-500 tracking-tight text-[#17191F]">What you can do?</h2>
        <div class="mt-6 grid gap-8 xl:grid-cols-2">
          <div>
            <h3 class="text-lg geist-500 tracking-tight text-[#17191F]">In your graph library</h3>
            <div class="mt-3 grid gap-3 sm:grid-cols-2">
              <article v-for="item in dashboardActions" :key="item.name" class="rounded-2xl border border-neutral-200/70 bg-white/60 p-4 shadow-[0_1px_1px_rgba(23,25,31,0.03)]">
                <p class="text-sm geist-500 text-[#17191F]">{{ item.name }}</p>
                <p class="mt-2 text-sm leading-relaxed text-neutral-600 geist-400">{{ item.detail }}</p>
              </article>
            </div>
          </div>
          <div class="space-y-6">
            <div>
              <h3 class="text-lg geist-500 tracking-tight text-[#17191F]">In the editor</h3>
              <div class="mt-3 space-y-3 text-sm leading-relaxed text-neutral-600 geist-400 md:text-base">
                <p><span class="geist-500 text-[#17191F]">Move around freely:</span> zoom in to focus, zoom out to see the whole picture, and arrange ideas wherever they make sense.</p>
                <p><span class="geist-500 text-[#17191F]">Give each idea a clear place:</span> add a title and a short description so you remember what it means later.</p>
                <p><span class="geist-500 text-[#17191F]">Show relationships:</span> link items as part of a bigger topic, or as related ideas that inform each other.</p>
                <p><span class="geist-500 text-[#17191F]">Tidy the layout:</span> use Arrange to line up main topics and their subtopics in clear rows, keeping connected ideas close together.</p>
                <p><span class="geist-500 text-[#17191F]">Change things anytime:</span> rename, edit, reconnect, or remove items as your thinking evolves.</p>
              </div>
            </div>
            <div class="border-l-2 border-[#F5A623] bg-[#F5A623]/[0.08] px-5 py-4">
              <p class="text-sm leading-relaxed text-neutral-700 geist-400 md:text-base">
                A good graph doesn’t have to be perfect. Start small, make a few honest connections, and let it grow naturally over time.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section class="pt-10">
        <h2 class="text-2xl geist-500 tracking-tight text-[#17191F]">Types of things you can add</h2>
        <p class="mt-4 max-w-4xl text-sm leading-relaxed text-neutral-600 geist-400 md:text-base">
          Giving each item a type makes your graph easier to read at a glance.
        </p>
        <div class="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <article v-for="item in nodeTypes" :key="item.name" class="rounded-2xl border border-neutral-200/70 bg-white/60 p-5 shadow-[0_1px_1px_rgba(23,25,31,0.03)]">
            <div class="flex items-center gap-2">
              <TypeGlyph :type="item.name" :color="item.color" class="h-3 w-3" />
              <h3 class="text-base geist-500 tracking-tight text-[#17191F]">{{ item.name }}</h3>
            </div>
            <p class="mt-2 text-sm leading-relaxed text-neutral-600 geist-400">{{ item.detail }}</p>
          </article>
        </div>
      </section>

      <section class="pt-10">
        <h2 class="text-2xl geist-500 tracking-tight text-[#17191F]">Helpful shortcuts</h2>
        <div class="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div v-for="item in shortcuts" :key="item.keys" class="rounded-2xl border border-neutral-200/70 bg-white/60 p-4 shadow-[0_1px_1px_rgba(23,25,31,0.03)]">
            <kbd class="inline-flex rounded rounded-lg border border-neutral-200/80 bg-[#F5F4EF]/90 px-2.5 py-1 text-xs geist-500 text-[#17191F]">{{ item.keys }}</kbd>
            <p class="mt-3 text-sm leading-relaxed text-neutral-600 geist-400">{{ item.action }}</p>
          </div>
        </div>
      </section>

      <section id="internal-links" class="scroll-mt-28 pt-10">
        <h2 class="text-2xl geist-500 tracking-tight text-[#17191F]">Internal node links</h2>
        <p class="mt-4 max-w-4xl text-sm leading-relaxed text-neutral-600 geist-400 md:text-base">
          You can link one node to another inside node descriptions, similar to Obsidian wikilinks.
          Internal links make it easy to jump between related ideas without creating a graph edge.
        </p>

        <div class="mt-6 grid gap-4 lg:grid-cols-2">
          <article class="rounded-2xl border border-neutral-200/70 bg-white/60 p-5 shadow-[0_1px_1px_rgba(23,25,31,0.03)]">
            <p class="text-[11px] uppercase tracking-[0.18em] text-[#3155D9] geist-500">ID convention</p>
            <h3 class="mt-2 text-base geist-500 tracking-tight text-[#17191F]">Simple, stable node keys</h3>
            <p class="mt-2 text-sm leading-relaxed text-neutral-600 geist-400">
              Every node has a human-readable <span class="font-mono text-[#17191F]">key</span> (its link ID).
              Keys are short, lowercase slugs made from the title (for example: <span class="font-mono text-[#17191F]">cell-biology</span>).
            </p>
            <ul class="mt-3 space-y-1.5 text-sm leading-relaxed text-neutral-600 geist-400">
              <li>• Keys are shown in the node details popup as <span class="font-mono text-[#17191F]">ID: ...</span>.</li>
              <li>• Keys stay stable when you edit the title, move the node, or rearrange the graph.</li>
              <li>• If two nodes would get the same key, Fleuris adds a suffix (like <span class="font-mono text-[#17191F]">-2</span>) to keep links unambiguous.</li>
            </ul>
          </article>

          <article class="rounded-2xl border border-neutral-200/70 bg-white/60 p-5 shadow-[0_1px_1px_rgba(23,25,31,0.03)]">
            <p class="text-[11px] uppercase tracking-[0.18em] text-[#3155D9] geist-500">Link syntax</p>
            <h3 class="mt-2 text-base geist-500 tracking-tight text-[#17191F]">Obsidian-style wikilinks</h3>
            <p class="mt-2 text-sm leading-relaxed text-neutral-600 geist-400">
              Use double brackets in a node description:
            </p>
            <div class="mt-3 space-y-2 rounded border border-neutral-300 bg-[#F5F4EF] p-3 text-[12px] text-[#17191F]">
              <p class="font-mono">[[cell-biology]]</p>
              <p class="font-mono">[[cell-biology|Cell biology]]</p>
              <p class="font-mono">[[Cell biology]]</p>
            </div>
            <p class="mt-3 text-sm leading-relaxed text-neutral-600 geist-400">
              The part before <span class="font-mono text-[#17191F]">|</span> is the reference (key/title). The part after
              <span class="font-mono text-[#17191F]">|</span> is an optional custom label.
            </p>
          </article>
        </div>

        <div class="mt-4 grid gap-4 lg:grid-cols-3">
          <article class="rounded-2xl border border-neutral-200/70 bg-white/60 p-5 shadow-[0_1px_1px_rgba(23,25,31,0.03)]">
            <h3 class="text-base geist-500 tracking-tight text-[#17191F]">How to create a link</h3>
            <ol class="mt-3 space-y-2 text-sm leading-relaxed text-neutral-600 geist-400">
              <li>1. Open the target node and click <span class="font-medium text-[#17191F]">Copy node link</span> (or copy its ID).</li>
              <li>2. Open the node where you want the reference.</li>
              <li>3. Paste the link into the description, e.g. <span class="font-mono text-[#17191F]">[[dna]]</span>.</li>
              <li>4. Save. The link becomes clickable in the node details view.</li>
            </ol>
          </article>

          <article class="rounded-2xl border border-neutral-200/70 bg-white/60 p-5 shadow-[0_1px_1px_rgba(23,25,31,0.03)]">
            <h3 class="text-base geist-500 tracking-tight text-[#17191F]">Navigation behavior</h3>
            <ul class="mt-3 space-y-2 text-sm leading-relaxed text-neutral-600 geist-400">
              <li>• Clicking an internal link opens the referenced node’s details popup.</li>
              <li>• The target node is also selected on the canvas.</li>
              <li>• Links resolve by node key first, then by node title (case-insensitive), so plain titles still work.</li>
              <li>• Links work inside markdown descriptions (including alongside normal markdown links).</li>
            </ul>
          </article>

          <article class="rounded-2xl border border-neutral-200/70 bg-white/60 p-5 shadow-[0_1px_1px_rgba(23,25,31,0.03)]">
            <h3 class="text-base geist-500 tracking-tight text-[#17191F]">Missing references & limits</h3>
            <ul class="mt-3 space-y-2 text-sm leading-relaxed text-neutral-600 geist-400">
              <li>• If a referenced node does not exist, the link is shown as a missing reference (dashed style) instead of breaking the page.</li>
              <li>• Links are graph-local: they resolve within the current graph.</li>
              <li>• Renaming a node title does not break existing links because the key stays the same.</li>
              <li>• Deleting a node will make links to it unresolved until the link is updated or the node is recreated.</li>
            </ul>
          </article>
        </div>
      </section>

      <section id="accounts" class="scroll-mt-28 pt-10">
        <h2 class="text-2xl geist-500 tracking-tight text-[#17191F]">Accounts and optional sync</h2>
        <p class="mt-4 max-w-4xl text-sm leading-relaxed text-neutral-600 geist-400 md:text-base">
          fleurıs is local-first. An account is required before the dashboard opens, but it can be a
          local one. A cloud account stores graphs in your Supabase project so the same library can
          follow you to another device.
        </p>

        <div class="mt-5 grid gap-4 lg:grid-cols-3">
          <article class="rounded-2xl border border-neutral-200/70 bg-white/60 p-5 shadow-[0_1px_1px_rgba(23,25,31,0.03)]">
            <p class="text-xs uppercase tracking-[0.16em] text-[#3155D9] geist-500">Local account</p>
            <p class="mt-2 text-sm leading-relaxed text-neutral-600 geist-400 md:text-base">
              Choose Local, enter a display name, and continue. Your name and graphs stay in this
              browser. No email, no password, no server copy.
            </p>
          </article>
          <article class="rounded-2xl border border-neutral-200/70 bg-white/60 p-5 shadow-[0_1px_1px_rgba(23,25,31,0.03)]">
            <p class="text-xs uppercase tracking-[0.16em] text-[#3155D9] geist-500">Cloud account</p>
            <p class="mt-2 text-sm leading-relaxed text-neutral-600 geist-400 md:text-base">
              Sign in to load the graphs owned by your account. This browser’s local graphs stay in
              their own library and are never mixed in. Signing out returns you to the sign-in page.
            </p>
          </article>
          <article class="rounded-2xl border border-neutral-200/70 bg-white/60 p-5 shadow-[0_1px_1px_rgba(23,25,31,0.03)]">
            <p class="text-xs uppercase tracking-[0.16em] text-[#3155D9] geist-500">What is synced</p>
            <p class="mt-2 text-sm leading-relaxed text-neutral-600 geist-400 md:text-base">
              Graph titles, descriptions, nodes, connections, and canvas positions. Edits sync
              automatically; your email address is used only to sign you in.
            </p>
          </article>
        </div>

        <div class="mt-6 border-l-2 border-[#8CA4FF] bg-[#8CA4FF]/[0.08] px-5 py-4">
          <p class="text-sm leading-relaxed text-neutral-700 geist-400 md:text-base">
            <span class="geist-500 text-[#17191F]">Auth is compulsory:</span>
            <code class="rounded bg-white/50 px-1 py-0.5 text-xs">/dashboard</code> and the editor always
            require a completed account. Choose <span class="geist-500 text-[#17191F]">Sign in</span> for a
            cloud account, <span class="geist-500 text-[#17191F]">Create account</span> to register one, or
            <span class="geist-500 text-[#17191F]">Local</span> to enter a name and work only in this browser.
            There is no way to skip this step.
          </p>
        </div>

        <div class="mt-6 border-l-2 border-[#8CA4FF] bg-[#8CA4FF]/[0.08] px-5 py-4">
          <p class="text-sm leading-relaxed text-neutral-700 geist-400 md:text-base">
            <span class="geist-500 text-[#17191F]">Account libraries stay separate:</span> local
            accounts use this browser’s local library. Cloud accounts show exactly the rows in
            <code class="rounded bg-white/50 px-1 py-0.5 text-xs">public.graphs</code> that belong to that
            user. Edits made while signed in push to that account; local graphs remain untouched and
            reappear when you use a local account again.
          </p>
        </div>

        <details class="mt-6 rounded-2xl border border-neutral-200/70 bg-white/60 p-5 shadow-[0_1px_1px_rgba(23,25,31,0.03)]">
          <summary class="cursor-pointer text-sm geist-500 text-[#17191F]">
            Running Supabase locally (for self-hosting)
          </summary>
          <div class="mt-4 space-y-3 text-sm leading-relaxed text-neutral-600 geist-400">
            <p>
              1. Copy <code class="rounded bg-neutral-200/50 px-1.5 py-0.5 text-xs">.env.example</code>
              to <code class="rounded bg-neutral-200/50 px-1.5 py-0.5 text-xs">.env.local</code>.
            </p>
            <p>
              2. Start Supabase locally with the Supabase CLI, then set
              <code class="rounded bg-neutral-200/50 px-1.5 py-0.5 text-xs">SUPABASE_URL</code>
              to <code class="rounded bg-neutral-200/50 px-1.5 py-0.5 text-xs">http://127.0.0.1:54321</code>
              and set <code class="rounded bg-neutral-200/50 px-1.5 py-0.5 text-xs">SUPABASE_KEY</code>
              to the local publishable/anon key.
            </p>
            <p>
              3. Run <code class="rounded bg-neutral-200/50 px-1.5 py-0.5 text-xs">supabase/schema.sql</code>
              in the Supabase SQL editor. It creates the <code class="rounded bg-neutral-200/50 px-1.5 py-0.5 text-xs">graphs</code>
              table and row-level security policies.
            </p>
            <p>
              4. Add <code class="rounded bg-neutral-200/50 px-1.5 py-0.5 text-xs">http://localhost:3000/auth/callback</code>
              to your Supabase authentication redirect URLs, then restart the Nuxt app.
            </p>
          </div>
        </details>
      </section>

      <section class="pt-10">
        <h2 class="text-2xl geist-500 tracking-tight text-[#17191F]">Your work, kept simple</h2>
        <div class="mt-4 grid gap-4 lg:grid-cols-3">
          <div class="rounded-2xl border border-neutral-200/70 bg-white/60 p-5 shadow-[0_1px_1px_rgba(23,25,31,0.03)]">
            <p class="text-xs uppercase tracking-[0.16em] text-[#3155D9] geist-500">No account needed</p>
            <p class="mt-2 text-sm leading-relaxed text-neutral-600 geist-400 md:text-base">You can start using fleurıs right away without signing up.</p>
          </div>
          <div class="rounded-2xl border border-neutral-200/70 bg-white/60 p-5 shadow-[0_1px_1px_rgba(23,25,31,0.03)]">
            <p class="text-xs uppercase tracking-[0.16em] text-[#3155D9] geist-500">Sync only if you want</p>
            <p class="mt-2 text-sm leading-relaxed text-neutral-600 geist-400 md:text-base">Sign in when it helps, and sign out whenever you prefer to keep everything local again.</p>
          </div>
          <div class="rounded-2xl border border-neutral-200/70 bg-white/60 p-5 shadow-[0_1px_1px_rgba(23,25,31,0.03)]">
            <p class="text-xs uppercase tracking-[0.16em] text-[#3155D9] geist-500">Easy to keep a copy</p>
            <p class="mt-2 text-sm leading-relaxed text-neutral-600 geist-400 md:text-base">You can save a graph as a file anytime — helpful for backups, moving your work, or sharing it with someone you trust.</p>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>
